let cvPromise;

async function getCv() {
  if (!cvPromise) {
    cvPromise = import("@techstark/opencv-js").then(async ({ default: module }) => {
      if (module?.Mat) return module;
      if (module && typeof module.then === "function") return await module;
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("OpenCV চালু হতে সময় বেশি লাগছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।")), 45000);
        module.onRuntimeInitialized = () => { clearTimeout(timeout); resolve(); };
        module.onAbort = () => { clearTimeout(timeout); reject(new Error("OpenCV চালু করা যায়নি।")); };
      });
      return module;
    }).catch(error => { cvPromise = null; throw error; });
  }
  return cvPromise;
}

function orderCorners(points) {
  const center = points.reduce((sum, point) => ({ x: sum.x + point.x / 4, y: sum.y + point.y / 4 }), { x: 0, y: 0 });
  const around = points.slice().sort((a, b) =>
    Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x)
  );
  const start = around.reduce((best, point, index) =>
    point.x + point.y < around[best].x + around[best].y ? index : best, 0
  );
  return around.slice(start).concat(around.slice(0, start));
}

function quadArea(points) {
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % 4];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2);
}

function quadQuality(points) {
  let angleScore = 0;
  const edges = [];
  for (let i = 0; i < 4; i++) {
    const p = points[i], a = points[(i + 3) % 4], b = points[(i + 1) % 4];
    const ax = a.x - p.x, ay = a.y - p.y, bx = b.x - p.x, by = b.y - p.y;
    const denominator = Math.hypot(ax, ay) * Math.hypot(bx, by);
    if (!denominator) return 0;
    const cosine = Math.max(-1, Math.min(1, (ax * bx + ay * by) / denominator));
    const angle = Math.acos(cosine) * 180 / Math.PI;
    if (angle < 18 || angle > 162) return 0;
    angleScore += 1 - Math.abs(90 - angle) / 90;
    edges.push(Math.hypot(p.x - b.x, p.y - b.y));
  }
  const longest = Math.max(...edges), shortest = Math.min(...edges);
  if (shortest < longest * 0.12) return 0;
  return (angleScore / 4) * (shortest / longest);
}

function isValidQuad(points, minArea = 0) {
  if (!Array.isArray(points) || points.length !== 4 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return false;
  const ordered = orderCorners(points);
  const area = quadArea(ordered);
  if (area < minArea || quadQuality(ordered) <= 0) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = ordered[i], b = ordered[(i + 1) % 4], c = ordered[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1) return false;
    const nextSign = Math.sign(cross);
    if (sign && nextSign !== sign) return false;
    sign = nextSign;
  }
  return true;
}

function findPageCorners(cv, src) {
  let gray, enhanced, blurred, edges, contours, hierarchy, kernel, closed, threshold, clahe;
  try {
    gray = new cv.Mat();
    enhanced = new cv.Mat();
    blurred = new cv.Mat();
    edges = new cv.Mat();
    contours = new cv.MatVector();
    hierarchy = new cv.Mat();
    kernel = cv.Mat.ones(5, 5, cv.CV_8U);
    closed = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    clahe = cv.createCLAHE(2.5, new cv.Size(8, 8));
    clahe.apply(gray, enhanced);
    cv.GaussianBlur(enhanced, blurred, new cv.Size(5, 5), 0);

    const imageArea = src.cols * src.rows;
    let best = null;
    const consider = (points, area, fallback = false) => {
      if (!points || points.length !== 4 || area <= imageArea * 0.035 || area >= imageArea * 0.985) return;
      const ordered = orderCorners(points);
      const actualArea = quadArea(ordered);
      if (!isValidQuad(ordered, imageArea * 0.035)) return;
      const areaScore = Math.min(1, actualArea / (imageArea * 0.68));
      const shapeScore = quadQuality(ordered);
      const score = areaScore * 0.58 + shapeScore * 0.42 - (fallback ? 0.06 : 0);
      if (!best || score > best.score) best = { points: ordered, area: actualArea, score };
    };

    // Run a small, fast edge-search first. The adaptive/threshold fallbacks below
    // are reserved for difficult low-contrast pages instead of running on every photo.
    const passes = [
      () => cv.Canny(blurred, edges, 25, 85),
      () => cv.Canny(blurred, edges, 45, 135),
      () => {
        threshold = new cv.Mat();
        cv.adaptiveThreshold(enhanced, threshold, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 35, 11);
        cv.Canny(threshold, edges, 20, 85);
      }
    ];

    for (const makeEdges of passes) {
      makeEdges();
      cv.morphologyEx(edges, closed, cv.MORPH_CLOSE, kernel);
      cv.findContours(closed, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < contours.size(); i++) {
        const contour = contours.get(i);
        try {
          const perimeter = cv.arcLength(contour, true);
          if (perimeter < 100) continue;
          for (const epsilon of [0.01, 0.015, 0.02, 0.03, 0.045, 0.06]) {
            const approx = new cv.Mat();
            try {
              cv.approxPolyDP(contour, approx, epsilon * perimeter, true);
              if (approx.rows === 4 && cv.isContourConvex(approx)) {
                const area = Math.abs(cv.contourArea(approx));
                const points = Array.from({ length: 4 }, (_, j) => ({
                  x: approx.intAt(j, 0), y: approx.intAt(j, 1)
                }));
                consider(points, area);
              }
            } finally {
              approx.delete();
            }
          }

          const contourArea = Math.abs(cv.contourArea(contour));
          if (contourArea > imageArea * 0.12 && contourArea < imageArea * 0.995) {
            const rect = cv.minAreaRect(contour);
            const box = cv.boxPoints(rect);
            try {
              const values = box.data32F;
              const points = Array.from({ length: 4 }, (_, j) => ({
                x: values[j * 2], y: values[j * 2 + 1]
              }));
              consider(points, contourArea, true);
            } finally {
              box.delete();
            }
          }
        } finally {
          contour.delete();
        }
      }
      contours.delete();
      contours = new cv.MatVector();
      hierarchy.delete();
      hierarchy = new cv.Mat();
      threshold?.delete();
      threshold = null;
      if (best && best.area > imageArea * 0.58 && best.score > 0.84) break;
    }

    // Fallback for low-contrast pages: threshold both light and dark paper edges,
    // close small gaps, then evaluate external contours and their rotated rectangles.
    if (!best) {
      let fallbackBinary, fallbackContours, fallbackHierarchy, fallbackKernel;
      try {
        fallbackBinary = new cv.Mat();
        fallbackContours = new cv.MatVector();
        fallbackHierarchy = new cv.Mat();
        fallbackKernel = cv.Mat.ones(11, 11, cv.CV_8U);
        for (const mode of [cv.THRESH_BINARY + cv.THRESH_OTSU, cv.THRESH_BINARY_INV + cv.THRESH_OTSU]) {
          cv.threshold(enhanced, fallbackBinary, 0, 255, mode);
          cv.morphologyEx(fallbackBinary, fallbackBinary, cv.MORPH_CLOSE, fallbackKernel);
          cv.findContours(fallbackBinary, fallbackContours, fallbackHierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
          for (let i = 0; i < fallbackContours.size(); i++) {
            const contour = fallbackContours.get(i);
            try {
              const area = Math.abs(cv.contourArea(contour));
              if (area <= imageArea * 0.035 || area >= imageArea * 0.999) continue;
              const perimeter = cv.arcLength(contour, true);
              for (const epsilon of [0.012, 0.02, 0.03, 0.045, 0.06]) {
                const approx = new cv.Mat();
                try {
                  cv.approxPolyDP(contour, approx, epsilon * perimeter, true);
                  if (approx.rows === 4 && cv.isContourConvex(approx)) {
                    const points = Array.from({ length: 4 }, (_, j) => ({
                      x: approx.intAt(j, 0), y: approx.intAt(j, 1)
                    }));
                    consider(points, Math.abs(cv.contourArea(approx)), true);
                  }
                } finally { approx.delete(); }
              }
              const rect = cv.minAreaRect(contour);
              const box = cv.boxPoints(rect);
              try {
                const values = box.data32F;
                const points = Array.from({ length: 4 }, (_, j) => ({
                  x: values[j * 2], y: values[j * 2 + 1]
                }));
                consider(points, area, true);
              } finally { box.delete(); }
            } finally { contour.delete(); }
          }
          fallbackContours.delete();
          fallbackContours = new cv.MatVector();
          fallbackHierarchy.delete();
          fallbackHierarchy = new cv.Mat();
        }
      } finally {
        [fallbackBinary, fallbackContours, fallbackHierarchy, fallbackKernel]
          .forEach(mat => { try { mat?.delete?.(); } catch {} });
      }
    }

    if (!best) {
      throw new Error("কাগজের চারটি কোণা শনাক্ত করা যায়নি। কাগজটি পুরো ফ্রেমে রাখুন, চারপাশে ফাঁকা জায়গা রাখুন এবং সমান আলোতে ছবি তুলুন।");
    }
    return best.points;
  } finally {
    [gray, enhanced, blurred, edges, contours, hierarchy, kernel, closed, threshold, clahe]
      .forEach(mat => { try { mat?.delete?.(); } catch {} });
  }
}

async function scanDocumentFallback(file, scanMode = "color") {
  // Canvas-only fallback if OpenCV/WASM cannot initialize or process this photo.
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 3200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas image processing is unavailable.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = frame.data;
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i], g = data[i + 1], b = data[i + 2];
      if (scanMode === "gray" || scanMode === "bw") {
        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        r = g = b = y;
      }
      if (scanMode === "bw") {
        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        r = g = b = y > 168 ? 255 : y < 112 ? 0 : Math.round((y - 112) * 255 / 56);
      } else {
        r = Math.max(0, Math.min(255, (r - 128) * 1.12 + 138));
        g = Math.max(0, Math.min(255, (g - 128) * 1.12 + 138));
        b = Math.max(0, Math.min(255, (b - 128) * 1.12 + 138));
      }
      data[i] = r; data[i + 1] = g; data[i + 2] = b;
    }
    ctx.putImageData(frame, 0, 0);
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(value => value ? resolve(value) : reject(new Error("Fallback scan image export failed.")), "image/jpeg", 0.96)
    );
    canvas.width = 0; canvas.height = 0;
    return blob;
  } finally {
    bitmap.close?.();
  }
}

export async function scanDocumentImage(file, scanMode = "color") {
  if (!(file instanceof Blob) || !file.type.startsWith("image/")) throw new Error("শুধু ছবির ফাইল নির্বাচন করুন।");
  let bitmap;
  try {
    const cv = await getCv();
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const input = document.createElement("canvas");
    input.width = Math.max(1, Math.round(bitmap.width * scale));
    input.height = Math.max(1, Math.round(bitmap.height * scale));
    const inputContext = input.getContext("2d", { willReadFrequently: true });
    if (!inputContext) throw new Error("ছবি পড়া যাচ্ছে না। অন্য ছবি দিয়ে চেষ্টা করুন।");
    inputContext.drawImage(bitmap, 0, 0, input.width, input.height);
    bitmap.close?.();
    bitmap = null;

    let src, matrix, warped, srcPts, dstPts, gray, processed, threshold;
    try {
      src = cv.imread(input);
      const [tl, tr, br, bl] = findPageCorners(cv, src);
      const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const outWidth = Math.min(4000, Math.round(Math.max(distance(tl, tr), distance(bl, br))));
      const outHeight = Math.min(5600, Math.round(Math.max(distance(tl, bl), distance(tr, br))));
      if (outWidth < 100 || outHeight < 100) throw new Error("কাগজের ছবি খুব ছোট বা অস্পষ্ট। আরও কাছ থেকে পরিষ্কার ছবি তুলুন।");

      srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x,tl.y,tr.x,tr.y,br.x,br.y,bl.x,bl.y]);
      dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [0,0,outWidth-1,0,outWidth-1,outHeight-1,0,outHeight-1]);
      matrix = cv.getPerspectiveTransform(srcPts, dstPts);
      warped = new cv.Mat();
      cv.warpPerspective(src, warped, matrix, new cv.Size(outWidth, outHeight), cv.INTER_CUBIC, cv.BORDER_REPLICATE);

      let finalImage = warped;
      if (scanMode === "gray" || scanMode === "bw") {
        gray = new cv.Mat();
        cv.cvtColor(warped, gray, cv.COLOR_RGBA2GRAY);
        processed = new cv.Mat();
        if (scanMode === "bw") {
          threshold = new cv.Mat();
          cv.adaptiveThreshold(gray, threshold, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 35, 12);
          cv.cvtColor(threshold, processed, cv.COLOR_GRAY2RGBA);
        } else {
          cv.cvtColor(gray, processed, cv.COLOR_GRAY2RGBA);
        }
        finalImage = processed;
      }

      const output = document.createElement("canvas");
      cv.imshow(output, finalImage);
      const blob = await new Promise((resolve, reject) =>
        output.toBlob(value => value ? resolve(value) : reject(new Error("স্ক্যান করা ছবি তৈরি করা যায়নি।")), "image/jpeg", 0.98)
      );
      output.width = 0;
      output.height = 0;
      return blob;
    } finally {
      [src, matrix, warped, srcPts, dstPts, gray, processed, threshold]
        .forEach(mat => { try { mat?.delete?.(); } catch {} });
      input.width = 0;
      input.height = 0;
    }
  } catch (opencvError) {
    // Never return the original, uncropped photo as a successful scan.
    throw new Error(opencvError?.message || "ডকুমেন্ট স্ক্যান করা যায়নি। আবার চেষ্টা করুন।");
  } finally {
    bitmap?.close?.();
  }
}


// Return detected page corners in normalized coordinates (0..1) for the interactive editor.
export async function detectDocumentCorners(file) {
  if (!(file instanceof Blob) || !file.type.startsWith("image/")) {
    throw new Error("শুধু ছবির ফাইল নির্বাচন করুন।");
  }
  const cv = await getCv();
  const bitmap = await createImageBitmap(file);
  let src;
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("ছবি পড়া যাচ্ছে না।");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    src = cv.imread(canvas);
    const points = findPageCorners(cv, src);
    return points.map(point => ({
      x: Math.max(0, Math.min(1, point.x / src.cols)),
      y: Math.max(0, Math.min(1, point.y / src.rows))
    }));
  } finally {
    src?.delete?.();
    bitmap.close?.();
    canvas.width = 0;
    canvas.height = 0;
  }
}

// Apply the user's editable quadrilateral, perspective correction, rotation and selected scan filter.
export async function renderDocumentScan(file, normalizedCorners, filter = "auto", rotation = 0, adjustment = 100) {
  if (!(file instanceof Blob) || !file.type.startsWith("image/")) throw new Error("শুধু ছবির ফাইল নির্বাচন করুন।");
  if (!Array.isArray(normalizedCorners) || normalizedCorners.length !== 4) throw new Error("চারটি কর্নার ঠিক করুন।");
  const cv = await getCv();
  const bitmap = await createImageBitmap(file);
  const input = document.createElement("canvas");
  let src, srcPts, dstPts, transform, warped, cleanupGray, cleanupBinary, enhanceBlur, sharpened, filterGray, filterProcessed, filterClahe;
  try {
    const scale = Math.min(1, 2800 / Math.max(bitmap.width, bitmap.height));
    input.width = Math.max(1, Math.round(bitmap.width * scale));
    input.height = Math.max(1, Math.round(bitmap.height * scale));
    const inputCtx = input.getContext("2d", { willReadFrequently: true });
    if (!inputCtx) throw new Error("ছবি প্রসেস করা যাচ্ছে না।");
    inputCtx.drawImage(bitmap, 0, 0, input.width, input.height);
    src = cv.imread(input);
    const points = normalizedCorners.map(point => ({
      x: Math.max(0, Math.min(src.cols - 1, point.x * src.cols)),
      y: Math.max(0, Math.min(src.rows - 1, point.y * src.rows))
    }));
    const [tl, tr, br, bl] = orderCorners(points);
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const outWidth = Math.min(4000, Math.round(Math.max(distance(tl, tr), distance(bl, br))));
    const outHeight = Math.min(5600, Math.round(Math.max(distance(tl, bl), distance(tr, br))));
    if (outWidth < 80 || outHeight < 80) throw new Error("ক্রপের জায়গা খুব ছোট।");
    const area = Math.abs(points.reduce((sum, p, i) => {
      const next = points[(i + 1) % 4];
      return sum + p.x * next.y - next.x * p.y;
    }, 0) / 2);
    if (area < src.cols * src.rows * 0.015) throw new Error("কাগজের চারপাশের কর্নারগুলো আরও বাইরে দিন।");
    srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x,tl.y,tr.x,tr.y,br.x,br.y,bl.x,bl.y]);
    dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [0,0,outWidth-1,0,outWidth-1,outHeight-1,0,outHeight-1]);
    transform = cv.getPerspectiveTransform(srcPts, dstPts);
    warped = new cv.Mat();
    cv.warpPerspective(src, warped, transform, new cv.Size(outWidth, outHeight), cv.INTER_CUBIC, cv.BORDER_REPLICATE);
    const cropped = document.createElement("canvas");
    cropped.width = outWidth; cropped.height = outHeight;
    const cropCtx = cropped.getContext("2d", { willReadFrequently: true });
    if (!cropCtx) throw new Error("স্ক্যান ছবি প্রসেস করা যাচ্ছে না।");

    if (filter === "cleanup") {
      // Keep Document Cleanup exactly as its dedicated adaptive black-and-white workflow.
      cleanupGray = new cv.Mat();
      cleanupBinary = new cv.Mat();
      cv.cvtColor(warped, cleanupGray, cv.COLOR_RGBA2GRAY);
      const strength = Math.max(50, Math.min(150, Number(adjustment) || 100));
      const thresholdBias = (strength - 100) * 0.12;
      cv.adaptiveThreshold(cleanupGray, cleanupBinary, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 35, 13 - thresholdBias);
      cv.imshow(cropped, cleanupBinary);
    } else if (filter === "color-cleanup") {
      // Keep the existing color-cleanup workflow, refining only its paper mask:
      // soft transitions reduce halos, while chroma protection keeps colored
      // stamps, logos and other foreground objects from being whitened.
      const gray = new cv.Mat();
      const background = new cv.Mat();
      try {
        cv.cvtColor(warped, gray, cv.COLOR_RGBA2GRAY);
        const kernelSize = Math.max(31, Math.min(101, (Math.floor(Math.min(outWidth, outHeight) / 45) | 1)));
        cv.GaussianBlur(gray, background, new cv.Size(kernelSize, kernelSize), 0, 0, cv.BORDER_REPLICATE);
        cv.imshow(cropped, warped);
        const frame = cropCtx.getImageData(0, 0, outWidth, outHeight);
        const pixels = frame.data;
        const paper = background.data;
        const smoothStep = (edge0, edge1, value) => {
          const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
          return t * t * (3 - 2 * t);
        };
        for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          const y = 0.299 * r + 0.587 * g + 0.114 * b;
          const localPaper = Math.max(65, paper[p]);
          const gain = Math.max(0.88, Math.min(1.85, 247 / localPaper));
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          const paperToneConfidence = 1 - smoothStep(18, 58, chroma);
          const brightPaperConfidence = smoothStep(178, 232, y * gain);
          const backgroundConfidence = paperToneConfidence * brightPaperConfidence;
          const safeGain = 1 + (gain - 1) * backgroundConfidence;
          const correctedR = Math.max(0, Math.min(255, r * safeGain));
          const correctedG = Math.max(0, Math.min(255, g * safeGain));
          const correctedB = Math.max(0, Math.min(255, b * safeGain));
          const correctedY = 0.299 * correctedR + 0.587 * correctedG + 0.114 * correctedB;
          // Add a restrained contrast boost around white so remaining text and
          // foreground objects become slightly deeper without shifting their hue.
          const inkContrast = 1.13;
          const contrastedR = Math.max(0, Math.min(255, 245 + (correctedR - 245) * inkContrast));
          const contrastedG = Math.max(0, Math.min(255, 245 + (correctedG - 245) * inkContrast));
          const contrastedB = Math.max(0, Math.min(255, 245 + (correctedB - 245) * inkContrast));
          const contrastedY = 0.299 * contrastedR + 0.587 * contrastedG + 0.114 * contrastedB;
          // Blend gradually into white instead of using a hard threshold.
          // Strongly colored pixels are protected even when they are bright.
          const whiten = smoothStep(218, 248, contrastedY) * paperToneConfidence;
          pixels[i] = contrastedR + (255 - contrastedR) * whiten;
          pixels[i + 1] = contrastedG + (255 - contrastedG) * whiten;
          pixels[i + 2] = contrastedB + (255 - contrastedB) * whiten;
        }
        cropCtx.putImageData(frame, 0, 0);
      } finally {
        gray.delete();
        background.delete();
      }
    } else if (filter === "original") {
      // Original intentionally preserves the unmodified captured page.
      cv.imshow(cropped, warped);
    } else {
      // Reliable, distinct browser-canvas filters applied after the perspective crop.
      // Start from the already warped document so every preview contains only the selected area.
      cv.imshow(cropped, warped);
      const frame = cropCtx.getImageData(0, 0, outWidth, outHeight);
      const data = frame.data;
      const width = outWidth, height = outHeight;
      const original = new Uint8ClampedArray(data);
      const clamp = value => Math.max(0, Math.min(255, value));
      const luminance = (r,g,b) => 0.299*r + 0.587*g + 0.114*b;

      // Build a blurred low-resolution illumination map of the selected page.
      // This estimates paper brightness across the page, so dark/shaded regions
      // receive stronger correction than already bright areas.
      const mapWidth = 72, mapHeight = Math.max(24, Math.round(72 * height / Math.max(1,width)));
      const mapCanvas = document.createElement("canvas");
      mapCanvas.width = mapWidth; mapCanvas.height = mapHeight;
      const mapCtx = mapCanvas.getContext("2d", { willReadFrequently: true });
      const smoothCanvas = document.createElement("canvas");
      smoothCanvas.width = mapWidth; smoothCanvas.height = mapHeight;
      const smoothCtx = smoothCanvas.getContext("2d", { willReadFrequently: true });
      let illumination = null;
      if (mapCtx && smoothCtx) {
        mapCtx.drawImage(cropped, 0, 0, mapWidth, mapHeight);
        smoothCtx.filter = "blur(2px)";
        smoothCtx.drawImage(mapCanvas, 0, 0);
        smoothCtx.filter = "none";
        illumination = smoothCtx.getImageData(0,0,mapWidth,mapHeight).data;
      }
      const mapScaleX = mapWidth / width, mapScaleY = mapHeight / height;
      const modeStrength = filter === "shadow" ? 1.0 : filter === "light" ? 0.78 : filter === "auto" ? 0.62 : filter === "color" ? 0.55 : filter === "enhanced" || filter === "gray" ? 0.48 : 0;
      if (illumination && modeStrength > 0) {
        for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
          const i=(y*width+x)*4;
          const mx=Math.min(mapWidth-1,Math.floor((x+0.5)*mapScaleX));
          const my=Math.min(mapHeight-1,Math.floor((y+0.5)*mapScaleY));
          const mi=(my*mapWidth+mx)*4;
          const localPaper=luminance(illumination[mi],illumination[mi+1],illumination[mi+2]);
          const target=filter==="shadow"?250:filter==="light"?252:248;
          const desiredGain=Math.max(1,target/Math.max(72,localPaper));
          const gain=1+(clamp(desiredGain,1,1.9)-1)*modeStrength;
          const pixelY=luminance(original[i],original[i+1],original[i+2]);
          // Protect dark ink and solid foreground objects. Only pixels close to
          // the locally estimated paper tone are treated as background/shadow.
          const paperConfidence=clamp((pixelY-(localPaper-76))/48)/255;
          const backgroundGain=1+(gain-1)*paperConfidence;
          for(let ch=0;ch<3;ch++) data[i+ch]=clamp(original[i+ch]*backgroundGain);
        }
      }
      // Keep the locally corrected pixels as the source for the selected filter.
      // This prevents later filter passes from accidentally restoring the shaded original.
      const corrected = new Uint8ClampedArray(data);
      mapCanvas.width=0; mapCanvas.height=0;
      smoothCanvas.width=0; smoothCanvas.height=0;

      if (filter === "gray") {
        for (let i=0;i<data.length;i+=4) {
          const y=luminance(corrected[i],corrected[i+1],corrected[i+2]);
          data[i]=data[i+1]=data[i+2]=y;
        }
      } else if (filter === "bw") {
        const histogram=new Uint32Array(256);
        let total=0, sum=0;
        for(let i=0;i<data.length;i+=4){const y=Math.round(luminance(corrected[i],corrected[i+1],corrected[i+2]));histogram[y]++;sum+=y;total++;}
        let sumB=0,wB=0,best=-1,threshold=160;
        for(let t=0;t<256;t++){wB+=histogram[t];if(!wB)continue;const wF=total-wB;if(!wF)break;sumB+=t*histogram[t];const mB=sumB/wB,mF=(sum-sumB)/wF;const between=wB*wF*(mB-mF)*(mB-mF);if(between>best){best=between;threshold=t;}}
        const thresholdBias = (Math.max(50, Math.min(150, Number(adjustment) || 100)) - 100) * 0.45;
        for(let i=0;i<data.length;i+=4){const y=luminance(corrected[i],corrected[i+1],corrected[i+2])>threshold+thresholdBias?255:0;data[i]=data[i+1]=data[i+2]=y;}
      } else if (filter === "enhanced") {
        // 3x3 unsharp mask to make printed edges and text crisper.
        for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
          const i=(y*width+x)*4;
          for(let ch=0;ch<3;ch++) {
            const blur=(original[i-4+ch]+original[i+4+ch]+original[i-width*4+ch]+original[i+width*4+ch]+original[i-width*4-4+ch]+original[i-width*4+4+ch]+original[i+width*4-4+ch]+original[i+width*4+4+ch])/8;
            data[i+ch]=clamp(corrected[i+ch]*1.5-blur*0.5);
          }
        }
      } else if (filter === "shadow") {
        // Fast gamma lift brightens dark/shaded regions without a costly neighbourhood scan.
        for(let i=0;i<data.length;i+=4) {
          const y=luminance(corrected[i],corrected[i+1],corrected[i+2]);
          const corrected=255*Math.pow(Math.max(0,y)/255,0.78);
          const gain=corrected/Math.max(24,y);
          for(let ch=0;ch<3;ch++) data[i+ch]=clamp(corrected[i+ch]*gain);
        }
      } else {
        for(let i=0;i<data.length;i+=4) {
          const r=corrected[i],g=corrected[i+1],b=corrected[i+2],y=luminance(r,g,b);
          let saturation=1,contrast=1,brightness=1;
          if(filter==="auto"){contrast=1.12;brightness=1.035;}
          else if(filter==="color"){saturation=1.42;contrast=1.08;brightness=1.025;}
          else if(filter==="light"){contrast=1.04;brightness=1.16;}
          for(let ch=0;ch<3;ch++){const value=y+([r,g,b][ch]-y)*saturation;data[i+ch]=clamp((value-128)*contrast+128+(brightness-1)*255);}
        }
      }
      cropCtx.putImageData(frame,0,0);
    }

    // A single fine contrast control is shared by every filter. Binary filters
    // use threshold adjustment above because their pixels are already pure black/white.
    const strength = Math.max(50, Math.min(150, Number(adjustment) || 100));
    if (strength !== 100 && filter !== "cleanup" && filter !== "bw") {
      const contrast = strength / 100;
      const frame = cropCtx.getImageData(0, 0, cropped.width, cropped.height);
      const pixels = frame.data;
      for (let i = 0; i < pixels.length; i += 4) {
        for (let channel = 0; channel < 3; channel++) {
          pixels[i + channel] = Math.max(0, Math.min(255, (pixels[i + channel] - 128) * contrast + 128));
        }
      }
      cropCtx.putImageData(frame, 0, 0);
    }

    const quarterTurn = ((Number(rotation) % 360) + 360) % 360;
    const sideways = quarterTurn === 90 || quarterTurn === 270;
    const output = document.createElement("canvas");
    output.width = sideways ? cropped.height : cropped.width;
    output.height = sideways ? cropped.width : cropped.height;
    const outCtx = output.getContext("2d", { willReadFrequently: true });
    if (!outCtx) throw new Error("ফলাফল তৈরি করা যায়নি।");
    outCtx.save();
    outCtx.translate(output.width / 2, output.height / 2);
    outCtx.rotate(quarterTurn * Math.PI / 180);
    outCtx.drawImage(cropped, -cropped.width / 2, -cropped.height / 2);
    outCtx.restore();

    const blob = await new Promise((resolve, reject) =>
      output.toBlob(value => value ? resolve(value) : reject(new Error("স্ক্যান ছবি এক্সপোর্ট করা যায়নি।")), "image/jpeg", 0.96)
    );
    cropped.width = 0; cropped.height = 0;
    output.width = 0; output.height = 0;
    if (!blob?.size) throw new Error("স্ক্যান ফলাফল খালি এসেছে।");
    return blob;
  } finally {
    [src, srcPts, dstPts, transform, warped, cleanupGray, cleanupBinary, enhanceBlur, sharpened, filterGray, filterProcessed, filterClahe].forEach(mat => { try { mat?.delete?.(); } catch {} });
    bitmap.close?.();
    input.width = 0; input.height = 0;
  }
}

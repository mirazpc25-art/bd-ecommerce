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

function quadQuality(points) {
  let angleScore = 0;
  for (let i = 0; i < 4; i++) {
    const p = points[i], a = points[(i + 3) % 4], b = points[(i + 1) % 4];
    const ax = a.x - p.x, ay = a.y - p.y, bx = b.x - p.x, by = b.y - p.y;
    const denominator = Math.hypot(ax, ay) * Math.hypot(bx, by);
    const cosine = denominator ? Math.abs((ax * bx + ay * by) / denominator) : 1;
    angleScore += 1 - Math.min(1, cosine);
  }
  return angleScore / 4;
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
      if (!points || points.length !== 4 || area <= imageArea * 0.035 || area >= imageArea * 0.999) return;
      const ordered = orderCorners(points);
      const areaScore = Math.min(1, area / (imageArea * 0.68));
      const score = areaScore * 0.72 + quadQuality(ordered) * 0.28 - (fallback ? 0.025 : 0);
      if (!best || score > best.score) best = { points: ordered, area, score };
    };

    const passes = [
      () => cv.Canny(blurred, edges, 20, 75),
      () => cv.Canny(blurred, edges, 35, 110),
      () => cv.Canny(blurred, edges, 55, 165),
      () => cv.Canny(blurred, edges, 80, 220),
      () => {
        threshold = new cv.Mat();
        cv.adaptiveThreshold(enhanced, threshold, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 35, 11);
        cv.Canny(threshold, edges, 20, 85);
      },
      () => {
        threshold = new cv.Mat();
        cv.threshold(enhanced, threshold, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
        cv.Canny(threshold, edges, 20, 90);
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
      if (best && best.area > imageArea * 0.82 && best.score > 0.88) break;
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
      // CamScanner-style graceful fallback: never reject a usable photo only
      // because automatic page-edge detection failed. Use a near-full-frame
      // quadrilateral so perspective correction and document enhancement
      // can still run; users can retake/crop externally if the page is not framed.
      const insetX = Math.max(0, Math.round(src.cols * 0.008));
      const insetY = Math.max(0, Math.round(src.rows * 0.008));
      best = {
        points: [
          { x: insetX, y: insetY },
          { x: src.cols - 1 - insetX, y: insetY },
          { x: src.cols - 1 - insetX, y: src.rows - 1 - insetY },
          { x: insetX, y: src.rows - 1 - insetY }
        ]
      };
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
    const scale = Math.min(1, 2800 / Math.max(bitmap.width, bitmap.height));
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
    // Keep valid image uploads usable when OpenCV/WASM fails in a browser.
    return await scanDocumentFallback(file, scanMode);
  } finally {
    bitmap?.close?.();
  }
}

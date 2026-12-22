let cvPromise;

async function getCv() {
  if (!cvPromise) {
    cvPromise = import("@techstark/opencv-js").then(async ({ default: module }) => {
      if (module?.Mat) return module;
      if (module && typeof module.then === "function") return await module;
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("OpenCV চালু হতে সময় বেশি লাগছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।")), 45000);
        module.onRuntimeInitialized = () => { clearTimeout(timeout); resolve(); };
        module.onAbort = () => { clearTimeout(timeout); reject(new Error("OpenCV চালু করা যায়নি।"));
        };
      });
      return module;
    }).catch(error => { cvPromise = null; throw error; });
  }
  return cvPromise;
}

function findPageCorners(cv, src) {
  let gray, blurred, edges, contours, hierarchy, kernel, closed, threshold, box;
  try {
    gray = new cv.Mat();
    blurred = new cv.Mat();
    edges = new cv.Mat();
    contours = new cv.MatVector();
    hierarchy = new cv.Mat();
    kernel = cv.Mat.ones(5, 5, cv.CV_8U);
    closed = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);

    let best = null;
    const imageArea = src.cols * src.rows;
    const passes = [
      () => cv.Canny(blurred, edges, 25, 90),
      () => cv.Canny(blurred, edges, 45, 135),
      () => cv.Canny(blurred, edges, 70, 210),
      () => {
        threshold = new cv.Mat();
        cv.adaptiveThreshold(blurred, threshold, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 31, 10);
        cv.Canny(threshold, edges, 25, 100);
      },
      () => {
        threshold = new cv.Mat();
        cv.threshold(blurred, threshold, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
        cv.Canny(threshold, edges, 20, 80);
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
          for (const epsilon of [0.012, 0.018, 0.025, 0.035, 0.05]) {
            const approx = new cv.Mat();
            try {
              cv.approxPolyDP(contour, approx, epsilon * perimeter, true);
              const area = Math.abs(cv.contourArea(approx));
              if (approx.rows === 4 && cv.isContourConvex(approx) && area > imageArea * 0.08 && area < imageArea * 0.99 && (!best || area > best.area)) {
                const points = Array.from({ length: 4 }, (_, j) => ({ x: approx.intAt(j, 0), y: approx.intAt(j, 1) }));
                best = { area, points };
              }
            } finally {
              approx.delete();
            }
          }
          // Fallback: use a rotated rectangle for a page whose edges are partly broken.
          if (!best || best.area < imageArea * 0.18) {
            const area = Math.abs(cv.contourArea(contour));
            if (area > imageArea * 0.12 && area < imageArea * 0.99 && (!best || area > best.area)) {
              const rect = cv.minAreaRect(contour);
              box = cv.boxPoints(rect);
              const values = box.data32F;
              const points = Array.from({ length: 4 }, (_, j) => ({ x: values[j * 2], y: values[j * 2 + 1] }));
              best = { area, points };
              box.delete();
              box = null;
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
      if (best && best.area > imageArea * 0.72) break;
      threshold?.delete();
      threshold = null;
    }
    if (!best) throw new Error("কাগজের চারটি কোণা শনাক্ত করা যায়নি। কাগজের চারপাশ দেখা যায় এমনভাবে সমতল জায়গায় রেখে, ছায়া কমিয়ে আবার ছবি তুলুন।");

    const center = best.points.reduce((acc, point) => ({ x: acc.x + point.x / 4, y: acc.y + point.y / 4 }), { x: 0, y: 0 });
    const clockwise = best.points.slice().sort((a, b) =>
      Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x)
    );
    const start = clockwise.reduce((index, point, i) => {
      const current = clockwise[index];
      return point.x + point.y < current.x + current.y ? i : index;
    }, 0);
    return clockwise.slice(start).concat(clockwise.slice(0, start));
  } finally {
    [gray, blurred, edges, contours, hierarchy, kernel, closed, threshold].forEach(mat => { try { mat?.delete(); } catch {} });
    try { box?.delete?.(); } catch {}
  }
}

export async function scanDocumentImage(file) {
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

    let src, matrix, warped, srcPts, dstPts;
    try {
      src = cv.imread(input);
      const points = findPageCorners(cv, src);
      const [tl, tr, br, bl] = points;
      const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const outWidth = Math.min(3200, Math.round(Math.max(distance(tl, tr), distance(bl, br))));
      const outHeight = Math.min(4200, Math.round(Math.max(distance(tl, bl), distance(tr, br))));
      if (outWidth < 100 || outHeight < 100) throw new Error("কাগজের ছবি খুব ছোট বা অস্পষ্ট। আরও কাছ থেকে পরিষ্কার ছবি তুলুন।");

      srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x,tl.y,tr.x,tr.y,br.x,br.y,bl.x,bl.y]);
      dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [0,0,outWidth-1,0,outWidth-1,outHeight-1,0,outHeight-1]);
      matrix = cv.getPerspectiveTransform(srcPts, dstPts);
      warped = new cv.Mat();
      cv.warpPerspective(src, warped, matrix, new cv.Size(outWidth, outHeight), cv.INTER_CUBIC, cv.BORDER_REPLICATE);
      const output = document.createElement("canvas");
      cv.imshow(output, warped);
      const blob = await new Promise((resolve, reject) =>
        output.toBlob(value => value ? resolve(value) : reject(new Error("স্ক্যান করা ছবি তৈরি করা যায়নি।")), "image/jpeg", 0.96)
      );
      output.width = 0;
      output.height = 0;
      return blob;
    } finally {
      [src, matrix, warped, srcPts, dstPts].forEach(mat => { try { mat?.delete(); } catch {} });
      input.width = 0;
      input.height = 0;
    }
  } finally {
    bitmap?.close?.();
  }
}

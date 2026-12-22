let cvPromise;
async function getCv() {
  if (!cvPromise) {
    cvPromise = import("@techstark/opencv-js").then(async ({ default: module }) => {
      if (module?.Mat) return module;
      if (module && typeof module.then === "function") return await module;
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("OpenCV initialization timed out.")), 30000);
        module.onRuntimeInitialized = () => { clearTimeout(timeout); resolve(); };
        module.onAbort = () => { clearTimeout(timeout); reject(new Error("OpenCV initialization failed.")); };
      });
      return module;
    }).catch(error => { cvPromise = null; throw error; });
  }
  return cvPromise;
}

export async function scanDocumentImage(file) {
  const cv = await getCv();
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const input = document.createElement("canvas");
  input.width = Math.max(1, Math.round(bitmap.width * scale));
  input.height = Math.max(1, Math.round(bitmap.height * scale));
  input.getContext("2d").drawImage(bitmap, 0, 0, input.width, input.height);
  bitmap.close?.();

  let src, gray, blur, edges, contours, hierarchy, kernel, approx, matrix, warped, srcPts, dstPts;
  try {
    src = cv.imread(input); gray = new cv.Mat(); blur = new cv.Mat(); edges = new cv.Mat();
    contours = new cv.MatVector(); hierarchy = new cv.Mat(); kernel = cv.Mat.ones(5, 5, cv.CV_8U);
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
    cv.Canny(blur, edges, 45, 140);
    cv.dilate(edges, edges, kernel);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

    let best = null;
    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      approx = new cv.Mat();
      cv.approxPolyDP(contour, approx, 0.02 * cv.arcLength(contour, true), true);
      const area = Math.abs(cv.contourArea(approx));
      if (approx.rows === 4 && cv.isContourConvex(approx) && area > src.cols * src.rows * 0.12 && (!best || area > best.area)) {
        best = { area, points: Array.from({ length: 4 }, (_, j) => ({ x: approx.intAt(j, 0), y: approx.intAt(j, 1) })) };
      }
      approx.delete(); approx = null; contour.delete();
    }
    if (!best) throw new Error("কাগজের চারটি কোণা শনাক্ত করা যায়নি। কাগজটি সমতল জায়গায় রাখুন এবং চারপাশের প্রান্ত স্পষ্ট রেখে আবার ছবি তুলুন।");

    const points = best.points;
    const sum = p => p.x + p.y, diff = p => p.y - p.x;
    const tl = points.reduce((a,p) => sum(p) < sum(a) ? p : a);
    const br = points.reduce((a,p) => sum(p) > sum(a) ? p : a);
    const tr = points.reduce((a,p) => diff(p) < diff(a) ? p : a);
    const bl = points.reduce((a,p) => diff(p) > diff(a) ? p : a);
    const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
    const width = Math.max(dist(tl,tr), dist(bl,br));
    const height = Math.max(dist(tl,bl), dist(tr,br));
    if (width < 80 || height < 80) throw new Error("কাগজের ছবি খুব ছোট। আরও পরিষ্কার ও কাছ থেকে ছবি তুলুন।");

    srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x,tl.y,tr.x,tr.y,br.x,br.y,bl.x,bl.y]);
    dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [0,0,width-1,0,width-1,height-1,0,height-1]);
    matrix = cv.getPerspectiveTransform(srcPts, dstPts);
    warped = new cv.Mat();
    cv.warpPerspective(src, warped, matrix, new cv.Size(Math.round(width), Math.round(height)), cv.INTER_CUBIC, cv.BORDER_REPLICATE);
    const output = document.createElement("canvas");
    cv.imshow(output, warped);
    return await new Promise((resolve,reject) => output.toBlob(blob => blob ? resolve(blob) : reject(new Error("স্ক্যান তৈরি করা যায়নি।")), "image/jpeg", 0.94));
  } finally {
    [src,gray,blur,edges,contours,hierarchy,kernel,approx,matrix,warped,srcPts,dstPts].forEach(item => { try { item?.delete(); } catch {} });
  }
}

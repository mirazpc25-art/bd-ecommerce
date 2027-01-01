import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Upload, ScanText, FileImage, FileOutput, Download, Copy, X, LoaderCircle, CheckCircle2, Eraser, Scan, WandSparkles, CreditCard } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { scanDocumentImage } from "../utils/documentScanner";
import DocumentScanEditor from "../components/DocumentScanEditor";
import IDCardScanner from "../components/IDCardScanner";
import PdfEditor from "../components/PdfEditor";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { jsPDF } from "jspdf";
import { PDFDocument, degrees } from "pdf-lib";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;


let backgroundAiPromise = null;
async function getBackgroundAI(tr, setStatus, forceCpu = false) {
  if (!backgroundAiPromise) {
    backgroundAiPromise = (async () => {
      const { AutoModel, AutoProcessor, RawImage } = await import("@huggingface/transformers");
      const modelId = "vikasghodke/bg-remover-512";
      let canUseGpu = false;
      try { canUseGpu = !!(typeof navigator !== "undefined" && navigator.gpu && await navigator.gpu.requestAdapter()); } catch {}
      if (canUseGpu && !forceCpu) {
        try {
          setStatus(tr("দ্রুত GPU AI মডেল প্রস্তুত হচ্ছে…", "Preparing fast GPU AI model…"));
          const [model, processor] = await Promise.all([
            AutoModel.from_pretrained(modelId, { device: "webgpu", dtype: "fp16" }),
            AutoProcessor.from_pretrained(modelId)
          ]);
          return { model, processor, RawImage, device: "webgpu" };
        } catch (error) { console.warn("WebGPU unavailable; using quantized WASM.", error); }
      }
      setStatus(tr("হালকা CPU AI মডেল প্রস্তুত হচ্ছে…", "Preparing lightweight CPU AI model…"));
      const [model, processor] = await Promise.all([
        AutoModel.from_pretrained(modelId, { device: "wasm", dtype: "q8" }),
        AutoProcessor.from_pretrained(modelId)
      ]);
      return { model, processor, RawImage, device: "wasm" };
    })().catch(error => { backgroundAiPromise = null; throw error; });
  }
  return backgroundAiPromise;
}

const imageEnhancerPipelines = new Map();

// Run model work with a deadline so a stalled browser runtime never leaves the UI loading forever.
function runWithTimeout(task, timeoutMs, message) {
  let timer;
  const work = Promise.resolve().then(task);
  return Promise.race([
    work,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    })
  ]).finally(() => clearTimeout(timer));
}

async function getEnhanceSession(provider) {
  const cacheKey = "realesr-general-x4v3-" + provider;
  if (!imageEnhancerPipelines.has(cacheKey)) {
    const pending = (async () => {
      const ort = provider === "webgpu"
        ? await import("onnxruntime-web/webgpu")
        : await import("onnxruntime-web");
      if (provider === "wasm") {
        const isolated = typeof crossOriginIsolated !== "undefined" && crossOriginIsolated;
        const cores = typeof navigator !== "undefined" ? (navigator.hardwareConcurrency || 2) : 2;
        // Keep the UI responsive by running WASM inference in ONNX Runtime's proxy worker.
        ort.env.wasm.proxy = true;
        ort.env.wasm.numThreads = isolated ? Math.max(1, Math.min(4, cores)) : 1;
      }
      const modelBase = "https://huggingface.co/vlad-grig/realesr-general-x4v3-onnx/resolve/0e95d93e454cf6b5de9bdf5a1c9e7ec340d38231/onnx/";
      const modelFile = provider === "webgpu" ? "model_fp16.onnx" : "model.onnx";
      const session = await ort.InferenceSession.create(modelBase + modelFile, {
        executionProviders: [provider]
      });
      return { ort, session, provider };
    })().catch(error => {
      imageEnhancerPipelines.delete(cacheKey);
      throw error;
    });
    imageEnhancerPipelines.set(cacheKey, pending);
  }
  return imageEnhancerPipelines.get(cacheKey);
}

const CONFIG = {
  "image-enhance": { title: ["ইমেজ এনহান্স", "Image Enhance"], description: ["একবারে একটি ছবি AI দিয়ে উন্নত করুন।", "Enhance one image at a time with AI."], accept: "image/*", Icon: WandSparkles, mode: "image", multiple: false },
  "background-remove": { title: ["ব্যাকগ্রাউন্ড রিমুভ", "Background Remover"], description: ["একবারে একটি ছবি থেকে ফ্রি AI দিয়ে ব্যাকগ্রাউন্ড সরান।", "Remove the background from one image at a time with free AI."], accept: "image/*", Icon: Eraser, mode: "background", multiple: false },
  "image-scan": { title: ["ডকুমেন্ট স্ক্যানার", "Document Scanner"], description: ["একসঙ্গে সর্বোচ্চ ৩০টি ছবি স্ক্যান করে একটি PDF তৈরি ও ডাউনলোড করুন।", "Scan up to 30 images at once and download them as one PDF."], accept: "image/*", Icon: Scan, mode: "scan", multiple: true },
  "id-card-scanner": { title: ["ID Card Scanner", "ID Card Scanner"], description: ["ID কার্ডের সামনে ও পেছনের পাশ স্ক্যান করে মূল মাপে A4 PDF তৈরি করুন।", "Scan both sides of an ID card and create an A4 PDF at original card size."], accept: "image/*", Icon: CreditCard, mode: "idcard", multiple: false },
  "image-to-text": { title: ["ইমেজ টু টেক্সট", "Image to Text"], description: ["এক বা একাধিক ছবি থেকে বাংলা ও ইংরেজি লেখা বের করুন।", "Extract Bengali and English text from one or more images."], accept: "image/*", Icon: ScanText, mode: "ocr", multiple: true },
  "jpg-to-pdf": { title: ["JPG to PDF", "JPG to PDF"], description: ["এক বা একাধিক ছবি দিয়ে PDF তৈরি করুন।", "Create a PDF from one or more images."], accept: "image/jpeg,image/png,image/webp", Icon: FileOutput, mode: "jpgpdf", multiple: true },
  "pdf-to-jpg": { title: ["PDF to JPG", "PDF to JPG"], description: ["PDF-এর প্রতিটি পৃষ্ঠা আলাদা JPG ছবিতে রূপান্তর করুন।", "Convert every PDF page into a separate JPG image."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "pdfjpg" },
  "png-to-jpg": { title: ["PNG to JPG", "PNG to JPG"], description: ["PNG ছবিকে JPG ফাইলে রূপান্তর করুন।", "Convert PNG images into JPG files."], accept: "image/png", Icon: FileImage, mode: "image", multiple: true },
  "image-compressor": { title: ["ইমেজ কমপ্রেসর", "Image Compressor"], description: ["ছবির গুণমান ঠিক রেখে ফাইল সাইজ কমান।", "Reduce image file size while balancing image quality."], accept: "image/*", Icon: FileImage, mode: "image", multiple: true },
  "image-resizer": { title: ["ইমেজ রিসাইজার", "Image Resizer"], description: ["ছবির প্রস্থ ও উচ্চতা পরিবর্তন করুন।", "Change image width and height."], accept: "image/*", Icon: FileImage, mode: "image", multiple: true },
  "merge-pdf": { title: ["PDF মার্জ", "Merge PDF"], description: ["দুই বা তার বেশি PDF একটি ফাইলে যুক্ত করুন।", "Combine two or more PDF files into one."], accept: "application/pdf,.pdf", Icon: FileOutput, mode: "merge", multiple: true },
  "split-pdf": { title: ["PDF স্প্লিটার", "Split PDF"], description: ["প্রতিটি পৃষ্ঠা আলাদা PDF ফাইল হিসেবে ডাউনলোড করুন।", "Download each page as a separate PDF file."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "split" },
  "jpg-to-png": { title: ["JPG to PNG","JPG to PNG"], description: ["JPG ছবিকে PNG করুন।","Convert JPG to PNG."], accept: "image/jpeg,.jpg,.jpeg", Icon: FileImage, mode: "image", multiple: true },
  "webp-to-png": { title: ["WebP to PNG","WebP to PNG"], description: ["WebP ছবিকে PNG করুন।","Convert WebP to PNG."], accept: "image/webp,.webp", Icon: FileImage, mode: "image", multiple: true },
  "image-rotate": { title: ["ইমেজ রোটেট","Image Rotate"], description: ["ছবি ঘোরান।","Rotate an image."], accept: "image/*", Icon: FileImage, mode: "image", multiple: true },
  "grayscale-image": { title: ["সাদা-কালো ছবি","Grayscale Image"], description: ["ছবিকে সাদা-কালো করুন।","Convert image to grayscale."], accept: "image/*", Icon: FileImage, mode: "image", multiple: true },
  "image-crop": { title: ["ইমেজ ক্রপ","Image Crop"], description: ["ছবির অংশ কেটে নিন।","Crop part of an image."], accept: "image/*", Icon: FileImage, mode: "image" },
  "qr-generator": { title: ["QR কোড জেনারেটর","QR Code Generator"], description: ["লিংক বা লেখা থেকে QR তৈরি করুন।","Create a QR code."], accept: "", Icon: FileOutput, mode: "qr" },
  "pdf-editor": { title: ["অ্যাডভান্সড PDF এডিটর", "Advanced PDF Editor"], description: ["PDF পৃষ্ঠা সাজান, ঘোরান, বাদ দিন ও একাধিক PDF একত্র করুন।", "Reorder, rotate, delete pages and combine multiple PDFs."], accept: "application/pdf,.pdf", Icon: FileOutput, mode: "pdfeditor", multiple: true },
  "pdf-info": { title: ["PDF তথ্য","PDF Info"], description: ["PDF-এর পৃষ্ঠা ও তথ্য দেখুন।","View PDF information."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "pdfinfo" },
  "rotate-pdf": { title: ["PDF রোটেট","Rotate PDF"], description: ["PDF-এর সব পৃষ্ঠা ৯০° ঘোরান।","Rotate all PDF pages."], accept: "application/pdf,.pdf", Icon: FileOutput, mode: "rotatepdf" },
  "pdf-to-text": { title: ["PDF to Text","PDF to Text"], description: ["PDF থেকে লেখা বের করুন।","Extract text from PDF."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "pdftotext" },
  "text-to-pdf": { title: ["Text to PDF","Text to PDF"], description: ["ইংরেজি/ল্যাটিন লেখা দিয়ে PDF তৈরি করুন।","Create PDF from English/Latin text."], accept: "", Icon: FileOutput, mode: "textpdf" },
};


async function createOcrImageVariants(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    // Upscale small handwriting more aggressively, while keeping memory bounded.
    const scale = Math.min(3200 / longest, longest < 1100 ? 2 : longest < 1800 ? 1.5 : 1);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const source = document.createElement("canvas");
    source.width = width; source.height = height;
    const ctx = source.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("OCR image preparation failed.");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const gray = new Uint8Array(width * height);
    const histogram = new Uint32Array(256);
    for (let p = 0, i = 0; p < pixels.length; p += 4, i++) {
      const v = Math.round(pixels[p] * .299 + pixels[p + 1] * .587 + pixels[p + 2] * .114);
      gray[i] = v; histogram[v]++;
    }
    const total = gray.length;
    let low = 0, high = 255, count = 0;
    for (let i = 0; i < 256; i++) { count += histogram[i]; if (count >= total * .02) { low = i; break; } }
    count = 0;
    for (let i = 255; i >= 0; i--) { count += histogram[i]; if (count >= total * .98) { high = i; break; } }
    const range = Math.max(40, high - low);
    const normalized = new Uint8Array(total), hist = new Uint32Array(256);
    const enhanced = document.createElement("canvas");
    enhanced.width = width; enhanced.height = height;
    const ectx = enhanced.getContext("2d");
    const ed = ectx.createImageData(width, height);
    for (let i = 0; i < total; i++) {
      const v = Math.max(0, Math.min(255, Math.round((gray[i] - low) * 255 / range)));
      normalized[i] = v; hist[v]++;
      const p = i * 4; ed.data[p] = ed.data[p + 1] = ed.data[p + 2] = v; ed.data[p + 3] = 255;
    }
    ectx.putImageData(ed, 0, 0);
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sumB = 0, weightB = 0, bestVariance = -1, threshold = 150;
    for (let i = 0; i < 256; i++) {
      weightB += hist[i]; if (!weightB) continue;
      const weightF = total - weightB; if (!weightF) break;
      sumB += i * hist[i];
      const meanB = sumB / weightB, meanF = (sum - sumB) / weightF;
      const variance = weightB * weightF * (meanB - meanF) ** 2;
      if (variance > bestVariance) { bestVariance = variance; threshold = i; }
    }
    const binary = document.createElement("canvas");
    binary.width = width; binary.height = height;
    const bctx = binary.getContext("2d"), bd = bctx.createImageData(width, height);
    for (let i = 0; i < total; i++) {
      const v = normalized[i] > threshold ? 255 : 0, p = i * 4;
      bd.data[p] = bd.data[p + 1] = bd.data[p + 2] = v; bd.data[p + 3] = 255;
    }
    bctx.putImageData(bd, 0, 0);
    source.width = source.height = 0;
    return { enhanced, binary };
  } finally { bitmap.close?.(); }
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const safeName = (name) => name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 60) || "file";

async function prepareEnhanceInput(file, maxSide) {
  const bitmap = await createImageBitmap(file);
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, maxSide / longest);
    if (scale >= 1) return null;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare image for enhancement.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not resize image for faster enhancement.")), "image/jpeg", 0.94));
    canvas.width = 0; canvas.height = 0;
    return URL.createObjectURL(blob);
  } finally { bitmap.close?.(); }
}

function UploadPreview({ file, onRemove, tr }) {
  const [preview, setPreview] = useState("");
  const [previewType, setPreviewType] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name);
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);

    const loadPreview = async () => {
      if (isImage) {
        objectUrl = URL.createObjectURL(file);
        if (!cancelled) { setPreview(objectUrl); setPreviewType("image"); }
        return;
      }
      if (isPdf) {
        setPreviewType("pdf");
        try {
          const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
          const page = await pdf.getPage(1);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(1, 220 / Math.max(base.width, base.height)) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const context = canvas.getContext("2d");
          if (context) {
            await page.render({ canvasContext: context, viewport }).promise;
            const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
            if (!cancelled) setPreview(dataUrl);
          }
          canvas.width = 0; canvas.height = 0;
          await pdf.destroy();
        } catch {
          if (!cancelled) setPreviewType("file");
        }
        return;
      }
      setPreviewType("file");
    };

    loadPreview();
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [file]);

  return <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100 p-2">
      {preview ? <img src={preview} alt={file.name} className="h-full w-full object-contain" /> :
        previewType === "pdf" ? <div className="flex flex-col items-center gap-1 text-rose-600"><FileOutput size={34}/><span className="text-[10px] font-bold">PDF</span></div> :
        previewType === "file" ? <div className="flex flex-col items-center gap-1 text-slate-400"><FileImage size={34}/><span className="text-[10px] font-bold">{tr("ফাইল","File")}</span></div> :
        <LoaderCircle size={22} className="animate-spin text-slate-400"/>}
    </div>
    <div className="flex items-center gap-2 p-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-bold text-slate-700" title={file.name}>{file.name}</p>
        <p className="text-[10px] text-slate-400">{(file.size / 1048576).toFixed(2)} MB</p>
      </div>
      <button type="button" onClick={event=>{event.stopPropagation();onRemove();}} aria-label={tr("ফাইল সরান","Remove file")} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={15}/></button>
    </div>
  </article>;
}



function CropSelection({ box, onChange, tr }) {
 const root=useRef(null), drag=useRef(null);
 useEffect(()=>{
  const move=e=>{const d=drag.current,r=root.current&&root.current.getBoundingClientRect();if(!d||!r)return;const dx=(e.clientX-d.x)/r.width*100,dy=(e.clientY-d.y)/r.height*100,b=d.box,n={...b};
   if(d.mode==='move'){n.x=Math.max(0,Math.min(100-b.width,b.x+dx));n.y=Math.max(0,Math.min(100-b.height,b.y+dy));}
   else {if(d.mode.includes('w')){const q=b.x+b.width;n.x=Math.max(0,Math.min(q-4,b.x+dx));n.width=q-n.x;}if(d.mode.includes('e'))n.width=Math.max(4,Math.min(100-b.x,b.width+dx));if(d.mode.includes('n')){const q=b.y+b.height;n.y=Math.max(0,Math.min(q-4,b.y+dy));n.height=q-n.y;}if(d.mode.includes('s'))n.height=Math.max(4,Math.min(100-b.y,b.height+dy));}
   onChange(n);};
  const stop=()=>{drag.current=null;};window.addEventListener('pointermove',move);window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop);};
 },[onChange]);
 const start=(e,mode)=>{e.preventDefault();e.stopPropagation();drag.current={mode,x:e.clientX,y:e.clientY,box:{...box}};};
 const hs=[['n','top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize'],['s','bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize'],['e','right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize'],['w','left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize'],['nw','left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize'],['ne','right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize'],['sw','left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize'],['se','right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize']];
 return <div ref={root} className='absolute inset-0 z-20' style={{touchAction:'none'}}><div onPointerDown={e=>start(e,'move')} className='absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,.48)]' style={{left:box.x+'%',top:box.y+'%',width:box.width+'%',height:box.height+'%'}}>
  <div className='pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-60'><i className='border-r border-white/70'/><i className='border-r border-white/70'/><i/><i className='border-r border-t border-white/70'/><i className='border-r border-t border-white/70'/><i className='border-t border-white/70'/><i className='border-r border-t border-white/70'/><i className='border-r border-t border-white/70'/><i className='border-t border-white/70'/></div>
  {hs.map(([m,k])=><span key={m} onPointerDown={e=>start(e,m)} className={'absolute z-10 h-3.5 w-3.5 rounded-sm border-2 border-white bg-brand-600 shadow '+k}/>)}
 </div><span className='pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/75 px-3 py-1.5 text-[10px] font-bold text-white'>{tr('বক্স টেনে সরান • হ্যান্ডেল টেনে মাপ বদলান','Drag box to move • Drag handles to resize')}</span></div>;
}
function FullImagePreview({ file, onRemove, onReplace, resultUrl, resultBlob, resultName, resultLabel, comparePosition = 50, onCompareChange, compareBeforeLabel, compareAfterLabel, cropMode = false, cropBox, onCropBoxChange, tr }) {
  const [src, setSrc] = useState("");
  const [imageSize, setImageSize] = useState({ width: 4, height: 3 });
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    setImageSize({ width: 4, height: 3 });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const comparing = Boolean(resultUrl && onCompareChange);
  const stopCompareEvent = event => event.stopPropagation();
  const updateImageSize = event => {
    const image = event.currentTarget;
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      setImageSize({ width: image.naturalWidth, height: image.naturalHeight });
    }
  };

  return <div className="w-full">
    <div
      className="relative isolate mx-auto w-full overflow-hidden rounded-xl bg-slate-950"
      style={{ aspectRatio: `${imageSize.width} / ${imageSize.height}`, width: `min(100%, ${(imageSize.width / imageSize.height) * 76}vh)`, maxHeight: "76vh" }}
    >
    {comparing ? <>
      {/* Render the processed PNG as the base layer. The original is a separate,
          absolutely positioned overlay clipped to the left of the comparison handle. */}
      <img
        key={resultUrl}
        src={resultUrl}
        alt={tr("ব্যাকগ্রাউন্ড রিমুভ করা ছবি","Background-removed image")}
        draggable="false"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-contain"
        onError={(event) => { event.currentTarget.dataset.previewError = "true"; }}
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - comparePosition}% 0 0)` }}
      >
        <img
          key={src}
          src={src}
          alt={tr("মূল ছবি","Original image")}
          onLoad={updateImageSize}
          draggable="false"
          className="absolute inset-0 h-full w-full select-none object-contain"
        />
      </div>

      <div className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${comparePosition}%` }}>
        <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(15,23,42,.25),0_0_12px_rgba(0,0,0,.75)]"/>
        <div className="absolute left-0 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-brand-700 text-white shadow-[0_4px_18px_rgba(0,0,0,.45)]">
          <span className="text-lg font-black leading-none">↔</span>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between p-3">
        <span className="rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-[10px] font-extrabold tracking-wider text-white shadow-lg backdrop-blur-sm">{compareAfterLabel || tr("প্রসেস করা","PROCESSED")}</span>
        <span className="rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-[10px] font-extrabold tracking-wider text-white shadow-lg backdrop-blur-sm">{compareBeforeLabel || tr("মূল ছবি","ORIGINAL")}</span>
      </div>

      <input
        aria-label={tr("স্লাইডার ডানে-বামে টেনে মূল ও ফলাফলের ছবি তুলনা করুন","Drag left or right anywhere on the image to compare original and result")}
        aria-valuetext={`${comparePosition}% ${tr("প্রসেস করা ছবি দেখা যাচ্ছে","processed image revealed")}`}
        type="range" min="0" max="100" step="1" value={comparePosition}
        onChange={event => onCompareChange(Number(event.target.value))}
        onPointerDown={stopCompareEvent} onClick={stopCompareEvent} onKeyDown={stopCompareEvent}
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0 [touch-action:pan-y]"
      />
      <div className="pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-slate-950/70 px-3 py-1.5 text-[10px] font-semibold text-white/90 shadow-lg backdrop-blur-sm">
        {tr("ছবির যেকোনো জায়গায় টেনে তুলনা করুন","Drag anywhere on the image to compare")}
      </div>
    </> : <><img src={resultUrl || src} alt={resultUrl ? resultLabel : tr("আপলোড করা ছবির প্রিভিউ", "Uploaded image preview")} onLoad={updateImageSize} draggable="false" className="absolute inset-0 h-full w-full select-none object-contain"/>{cropMode && !resultUrl && cropBox && <CropSelection box={cropBox} onChange={onCropBoxChange} tr={tr}/>}</>}

    </div>
    <div className="relative z-30 mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-950 px-3 py-2.5 text-left text-white shadow-sm" onClick={stopCompareEvent}>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold">{resultUrl ? resultName : file.name}</p>
        <p className="text-[10px] text-white/70">{resultUrl ? (comparing ? tr("স্লাইডার টেনে Original ও ফলাফল পাশাপাশি তুলনা করুন","Drag the slider to compare the original and result") : resultLabel) : (file.size/1048576).toFixed(2)+" MB"}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        {resultUrl && resultBlob && <button type="button" onClick={()=>saveBlob(resultBlob,resultName)} className="min-h-10 rounded-lg bg-emerald-500 px-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-400">{tr("ডাউনলোড","Download")}</button>}
        <button type="button" onClick={onReplace} className="min-h-10 rounded-lg bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25">{tr("পরিবর্তন", "Change")}</button>
        <button type="button" onClick={onRemove} aria-label={tr("ছবি সরান", "Remove image")} className="grid h-10 w-10 place-items-center rounded-lg bg-white/15 text-white transition hover:bg-rose-500"><X size={16}/></button>
      </div>
    </div>
  </div>;
}
function UnifiedImageStage({ file, item, resultUrl: externalResultUrl, resultName: externalResultName, resultBlob: externalResultBlob, resultLabel, comparePosition, onCompareChange, cropMode, cropBox, onCropBoxChange, onReplace, onRemove, tr }) {
  const [generatedUrl, setGeneratedUrl] = useState("");
  useEffect(() => {
    if (!item?.blob || externalResultUrl) { setGeneratedUrl(""); return; }
    const url = URL.createObjectURL(item.blob);
    setGeneratedUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [item?.blob, externalResultUrl]);
  const resultUrl = externalResultUrl || generatedUrl;
  const resultBlob = externalResultBlob || item?.blob;
  const resultName = externalResultName || item?.name;
  return <FullImagePreview
    file={file}
    resultUrl={resultUrl}
    resultBlob={resultBlob}
    resultName={resultName}
    resultLabel={resultLabel}
    comparePosition={comparePosition}
    onCompareChange={resultUrl ? onCompareChange : undefined}
    compareBeforeLabel={tr("ORIGINAL", "ORIGINAL")}
    compareAfterLabel={resultLabel || tr("PROCESSED", "PROCESSED")}
    cropMode={cropMode}
    cropBox={cropBox}
    onCropBoxChange={onCropBoxChange}
    tr={tr}
    onReplace={onReplace}
    onRemove={onRemove}
  />;
}

function ResultPreview({ item, tr }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const nextUrl = URL.createObjectURL(item.blob);
    setUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [item.blob]);
  if (!url) return <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400"><LoaderCircle size={18} className="mr-2 animate-spin"/>{tr("প্রিভিউ তৈরি হচ্ছে…","Preparing preview…")}</div>;
  return item.kind === "image"
    ? <div className="flex h-56 items-center justify-center overflow-hidden rounded-xl bg-slate-100 p-3"><img src={url} alt={item.name} className="max-h-full max-w-full object-contain"/></div>
    : <iframe title={item.name} src={url} className="h-64 w-full rounded-xl border border-slate-200 bg-slate-50" />;
}

async function hasVisibleForeground(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 128 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return false;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let visible = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 12) visible++;
    canvas.width = 0;
    canvas.height = 0;
    return visible > pixels.length / 4 * 0.002;
  } finally { bitmap.close?.(); }
}

async function prepareBackgroundInput(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ছবি প্রস্তুত করা যায়নি।");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const optimized = await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("ছবি অপটিমাইজ করা যায়নি।")), outputType, 0.92));
    canvas.width = 0; canvas.height = 0;
    return optimized;
  } finally { bitmap.close?.(); }
}


function createAlphaCutoutCanvas(sourceImage, mask) {
  const sourceCanvas = sourceImage.toCanvas();
  const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
  if (!sourceContext || !mask?.data || !mask.width || !mask.height) throw new Error("AI returned an invalid foreground mask.");
  const pixels = sourceContext.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const expected = sourceCanvas.width * sourceCanvas.height;
  if (mask.data.length < expected) throw new Error("AI foreground mask dimensions do not match the source image.");
  // Keep fine edge transitions but suppress very weak background haze.
  for (let i = 0, p = 0; i < expected; i++, p += 4) {
    const alpha = Math.max(0, Math.min(255, mask.data[i]));
    pixels.data[p + 3] = alpha < 22 ? 0 : alpha;
  }
  sourceContext.putImageData(pixels, 0, 0);
  return sourceCanvas;
}

// Run inference on the optimized image, but composite the mask onto the
// original image so exports do not inherit the model-input resolution cap.
async function createFullResolutionCutout(file, mask) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context || !mask?.data || !mask.width || !mask.height || mask.data.length < mask.width * mask.height) {
      throw new Error("AI returned an invalid foreground mask.");
    }
    context.drawImage(bitmap, 0, 0, width, height);
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = mask.width;
    maskCanvas.height = mask.height;
    const maskContext = maskCanvas.getContext("2d");
    if (!maskContext) throw new Error("Could not prepare the foreground mask.");
    const maskPixels = maskContext.createImageData(mask.width, mask.height);
    for (let i = 0, p = 0; i < mask.width * mask.height; i++, p += 4) {
      const alpha = mask.data[i];
      maskPixels.data[p] = maskPixels.data[p + 1] = maskPixels.data[p + 2] = alpha;
      maskPixels.data[p + 3] = 255;
    }
    maskContext.putImageData(maskPixels, 0, 0);
    const scaledMask = document.createElement("canvas");
    scaledMask.width = width;
    scaledMask.height = height;
    const scaledContext = scaledMask.getContext("2d", { willReadFrequently: true });
    if (!scaledContext) throw new Error("Could not resize the foreground mask.");
    scaledContext.imageSmoothingEnabled = true;
    scaledContext.imageSmoothingQuality = "high";
    scaledContext.drawImage(maskCanvas, 0, 0, width, height);
    const alphaPixels = scaledContext.getImageData(0, 0, width, height).data;
    const pixels = context.getImageData(0, 0, width, height);
    for (let i = 0, p = 0; i < width * height; i++, p += 4) {
      const alpha = alphaPixels[p];
      pixels.data[p + 3] = alpha < 22 ? 0 : alpha;
    }
    context.putImageData(pixels, 0, 0);
    maskCanvas.width = maskCanvas.height = scaledMask.width = scaledMask.height = 0;
    return canvas;
  } finally {
    bitmap.close?.();
  }
}

export default function ToolConverter() {
  const { tool: routeTool } = useParams();
  const { t } = useLanguage();
  const [studioAction, setStudioAction] = useState("image-compressor");
  const [studioOps, setStudioOps] = useState({ crop: false, rotate: false, grayscale: false, optimize: true });
  const tool = routeTool === "image-studio" ? "image-compressor" : routeTool;
  const baseConfig = CONFIG[tool];
  const config = routeTool === "image-studio" && baseConfig ? { ...baseConfig, title: ["অল-ইন-ওয়ান ইমেজ টুল", "All-in-One Image Studio"], description: ["এক জায়গায় ছবি কমপ্রেস, রিসাইজ, ক্রপ, রোটেট ও সাদা-কালো করুন।", "Compress, resize, crop, rotate and grayscale images in one place."], accept: "image/*", multiple: false } : baseConfig;
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [resultText, setResultText] = useState("");
  const [downloadResults, setDownloadResults] = useState([]);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [ocrLanguage, setOcrLanguage] = useState("ben+eng");
  const [ocrMode, setOcrMode] = useState("auto");
  const [quality, setQuality] = useState(75);
  const [enhance, setEnhance] = useState(65);
  const [scanMode, setScanMode] = useState("color");
  const [backgroundResults, setBackgroundResults] = useState([]);
  const backgroundUrlsRef = useRef([]);
  const [enhanceResults, setEnhanceResults] = useState([]);
  const enhanceUrlsRef = useRef([]);
  const [width, setWidth] = useState("1200");
  const [height, setHeight] = useState("");
  const [angle, setAngle] = useState("90");
  const [rotateFlip, setRotateFlip] = useState("none");
  const [cropPreset, setCropPreset] = useState("free");
  const [cropBox, setCropBox] = useState({ x: 10, y: 10, width: 80, height: 80 });
  const [resizeMode, setResizeMode] = useState("dimensions");
  const [resizeRatio, setResizeRatio] = useState("original");
  const [resizeTargetMB, setResizeTargetMB] = useState("1");
  const [resizeTargetUnit, setResizeTargetUnit] = useState("MB");
  const [resizeOutput, setResizeOutput] = useState("image/jpeg");
  const [resizePreset, setResizePreset] = useState("custom");
  const [resizeLock, setResizeLock] = useState(true);
  const [compressFormat, setCompressFormat] = useState("image/jpeg");
  const [targetSize, setTargetSize] = useState("500");
  const [cropX, setCropX] = useState("0");
  const [cropY, setCropY] = useState("0");
  const [cropW, setCropW] = useState("500");
  const [cropH, setCropH] = useState("500");
  const [textInput, setTextInput] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [qrType, setQrType] = useState("url");
  const [qrSecondary, setQrSecondary] = useState("");
  const [qrTertiary, setQrTertiary] = useState("");
  const [qrSize, setQrSize] = useState("512");
  const [qrMargin, setQrMargin] = useState("3");
  const [qrCorrection, setQrCorrection] = useState("M");
  const [qrDark, setQrDark] = useState("#111827");
  const [qrLight, setQrLight] = useState("#ffffff");
  const [qrDesign, setQrDesign] = useState("classic");
  const [qrPreset, setQrPreset] = useState("custom");
  const [qrGradient, setQrGradient] = useState(false);
  const [qrLogo, setQrLogo] = useState(null);
  const [qrLogoPreview, setQrLogoPreview] = useState("");
  const [qrLabel, setQrLabel] = useState("Scan me");
  const [comparePosition, setComparePosition] = useState(50);
  const inputRef = useRef(null);
  const tr = (bn, en) => t(bn, en);

  useEffect(() => {
    setFiles([]); setStatus(""); setError(""); setResultText(""); setProgress(0); setBackgroundResults([]); setEnhanceResults([]);
    backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    backgroundUrlsRef.current = [];
   
    enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = [];
    return () => { backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); backgroundUrlsRef.current = []; enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = []; };
  }, [routeTool]);

  const [compressEstimate, setCompressEstimate] = useState(null);
  useEffect(() => {
    if ((routeTool !== "image-studio" && tool !== "image-compressor") || !files?.[0]) { setCompressEstimate(null); return; }
    let cancelled = false;
    const file = files[0];
    (async () => {
      let bitmap;
      try {
        bitmap = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width; canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        if (compressFormat === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.drawImage(bitmap, 0, 0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, compressFormat, quality / 100));
        canvas.width = 0; canvas.height = 0;
        if (!cancelled) setCompressEstimate(blob ? { size: blob.size, width: bitmap.width, height: bitmap.height } : null);
      } catch { if (!cancelled) setCompressEstimate(null); }
      finally { bitmap?.close?.(); }
    })();
    return () => { cancelled = true; };
  }, [routeTool, tool, files, compressFormat, quality]);

  if (!config) return <main className="container-shell py-10"><Link to="/tools" className="text-sm font-bold text-brand-700">{tr("টুলসে ফিরে যান","Back to Tools")}</Link><p className="mt-5">{tr("এই টুলটি পাওয়া যায়নি।","This tool was not found.")}</p></main>;
  if (tool === "pdf-editor") return <PdfEditor />;
  const Icon = config.Icon;
  const mode = config.mode;
  const accent = tool === "image-to-text" ? "indigo" : tool === "background-remove" ? "rose" : tool === "image-enhance" ? "violet" : mode === "pdfinfo" || mode === "pdftotext" || mode === "merge" || mode === "split" || mode === "rotatepdf" || mode === "jpgpdf" || mode === "pdfjpg" ? "sky" : "emerald";
  const accentStyles = { indigo: "from-indigo-50 via-white to-violet-50 border-indigo-100 text-indigo-700", rose: "from-rose-50 via-white to-orange-50 border-rose-100 text-rose-700", violet: "from-violet-50 via-white to-fuchsia-50 border-violet-100 text-violet-700", sky: "from-sky-50 via-white to-cyan-50 border-sky-100 text-sky-700", blue: "from-blue-50 via-white to-indigo-50 border-blue-100 text-blue-700", emerald: "from-emerald-50 via-white to-teal-50 border-emerald-100 text-emerald-700" }[accent];
  if (tool === "image-scan") return <DocumentScanEditor />;
  if (tool === "id-card-scanner") return <IDCardScanner />;

  const onSelect = (event) => {
    const chosen = Array.from(event.target.files || []);
    if (event.target) event.target.value = "";
    if (!chosen.length) return;
    setError(""); setResultText(""); setStatus(""); setProgress(0); setComparePosition(50); setDownloadResults([]);
    setBackgroundResults([]); setEnhanceResults([]);
    enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = [];
    backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); backgroundUrlsRef.current = [];
    
    const max = routeTool === "image-studio" || mode === "background" || tool === "image-enhance" ? 1 : mode === "scan" || mode === "jpgpdf" ? 30 : mode === "merge" ? 20 : 10;
    const accepted = config.accept.split(",").map(value => value.trim().toLowerCase());
    const valid = chosen.filter(file => accepted.some(rule =>
      rule === "*/*" ||
      (rule.endsWith("/*") && file.type.startsWith(rule.slice(0, -1))) ||
      (rule.startsWith(".") && file.name.toLowerCase().endsWith(rule)) ||
      (rule.includes("/") && file.type === rule)
    ));
    if (valid.length !== chosen.length) setError(tr("কিছু ফাইলের ফরম্যাট এই টুলে সমর্থিত নয়—সেগুলো বাদ দেওয়া হয়েছে।","Some files use an unsupported format and were skipped."));
    if (!valid.length) { setFiles([]); return; }
    if (valid.some(file => file.size > 50 * 1024 * 1024)) {
      setError(tr("৫০ MB-এর বেশি বড় ফাইল বাদ দেওয়া হয়েছে।","Files larger than 50 MB were skipped."));
    }
    const withinSize = valid.filter(file => file.size <= 50 * 1024 * 1024);
    const limited = withinSize.slice(0, max);
    if (withinSize.length > max) setError(mode === "background" || tool === "image-enhance" ? tr("একবারে শুধু একটি ছবি নির্বাচন করুন। প্রথম ছবিটি রাখা হয়েছে।", "Choose only one image at a time. The first image was kept.") : tr(`একসঙ্গে সর্বোচ্চ ${max}টি ফাইল নেওয়া হয়েছে।`, `Only the first ${max} files were added.`));
    setFiles(limited);
  };
  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (busy) return;
    onSelect({ target: { files: event.dataTransfer.files, value: "" } });
  };

  const runTool = async () => {
    if (mode === "qr" && !qrInput.trim()) { setError(tr("লিংক বা লেখা লিখুন।","Enter text or a link.")); return; }
    if (mode === "textpdf" && !textInput.trim()) { setError(tr("লেখা লিখুন।","Enter some text.")); return; }
    if (!["qr","textpdf"].includes(mode) && !files.length) { setError(tr("প্রথমে ফাইল নির্বাচন করুন।","Please select a file first.")); return; }
    if (mode === "merge" && files.length < 2) { setError(tr("PDF মার্জ করতে অন্তত ২টি ফাইল নির্বাচন করুন।","Select at least 2 PDF files to merge.")); return; }
    setBusy(true); setError(""); setStatus(""); setProgress(0); setDownloadResults([]);
    try {
      if (mode === "qr") {
        const qr = (await import("qrcode")).default;
        const a = qrInput.trim(), b = qrSecondary.trim(), d = qrTertiary.trim();
        let payload = qrType === "url" && a && !/^https?:\\/\\//i.test(a) ? "https://" + a : a;
        if (qrType === "wifi") {
          if (!a || !b) throw new Error(tr("Wi-Fi নাম (SSID) ও পাসওয়ার্ড দিন।","Enter the Wi-Fi name (SSID) and password."));
          const esc = value => value.replace(/([\\\\;,:"])/g, "\\\\$1");
          payload = `WIFI:T:${d || "WPA"};S:${esc(a)};P:${esc(b)};H:false;;`;
        } else if (qrType === "vcard") {
          if (!a) throw new Error(tr("যোগাযোগের নাম দিন।","Enter the contact name."));
          payload = `BEGIN:VCARD\\nVERSION:3.0\\nFN:${a}\\nTEL:${b}\\nEMAIL:${d}\\nEND:VCARD`;
        } else if (qrType === "email") {
          if (!a) throw new Error(tr("ইমেইল ঠিকানা দিন।","Enter an email address."));
          payload = `mailto:${a}${b ? `?subject=${encodeURIComponent(b)}` : ""}${d ? `${b ? "&" : "?"}body=${encodeURIComponent(d)}` : ""}`;
        } else if (qrType === "phone") payload = `tel:${a}`;
        else if (qrType === "sms") payload = `SMSTO:${a}:${b}`;
        else if (qrType === "whatsapp") payload = `https://wa.me/${a.replace(/[^0-9]/g, "")}${b ? `?text=${encodeURIComponent(b)}` : ""}`;
        else if (qrType === "location") {
          if (!a || !b) throw new Error(tr("Latitude ও longitude দিন।","Enter latitude and longitude."));
          payload = `geo:${a},${b}${d ? `?q=${encodeURIComponent(d)}` : ""}`;
        } else if (qrType === "event") {
          if (!a || !b) throw new Error(tr("ইভেন্টের নাম ও শুরু হওয়ার তারিখ দিন।","Enter an event title and start date."));
          payload = `BEGIN:VEVENT\\nSUMMARY:${a}\\nDTSTART:${b.replace(/[-:]/g, "")}\\nDESCRIPTION:${d}\\nEND:VEVENT`;
        } else if (qrType === "bitcoin") payload = `bitcoin:${a}${b ? `?amount=${b}` : ""}${d ? `${b ? "&" : "?"}message=${encodeURIComponent(d)}` : ""}`;
        if (!payload) throw new Error(tr("QR কোডের তথ্য লিখুন।","Enter the information for your QR code."));
        const matrix = qr.create(payload, { errorCorrectionLevel: qrCorrection });
        const count = matrix.modules.size, cells = matrix.modules.data;
        const px = Number(qrSize), margin = Number(qrMargin), unit = px / (count + margin * 2);
        const finder = (x,y) => (x<7&&y<7)||(x>=count-7&&y<7)||(x<7&&y>=count-7);
        let logoData = "";
        if (qrLogo) logoData = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(qrLogo);});
        const safeLabel = qrLabel.replace(/[&<>"]/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
        const defs = qrGradient ? '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+qrDark+'"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>' : '';
        let modules = '';
        for(let y=0;y<count;y++) for(let x=0;x<count;x++) if(cells[y*count+x]) {
          const xx=(x+margin)*unit, yy=(y+margin)*unit, s=unit;
          if(qrDesign==="dots"&&!finder(x,y)) modules += '<circle cx="'+(xx+s/2)+'" cy="'+(yy+s/2)+'" r="'+(s*.43)+'"/>';
          else if(qrDesign==="diamond"&&!finder(x,y)) modules += '<rect x="'+(xx+s*.16)+'" y="'+(yy+s*.16)+'" width="'+(s*.68)+'" height="'+(s*.68)+'" transform="rotate(45 '+(xx+s/2)+' '+(yy+s/2)+')"/>';
          else if(qrDesign==="rounded"&&!finder(x,y)) modules += '<rect x="'+(xx+s*.06)+'" y="'+(yy+s*.06)+'" width="'+(s*.88)+'" height="'+(s*.88)+'" rx="'+(s*.25)+'"/>';
          else modules += '<rect x="'+xx+'" y="'+yy+'" width="'+s+'" height="'+s+'"/>';
        }
        const logoSize=px*.19, logoX=(px-logoSize)/2, logoY=(px-logoSize)/2;
        const labelHeight=qrLabel ? Math.max(36,unit*2.5) : 0, outHeight=px+labelHeight;
        const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+outHeight+'" viewBox="0 0 '+px+' '+outHeight+'">'+defs+'<rect width="100%" height="100%" fill="'+qrLight+'"/><g fill="'+(qrGradient?'url(#g)':qrDark)+'">'+modules+'</g>'+(logoData?'<rect x="'+(logoX-unit*.25)+'" y="'+(logoY-unit*.25)+'" width="'+(logoSize+unit*.5)+'" height="'+(logoSize+unit*.5)+'" rx="'+unit+'" fill="'+qrLight+'"/><image href="'+logoData+'" x="'+logoX+'" y="'+logoY+'" width="'+logoSize+'" height="'+logoSize+'"/>':'')+(qrLabel?'<text x="'+(px/2)+'" y="'+(px+labelHeight*.68)+'" text-anchor="middle" font-size="'+Math.max(12,px*.032)+'" font-family="Arial" font-weight="700" fill="'+qrDark+'">'+safeLabel+'</text>':'')+'</svg>';
        const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
        const canvas=document.createElement("canvas");canvas.width=px;canvas.height=outHeight;
        const ctx=canvas.getContext("2d");ctx.fillStyle=qrLight;ctx.fillRect(0,0,px,outHeight);
        const gradient=ctx.createLinearGradient(0,0,px,px);gradient.addColorStop(0,qrDark);gradient.addColorStop(1,"#2563eb");ctx.fillStyle=qrGradient?gradient:qrDark;
        for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(cells[y*count+x]){
          const xx=(x+margin)*unit,yy=(y+margin)*unit,s=unit;
          if(qrDesign==="dots"&&!finder(x,y)){ctx.beginPath();ctx.arc(xx+s/2,yy+s/2,s*.43,0,Math.PI*2);ctx.fill();}
          else if(qrDesign==="diamond"&&!finder(x,y)){ctx.save();ctx.translate(xx+s/2,yy+s/2);ctx.rotate(Math.PI/4);ctx.fillRect(-s*.34,-s*.34,s*.68,s*.68);ctx.restore();}
          else if(qrDesign==="rounded"&&!finder(x,y)){ctx.beginPath();ctx.roundRect(xx+s*.06,yy+s*.06,s*.88,s*.88,s*.25);ctx.fill();}
          else ctx.fillRect(xx,yy,s,s);
        }
        if(logoData){const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=logoData;});const box=px*.22;ctx.fillStyle=qrLight;ctx.beginPath();ctx.roundRect((px-box)/2,(px-box)/2,box,box,unit);ctx.fill();ctx.drawImage(img,(px-box*.82)/2,(px-box*.82)/2,box*.82,box*.82);}
        ctx.fillStyle=qrDark;ctx.textAlign="center";ctx.font="bold "+Math.max(12,px*.032)+"px Arial";if(qrLabel)ctx.fillText(qrLabel,px/2,px+labelHeight*.68);
        const pngData=canvas.toDataURL("image/png");
        const pngBlob=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG export failed")),"image/png"));
        const pdf=new jsPDF({unit:"px",format:[px,outHeight]});pdf.addImage(pngData,"PNG",0,0,px,outHeight);
        const pdfBlob=pdf.output("blob");
        canvas.width=0;canvas.height=0;
        setDownloadResults([{ name: "digital-point-qr.png", blob: pngBlob, kind: "image" }, { name: "digital-point-qr.svg", blob: svgBlob, kind: "image" }, { name: "digital-point-qr.pdf", blob: pdfBlob, kind: "pdf" }]);
        setResultText(""); setStatus(tr("QR কোড তৈরি হয়েছে। PNG ও SVG—দুই ফরম্যাটেই ডাউনলোড করতে পারবেন।","QR code created. You can download both PNG and SVG formats.")); setProgress(100);
      } else if (mode === "textpdf") {
        const doc = new jsPDF({unit:"pt",format:"a4"});
        const lines = doc.splitTextToSize(textInput,495); let y=48;
        lines.forEach(line=>{if(y>790){doc.addPage();y=48;}doc.text(line,50,y);y+=16;});
        const blob = doc.output("blob"); setDownloadResults([{ name: "digital-point-text.pdf", blob, kind: "pdf" }]); setStatus(tr("PDF তৈরি হয়েছে। ডিফল্ট ফন্টে বাংলা অক্ষর নাও দেখা যেতে পারে।","PDF created. Bengali glyphs may not render with the default font.")); setProgress(100);
      } else if (mode === "pdfinfo") {
        const pdf=await pdfjsLib.getDocument({data:await files[0].arrayBuffer()}).promise;
        const meta=await pdf.getMetadata();
        setResultText(["File: "+files[0].name,"Size: "+(files[0].size/1048576).toFixed(2)+" MB","Pages: "+pdf.numPages,"PDF version: "+(meta.info?.PDFFormatVersion||"Unknown"),"Title: "+(meta.info?.Title||"Not available"),"Author: "+(meta.info?.Author||"Not available")].join("\n"));
        setStatus(tr("PDF-এর তথ্য পাওয়া গেছে।","PDF information loaded."));setProgress(100);
      } else if (mode === "pdftotext") {
        const pdf=await pdfjsLib.getDocument({data:await files[0].arrayBuffer()}).promise;const pages=[];
        for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();pages.push("--- Page "+n+" --- "+content.items.map(x=>x.str).join(" "));setProgress(Math.round(n/pdf.numPages*100));}
        setResultText(pages.join("\n\n"));setStatus(tr("PDF থেকে লেখা বের করা হয়েছে।","Text extracted from PDF."));
      } else if (mode === "rotatepdf") {
        const pdf=await PDFDocument.load(await files[0].arrayBuffer());
        pdf.getPages().forEach(page=>page.setRotation(degrees((page.getRotation().angle+90)%360)));
        const blob = new Blob([await pdf.save()],{type:"application/pdf"}); setDownloadResults([{ name: safeName(files[0].name)+"-rotated.pdf", blob, kind: "pdf" }]);
        setStatus(tr("PDF-এর পৃষ্ঠা ঘোরানো হয়েছে।","PDF pages rotated."));setProgress(100);
      } else if (mode === "background") {
        setProgress(-1);
        setStatus(tr("আলাদা AI Worker প্রস্তুত হচ্ছে…", "Preparing isolated AI worker…"));
        const worker = new Worker(new URL("../workers/backgroundRemoval.worker.js", import.meta.url), { type: "module" });
        let completed = 0;
        const failed = [];
        const results = [];
        const runWorker = file => new Promise((resolve, reject) => {
          const handleMessage = event => {
            const data = event.data || {};
            if (data.type === "status") {
              setStatus(tr(data.text, data.text));
            } else if (data.type === "result") {
              cleanup();
              resolve(data.data);
            } else if (data.type === "error") {
              cleanup();
              reject(new Error(data.message));
            }
          };
          const handleError = event => {
            cleanup();
            reject(new Error(event.message || "AI worker stopped unexpectedly."));
          };
          const cleanup = () => {
            worker.removeEventListener("message", handleMessage);
            worker.removeEventListener("error", handleError);
          };
          worker.addEventListener("message", handleMessage);
          worker.addEventListener("error", handleError);
          worker.postMessage({ type: "process", file });
        });
        try {
          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            try {
              setStatus(tr(`ছবি ${i + 1}/${files.length}: AI Worker-এ প্রসেসিং চলছে…`, `Image ${i + 1} of ${files.length}: processing in AI worker…`));
              const output = await runWorker(file);
              const blob = new Blob([output], { type: "image/png" });
              if (!(blob instanceof Blob) || !blob.size || !(await hasVisibleForeground(blob))) {
                throw new Error(tr("AI ফলাফল সঠিক নয়। অন্য ছবি দিয়ে চেষ্টা করুন।", "The AI result was invalid. Please try another image."));
              }
              const originalUrl = URL.createObjectURL(file);
              const resultUrl = URL.createObjectURL(blob);
              backgroundUrlsRef.current.push(originalUrl, resultUrl);
              results.push({ name: safeName(file.name) + "-no-background.png", originalUrl, resultUrl, blob });
              completed++;
              setBackgroundResults([...results]);
            } catch (itemError) {
              failed.push({ name: file.name, reason: itemError?.message || String(itemError || "Unknown processing error") });
            }
            setProgress(Math.round(((i + 1) / files.length) * 100));
          }
        } finally {
          worker.terminate();
        }
        if (!completed) {
          const reason = failed[0]?.reason;
          throw new Error(tr(`ব্যাকগ্রাউন্ড রিমুভ করা যায়নি। ${reason ? `কারণ: ${reason}` : "ছবিটি JPG বা PNG ফরম্যাটে দিয়ে আবার চেষ্টা করুন।"}`, `Background removal failed. ${reason ? `Reason: ${reason}` : "Please try a JPG or PNG image."}`));
        }
        setStatus(tr(`${completed}টি ছবির ব্যাকগ্রাউন্ড সরানো সম্পন্ন। নিচে মূল ও পরিবর্তিত ছবি দেখুন।`, `Background removed from ${completed} image(s). Compare the original and result below.`));
        if (failed.length) setError(tr(`${failed.length}টি ছবি করা যায়নি: ${failed.slice(0, 3).map(item=>`${item.name} (${item.reason})`).join("; ")}`, `${failed.length} image(s) could not be processed: ${failed.slice(0, 3).map(item=>`${item.name} (${item.reason})`).join("; ")}`));
      } else if (mode === "ocr") {
        setStatus(tr("OCR ইঞ্জিন প্রস্তুত হচ্ছে…","Preparing OCR engine…"));
        const { createWorker } = await import("tesseract.js");
        let currentIndex = 0;
        const worker = await createWorker(ocrLanguage, 1, {
          logger: m => {
            if (m.status) setStatus(m.status === "recognizing text"
              ? tr(`ছবি ${currentIndex + 1}/${files.length}: লেখা পড়া হচ্ছে…`, `Image ${currentIndex + 1} of ${files.length}: recognizing text…`)
              : m.status);
            if (m.progress != null) setProgress(Math.min(99, Math.round(((currentIndex + m.progress) / files.length) * 100)));
          }
        });
        try {
          const extracted = [];
          const confidenceNotes = [];
          for (currentIndex = 0; currentIndex < files.length; currentIndex++) {
            const file = files[currentIndex];
            setStatus(tr(`ছবি ${currentIndex + 1}/${files.length}: ছবি পরিষ্কার ও বড় করা হচ্ছে…`, `Image ${currentIndex + 1} of ${files.length}: preparing image…`));
            let variants = null;
            try {
              variants = await createOcrImageVariants(file);
              const candidates = [];
              const runPass = async (label, image, pageMode) => {
                setStatus(tr(
                  `ছবি ${currentIndex + 1}/${files.length}: ${label} পদ্ধতিতে পরীক্ষা…`,
                  `Image ${currentIndex + 1} of ${files.length}: trying ${label}…`
                ));
                await worker.setParameters({
                  tessedit_pageseg_mode: String(pageMode),
                  preserve_interword_spaces: "1",
                  user_defined_dpi: "300"
                });
                const result = await worker.recognize(image);
                const text = (result.data.text || "").trim();
                const confidence = Math.max(0, Math.min(100, Number(result.data.confidence) || 0));
                // Prefer readable, non-empty output when confidence scores are close.
                const usefulChars = (text.match(/[\p{L}\p{N}]/gu) || []).length;
                const score = confidence + Math.min(8, usefulChars / 80) - (text ? 0 : 25);
                candidates.push({ text, confidence, score });
              };

              if (ocrMode === "original") {
                await runPass("মূল ছবি", file, 3);
              } else if (ocrMode === "bw") {
                await runPass("সাদা-কালো", variants.binary, 6);
                await runPass("সাদা-কালো বিকল্প", variants.binary, 11);
              } else {
                // Multiple page layouts and image treatments help with both paragraphs and scattered handwriting.
                await runPass("উন্নত ছবি", variants.enhanced, 6);
                await runPass("উন্নত ছবি / আলাদা লাইন", variants.enhanced, 11);
                await runPass("সাদা-কালো", variants.binary, 6);
                const bestSoFar = candidates.reduce((best, item) => !best || item.score > best.score ? item : best, null);
                if (!bestSoFar || bestSoFar.confidence < 45 || bestSoFar.text.length < 8) {
                  await runPass("মূল ছবি", file, 3);
                }
              }
              const best = candidates.reduce((winner, item) => !winner || item.score > winner.score ? item : winner, null);
              const confidence = Math.round(best?.confidence || 0);
              confidenceNotes.push(`${file.name}: ${confidence}%`);
              extracted.push(`--- ${file.name} (confidence: ${confidence}%) ---\n${best?.text || ""}`);
            } finally {
              if (variants) {
                variants.enhanced.width = variants.enhanced.height = 0;
                variants.binary.width = variants.binary.height = 0;
              }
            }
            setProgress(Math.round(((currentIndex + 1) / files.length) * 100));
          }
          setResultText(extracted.join("\n\n"));
          setStatus(tr(
            `${files.length}টি ছবি থেকে লেখা বের করা সম্পন্ন হয়েছে। Confidence: ${confidenceNotes.map(x => x.split(": ").pop()).join(", ")}`,
            `OCR completed for ${files.length} image(s). Confidence: ${confidenceNotes.map(x => x.split(": ").pop()).join(", ")}`
          ));
          setProgress(100);
        } finally {
          await worker.terminate();
        }
      } else if (mode === "jpgpdf") {
        const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4", compress: true });
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
          const img = await new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = dataUrl; });
          if (i) pdf.addPage();
          const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), ratio = Math.min(pw / img.width, ph / img.height);
          pdf.addImage(dataUrl, file.type === "image/png" ? "PNG" : file.type === "image/webp" ? "WEBP" : "JPEG", (pw-img.width*ratio)/2, (ph-img.height*ratio)/2, img.width*ratio, img.height*ratio, undefined, "FAST");
          setProgress(Math.round((i+1)/files.length*100));
        }
        const blob = pdf.output("blob"); setDownloadResults([{ name: "digital-point-images.pdf", blob, kind: "pdf" }]); setStatus(tr("PDF তৈরি হয়েছে। ফলাফল দেখে ডাউনলোড করুন।","PDF created. Review and download it."));
      } else if (mode === "pdfjpg") {
        const pdf = await pdfjsLib.getDocument({ data: await files[0].arrayBuffer() }).promise;
        const pageResults = [];
        for (let n=1; n<=pdf.numPages; n++) {
          const page = await pdf.getPage(n), viewport = page.getViewport({scale:1.8}), canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
          const blob = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",0.92));
          if (!blob) throw new Error("Could not create JPG image.");
          pageResults.push({ name: `page-${String(n).padStart(3,"0")}.jpg`, blob, kind: "image" }); canvas.width=0; canvas.height=0; setProgress(Math.round(n/pdf.numPages*100));
        }
        setDownloadResults(pageResults); setStatus(tr("সব পৃষ্ঠা JPG হিসেবে তৈরি হয়েছে। ফলাফল দেখে ডাউনলোড করুন।","All pages have been converted to JPG. Review and download them."));
      } else if (mode === "scan") {
        const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
        let completed = 0;
        const failed = [];
        for (let i = 0; i < files.length; i++) {
          setStatus(tr(`ছবি ${i + 1}/${files.length}: কাগজের কোণা শনাক্ত ও ক্রপ করা হচ্ছে…`, `Image ${i + 1} of ${files.length}: detecting page edges and cropping…`));
          try {
            const blob = await scanDocumentImage(files[i], scanMode);
            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = () => reject(new Error("স্ক্যান করা ছবি PDF-এ যোগ করা যায়নি।"));
              reader.readAsDataURL(blob);
            });
            const bitmap = await createImageBitmap(blob);
            const landscape = bitmap.width > bitmap.height;
            const pageWidth = landscape ? 297 : 210;
            const pageHeight = landscape ? 210 : 297;
            const margin = 8;
            const ratio = Math.min((pageWidth - margin * 2) / bitmap.width, (pageHeight - margin * 2) / bitmap.height);
            const drawWidth = bitmap.width * ratio;
            const drawHeight = bitmap.height * ratio;
            bitmap.close?.();
            if (completed > 0) pdf.addPage("a4", landscape ? "landscape" : "portrait");
            else if (landscape) {
              pdf.deletePage(1);
              pdf.addPage("a4", "landscape");
            }
            pdf.addImage(dataUrl, "JPEG", (pageWidth - drawWidth) / 2, (pageHeight - drawHeight) / 2, drawWidth, drawHeight, undefined, "FAST");
            completed++;
          } catch (scanError) {
            failed.push(files[i].name);
          }
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        if (!completed) throw new Error(tr("কোনো ছবিই স্ক্যান করা যায়নি। কাগজের চারপাশ স্পষ্ট আছে এমন ছবি দিন।","No images could be scanned. Use photos with clearly visible page edges."));
        const scannedBlob = pdf.output("blob"); setDownloadResults([{ name: "digital-point-scanned-documents.pdf", blob: scannedBlob, kind: "pdf" }]);
        setStatus(tr(`${completed}টি ছবি স্ক্যান করে ${completed} পৃষ্ঠার PDF তৈরি হয়েছে। ফলাফল দেখে ডাউনলোড করুন।`, `${completed} images scanned into a ${completed}-page PDF. Review and download it.`));
        if (failed.length) setError(tr(`${failed.length}টি ছবি স্ক্যান করা যায়নি: ${failed.slice(0, 3).map(item => item.name + " — " + item.message).join("; ")}`, `${failed.length} image(s) could not be scanned: ${failed.slice(0, 3).map(item => item.name + " — " + item.message).join("; ")}`));
      } else if (tool === "image-enhance") {
        const file = files[0];
        const originalUrl = URL.createObjectURL(file); enhanceUrlsRef.current.push(originalUrl);
        let bitmap;
        let inputCanvas;
        try {
          bitmap = await createImageBitmap(file);
          const makeInput = (maxSide) => {
            const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
            const width = Math.max(1, Math.round(bitmap.width * scale));
            const height = Math.max(1, Math.round(bitmap.height * scale));
            inputCanvas = document.createElement("canvas");
            inputCanvas.width = width; inputCanvas.height = height;
            const ctx = inputCanvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) throw new Error("Could not prepare image for AI enhancement.");
            ctx.drawImage(bitmap, 0, 0, width, height);
            const pixels = ctx.getImageData(0, 0, width, height).data;
            const plane = width * height;
            const data = new Float32Array(3 * plane);
            for (let i = 0; i < plane; i++) {
              const p = i * 4;
              data[i] = pixels[p] / 255;
              data[plane + i] = pixels[p + 1] / 255;
              data[plane * 2 + i] = pixels[p + 2] / 255;
            }
            return { width, height, data };
          };
          let runtime;
          let prepared;
          let outputs;
          setProgress(10);
          setStatus(tr("হালকা CPU মডেল প্রস্তুত হচ্ছে…","Preparing the lightweight CPU model…"));
          try {
            runtime = await runWithTimeout(
              () => getEnhanceSession("wasm"),
              90000,
              tr("AI মডেল লোড হতে বেশি সময় লাগছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।","The AI model took too long to load. Check your internet connection and try again.")
            );
            prepared = makeInput(384);
            setProgress(30);
            setStatus(tr("CPU Worker দিয়ে ছবির ডিটেইল উন্নত হচ্ছে…","Enhancing image details in the CPU worker…"));
            const tensor = new runtime.ort.Tensor("float32", prepared.data, [1, 3, prepared.height, prepared.width]);
            outputs = await runWithTimeout(
              () => runtime.session.run({ input: tensor }),
              120000,
              tr("এই ডিভাইসে AI প্রসেসিং ২ মিনিটেও শেষ হয়নি। ছোট ছবি দিয়ে আবার চেষ্টা করুন।","AI processing did not finish within 2 minutes on this device. Please try a smaller image.")
            );
          } catch (enhanceError) {
            imageEnhancerPipelines.delete("realesr-general-x4v3-wasm");
            try { await runtime?.session?.release?.(); } catch {}
            throw enhanceError;
          }
          const output = outputs.output || outputs[Object.keys(outputs)[0]];
          if (!output?.data || !output.dims?.[2] || !output.dims?.[3]) {
            throw new Error(tr("AI মডেল সঠিক ফলাফল দেয়নি। আবার চেষ্টা করুন।","The AI model returned an invalid result. Please try again."));
          }
          const outputHeight = output.dims[2], outputWidth = output.dims[3];
          const fullCanvas = document.createElement("canvas");
          fullCanvas.width = outputWidth; fullCanvas.height = outputHeight;
          const fullContext = fullCanvas.getContext("2d");
          if (!fullContext) throw new Error("Could not create the enhanced image.");
          const rgba = new Uint8ClampedArray(outputWidth * outputHeight * 4);
          const outputPlane = outputWidth * outputHeight;
          let outputMin = Infinity, outputMax = -Infinity, outputSum = 0;
          for (let i = 0; i < outputPlane * 3; i++) {
            const value = output.data[i];
            if (!Number.isFinite(value)) throw new Error(tr("AI মডেল অকার্যকর পিক্সেল তৈরি করেছে। আবার চেষ্টা করুন।","The AI model produced invalid pixel values. Please try again."));
            outputMin = Math.min(outputMin, value);
            outputMax = Math.max(outputMax, value);
            outputSum += value;
          }
          // This ONNX model returns RGB float32 pixels in [0, 1].
          // Do not shift/halve negative edge values: clamp them directly as specified by the model.
          for (let i = 0; i < outputPlane; i++) {
            rgba[i * 4] = Math.round(Math.max(0, Math.min(1, output.data[i])) * 255);
            rgba[i * 4 + 1] = Math.round(Math.max(0, Math.min(1, output.data[outputPlane + i])) * 255);
            rgba[i * 4 + 2] = Math.round(Math.max(0, Math.min(1, output.data[outputPlane * 2 + i])) * 255);
            rgba[i * 4 + 3] = 255;
          }
          const normalizedMean = outputSum / (outputPlane * 3);
          if (outputMax - outputMin < 0.002 || normalizedMean < 0.012) {
            throw new Error(tr("AI মডেল কালো/ফাঁকা ফলাফল দিয়েছে, তাই ভুল ছবি ডেলিভারি বন্ধ করা হয়েছে। অন্য ছবি দিয়ে আবার চেষ্টা করুন।","The AI model returned a black or empty result, so the invalid image was blocked. Please retry with another image."));
          }
          fullContext.putImageData(new ImageData(rgba, outputWidth, outputHeight), 0, 0);
          setProgress(78);
          setStatus(tr("উন্নত ছবির ২× সংস্করণ তৈরি হচ্ছে…","Creating the enhanced 2× image…"));
          const canvas = document.createElement("canvas");
          canvas.width = prepared.width * 2; canvas.height = prepared.height * 2;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Could not create the final image.");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(fullCanvas, 0, 0, canvas.width, canvas.height);
          fullCanvas.width = 0; fullCanvas.height = 0;
          const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("AI image could not be exported.")), "image/png"));
          canvas.width = 0; canvas.height = 0;
          const resultUrl = URL.createObjectURL(blob); enhanceUrlsRef.current.push(resultUrl);
          setProgress(96);
          setEnhanceResults([{ name: safeName(file.name) + "-enhanced.png", originalUrl, resultUrl, blob, width: prepared.width * 2, height: prepared.height * 2 }]);
          setProgress(100);
          setStatus(tr("Real-ESRGAN এনহান্স সম্পন্ন — GPU-তে ৭৬৮px অথবা CPU-তে ৩৮৪px ইনপুটে ২× ফলাফল তৈরি হয়েছে।","Real-ESRGAN enhancement complete — 2× output created from a 768px GPU or 384px CPU input."));
        } finally {
          bitmap?.close?.();
          if (inputCanvas) { inputCanvas.width = 0; inputCanvas.height = 0; }
        }
      } else if (routeTool === "image-studio") {
        const file = files[0];
        const img = await new Promise((resolve, reject) => { const el = new Image(); el.onload = () => resolve(el); el.onerror = reject; el.src = URL.createObjectURL(file); });
        try {
          let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
          if (studioOps.crop) {
            const ratios = { square: 1, "4:3": 4/3, "3:2": 3/2, "16:9": 16/9, "9:16": 9/16, "3:4": 3/4, "4:5": 4/5, "2:3": 2/3, "5:4": 5/4 };
            const ratio = ratios[cropPreset];
            if (ratio) {
              if (sw / sh > ratio) { const nw = Math.round(sh * ratio); sx = Math.floor((sw - nw) / 2); sw = nw; }
              else { const nh = Math.round(sw / ratio); sy = Math.floor((sh - nh) / 2); sh = nh; }
            } else {
              sx = Math.max(0, Math.min(sw - 1, Math.round(sw * cropBox.x / 100)));
              sy = Math.max(0, Math.min(sh - 1, Math.round(sh * cropBox.y / 100)));
              sw = Math.max(1, Math.min(sw - sx, Math.round(img.naturalWidth * cropBox.width / 100)));
              sh = Math.max(1, Math.min(sh - sy, Math.round(img.naturalHeight * cropBox.height / 100)));
            }
          }
          const rotation = studioOps.rotate ? Number(angle) : 0;
          if (studioOps.optimize && resizeMode === "ratio" && resizeRatio !== "original") {
            const ratios = { "1:1": 1, "4:3": 4/3, "3:2": 3/2, "16:9": 16/9, "9:16": 9/16, "3:4": 3/4 };
            const wanted = ratios[resizeRatio];
            const sourceWanted = rotation === 90 || rotation === 270 ? 1 / wanted : wanted;
            if (sw / sh > sourceWanted) {
              const nextW = Math.max(1, Math.round(sh * sourceWanted));
              sx += Math.floor((sw - nextW) / 2); sw = nextW;
            } else {
              const nextH = Math.max(1, Math.round(sw / sourceWanted));
              sy += Math.floor((sh - nextH) / 2); sh = nextH;
            }
          }
          let outW = sw, outH = sh;
          if (rotation === 90 || rotation === 270) [outW, outH] = [outH, outW];
          if (studioOps.optimize) {
            if (resizeMode === "ratio" && resizeRatio !== "original") {
              const scale = Math.min(1, (Number(width) || 1200) / Math.max(outW, outH));
              outW = Math.max(1, Math.round(outW * scale)); outH = Math.max(1, Math.round(outH * scale));
            } else {
              const presets = { small: 640, medium: 1280, large: 1920, hd: 2560 };
              const targetW = resizePreset === "custom" ? Math.max(1, Number(width) || outW) : presets[resizePreset];
              const targetH = resizePreset === "custom" && Number(height) > 0 ? Number(height) : 0;
              const scale = resizeLock ? Math.min(targetW / outW, targetH > 0 ? targetH / outH : Infinity) : 1;
              outW = resizeLock ? Math.max(1, Math.round(outW * scale)) : targetW;
              outH = resizeLock ? Math.max(1, Math.round(outH * scale)) : (targetH || outH);
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = outW; canvas.height = outH;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Could not create image canvas.");
          const outputMime = studioOps.optimize ? compressFormat : "image/png";
          if (outputMime === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, outW, outH); }
          const preRotateW = rotation === 90 || rotation === 270 ? outH : outW;
          const preRotateH = rotation === 90 || rotation === 270 ? outW : outH;
          if (rotation) {
            ctx.translate(outW / 2, outH / 2);
            ctx.rotate(rotation * Math.PI / 180);
            ctx.scale(rotateFlip === "horizontal" ? -1 : 1, rotateFlip === "vertical" ? -1 : 1);
            if (studioOps.grayscale) ctx.filter = "grayscale(1)";
            ctx.drawImage(img, sx, sy, sw, sh, -preRotateW / 2, -preRotateH / 2, preRotateW, preRotateH);
          } else {
            if (studioOps.grayscale) ctx.filter = "grayscale(1)";
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          }
          let blob = await new Promise(resolve => canvas.toBlob(resolve, outputMime, quality / 100));
          if (!blob || (blob.type && blob.type !== outputMime)) throw new Error("This output format is not supported by your browser. Choose JPG, PNG or WebP.");
          if (studioOps.optimize && Number(resizeTargetMB) > 0) {
            const limit = Number(resizeTargetMB) * (resizeTargetUnit === "KB" ? 1024 : 1024 * 1024);
            let q = quality, attempts = 0;
            while (blob.size > limit && attempts < 16 && q > 20 && outputMime !== "image/png") {
              q = Math.max(20, q - 5); attempts++;
              blob = await new Promise(resolve => canvas.toBlob(resolve, outputMime, q / 100));
            }
            while (blob && blob.size > limit && attempts < 24 && canvas.width > 320 && canvas.height > 320) {
              attempts++;
              const scale = Math.max(0.55, Math.min(0.9, Math.sqrt(limit / blob.size) * 0.92));
              const smaller = document.createElement("canvas");
              smaller.width = Math.max(1, Math.floor(canvas.width * scale));
              smaller.height = Math.max(1, Math.floor(canvas.height * scale));
              const smallCtx = smaller.getContext("2d");
              if (!smallCtx) break;
              smallCtx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
              canvas.width = smaller.width; canvas.height = smaller.height;
              const resizedCtx = canvas.getContext("2d");
              if (!resizedCtx) break;
              resizedCtx.drawImage(smaller, 0, 0); smaller.width = 0; smaller.height = 0;
              blob = await new Promise(resolve => canvas.toBlob(resolve, outputMime, q / 100));
            }
          }
          if (!blob) throw new Error("Could not process image.");
          const ext = outputMime === "image/jpeg" ? "jpg" : outputMime === "image/webp" ? "webp" : outputMime === "image/avif" ? "avif" : "png";
          const resultName = safeName(file.name) + "-studio." + ext;
          setDownloadResults([{ name: resultName, blob, kind: "image" }]);
          canvas.width = 0; canvas.height = 0;
          setProgress(100);
          setStatus(tr("সব নির্বাচিত পরিবর্তন একই ছবিতে প্রয়োগ হয়েছে। ফলাফল ডাউনলোড করুন।", "All selected edits have been applied to the same image. Download the result."));
        } finally { URL.revokeObjectURL(img.src); }
      } else if (mode === "image") {
        for (let i=0; i<files.length; i++) {
          const file=files[i], img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=reject;el.src=URL.createObjectURL(file);});
          let w=img.naturalWidth, h=img.naturalHeight;
          const rotation=tool==="image-rotate"?Number(angle):0;
          let sx=0,sy=0,sw=w,sh=h;
          if(tool==="image-crop"){
            const ratios={square:1,"4:3":4/3,"3:2":3/2,"16:9":16/9,"9:16":9/16,"3:4":3/4};
            const ratio=ratios[cropPreset];
            if(ratio){if(w/h>ratio){sw=Math.round(h*ratio);sx=Math.floor((w-sw)/2);}else{sh=Math.round(w/ratio);sy=Math.floor((h-sh)/2);}}
            else {sx=Math.max(0,Math.min(w-1,Math.round(w*cropBox.x/100)));sy=Math.max(0,Math.min(h-1,Math.round(h*cropBox.y/100)));sw=Math.max(1,Math.min(w-sx,Math.round(w*cropBox.width/100)));sh=Math.max(1,Math.min(h-sy,Math.round(h*cropBox.height/100)));}
            w=sw;h=sh;
          }
          if(rotation===90||rotation===270)[w,h]=[h,w];
          if (tool==="image-resizer") {
            if (resizeMode==="ratio" && resizeRatio!=="original") {
              const ratios={"1:1":1,"4:3":4/3,"3:2":3/2,"16:9":16/9,"9:16":9/16,"3:4":3/4};
              const wanted=ratios[resizeRatio];
              if (w/h>wanted) { sw=Math.round(h*wanted); sx=Math.floor((w-sw)/2); }
              else { sh=Math.round(w/wanted); sy=Math.floor((h-sh)/2); }
              w=sw; h=sh;
            }
            const presets={"small":640,"medium":1280,"large":1920,"hd":2560};
            if (resizeMode==="dimensions") {
              const targetW=resizePreset==="custom"?Math.max(1,Number(width)||w):presets[resizePreset];
              const targetH=resizePreset==="custom"&&Number(height)>0?Number(height):0;
              const ratio=resizeLock?Math.min(targetW/w,targetH>0?targetH/h:Infinity):1;
              w=resizeLock?Math.max(1,Math.round(w*ratio)):targetW;
              h=resizeLock?Math.max(1,Math.round(h*ratio)):(targetH||h);
            } else if (resizeMode==="ratio") {
              const maxSide=Math.max(1,Number(width)||1200);
              const scale=Math.min(1,maxSide/Math.max(w,h)); w=Math.max(1,Math.round(w*scale)); h=Math.max(1,Math.round(h*scale));
            }
          }
          const canvas=document.createElement("canvas"); canvas.width=w; canvas.height=h;
          const ctx=canvas.getContext("2d");
          if((["png-to-jpg","image-compressor"].includes(tool)&&compressFormat!=="image/png")||(tool==="image-resizer"&&resizeMode==="file-size"&&resizeOutput!=="image/png")){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);}
          if(tool==="image-rotate"){
            ctx.translate(w/2,h/2);ctx.rotate(rotation*Math.PI/180);
            ctx.scale(rotateFlip==="horizontal"?-1:1,rotateFlip==="vertical"?-1:1);
            ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);
          }
          else if(tool==="image-crop"||(tool==="image-resizer"&&resizeMode==="ratio"&&resizeRatio!=="original"))ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h);
          else{if(tool==="grayscale-image")ctx.filter="grayscale(1)";if(tool==="image-enhance"){const a=enhance/100;ctx.filter="brightness("+(0.92+a*0.25)+") contrast("+(0.95+a*0.65)+") saturate("+(0.85+a*0.6)+")";}ctx.drawImage(img,0,0,w,h);}
          URL.revokeObjectURL(img.src);
          const png=["jpg-to-png","webp-to-png"].includes(tool), mime=tool==="image-compressor"?compressFormat:tool==="image-resizer"&&resizeMode==="file-size"?resizeOutput:png?"image/png":"image/jpeg";
          let blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,tool==="image-compressor"?quality/100:tool==="image-resizer"&&resizeMode==="file-size"?0.9:0.92));
          if(!blob) throw new Error("This image format is not supported by your browser.");
          if((tool==="image-compressor"&&Number(targetSize)>0)||(tool==="image-resizer"&&resizeMode==="file-size"&&Number(resizeTargetMB)>0)){
            const limit=tool==="image-compressor"?Number(targetSize)*1024:Number(resizeTargetMB)*(resizeTargetUnit==="KB"?1024:1024*1024);
            let q=tool==="image-compressor"?quality:90;
            let attempts=0;
            while(blob&&blob.size>limit&&attempts<18){
              attempts++;
              if(mime!=="image/png"&&q>20){q=Math.max(20,q-5);}
              else {
                const scale=Math.max(0.55,Math.min(0.9,Math.sqrt(limit/blob.size)*0.92));
                const nextW=Math.max(1,Math.floor(canvas.width*scale));
                const nextH=Math.max(1,Math.floor(canvas.height*scale));
                if(nextW===canvas.width&&nextH===canvas.height) break;
                const smaller=document.createElement("canvas"); smaller.width=nextW; smaller.height=nextH;
                const smallerContext=smaller.getContext("2d");
                if(!smallerContext) break;
                if(mime==="image/jpeg"){smallerContext.fillStyle="#fff";smallerContext.fillRect(0,0,nextW,nextH);}
                smallerContext.drawImage(canvas,0,0,nextW,nextH);
                canvas.width=nextW; canvas.height=nextH;
                const resizedContext=canvas.getContext("2d");
                if(!resizedContext) { smaller.width=0; smaller.height=0; break; }
                resizedContext.drawImage(smaller,0,0); smaller.width=0; smaller.height=0;
              }
              blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,q/100));
            }
          }
          if(!blob) throw new Error("Could not process image.");
          const suffix={"png-to-jpg":"converted","jpg-to-png":"converted","webp-to-png":"converted","image-resizer":"resized","image-compressor":"compressed","image-rotate":"rotated","grayscale-image":"grayscale","image-crop":"cropped","image-enhance":"enhanced","image-scan":"scanned"}[tool]||"processed";
          const outputFormat=tool==="image-compressor"?compressFormat:tool==="image-resizer"&&resizeMode==="file-size"?resizeOutput:null;
          const extension=outputFormat?(outputFormat==="image/png"?"png":outputFormat==="image/webp"?"webp":"jpg"):png?"png":"jpg";
          const resultName = safeName(file.name)+"-"+suffix+"."+extension;
          if (tool !== "image-enhance") setDownloadResults(current => [...current, { name: resultName, blob, kind: "image" }]);
          canvas.width=0; canvas.height=0; setProgress(Math.round((i+1)/files.length*100));
        }
        setStatus(tr("ছবি প্রক্রিয়া সম্পন্ন হয়েছে। ফলাফল দেখে ডাউনলোড করুন।","Image processing completed. Review and download the results."));
      } else if (mode === "merge") {
        const merged=await PDFDocument.create();
        for(let i=0;i<files.length;i++){
          const src=await PDFDocument.load(await files[i].arrayBuffer());
          const pages=await merged.copyPages(src,src.getPageIndices()); pages.forEach(p=>merged.addPage(p));
          setProgress(Math.round((i+1)/files.length*100));
        }
        const blob = new Blob([await merged.save()],{type:"application/pdf"}); setDownloadResults([{ name: "merged-document.pdf", blob, kind: "pdf" }]);
        setStatus(tr("PDF ফাইলগুলো একত্র করা হয়েছে। ফলাফল দেখে ডাউনলোড করুন।","PDF files have been merged. Review and download the result."));
      } else if (mode === "split") {
        const src=await PDFDocument.load(await files[0].arrayBuffer());
        const pageResults = [];
        for(let i=0;i<src.getPageCount();i++){
          const part=await PDFDocument.create(), [page]=await part.copyPages(src,[i]); part.addPage(page);
          const blob = new Blob([await part.save()],{type:"application/pdf"}); pageResults.push({ name: `${safeName(files[0].name)}-page-${i+1}.pdf`, blob, kind: "pdf" });
          setProgress(Math.round((i+1)/src.getPageCount()*100));
        }
        setDownloadResults(pageResults); setStatus(tr("প্রতিটি পৃষ্ঠা আলাদা PDF হিসেবে তৈরি হয়েছে। ফলাফল দেখে ডাউনলোড করুন।","Each page has been split into a PDF. Review and download the results."));
      }
    } catch(e) { setError(e?.message || tr("ফাইল প্রক্রিয়া করা যায়নি। আবার চেষ্টা করুন।","Could not process the file. Please try again.")); }
    finally { setBusy(false); }
  };

  const copyText = async () => { try { await navigator.clipboard.writeText(resultText); setStatus(tr("লেখা কপি হয়েছে।","Text copied.")); } catch { setError(tr("কপি করা যায়নি। লেখাটি নির্বাচন করে কপি করুন।","Could not copy. Please select and copy the text.")); } };

  return <main className={`container-shell ${mode==="ocr"?"max-w-5xl":"max-w-4xl"} py-5 sm:py-8`}>
    <Link to="/tools" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-brand-300 hover:text-brand-700"><ArrowLeft size={16}/>{tr("সব টুলস","All tools")}</Link>
    <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className={`flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r p-4 sm:p-6 ${accentStyles}`}><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-black/5 ${accentStyles.split(" ").at(-1)}`}><Icon size={24}/></span><div><h1 className="text-xl font-black text-slate-900 sm:text-2xl">{tr(...config.title)}</h1><p className="mt-1 text-sm text-slate-600">{tr(...config.description)}</p></div></div>
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6"><ol className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-slate-500 sm:text-xs"><li className="rounded-xl bg-white px-2 py-2 shadow-sm"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-slate-700">1</span>{tr("ফাইল যোগ করুন","Add files")}</li><li className="rounded-xl bg-white px-2 py-2 shadow-sm"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-slate-700">2</span>{tr("সেটিং ঠিক করুন","Set options")}</li><li className="rounded-xl bg-white px-2 py-2 shadow-sm"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-slate-700">3</span>{tr("ফলাফল ডাউনলোড","Download result")}</li></ol></div>
      <div className="p-4 sm:p-6">
        {!["qr","textpdf"].includes(mode) && <input ref={inputRef} type="file" accept={config.accept} multiple={!!config.multiple && tool !== "image-enhance" && routeTool!=="image-studio"} onChange={onSelect} className="hidden"/>}
        {!["qr","textpdf"].includes(mode) && <div role="button" tabIndex={0} onClick={()=>{if(!busy&&files.length===0)inputRef.current?.click();}} onKeyDown={e=>{if((e.key==="Enter"||e.key===" ")&&!busy&&files.length===0){e.preventDefault();inputRef.current?.click();}}} onDragEnter={e=>{e.preventDefault();if(!busy)setIsDragging(true);}} onDragOver={e=>{e.preventDefault();if(!busy)setIsDragging(true);}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setIsDragging(false);}} onDrop={handleDrop} aria-label={tr("ফাইল আপলোড করুন বা এখানে টেনে আনুন","Upload files or drag them here")} className={`group relative flex ${files.length > 0 && files.every(file => file.type.startsWith("image/")) ? "min-h-0 p-0" : "min-h-44 px-4 py-7"} w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed text-center outline-none transition focus-visible:ring-4 focus-visible:ring-brand-100 ${isDragging?"scale-[1.01] border-emerald-500 bg-emerald-50 shadow-inner":mode==="ocr"?"border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-violet-50/50 hover:border-indigo-400":"border-brand-200 bg-brand-50/40 hover:border-brand-400"} ${busy?"cursor-wait opacity-60":""}`}>{files.length > 0 && files.every(file => file.type.startsWith("image/")) ? <div className={`grid w-full gap-3 p-2 ${files.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {files.map((file,index) => {
            const matchedResult = downloadResults.find(item => item.kind === "image" && item.name.startsWith(safeName(file.name) + "-"));
            const isSingleAiImage = files.length === 1;
            return <UnifiedImageStage
              key={file.name+file.size+file.lastModified+index}
              file={file}
              item={matchedResult || null}
              resultUrl={isSingleAiImage && mode==="background" ? backgroundResults[0]?.resultUrl : isSingleAiImage && tool==="image-enhance" ? enhanceResults[0]?.resultUrl : undefined}
              resultBlob={isSingleAiImage && mode==="background" ? backgroundResults[0]?.blob : isSingleAiImage && tool==="image-enhance" ? enhanceResults[0]?.blob : undefined}
              resultName={isSingleAiImage && mode==="background" ? backgroundResults[0]?.name : isSingleAiImage && tool==="image-enhance" ? enhanceResults[0]?.name : undefined}
              resultLabel={tr("প্রসেস সম্পন্ন","Processing complete")}
              comparePosition={comparePosition}
              onCompareChange={setComparePosition}
              cropMode={(tool==="image-crop" || (routeTool==="image-studio" && studioOps.crop)) && cropPreset==="free"}
              cropBox={cropBox}
              onCropBoxChange={setCropBox}
              onReplace={()=>inputRef.current?.click()}
              onRemove={()=>{setFiles(cur=>cur.filter((_,n)=>n!==index));setDownloadResults(cur=>cur.filter(item=>!item.name.startsWith(safeName(file.name)+"-")));if(index===0){setBackgroundResults([]);setEnhanceResults([]);}}}
              tr={tr}
            />;
          })}
        </div> : <><span className={`grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-sm ${mode==="ocr"?"text-indigo-700":"text-brand-700"}`}><Upload size={25}/></span><span className="mt-3 text-sm font-extrabold text-slate-800">{isDragging?tr("এখানে ছেড়ে দিন","Drop files here"):mode==="ocr"?tr("ছবি আপলোড করুন","Upload image files"):tr("ফাইল নির্বাচন করুন","Choose files")}</span><span className="mt-1 text-xs text-slate-500">{mode==="ocr"?tr("JPG, PNG, WEBP · সর্বোচ্চ ১০টি ছবি · টেনে এনে ছাড়ুন","JPG, PNG, WEBP · Up to 10 images · Drag and drop"):mode==="scan"?tr("সর্বোচ্চ ৩০টি ছবি · টেনে এনে ছাড়ুন · সব স্ক্যান একটি PDF হবে","Up to 30 images · Drag and drop · Combined into one PDF"):config.multiple?tr("একাধিক ফাইল নির্বাচন বা এখানে টেনে আনুন।","Select multiple files or drag them here."):tr("একটি ফাইল নির্বাচন করুন বা এখানে টেনে আনুন।","Choose one file or drag it here.")}</span><span className="mt-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">{tr("ফাইল আপনার ডিভাইসেই প্রসেস হবে","Files are processed on your device")}</span>{files.length>0 && <div className="mt-4 w-full border-t border-dashed border-slate-200 pt-4 text-left" onClick={event=>event.stopPropagation()}><div className="mb-2 flex items-center justify-between"><span className="text-xs font-extrabold text-slate-700">{tr("নির্বাচিত ফাইল","Selected files")}</span><span className="text-[10px] font-semibold text-slate-400">{files.length} {tr("টি ফাইল","files")}</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{files.map((f,i)=><UploadPreview key={f.name+f.size+f.lastModified+i} file={f} tr={tr} onRemove={()=>setFiles(cur=>cur.filter((_,n)=>n!==i))}/>)}</div></div>}</>}</div>}
        {downloadResults.length>0 && !(files.length>0 && files.every(file=>file.type.startsWith("image/")) && downloadResults.every(item=>item.kind==="image")) && <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3 sm:p-4" aria-live="polite">
          <div className="mb-3 flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600"/><h2 className="text-sm font-black text-slate-800">{tr("প্রসেস সম্পন্ন — ফলাফল প্রিভিউ","Processing complete — result preview")}</h2></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {downloadResults.map((item,index)=><article key={item.name+index} className="overflow-hidden rounded-xl border border-slate-200 bg-white p-3"><p className="mb-2 truncate text-xs font-bold text-slate-700">{item.name}</p><ResultPreview item={item} tr={tr}/><button type="button" onClick={()=>saveBlob(item.blob,item.name)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-3 py-2 text-xs font-extrabold text-white"><Download size={15}/>{tr("ডাউনলোড","Download")}</button></article>)}
          </div>
        </section>}
{["ocr","pdfinfo","pdftotext"].includes(mode)&&resultText&&<section className={`mt-6 overflow-hidden rounded-2xl border ${mode==="ocr"?"border-indigo-200 bg-white shadow-sm":"border-slate-200"}`} aria-live="polite">
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 ${mode==="ocr"?"border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50":"border-slate-100 bg-slate-50"}`}>
            <div><h2 className="text-sm font-black text-slate-900">{tr("OCR থেকে পাওয়া লেখা","Extracted text")}</h2><p className="mt-0.5 text-[11px] text-slate-500">{tr("প্রয়োজনে নিচের লেখায় সরাসরি সংশোধন করুন।","Edit and correct the extracted text below if needed.")}</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={copyText} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><Copy size={14}/>{tr("কপি করুন","Copy text")}</button><button type="button" onClick={()=>saveBlob(new Blob([resultText],{type:"text/plain;charset=utf-8"}),"extracted-text.txt")} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white"><Download size={14}/>{tr("TXT ডাউনলোড","Download TXT")}</button></div>
          </div>
          <div className="p-3 sm:p-4">
            {mode==="ocr"&&<div className="mb-3 flex flex-wrap gap-2 text-[11px]"><span className="rounded-full bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">{ocrLanguage==="ben+eng"?tr("বাংলা + ইংরেজি","Bengali + English"):ocrLanguage==="ben"?tr("বাংলা","Bengali"):"English"}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">{resultText.length.toLocaleString()} {tr("অক্ষর","characters")}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">{resultText.trim()?resultText.trim().split(/\s+/).length:0} {tr("শব্দ","words")}</span></div>}
            <textarea value={resultText} onChange={e=>setResultText(e.target.value)} rows={mode==="ocr"?16:10} spellCheck={false} className={`w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-7 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 ${mode==="ocr"?"min-h-72 font-medium":""}`} placeholder={tr("এখানে শনাক্ত করা লেখা দেখা যাবে…","Recognized text will appear here…")}/>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-slate-500">{tr("OCR-এ ভুল থাকতে পারে—নাম, নম্বর ও বানান যাচাই করে নিন।","OCR may make mistakes—verify names, numbers and spelling.")}</p><button type="button" onClick={()=>setResultText("")} className="text-xs font-bold text-slate-500 hover:text-rose-600">{tr("লেখা মুছুন","Clear text")}</button></div>
          </div>
        </section>}
                {mode==="qr" && <section className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
          <div>
            <label className="block text-xs font-extrabold text-slate-700">{tr("QR কোডের ধরন","QR code type")}</label>
            <select value={qrType} onChange={e=>{setQrType(e.target.value);setQrInput("");setQrSecondary("");setQrTertiary("");}} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <option value="url">Website / URL</option><option value="text">{tr("সাধারণ লেখা","Plain text")}</option><option value="wifi">Wi-Fi Access</option><option value="vcard">Contact / vCard</option><option value="email">Email</option><option value="phone">Phone Call</option><option value="sms">SMS</option><option value="whatsapp">WhatsApp Chat</option><option value="location">Location / GPS</option><option value="event">Calendar Event</option><option value="bitcoin">Bitcoin Payment</option>
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700">{qrType==="wifi"?tr("Wi-Fi নাম (SSID)","Wi-Fi name (SSID)"):qrType==="vcard"?tr("ব্যক্তি/প্রতিষ্ঠানের নাম","Contact / business name"):qrType==="email"?tr("ইমেইল ঠিকানা","Email address"):qrType==="phone"?tr("ফোন নম্বর","Phone number"):qrType==="sms"?tr("প্রাপকের ফোন নম্বর","Recipient phone"):qrType==="whatsapp"?tr("WhatsApp নম্বর (দেশের কোডসহ)","WhatsApp number (with country code)"):qrType==="location"?tr("Latitude","Latitude"):qrType==="event"?tr("ইভেন্টের নাম","Event title"):qrType==="bitcoin"?tr("Bitcoin wallet address","Bitcoin wallet address"):qrType==="text"?tr("আপনার লেখা","Your text"):tr("ওয়েবসাইটের লিংক","Website URL")}
              <input value={qrInput} onChange={e=>setQrInput(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" placeholder={qrType==="url"?"https://example.com":qrType==="location"?"23.8103":""}/>
            </label>
            {qrType!=="url" && qrType!=="text" && <label className="block text-xs font-bold text-slate-700">{qrType==="wifi"?tr("পাসওয়ার্ড","Password"):qrType==="vcard"?tr("ফোন নম্বর","Phone number"):qrType==="email"?tr("ইমেইলের বিষয়","Email subject"):qrType==="sms"||qrType==="whatsapp"?tr("বার্তা","Message"):qrType==="location"?tr("Longitude","Longitude"):qrType==="event"?tr("শুরুর তারিখ/সময় (YYYYMMDDTHHmmss)","Start date/time (YYYYMMDDTHHmmss)"):tr("পরিমাণ (BTC)","Amount (BTC)")}
              <input value={qrSecondary} onChange={e=>setQrSecondary(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" placeholder={qrType==="location"?"90.4125":""}/>
            </label>}
            {(qrType==="wifi"||qrType==="vcard"||qrType==="email"||qrType==="location"||qrType==="event"||qrType==="bitcoin") && <label className="block text-xs font-bold text-slate-700 sm:col-span-2">{qrType==="wifi"?tr("নিরাপত্তা","Security"):qrType==="vcard"?tr("ইমেইল","Email"):qrType==="email"?tr("ইমেইলের বার্তা","Email body"):qrType==="location"?tr("স্থানের নাম (ঐচ্ছিক)","Place name (optional)"):qrType==="event"?tr("বিবরণ","Description"):tr("পেমেন্ট বার্তা","Payment message")}
              <input value={qrTertiary} onChange={e=>setQrTertiary(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" placeholder={qrType==="wifi"?"WPA / WEP / nopass":""}/>
            </label>}
          </div>
          {qrType==="wifi" && <p className="text-[11px] text-slate-500">{tr("খোলা নেটওয়ার্কের জন্য পাসওয়ার্ড ফাঁকা রেখে Security-তে nopass লিখুন।","For an open network, leave password blank and set Security to nopass.")}</p>}
          <div className="rounded-xl border border-indigo-100 bg-white p-3">
            <p className="mb-2 text-xs font-extrabold text-slate-800">{tr("ডিজাইন বেছে নিন","Choose a design")}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["classic",tr("ক্লাসিক","Classic")],["rounded",tr("রাউন্ডেড","Rounded")],["dots",tr("ডট","Dots")],["diamond",tr("ডায়মন্ড","Diamond")]].map(([v,label])=><button key={v} type="button" onClick={()=>setQrDesign(v)} disabled={busy} aria-pressed={qrDesign===v} className={"flex min-h-12 items-center gap-2 rounded-lg border p-2 text-xs font-bold "+(qrDesign===v?"border-indigo-600 bg-indigo-50 text-indigo-700":"border-slate-200 bg-white text-slate-600")}><span className="grid h-7 w-7 place-items-center rounded bg-slate-100 text-base">{v==="classic"?"▦":v==="rounded"?"▧":v==="dots"?"⠿":"◇"}</span>{label}</button>)}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={qrGradient} onChange={e=>setQrGradient(e.target.checked)} disabled={busy} className="h-4 w-4"/>{tr("Gradient কালার","Gradient colors")}</label>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={qrLabel!==""} onChange={e=>setQrLabel(e.target.checked?"Scan me":"")} disabled={busy} className="h-4 w-4"/>{tr("নিচে টেক্সট যুক্ত করুন","Add text label")}</label>
            </div>
            {qrLabel!=="" && <input value={qrLabel} onChange={e=>setQrLabel(e.target.value)} disabled={busy} maxLength={32} className="mt-2 min-h-9 w-full rounded-lg border px-3 text-xs" placeholder={tr("যেমন: Scan me","e.g. Scan me")}/>}
            <label className="mt-3 block text-xs font-bold">{tr("নিজের লোগো যুক্ত করুন (ঐচ্ছিক)","Add your logo (optional)")}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0]||null;setQrLogo(file);setQrLogoPreview(file?URL.createObjectURL(file):"");}} className="mt-1.5 block w-full text-xs"/></label>
            {qrLogoPreview && <div className="mt-2 flex items-center gap-2"><img src={qrLogoPreview} alt="Logo preview" className="h-10 w-10 rounded border bg-white object-contain p-1"/><button type="button" onClick={()=>{URL.revokeObjectURL(qrLogoPreview);setQrLogo(null);setQrLogoPreview("");}} className="text-xs font-bold text-rose-600">{tr("লোগো সরান","Remove logo")}</button></div>}
            <p className="mt-2 text-[10px] leading-4 text-amber-700">{tr("লোগো দিলে Error Correction H রাখুন এবং QR কোড স্ক্যান করে পরীক্ষা করুন।","When adding a logo, use Error Correction H and test-scan the QR code.")}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="mb-2 text-xs font-extrabold text-slate-800">{tr("দ্রুত সেটিংস","Quick presets")}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["web",tr("ওয়েব / স্ক্রিন","Web / screen")],["print",tr("প্রিন্ট","Print")],["sticker",tr("স্টিকার","Sticker")],["custom",tr("কাস্টম","Custom")]].map(([v,label])=><button key={v} type="button" disabled={busy} aria-pressed={qrPreset===v} onClick={()=>{setQrPreset(v);if(v==="web"){setQrSize("512");setQrCorrection("M");setQrMargin("3");setQrDark("#111827");setQrLight("#ffffff");}else if(v==="print"){setQrSize("1600");setQrCorrection("H");setQrMargin("4");setQrDark("#000000");setQrLight("#ffffff");}else if(v==="sticker"){setQrSize("800");setQrCorrection("H");setQrMargin("4");setQrDark("#111827");setQrLight("#ffffff");}}} className={"min-h-9 rounded-lg border px-2 text-[11px] font-bold "+(qrPreset===v?"border-indigo-600 bg-indigo-50 text-indigo-700":"border-slate-200 bg-white text-slate-600")}>{label}</button>)}
            </div>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">{tr("প্রিন্ট বা স্টিকারের জন্য বড় সাইজ, High correction এবং পর্যাপ্ত সাদা মার্জিন ব্যবহার করুন। কাস্টম বেছে নিলে বর্তমান সেটিংস অপরিবর্তিত থাকবে।","For print or stickers, use a larger size, High correction and enough quiet-zone margin. Custom keeps your current settings unchanged.")}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className="block text-xs font-bold text-slate-700">{tr("QR সাইজ","QR size")}<select value={qrSize} onChange={e=>setQrSize(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="256">256 px</option><option value="512">512 px</option><option value="800">800 px</option><option value="1024">1024 px</option><option value="1600">1600 px</option></select></label>
            <label className="block text-xs font-bold text-slate-700">{tr("Error correction","Error correction")}<select value={qrCorrection} onChange={e=>setQrCorrection(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="L">Low (7%)</option><option value="M">Medium (15%)</option><option value="Q">Quartile (25%)</option><option value="H">High (30%)</option></select></label>
            <label className="block text-xs font-bold text-slate-700">{tr("মার্জিন","Quiet zone")}<select value={qrMargin} onChange={e=>setQrMargin(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="6">6</option></select></label>
            <label className="block text-xs font-bold text-slate-700">{tr("রঙের থিম","Color theme")}<div className="mt-1 flex h-9 items-center gap-2 rounded-lg border bg-white px-2"><input aria-label="QR foreground color" type="color" value={qrDark} onChange={e=>setQrDark(e.target.value)} disabled={busy} className="h-7 w-8"/><input aria-label="QR background color" type="color" value={qrLight} onChange={e=>setQrLight(e.target.value)} disabled={busy} className="h-7 w-8"/></div></label>
          </div>
          <p className="text-[11px] leading-5 text-slate-500">{tr("Website, লেখা, Wi-Fi, Contact, Email, Phone, SMS, WhatsApp, Location, Calendar Event ও Bitcoin Payment QR তৈরি হবে। প্রিন্টের জন্য SVG বা বড় PNG বেছে নিন। স্ক্যান সহজ রাখতে গাঢ় ও হালকা রঙের contrast রাখুন।","Create QR codes for websites, text, Wi-Fi, contacts, email, phone, SMS, WhatsApp, locations, calendar events and Bitcoin payments. Use SVG or a large PNG for print. Keep strong contrast for reliable scanning.")}</p>
        </section>}
        {mode==="textpdf" && <label className="mt-4 block text-xs font-bold text-slate-700">{tr("ইংরেজি/ল্যাটিন লেখা","English/Latin text")}<textarea rows={8} value={textInput} onChange={e=>setTextInput(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"/></label>}
        {tool==="image-rotate" && routeTool!=="image-studio" && <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
          <label className="block text-xs font-bold">{tr("ঘোরানোর কোণ","Rotation angle")}<select value={angle} onChange={e=>setAngle(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="90">90° {tr("ডানে","Clockwise")}</option><option value="180">180°</option><option value="270">270° {tr("বামে","Counter-clockwise")}</option></select></label>
          <label className="block text-xs font-bold">{tr("ফ্লিপ","Flip")}<select value={rotateFlip} onChange={e=>setRotateFlip(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="none">{tr("ফ্লিপ নয়","No flip")}</option><option value="horizontal">{tr("আড়াআড়ি — বাম/ডান","Horizontal — left/right")}</option><option value="vertical">{tr("লম্বালম্বি — উপর/নিচ","Vertical — top/bottom")}</option></select></label>
        </div>}
        {tool==="image-crop" && routeTool!=="image-studio" && <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <label className="block text-xs font-bold">{tr("ক্রপ অনুপাত","Crop aspect ratio")}<select value={cropPreset} onChange={e=>setCropPreset(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="free">{tr("ফ্রি / কাস্টম","Free / custom")}</option><option value="square">1:1 — Square</option><option value="4:3">4:3</option><option value="3:2">3:2</option><option value="16:9">16:9</option><option value="9:16">9:16 — {tr("স্টোরি","Story")}</option><option value="3:4">3:4 — {tr("পোর্ট্রেট","Portrait")}</option><option value="4:5">4:5 — {tr("পোর্ট্রেট পোস্ট","Portrait post")}</option><option value="2:3">2:3 — {tr("পোর্ট্রেট","Portrait")}</option><option value="5:4">5:4 — {tr("ল্যান্ডস্কেপ","Landscape")}</option></select></label>
          {cropPreset==="free" && <button type="button" disabled={busy} onClick={()=>setCropBox({x:0,y:0,width:100,height:100})} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700">{tr("ক্রপ বক্স রিসেট","Reset crop box")}</button>}
          <p className="text-[11px] text-slate-500">{tr("ছবির ওপর বক্স টেনে জায়গা বদলান, চার পাশের ৮টি হ্যান্ডেল দিয়ে মাপ ঠিক করুন। রিসেট চাপলে পুরো ছবি নির্বাচন হবে; অনুপাত বাছলে মাঝখান থেকে নির্দিষ্ট মাপে কাটবে।","Drag the crop box to move it and use its 8 handles to resize. Reset selects the full image; an aspect preset crops from the center.")}</p>
        </div>}
        
        {tool==="image-compressor" && routeTool!=="image-studio" && <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
          <label className="block text-xs font-bold">{tr("আউটপুট ফরম্যাট","Output format")}<select value={compressFormat} onChange={e=>setCompressFormat(e.target.value)} disabled={busy} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"><option value="image/jpeg">JPG / JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option><option value="image/avif">AVIF (browser support)</option></select></label>
          <label className="block text-xs font-bold">{tr("লক্ষ্য ফাইল সাইজ","Target file size")}<div className="mt-1 flex gap-2"><input type="number" min="1" value={targetSize} onChange={e=>setTargetSize(e.target.value)} disabled={busy||compressFormat==="image/png"} className="min-h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3"/><span className="flex items-center rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-500">KB</span></div></label>
          <label className="block text-xs font-bold sm:col-span-2">{tr("ছবির গুণমান","Image quality")}: {quality}%<input type="range" min="20" max="100" value={quality} onChange={e=>setQuality(Number(e.target.value))} disabled={busy||compressFormat==="image/png"} className="mt-2 w-full"/></label>
          {files[0] && <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] sm:col-span-2"><div><p className="text-slate-500">{tr("মূল ফাইল","Original")}</p><p className="mt-1 font-extrabold">{(files[0].size/1024).toFixed(1)} KB</p></div><div><p className="text-slate-500">{tr("আনুমানিক আউটপুট","Estimated")}</p><p className="mt-1 font-extrabold text-emerald-700">{compressEstimate?(compressEstimate.size/1024).toFixed(1)+" KB":"—"}</p></div><div><p className="text-slate-500">{tr("সাশ্রয়","Saved")}</p><p className="mt-1 font-extrabold">{compressEstimate?((1-compressEstimate.size/files[0].size)*100).toFixed(1)+"%":"—"}</p></div></div>}
        </div>}
        {tool==="image-resizer" && routeTool!=="image-studio" && <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold">{tr("রিসাইজ পদ্ধতি","Resize mode")}<select value={resizeMode} onChange={e=>setResizeMode(e.target.value)} disabled={busy} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"><option value="dimensions">{tr("প্রস্থ/উচ্চতা","Dimensions")}</option><option value="ratio">{tr("অনুপাত","Aspect ratio")}</option><option value="file-size">{tr("ফাইল সাইজ","File size")}</option></select></label>
          <label className="block text-xs font-bold">{tr("দ্রুত সাইজ","Quick size")}<select value={resizePreset} onChange={e=>setResizePreset(e.target.value)} disabled={busy||resizeMode!=="dimensions"} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"><option value="custom">{tr("কাস্টম","Custom")}</option><option value="small">640px</option><option value="medium">1280px</option><option value="large">1920px</option><option value="hd">2560px</option></select></label></div>
          {resizeMode==="dimensions" && <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold">{tr("প্রস্থ (px)","Width (px)")}<input type="number" min="1" value={width} onChange={e=>setWidth(e.target.value)} disabled={busy||resizePreset!=="custom"} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"/></label><label className="block text-xs font-bold">{tr("উচ্চতা (px)","Height (px)")}<input type="number" min="1" value={height} onChange={e=>setHeight(e.target.value)} disabled={busy||resizePreset!=="custom"||resizeLock} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"/></label></div>}
          {resizeMode==="ratio" && <label className="block text-xs font-bold">{tr("রেশিও","Aspect ratio")}<select value={resizeRatio} onChange={e=>setResizeRatio(e.target.value)} disabled={busy} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"><option value="original">{tr("মূল অনুপাত","Original")}</option><option value="1:1">1:1</option><option value="4:3">4:3</option><option value="3:2">3:2</option><option value="16:9">16:9</option><option value="9:16">9:16</option><option value="3:4">3:4</option></select></label>}
          {resizeMode==="file-size" && <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold">{tr("লক্ষ্য ফাইল সাইজ","Target file size")}<input type="number" min="1" value={resizeTargetMB} onChange={e=>setResizeTargetMB(e.target.value)} disabled={busy} className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3"/></label><label className="block text-xs font-bold">{tr("একক ও ফরম্যাট","Unit & format")}<div className="mt-1 flex gap-1"><select value={resizeTargetUnit} onChange={e=>setResizeTargetUnit(e.target.value)} disabled={busy} className="min-h-10 rounded-lg border border-slate-200 bg-white px-2"><option value="KB">KB</option><option value="MB">MB</option></select><select value={resizeOutput} onChange={e=>setResizeOutput(e.target.value)} disabled={busy} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></div></label></div>}
          {resizeMode!=="file-size" && <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={resizeLock} onChange={e=>setResizeLock(e.target.checked)} disabled={busy} className="h-4 w-4"/>{tr("অনুপাত ঠিক রাখুন","Keep proportions")}</label>}
        </div>}
        {mode==="ocr" && <div className="mt-4 grid gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-slate-700">{tr("লেখার ভাষা","Text language")}
            <select value={ocrLanguage} onChange={e=>setOcrLanguage(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ben+eng">{tr("বাংলা ও ইংরেজি","Bengali + English")}</option><option value="ben">{tr("শুধু বাংলা","Bengali only")}</option><option value="eng">{tr("শুধু ইংরেজি","English only")}</option></select>
          </label>
          <label className="block text-xs font-bold text-slate-700">{tr("OCR পদ্ধতি","OCR mode")}
            <select value={ocrMode} onChange={e=>setOcrMode(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="auto">{tr("স্মার্ট অটো — উন্নত + প্রয়োজনে B&W","Smart Auto — enhance + B&W retry")}</option><option value="bw">{tr("সাদা-কালো ডকুমেন্ট","Black & white document")}</option><option value="original">{tr("মূল ছবি","Original image")}</option></select>
          </label>
          <p className="text-[11px] leading-5 text-slate-600 sm:col-span-2">{tr("স্মার্ট অটো ছবির রেজোলিউশন ও কনট্রাস্ট ঠিক করে; ফলের confidence কম হলে B&W পদ্ধতিতে আবার পড়ে এবং ভালো ফলটি রাখে। ঝাপসা বা খুব ছোট লেখা শতভাগ নির্ভুল হওয়ার নিশ্চয়তা নেই।","Smart Auto adjusts resolution and contrast; if confidence is low it retries in B&W and keeps the higher-confidence result. Blurry or tiny text cannot be guaranteed perfectly accurate.")}</p>
        </div>}
        {tool==="background-remove" && <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-3"><p className="text-xs font-extrabold text-slate-800">{tr("দ্রুত AI প্রসেসিং: GPU + FP16 / CPU + Quantized","Fast AI processing: GPU + FP16 / CPU + Quantized")}</p><p className="mt-2 text-[11px] leading-5 text-slate-600">{tr("ফ্রি BiRefNet-Lite মডেল আপনার ব্রাউজারেই চলে—কোনো পেইড API বা সার্ভার খরচ নেই। দ্রুত AI বিশ্লেষণের জন্য ছবির ছোট কপি ব্যবহার হয়, কিন্তু ফলাফল মূল ছবির রেজোলিউশনে (সর্বোচ্চ ৪০৯৬px) তৈরি হয়। মডেল একই সেশনে একবার লোড হয়ে দুই টুলে পুনরায় ব্যবহার হয়।","Free BiRefNet-Lite runs in your browser with no paid API or server cost. A smaller copy is used for fast inference, while the result is composited at the original image resolution (up to 4096px). The model is loaded once per session and reused by both tools.")}</p></div>}
        {tool==="image-enhance" && <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
          <p className="text-xs font-extrabold text-slate-800">AI Photo Restore — Real-ESRGAN General v3</p>
          <p className="mt-2 text-[11px] leading-5 text-slate-600">{tr("Real-ESRGAN General v3 দিয়ে ৪× AI restoration করে ২× ছবি তৈরি হয়। GPU-তে ৭৬৮px পর্যন্ত ইনপুট ব্যবহার হয়; GPU ব্যর্থ হলে কম রিসোর্স CPU মোডে ৩৮৪px ইনপুটে চলে। মডেল ও session একই পেজ সেশনে ক্যাশ থাকে, তাই পরের ছবি দ্রুত চলে।","Real-ESRGAN General v3 performs 4× AI restoration and creates a 2× image. GPU input is capped at 768px; if GPU fails, a lower-resource CPU pass uses 384px input. Model and sessions are cached for the page session, so later images run faster.")}</p>
        </div>}
        {tool==="image-scan" && <div className="mt-3 space-y-2 rounded-xl bg-cyan-50 p-3"><p className="text-xs leading-5 text-cyan-900">{tr("উন্নত পেজ শনাক্তকরণ, আলো-ছায়া সামঞ্জস্য, পার্সপেক্টিভ সংশোধন ও উচ্চ রেজোলিউশনে স্ক্যান হবে। একসঙ্গে সর্বোচ্চ ৩০টি ছবি একটি PDF-এ যুক্ত হবে।","Enhanced page detection, illumination normalization, perspective correction and high-resolution output. Up to 30 images are combined into one PDF.")}</p><label className="block text-xs font-bold text-slate-700">{tr("স্ক্যানের ধরন","Scan output")}<select value={scanMode} onChange={e=>setScanMode(e.target.value)} disabled={busy} className="mt-1.5 min-h-10 w-full rounded-lg border border-cyan-200 bg-white px-3 text-sm sm:max-w-xs"><option value="color">{tr("রঙিন — মূল রঙ বজায় রাখুন","Color — preserve original colors")}</option><option value="gray">{tr("গ্রেস্কেল — পরিষ্কার ডকুমেন্ট","Grayscale — clean document")}</option><option value="bw">{tr("সাদা-কালো — লেখার জন্য","Black & white — text focused")}</option></select></label></div>}
        {routeTool==="image-studio" && <div className="mb-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {[["crop",tr("✂ ক্রপ","✂ Crop")],["rotate",tr("↻ রোটেট","↻ Rotate")],["grayscale",tr("◐ সাদা-কালো","◐ Grayscale")],["optimize",tr("⇲ সাইজ + কমপ্রেস","⇲ Resize + Compress")]].map(([key,label])=><button key={key} type="button" aria-pressed={!!studioOps[key]} disabled={busy} onClick={()=>setStudioOps(current=>({...current,[key]:!current[key]}))} className={`flex min-h-9 items-center justify-center rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${studioOps[key]?"border-emerald-600 bg-emerald-600 text-white shadow-sm":"border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"} disabled:cursor-not-allowed disabled:opacity-50`}>{label}</button>)}
          </div>
        </div>}
        {routeTool==="image-studio" && studioOps.rotate && <div className="mb-2 grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 sm:grid-cols-2">
          <label className="block text-xs font-bold">{tr("ঘোরানোর কোণ","Rotation angle")}<select value={angle} onChange={e=>setAngle(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="90">90° {tr("ডানে","Clockwise")}</option><option value="180">180°</option><option value="270">270° {tr("বামে","Counter-clockwise")}</option></select></label>
          <label className="block text-xs font-bold">{tr("ফ্লিপ","Flip")}<select value={rotateFlip} onChange={e=>setRotateFlip(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="none">{tr("ফ্লিপ নয়","No flip")}</option><option value="horizontal">{tr("আড়াআড়ি — বাম/ডান","Horizontal — left/right")}</option><option value="vertical">{tr("লম্বালম্বি — উপর/নিচ","Vertical — top/bottom")}</option></select></label>
        </div>}
        {routeTool==="image-studio" && studioOps.crop && <div className="mb-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
          <label className="block text-xs font-bold">{tr("ক্রপ অনুপাত","Crop aspect ratio")}<select value={cropPreset} onChange={e=>setCropPreset(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="free">{tr("ফ্রি / কাস্টম","Free / custom")}</option><option value="square">1:1 — Square</option><option value="4:3">4:3</option><option value="3:2">3:2</option><option value="16:9">16:9</option><option value="9:16">9:16</option><option value="3:4">3:4</option><option value="4:5">4:5</option><option value="2:3">2:3</option><option value="5:4">5:4</option></select></label>
          {cropPreset==="free" && <button type="button" disabled={busy} onClick={()=>setCropBox({x:0,y:0,width:100,height:100})} className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700">{tr("পুরো ছবি নির্বাচন","Select full image")}</button>}
          <p className="text-[11px] text-slate-500">{tr("ছবির ওপর ক্রপ বক্স টেনে জায়গা ও মাপ ঠিক করুন।","Drag the crop box over the image to set the crop area.")}</p>
        </div>}
        {routeTool==="image-studio" && studioOps.optimize && <div className="mb-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
          <p className="text-xs font-extrabold text-slate-800">{tr("ছবির মাপ ও ফাইল সাইজ এক জায়গা থেকে নিয়ন্ত্রণ করুন","Control image dimensions and file size together")}</p>
          <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold">{tr("রিসাইজ পদ্ধতি","Resize mode")}<select value={resizeMode} onChange={e=>setResizeMode(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="dimensions">{tr("প্রস্থ/উচ্চতা","Dimensions")}</option><option value="ratio">{tr("অনুপাত","Aspect ratio")}</option></select></label>
          <label className="block text-xs font-bold">{tr("দ্রুত সাইজ","Quick size")}<select value={resizePreset} onChange={e=>setResizePreset(e.target.value)} disabled={busy||resizeMode!=="dimensions"} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="custom">{tr("কাস্টম","Custom")}</option><option value="small">640px</option><option value="medium">1280px</option><option value="large">1920px</option><option value="hd">2560px</option></select></label></div>
          {resizeMode==="dimensions" ? <div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold">{tr("প্রস্থ (px)","Width (px)")}<input type="number" min="1" value={width} onChange={e=>setWidth(e.target.value)} disabled={busy||resizePreset!=="custom"} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"/></label><label className="text-xs font-bold">{tr("উচ্চতা (px)","Height (px)")}<input type="number" min="1" value={height} onChange={e=>setHeight(e.target.value)} disabled={busy||resizePreset!=="custom"||resizeLock} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"/></label></div> : <label className="block text-xs font-bold">{tr("রেশিও","Aspect ratio")}<select value={resizeRatio} onChange={e=>setResizeRatio(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="original">{tr("মূল অনুপাত","Original")}</option><option value="1:1">1:1</option><option value="4:3">4:3</option><option value="3:2">3:2</option><option value="16:9">16:9</option><option value="9:16">9:16</option><option value="3:4">3:4</option></select></label>}
          <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={resizeLock} onChange={e=>setResizeLock(e.target.checked)} disabled={busy} className="h-4 w-4"/>{tr("অনুপাত ঠিক রাখুন","Keep proportions")}</label>
          <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold">{tr("আউটপুট ফরম্যাট","Output format")}<select value={compressFormat} onChange={e=>setCompressFormat(e.target.value)} disabled={busy} className="mt-1 min-h-9 w-full rounded-lg border bg-white px-2"><option value="image/jpeg">JPG / JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option><option value="image/avif">AVIF (browser support)</option></select></label>
          <label className="block text-xs font-bold">{tr("লক্ষ্য ফাইল সাইজ","Target file size")}<div className="mt-1 flex gap-1"><input type="number" min="1" value={resizeTargetMB} onChange={e=>setResizeTargetMB(e.target.value)} disabled={busy||compressFormat==="image/png"} className="min-h-9 w-full min-w-0 rounded-lg border bg-white px-2"/><select value={resizeTargetUnit} onChange={e=>setResizeTargetUnit(e.target.value)} disabled={busy||compressFormat==="image/png"} className="min-h-9 rounded-lg border bg-white px-2"><option value="KB">KB</option><option value="MB">MB</option></select></div></label></div>
          <label className="block text-xs font-bold">{tr("ছবির গুণমান","Image quality")}: {quality}%<input type="range" min="20" max="100" value={quality} onChange={e=>setQuality(Number(e.target.value))} disabled={busy||compressFormat==="image/png"} className="mt-2 w-full"/></label>
          {files[0] && <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]"><div><p className="text-slate-500">{tr("মূল ফাইল","Original")}</p><p className="mt-1 font-extrabold">{(files[0].size/1024).toFixed(1)} KB</p></div><div><p className="text-slate-500">{tr("আনুমানিক আউটপুট","Estimated")}</p><p className="mt-1 font-extrabold text-emerald-700">{compressEstimate?(compressEstimate.size/1024).toFixed(1)+" KB":"—"}</p></div><div><p className="text-slate-500">{tr("সাশ্রয়","Saved")}</p><p className="mt-1 font-extrabold">{compressEstimate?((1-compressEstimate.size/files[0].size)*100).toFixed(1)+"%":"—"}</p></div></div>}
        </div>}
        <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" disabled={busy||(!files.length&&!["qr","textpdf"].includes(mode))} onClick={runTool} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50">{busy?<><LoaderCircle size={17} className="animate-spin"/>{tr("কাজ চলছে…","Working…")}</>:<><Icon size={17}/>{tr("প্রক্রিয়া শুরু করুন","Start processing")}</>}</button>{files.length>0&&<button type="button" disabled={busy} onClick={()=>{setFiles([]);setResultText("");setStatus("");setError("");setProgress(0);setBackgroundResults([]);setEnhanceResults([]);backgroundUrlsRef.current.forEach(url=>URL.revokeObjectURL(url));backgroundUrlsRef.current=[];enhanceUrlsRef.current.forEach(url=>URL.revokeObjectURL(url));enhanceUrlsRef.current=[];if(inputRef.current)inputRef.current.value="";}} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><X size={16}/>{tr("মুছুন","Clear")}</button>}</div>
        {busy&&<div className="mt-4 rounded-xl border border-slate-100 bg-white p-3" role="status" aria-live="polite"><div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 font-semibold text-slate-700">{status||tr("ফাইল প্রক্রিয়া হচ্ছে…","Processing files…")}</span><span className="shrink-0 font-bold tabular-nums text-brand-700">{progress<0?tr("চলমান","In progress"):`${progress}%`}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full bg-brand-600 transition-all duration-300 ${progress<0?"w-1/3 animate-pulse":""}`} style={progress>=0?{width:progress+"%"}:undefined}/></div><p className="mt-2 text-[10px] text-slate-400">{progress<0?tr("এই ধাপে নির্ভুল শতাংশ পাওয়া যায় না; কাজ শেষ হলে সম্পন্ন দেখাবে।","Exact percentage is unavailable for this step; completion will be shown when it finishes."):tr("সম্পন্ন কাজের পরিমাণ","Measured task completion")}</p></div>}
        {status&&!busy&&<p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17}/>{status}</p>}
        <p className="mt-5 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-5 text-slate-500">{tr("গোপনীয়তা: ফাইল আপনার ব্রাউজারেই প্রক্রিয়া হয়; আমাদের সার্ভারে আপলোড করা হয় না।","Privacy: Files are processed in your browser and are not uploaded to our server.")}</p>
      </div>
    </section>
  </main>;
}

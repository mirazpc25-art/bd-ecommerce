import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Upload, ScanText, FileImage, FileOutput, Download, Copy, X, LoaderCircle, CheckCircle2, Eraser, Scan, WandSparkles } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { scanDocumentImage } from "../utils/documentScanner";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { jsPDF } from "jspdf";
import { PDFDocument, degrees } from "pdf-lib";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const CONFIG = {
  "image-enhance": { title: ["ইমেজ এনহান্স", "Image Enhance"], description: ["ছবির উজ্জ্বলতা, কনট্রাস্ট ও রঙ উন্নত করুন।", "Improve brightness, contrast and color."], accept: "image/*", Icon: WandSparkles, mode: "image", multiple: true },
  "background-remove": { title: ["ব্যাকগ্রাউন্ড রিমুভ", "Background Remover"], description: ["AI দিয়ে ছবির ব্যাকগ্রাউন্ড সরান। প্রথমবার মডেল ডাউনলোড হতে পারে।", "Remove image backgrounds with AI. Model may download on first use."], accept: "image/*", Icon: Eraser, mode: "background", multiple: true },
  "image-scan": { title: ["ডকুমেন্ট স্ক্যানার", "Document Scanner"], description: ["একসঙ্গে সর্বোচ্চ ৩০টি ছবি স্ক্যান করে একটি PDF তৈরি ও ডাউনলোড করুন।", "Scan up to 30 images at once and download them as one PDF."], accept: "image/*", Icon: Scan, mode: "scan", multiple: true },
  "image-to-text": { title: ["ইমেজ টু টেক্সট", "Image to Text"], description: ["ছবি থেকে বাংলা ও ইংরেজি লেখা বের করুন।", "Extract Bengali and English text from an image."], accept: "image/*", Icon: ScanText, mode: "ocr" },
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
  "pdf-info": { title: ["PDF তথ্য","PDF Info"], description: ["PDF-এর পৃষ্ঠা ও তথ্য দেখুন।","View PDF information."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "pdfinfo" },
  "rotate-pdf": { title: ["PDF রোটেট","Rotate PDF"], description: ["PDF-এর সব পৃষ্ঠা ৯০° ঘোরান।","Rotate all PDF pages."], accept: "application/pdf,.pdf", Icon: FileOutput, mode: "rotatepdf" },
  "pdf-to-text": { title: ["PDF to Text","PDF to Text"], description: ["PDF থেকে লেখা বের করুন।","Extract text from PDF."], accept: "application/pdf,.pdf", Icon: FileImage, mode: "pdftotext" },
  "text-to-pdf": { title: ["Text to PDF","Text to PDF"], description: ["ইংরেজি/ল্যাটিন লেখা দিয়ে PDF তৈরি করুন।","Create PDF from English/Latin text."], accept: "", Icon: FileOutput, mode: "textpdf" },
};

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const safeName = (name) => name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 60) || "file";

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
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ছবি প্রস্তুত করা যায়নি।");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const optimized = await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("ছবি অপটিমাইজ করা যায়নি।")), "image/jpeg", 0.92));
    canvas.width = 0; canvas.height = 0;
    return optimized;
  } finally { bitmap.close?.(); }
}

export default function ToolConverter() {
  const { tool } = useParams();
  const { t } = useLanguage();
  const config = CONFIG[tool];
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [resultText, setResultText] = useState("");
  const [progress, setProgress] = useState(0);
  const [ocrLanguage, setOcrLanguage] = useState("ben+eng");
  const [quality, setQuality] = useState(75);
  const [enhance, setEnhance] = useState(65);
  const [scanMode, setScanMode] = useState("color");
  const [backgroundResults, setBackgroundResults] = useState([]);
  const backgroundUrlsRef = useRef([]);
  const [enhanceResults, setEnhanceResults] = useState([]);
  const [enhanceQuality, setEnhanceQuality] = useState("fast");
  const enhanceUrlsRef = useRef([]);
  const [width, setWidth] = useState("1200");
  const [height, setHeight] = useState("");
  const [angle, setAngle] = useState("90");
  const [cropX, setCropX] = useState("0");
  const [cropY, setCropY] = useState("0");
  const [cropW, setCropW] = useState("500");
  const [cropH, setCropH] = useState("500");
  const [textInput, setTextInput] = useState("");
  const [qrInput, setQrInput] = useState("");
  const inputRef = useRef(null);
  const tr = (bn, en) => t(bn, en);

  useEffect(() => {
    setFiles([]); setStatus(""); setError(""); setResultText(""); setProgress(0); setBackgroundResults([]); setEnhanceResults([]);
    backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    backgroundUrlsRef.current = [];
    enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = [];
    return () => { backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); backgroundUrlsRef.current = []; enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = []; };
  }, [tool]);
  if (!config) return <main className="container-shell py-10"><Link to="/tools" className="text-sm font-bold text-brand-700">{tr("টুলসে ফিরে যান","Back to Tools")}</Link><p className="mt-5">{tr("এই টুলটি পাওয়া যায়নি।","This tool was not found.")}</p></main>;
  const Icon = config.Icon;
  const mode = config.mode;

  const onSelect = (event) => {
    const chosen = Array.from(event.target.files || []);
    setError(""); setResultText(""); setStatus("");
    setBackgroundResults([]); setEnhanceResults([]);
    enhanceUrlsRef.current.forEach(url => URL.revokeObjectURL(url)); enhanceUrlsRef.current = [];
    backgroundUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    backgroundUrlsRef.current = [];
    const max = mode === "scan" || mode === "jpgpdf" ? 30 : mode === "merge" ? 20 : 10;
    if (config.multiple && chosen.length > max) {
      setError(tr(`একসঙ্গে সর্বোচ্চ ${max}টি ফাইল নির্বাচন করুন।`, `Select up to ${max} files at a time.`));
      setFiles(chosen.slice(0, max));
    } else setFiles(chosen);
  };

  const runTool = async () => {
    if (mode === "qr" && !qrInput.trim()) { setError(tr("লিংক বা লেখা লিখুন।","Enter text or a link.")); return; }
    if (mode === "textpdf" && !textInput.trim()) { setError(tr("লেখা লিখুন।","Enter some text.")); return; }
    if (!["qr","textpdf"].includes(mode) && !files.length) { setError(tr("প্রথমে ফাইল নির্বাচন করুন।","Please select a file first.")); return; }
    if (mode === "merge" && files.length < 2) { setError(tr("PDF মার্জ করতে অন্তত ২টি ফাইল নির্বাচন করুন।","Select at least 2 PDF files to merge.")); return; }
    setBusy(true); setError(""); setStatus(""); setProgress(0);
    try {
      if (mode === "qr") {
        const qr = (await import("qrcode")).default;
        const data = await qr.toDataURL(qrInput.trim(), {width:400, margin:2});
        const blob = await (await fetch(data)).blob();
        saveBlob(blob,"digital-point-qr.png"); setResultText(data); setStatus(tr("QR কোড তৈরি হয়েছে।","QR code created.")); setProgress(100);
      } else if (mode === "textpdf") {
        const doc = new jsPDF({unit:"pt",format:"a4"});
        const lines = doc.splitTextToSize(textInput,495); let y=48;
        lines.forEach(line=>{if(y>790){doc.addPage();y=48;}doc.text(line,50,y);y+=16;});
        doc.save("digital-point-text.pdf"); setStatus(tr("PDF তৈরি হয়েছে। ডিফল্ট ফন্টে বাংলা অক্ষর নাও দেখা যেতে পারে।","PDF created. Bengali glyphs may not render with the default font.")); setProgress(100);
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
        saveBlob(new Blob([await pdf.save()],{type:"application/pdf"}),safeName(files[0].name)+"-rotated.pdf");
        setStatus(tr("PDF-এর পৃষ্ঠা ঘোরানো হয়েছে।","PDF pages rotated."));setProgress(100);
      } else if (mode === "background") {
        // Compact ORMBG model (~44 MB) runs locally in the browser; no paid API.
        // WebGPU first, quantized WASM fallback. Model weights are cached by the browser.
        const { pipeline } = await import("@huggingface/transformers");
        let segmenter;
        try {
          setStatus(tr("ছোট AI মডেল GPU-তে প্রস্তুত হচ্ছে…", "Preparing compact AI model on GPU…"));
          segmenter = await pipeline("image-segmentation", "Saimon8420/ormbg-web", { device: "webgpu", dtype: "fp16" });
        } catch (gpuError) {
          setStatus(tr("GPU সমর্থন নেই; CPU মডেল প্রস্তুত হচ্ছে…", "GPU unavailable; preparing CPU model…"));
          segmenter = await pipeline("image-segmentation", "Saimon8420/ormbg-web", { dtype: "q8" });
        }
        let completed = 0;
        const failed = [];
        const results = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          setStatus(tr(`ছবি ${i + 1}/${files.length}: দ্রুত AI প্রসেসিং চলছে…`, `Image ${i + 1} of ${files.length}: fast AI processing…`));
          try {
            const bitmap = await createImageBitmap(file);
            const output = await segmenter(bitmap);
            bitmap.close?.();
            if (!Array.isArray(output) || !output.length || !output[0].mask) throw new Error("AI did not return a foreground mask.");
            const mask = output[0].mask;
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, mask.width); canvas.height = Math.max(1, mask.height);
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) throw new Error("Could not create transparency canvas.");
            if (typeof mask.toCanvas === "function") ctx.drawImage(mask.toCanvas(), 0, 0, canvas.width, canvas.height);
            else if (mask.data && mask.width && mask.height) {
              const channels = mask.channels || Math.max(1, Math.floor(mask.data.length / (mask.width * mask.height)));
              const rgba = new Uint8ClampedArray(mask.width * mask.height * 4);
              for (let i = 0, j = 0; i < mask.data.length; i += channels, j += 4) {
                const value = mask.data[i] <= 1 ? mask.data[i] * 255 : mask.data[i];
                rgba[j] = rgba[j + 1] = rgba[j + 2] = value; rgba[j + 3] = 255;
              }
              ctx.putImageData(new ImageData(rgba, canvas.width, canvas.height), 0, 0);
            } else throw new Error("Unsupported AI mask output.");
            const maskPixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const sourceBitmap = await createImageBitmap(file);
            const sourceCanvas = document.createElement("canvas");
            sourceCanvas.width = sourceBitmap.width; sourceCanvas.height = sourceBitmap.height;
            const sourceCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });
            if (!sourceCtx) throw new Error("Could not read source image.");
            sourceCtx.drawImage(sourceBitmap, 0, 0); sourceBitmap.close?.();
            const sourcePixels = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
            const maskCanvas = document.createElement("canvas"); maskCanvas.width = canvas.width; maskCanvas.height = canvas.height;
            const maskCtx = maskCanvas.getContext("2d");
            const maskImage = new ImageData(maskPixels.data, canvas.width, canvas.height);
            maskCtx.putImageData(maskImage, 0, 0);
            const scaledMask = document.createElement("canvas"); scaledMask.width = sourceCanvas.width; scaledMask.height = sourceCanvas.height;
            const scaledCtx = scaledMask.getContext("2d");
            scaledCtx.drawImage(maskCanvas, 0, 0, scaledMask.width, scaledMask.height);
            const alpha = scaledCtx.getImageData(0, 0, scaledMask.width, scaledMask.height).data;
            for (let px = 0, k = 0; px < sourcePixels.data.length; px += 4, k += 4) sourcePixels.data[px + 3] = alpha[k];
            sourceCtx.putImageData(sourcePixels, 0, 0);
            const blob = await new Promise((resolve, reject) => sourceCanvas.toBlob(value => value ? resolve(value) : reject(new Error("PNG export failed.")), "image/png"));
            [canvas, sourceCanvas, maskCanvas, scaledMask].forEach(node => { node.width = 0; node.height = 0; });
            if (!(blob instanceof Blob) || !blob.size || !(await hasVisibleForeground(blob))) throw new Error(tr("AI ফলাফল সঠিক নয়। অন্য ছবি দিয়ে চেষ্টা করুন।", "The AI result was invalid. Please try another image."));
            const originalUrl = URL.createObjectURL(file);
            const resultUrl = URL.createObjectURL(blob);
            backgroundUrlsRef.current.push(originalUrl, resultUrl);
            results.push({ name: safeName(file.name) + "-no-background.png", originalUrl, resultUrl, blob });
            completed++;
            setBackgroundResults([...results]);
          } catch (itemError) { failed.push(file.name); }
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        if (!completed) throw new Error(tr("কোনো ছবির ব্যাকগ্রাউন্ড সরানো যায়নি। পরিষ্কার ছবি দিয়ে আবার চেষ্টা করুন।", "Background removal failed for every image. Try again with clearer images."));
        setStatus(tr(`${completed}টি ছবির ব্যাকগ্রাউন্ড সরানো সম্পন্ন। নিচে মূল ও পরিবর্তিত ছবি দেখুন।`, `Background removed from ${completed} image(s). Compare the original and result below.`));
        if (failed.length) setError(tr(`${failed.length}টি ছবি করা যায়নি: ${failed.slice(0, 3).join(", ")}`, `${failed.length} image(s) could not be processed: ${failed.slice(0, 3).join(", ")}`));
      } else if (mode === "ocr") {
        setStatus(tr("OCR ইঞ্জিন প্রস্তুত হচ্ছে…","Preparing OCR engine…"));
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker(ocrLanguage, 1, { logger: m => { if (m.status) setStatus(m.status === "recognizing text" ? tr("ছবি থেকে লেখা পড়া হচ্ছে…","Recognizing text…") : m.status); if (m.progress != null) setProgress(Math.round(m.progress * 100)); } });
        try { const result = await worker.recognize(files[0]); setResultText(result.data.text || ""); setStatus(tr("লেখা বের করা সম্পন্ন হয়েছে।","Text extraction completed.")); setProgress(100); }
        finally { await worker.terminate(); }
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
        pdf.save("digital-point-images.pdf"); setStatus(tr("PDF তৈরি হয়েছে এবং ডাউনলোড শুরু হয়েছে।","PDF created. Download has started."));
      } else if (mode === "pdfjpg") {
        const pdf = await pdfjsLib.getDocument({ data: await files[0].arrayBuffer() }).promise;
        for (let n=1; n<=pdf.numPages; n++) {
          const page = await pdf.getPage(n), viewport = page.getViewport({scale:1.8}), canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
          const blob = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",0.92));
          if (!blob) throw new Error("Could not create JPG image.");
          saveBlob(blob, `page-${String(n).padStart(3,"0")}.jpg`); canvas.width=0; canvas.height=0; setProgress(Math.round(n/pdf.numPages*100));
        }
        setStatus(tr("সব পৃষ্ঠা JPG হিসেবে ডাউনলোড হয়েছে।","All pages have been downloaded as JPG images."));
      } else if (mode === "scan") {
        const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
        let completed = 0;
        const failed = [];
        for (let i = 0; i < files.length; i++) {
          setStatus(tr(`ছবি ${i + 1}/${files.length}: স্ক্যান করা হচ্ছে…`, `Scanning image ${i + 1} of ${files.length}…`));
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
        pdf.save("digital-point-scanned-documents.pdf");
        setStatus(tr(`${completed}টি ছবি স্ক্যান করে ${completed} পৃষ্ঠার PDF তৈরি হয়েছে।`, `${completed} images scanned into a ${completed}-page PDF.`));
        if (failed.length) setError(tr(`${failed.length}টি ছবি স্ক্যান করা যায়নি: ${failed.slice(0, 3).join(", ")}`, `${failed.length} image(s) could not be scanned: ${failed.slice(0, 3).join(", ")}`));
      } else if (tool === "image-enhance") {
        const { pipeline } = await import("@huggingface/transformers");
        // Fast mode uses a smaller model; quality mode uses the larger classical model.
        const modelId = enhanceQuality === "fast"
          ? "Xenova/swin2SR-lightweight-x2-64"
          : "Xenova/swin2SR-classical-sr-x2-64";
        let upscaler;
        const modeLabel = enhanceQuality === "fast" ? tr("দ্রুত মডেল","Fast model") : tr("উচ্চমানের মডেল","High-quality model");
        try {
          setStatus(tr(modeLabel + " GPU-তে লোড হচ্ছে…", modeLabel + " loading on GPU…"));
          upscaler = await pipeline("image-to-image", modelId, { device: "webgpu", dtype: "fp16" });
        } catch (gpuError) {
          setStatus(tr("GPU সমর্থন নেই; CPU-তে " + modeLabel + " লোড হচ্ছে…", "GPU unavailable; loading " + modeLabel + " on CPU…"));
          upscaler = await pipeline("image-to-image", modelId, { dtype: "q8" });
        }
        const results = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          setStatus(tr("ছবি " + (i + 1) + "/" + files.length + ": AI দিয়ে উন্নত করা হচ্ছে…", "Enhancing image " + (i + 1) + "/" + files.length + " with AI…"));
          const originalUrl = URL.createObjectURL(file); enhanceUrlsRef.current.push(originalUrl);
          const output = await upscaler(originalUrl);
          const canvas = document.createElement("canvas"); canvas.width = output.width; canvas.height = output.height;
          const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Could not create enhancement canvas.");
          const rgba = new Uint8ClampedArray(output.width * output.height * 4);
          for (let px = 0, src = 0; px < output.width * output.height; px++, src += output.channels) {
            const dst = px * 4; rgba[dst] = output.data[src]; rgba[dst + 1] = output.data[src + 1]; rgba[dst + 2] = output.data[src + 2]; rgba[dst + 3] = output.channels > 3 ? output.data[src + 3] : 255;
          }
          ctx.putImageData(new ImageData(rgba, output.width, output.height), 0, 0);
          const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("AI image could not be exported.")), "image/png"));
          canvas.width = 0; canvas.height = 0;
          const resultUrl = URL.createObjectURL(blob); enhanceUrlsRef.current.push(resultUrl);
          results.push({ name: safeName(file.name) + "-enhanced.png", originalUrl, resultUrl, blob, width: output.width, height: output.height });
          setProgress(Math.round((i + 1) / files.length * 100));
        }
        setEnhanceResults(results);
        setStatus(tr("AI ইমেজ এনহান্স সম্পন্ন হয়েছে। ডাউনলোড বাটনে চাপ দিয়ে সংরক্ষণ করুন।","AI enhancement complete. Use the download button to save each result."));
      } else if (mode === "image") {
        for (let i=0; i<files.length; i++) {
          const file=files[i], img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=reject;el.src=URL.createObjectURL(file);});
          let w=img.naturalWidth, h=img.naturalHeight;
          const rotation=tool==="image-rotate"?Number(angle):0;
          let sx=0,sy=0,sw=w,sh=h;
          if(tool==="image-crop"){sx=Math.max(0,Math.min(w-1,Number(cropX)||0));sy=Math.max(0,Math.min(h-1,Number(cropY)||0));sw=Math.max(1,Math.min(w-sx,Number(cropW)||w));sh=Math.max(1,Math.min(h-sy,Number(cropH)||h));w=sw;h=sh;}
          if(rotation===90||rotation===270)[w,h]=[h,w];
          if (tool==="image-resizer") {
            const targetW=Math.max(1,Number(width)||w), targetH=Math.max(0,Number(height)||0);
            const ratio=Math.min(targetW/w,targetH>0?targetH/h:Infinity,1);
            w=Math.max(1,Math.round(w*ratio)); h=Math.max(1,Math.round(h*ratio));
          }
          const canvas=document.createElement("canvas"); canvas.width=w; canvas.height=h;
          const ctx=canvas.getContext("2d");
          if(["png-to-jpg","image-compressor"].includes(tool)){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);}
          if(tool==="image-rotate"){ctx.translate(w/2,h/2);ctx.rotate(rotation*Math.PI/180);ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);}
          else if(tool==="image-crop")ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h);
          else{if(tool==="grayscale-image")ctx.filter="grayscale(1)";if(tool==="image-enhance"){const a=enhance/100;ctx.filter=`brightness(${0.92+a*0.25}) contrast(${0.95+a*0.65}) saturate(${0.85+a*0.6})`;}ctx.drawImage(img,0,0,w,h);}
          URL.revokeObjectURL(img.src);
          const png=["jpg-to-png","webp-to-png"].includes(tool), mime=png?"image/png":"image/jpeg";
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,tool==="image-compressor"?quality/100:0.92));
          if(!blob) throw new Error("Could not process image.");
          const suffix={"png-to-jpg":"converted","jpg-to-png":"converted","webp-to-png":"converted","image-resizer":"resized","image-compressor":"compressed","image-rotate":"rotated","grayscale-image":"grayscale","image-crop":"cropped","image-enhance":"enhanced","image-scan":"scanned"}[tool]||"processed";
          if (tool !== "image-enhance") saveBlob(blob,safeName(file.name)+"-"+suffix+(png?".png":".jpg"));
          canvas.width=0; canvas.height=0; setProgress(Math.round((i+1)/files.length*100));
        }
        setStatus(tr("ছবি প্রক্রিয়া সম্পন্ন হয়েছে।","Image processing completed."));
      } else if (mode === "merge") {
        const merged=await PDFDocument.create();
        for(let i=0;i<files.length;i++){
          const src=await PDFDocument.load(await files[i].arrayBuffer());
          const pages=await merged.copyPages(src,src.getPageIndices()); pages.forEach(p=>merged.addPage(p));
          setProgress(Math.round((i+1)/files.length*100));
        }
        saveBlob(new Blob([await merged.save()],{type:"application/pdf"}),"merged-document.pdf");
        setStatus(tr("PDF ফাইলগুলো একত্র করা হয়েছে।","PDF files have been merged."));
      } else if (mode === "split") {
        const src=await PDFDocument.load(await files[0].arrayBuffer());
        for(let i=0;i<src.getPageCount();i++){
          const part=await PDFDocument.create(), [page]=await part.copyPages(src,[i]); part.addPage(page);
          saveBlob(new Blob([await part.save()],{type:"application/pdf"}),`${safeName(files[0].name)}-page-${i+1}.pdf`);
          setProgress(Math.round((i+1)/src.getPageCount()*100));
        }
        setStatus(tr("প্রতিটি পৃষ্ঠা আলাদা PDF হিসেবে তৈরি হয়েছে।","Each page has been saved as a separate PDF."));
      }
    } catch(e) { setError(e?.message || tr("ফাইল প্রক্রিয়া করা যায়নি। আবার চেষ্টা করুন।","Could not process the file. Please try again.")); }
    finally { setBusy(false); }
  };

  const copyText = async () => { try { await navigator.clipboard.writeText(resultText); setStatus(tr("লেখা কপি হয়েছে।","Text copied.")); } catch { setError(tr("কপি করা যায়নি। লেখাটি নির্বাচন করে কপি করুন।","Could not copy. Please select and copy the text.")); } };

  const visual = tool === "background-remove"
    ? { shell:"from-rose-50 via-white to-orange-50", icon:"bg-gradient-to-br from-rose-500 to-orange-500", chip:"bg-rose-100 text-rose-700", border:"border-rose-200", button:"bg-rose-600 hover:bg-rose-700", label:tr("স্বচ্ছ PNG তৈরি করুন","Create transparent PNG") }
    : tool === "image-enhance"
    ? { shell:"from-violet-50 via-white to-fuchsia-50", icon:"bg-gradient-to-br from-violet-600 to-fuchsia-500", chip:"bg-violet-100 text-violet-700", border:"border-violet-200", button:"bg-violet-600 hover:bg-violet-700", label:tr("ছবি উন্নত করুন","Enhance image") }
    : mode === "scan"
    ? { shell:"from-cyan-50 via-white to-sky-50", icon:"bg-gradient-to-br from-cyan-500 to-blue-600", chip:"bg-cyan-100 text-cyan-800", border:"border-cyan-200", button:"bg-cyan-700 hover:bg-cyan-800", label:tr("ডকুমেন্ট স্ক্যান করুন","Scan document") }
    : ["jpgpdf","pdfjpg","merge","split","rotatepdf","pdfinfo","pdftotext","textpdf"].includes(mode)
    ? { shell:"from-blue-50 via-white to-indigo-50", icon:"bg-gradient-to-br from-blue-600 to-indigo-600", chip:"bg-blue-100 text-blue-700", border:"border-blue-200", button:"bg-blue-700 hover:bg-blue-800", label:tr("PDF প্রসেস করুন","Process PDF") }
    : mode === "ocr"
    ? { shell:"from-amber-50 via-white to-yellow-50", icon:"bg-gradient-to-br from-amber-500 to-orange-500", chip:"bg-amber-100 text-amber-800", border:"border-amber-200", button:"bg-amber-600 hover:bg-amber-700", label:tr("লেখা বের করুন","Extract text") }
    : mode === "qr"
    ? { shell:"from-emerald-50 via-white to-teal-50", icon:"bg-gradient-to-br from-emerald-500 to-teal-600", chip:"bg-emerald-100 text-emerald-700", border:"border-emerald-200", button:"bg-emerald-700 hover:bg-emerald-800", label:tr("QR কোড তৈরি করুন","Generate QR code") }
    : { shell:"from-sky-50 via-white to-cyan-50", icon:"bg-gradient-to-br from-sky-500 to-cyan-600", chip:"bg-sky-100 text-sky-700", border:"border-sky-200", button:"bg-sky-700 hover:bg-sky-800", label:tr("ছবি প্রসেস করুন","Process image") };
  const uploadHeading = mode === "scan" ? tr("ডকুমেন্টের ছবি যোগ করুন","Add document photos")
    : mode === "ocr" ? tr("যে ছবি থেকে লেখা তুলবেন সেটি দিন","Choose an image to read")
    : mode === "pdfjpg" ? tr("PDF ফাইল আপলোড করুন","Upload a PDF file")
    : ["merge","split","rotatepdf","pdfinfo","pdftotext"].includes(mode) ? tr("PDF ডকুমেন্ট নির্বাচন করুন","Select PDF document(s)")
    : mode === "jpgpdf" ? tr("PDF বানানোর জন্য ছবি যোগ করুন","Add images to turn into PDF")
    : tr("আপনার ফাইল এখানে যোগ করুন","Add your file here");
  const uploadHint = mode === "scan" ? tr("সর্বোচ্চ ৩০টি ছবি · একসঙ্গে একটি PDF","Up to 30 photos · one combined PDF")
    : mode === "ocr" ? tr("JPG, PNG বা অন্য ছবি · বাংলা ও ইংরেজি সমর্থিত","JPG, PNG or other image · Bengali and English supported")
    : mode === "pdfjpg" ? tr("একটি PDF · প্রতিটি পৃষ্ঠা আলাদা JPG হবে","One PDF · each page becomes a JPG")
    : mode === "merge" ? tr("কমপক্ষে ২টি PDF · ফাইলের ক্রম অনুযায়ী যুক্ত হবে","At least 2 PDFs · merged in selected order")
    : mode === "jpgpdf" ? tr("একাধিক ছবি দেওয়া যাবে · প্রতিটি ছবি একটি PDF পৃষ্ঠা","Multiple images · one image per PDF page")
    : tr("ফাইল আপনার ব্রাউজারেই প্রসেস হবে","Your file is processed in your browser");
  const isImageTool = config.accept.startsWith("image/");
  return <main className="container-shell max-w-5xl py-4 sm:py-7">
    <Link to="/tools" className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-brand-700"><ArrowLeft size={17}/>{tr("সব টুলস","All tools")}</Link>
    <section className={`overflow-hidden rounded-[1.6rem] border border-slate-200 bg-gradient-to-br ${visual.shell} shadow-sm`}>
      <header className="flex items-center gap-3 border-b border-white/80 px-4 py-5 sm:px-6 sm:py-6">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-lg sm:h-14 sm:w-14 ${visual.icon}`}><Icon size={26}/></span>
        <div className="min-w-0 flex-1"><div className={`mb-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${visual.chip}`}>{tr("Digital Point টুল","Digital Point tool")}</div><h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{tr(...config.title)}</h1><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600 sm:text-sm">{tr(...config.description)}</p></div>
      </header>
      <div className="grid gap-4 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 rounded-2xl border border-white bg-white/95 p-3 shadow-sm sm:p-5">
          {!["qr","textpdf"].includes(mode) && <input ref={inputRef} type="file" accept={config.accept} multiple={!!config.multiple} onChange={onSelect} className="hidden"/>}
          {!["qr","textpdf"].includes(mode) && <button type="button" onClick={()=>inputRef.current?.click()} className={`group flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition hover:-translate-y-0.5 hover:bg-slate-50 ${visual.border} bg-white`}>
            <span className={`mb-3 grid h-12 w-12 place-items-center rounded-2xl ${visual.chip}`}><Upload size={23}/></span>
            <span className="text-sm font-black text-slate-800">{uploadHeading}</span><span className="mt-1 text-xs text-slate-500">{uploadHint}</span>
            <span className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white">{tr("ফাইল ব্রাউজ করুন","Browse files")}</span>
          </button>}
          {mode==="qr" && <div className="rounded-2xl bg-emerald-50/70 p-4"><div className="mb-3 flex items-center gap-2 text-emerald-800"><Icon size={20}/><span className="text-sm font-extrabold">{tr("আপনার QR কনটেন্ট","Your QR content")}</span></div><label className="block text-xs font-bold text-slate-700">{tr("ওয়েবসাইট লিংক বা যেকোনো লেখা","Website URL or any text")}<textarea rows={4} value={qrInput} onChange={e=>setQrInput(e.target.value)} className="mt-2 w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-emerald-200" placeholder="https://example.com"/></label><p className="mt-2 text-[11px] text-emerald-800">{tr("লিংক, ফোন নম্বর, ঠিকানা বা সাধারণ লেখা ব্যবহার করতে পারেন।","Use a link, phone number, address or plain text.")}</p></div>}
          {mode==="textpdf" && <div className="rounded-2xl bg-blue-50/70 p-4"><div className="mb-3 flex items-center gap-2 text-blue-800"><Icon size={20}/><span className="text-sm font-extrabold">{tr("PDF ডকুমেন্টের লেখা","Document content")}</span></div><label className="block text-xs font-bold text-slate-700">{tr("আপনার লেখা লিখুন","Enter your text")}<textarea rows={10} value={textInput} onChange={e=>setTextInput(e.target.value)} className="mt-2 w-full rounded-xl border border-blue-200 bg-white p-3 text-sm leading-6 outline-none focus:ring-2 focus:ring-blue-200" placeholder={tr("এখানে লেখা শুরু করুন...","Start typing here...")}/></label><p className="mt-2 text-[11px] text-blue-800">{tr("নোট: বর্তমান PDF ফন্টে বাংলা অক্ষর সঠিকভাবে নাও দেখা যেতে পারে।","Note: Bengali characters may not render correctly with the current PDF font.")}</p></div>}
          {tool==="image-rotate" && <label className="mt-4 block text-xs font-bold text-slate-700">{tr("ছবি কত ডিগ্রি ঘোরাবেন?","Rotation angle")}<select value={angle} onChange={e=>setAngle(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm sm:max-w-xs"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>}
          {tool==="image-crop" && <div className="mt-4 rounded-xl bg-fuchsia-50 p-3"><p className="mb-2 text-xs font-extrabold text-fuchsia-800">{tr("ক্রপ এরিয়া নির্ধারণ করুন (পিক্সেল)","Set crop area (pixels)")}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[[cropX,setCropX,"X"],[cropY,setCropY,"Y"],[cropW,setCropW,"Width"],[cropH,setCropH,"Height"]].map(([v,set,n])=><label key={n} className="text-xs font-bold">{n}<input type="number" min="0" value={v} onChange={e=>set(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-fuchsia-200 bg-white p-2"/></label>)}</div></div>}
          {mode==="ocr" && <div className="mt-4 rounded-xl bg-amber-50 p-3"><label className="block text-xs font-bold text-amber-900">{tr("ছবির লেখার ভাষা বেছে নিন","Choose text language")}<select value={ocrLanguage} onChange={e=>setOcrLanguage(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-amber-200 bg-white px-3 text-sm sm:max-w-sm"><option value="ben+eng">{tr("বাংলা ও ইংরেজি","Bengali + English")}</option><option value="ben">{tr("শুধু বাংলা","Bengali only")}</option><option value="eng">{tr("শুধু ইংরেজি","English only")}</option></select></label></div>}
          {tool==="background-remove" && <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3"><p className="text-xs font-extrabold text-rose-900">{tr("স্বচ্ছ ব্যাকগ্রাউন্ড · PNG আউটপুট","Transparent background · PNG output")}</p><p className="mt-1 text-[11px] leading-5 text-rose-800">{tr("ছবির মূল বিষয়টি রেখে পেছনের অংশ সরানো হবে। প্রথমবার AI মডেল লোড হতে কিছুটা সময় লাগতে পারে।","The subject is preserved while the background is removed. The AI model may take a little time to load on first use.")}</p></div>}
          {tool==="image-enhance" && <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50 p-3"><p className="text-xs font-extrabold text-violet-900">AI Super Resolution · 2×</p><label className="mt-3 block text-xs font-bold text-violet-900">{tr("এনহান্স কোয়ালিটি","Enhancement quality")}<select value={enhanceQuality} onChange={e=>setEnhanceQuality(e.target.value)} disabled={busy} className="mt-2 min-h-11 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm"><option value="fast">{tr("দ্রুত — ছোট মডেল","Fast — smaller model")}</option><option value="quality">{tr("উচ্চমান — বেশি ডিটেইল","High quality — more detail")}</option></select></label><p className="mt-2 text-[11px] leading-5 text-violet-800">{tr("মূল ছবির তুলনায় ২ গুণ রেজোলিউশন তৈরি হবে।","Creates a 2× resolution result compared with the original.")}</p></div>}
          {tool==="image-scan" && <div className="mt-4 rounded-xl border border-cyan-100 bg-cyan-50 p-3"><p className="text-xs font-extrabold text-cyan-900">{tr("ডকুমেন্ট স্ক্যান সেটিংস","Document scan settings")}</p><label className="mt-2 block text-xs font-bold text-cyan-900">{tr("আউটপুট স্টাইল","Output style")}<select value={scanMode} onChange={e=>setScanMode(e.target.value)} disabled={busy} className="mt-2 min-h-11 w-full rounded-xl border border-cyan-200 bg-white px-3 text-sm"><option value="color">{tr("রঙিন","Color")}</option><option value="gray">{tr("গ্রেস্কেল","Grayscale")}</option><option value="bw">{tr("সাদা-কালো","Black & white")}</option></select></label><p className="mt-2 text-[11px] text-cyan-800">{tr("পেজের প্রান্ত শনাক্ত করে পার্সপেক্টিভ ঠিক করে PDF তৈরি হবে।","Detects page edges, corrects perspective and creates a PDF.")}</p></div>}
          {tool==="image-compressor" && <div className="mt-4 rounded-xl bg-sky-50 p-3"><label className="block text-xs font-bold text-sky-900">{tr("কমপ্রেসড ছবির গুণমান","Compressed image quality")}: {quality}%<input type="range" min="20" max="95" value={quality} onChange={e=>setQuality(Number(e.target.value))} className="mt-3 w-full accent-sky-600"/></label><p className="mt-1 text-[11px] text-sky-800">{tr("কম মানে ছোট ফাইল, বেশি মানে ভালো ছবি।","Lower means smaller file; higher means better image quality.")}</p></div>}
          {tool==="image-resizer" && <div className="mt-4 grid gap-3 rounded-xl bg-sky-50 p-3 sm:grid-cols-2"><label className="text-xs font-bold text-sky-900">{tr("সর্বোচ্চ প্রস্থ (px)","Max width (px)")}<input type="number" min="1" value={width} onChange={e=>setWidth(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3"/></label><label className="text-xs font-bold text-sky-900">{tr("সর্বোচ্চ উচ্চতা (ঐচ্ছিক)","Max height (optional)")}<input type="number" min="1" value={height} onChange={e=>setHeight(e.target.value)} placeholder={tr("অনুপাত বজায় থাকবে","Keep aspect ratio")} className="mt-2 min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3"/></label></div>}
          {files.length>0 && <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-extrabold text-slate-700">{tr("নির্বাচিত ফাইল","Selected files")}</p><span className={`rounded-full px-2 py-1 text-[10px] font-extrabold ${visual.chip}`}>{files.length} {tr("টি","file(s)")}</span></div><div className="max-h-44 space-y-2 overflow-auto">{files.map((f,i)=><div key={f.name+f.size+i} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs"><span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{f.name}</span><span className="shrink-0 text-slate-400">{(f.size/1048576).toFixed(2)} MB</span><button type="button" onClick={()=>setFiles(cur=>cur.filter((_,n)=>n!==i))} aria-label={tr("ফাইল সরান","Remove file")} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={15}/></button></div>)}</div></div>}
          <div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" disabled={busy||(!files.length&&!["qr","textpdf"].includes(mode))} onClick={runTool} className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${visual.button}`}>{busy?<><LoaderCircle size={17} className="animate-spin"/>{tr("প্রসেসিং হচ্ছে…","Processing…")}</>:<><Icon size={17}/>{visual.label}</>}</button>{(files.length>0||qrInput||textInput)&&<button type="button" disabled={busy} onClick={()=>{setFiles([]);setResultText("");setStatus("");setError("");setProgress(0);setBackgroundResults([]);setEnhanceResults([]);backgroundUrlsRef.current.forEach(url=>URL.revokeObjectURL(url));backgroundUrlsRef.current=[];enhanceUrlsRef.current.forEach(url=>URL.revokeObjectURL(url));enhanceUrlsRef.current=[];setQrInput("");setTextInput("");if(inputRef.current)inputRef.current.value="";}} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><X size={16}/>{tr("রিসেট","Reset")}</button>}</div>
          {busy&&<div className="mt-4 rounded-xl bg-slate-50 p-3"><div className="mb-2 flex justify-between gap-3 text-xs text-slate-600"><span>{status||tr("ফাইল প্রসেস হচ্ছে…","Processing file…")}</span><strong>{progress}%</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full transition-all ${visual.button.split(" ")[0]}`} style={{width:progress+"%"}}/></div></div>}
          {status&&!busy&&<p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17} className="mt-0.5 shrink-0"/>{status}</p>}
          {error&&<p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-3 text-sm text-rose-700">{error}</p>}
          {tool==="image-enhance" && enhanceResults.length>0 && <section className="mt-5 space-y-4" aria-live="polite"><h2 className="text-base font-black text-slate-900">{tr("আগের ছবি ও AI এনহান্স ফলাফল","Before and after comparison")}</h2>{enhanceResults.map((item,index)=><article key={item.name+index} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4"><p className="mb-3 truncate text-xs font-bold text-slate-600">{item.name}</p><div className="grid grid-cols-2 gap-3"><div><p className="mb-2 text-xs font-extrabold text-slate-700">{tr("আগের ছবি","Before")}</p><div className="flex min-h-36 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:min-h-52"><img src={item.originalUrl} alt={tr("মূল ছবি","Original image")} className="max-h-72 max-w-full object-contain"/></div></div><div><p className="mb-2 text-xs font-extrabold text-violet-700">{tr("এনহান্স করা ছবি","Enhanced")}</p><div className="flex min-h-36 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:min-h-52"><img src={item.resultUrl} alt={tr("এনহান্স করা ছবি","Enhanced image")} className="max-h-72 max-w-full object-contain"/></div></div></div><p className="mt-2 text-[11px] text-slate-500">{item.width} × {item.height} px · 2× {tr("রেজোলিউশন","resolution")}</p><button type="button" onClick={()=>saveBlob(item.blob,item.name)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-extrabold text-white sm:w-auto"><Download size={16}/>{tr("PNG ডাউনলোড","Download PNG")}</button></article>)}</section>}
          {mode==="background" && backgroundResults.length>0 && <section className="mt-5 space-y-4" aria-live="polite"><h2 className="text-base font-black text-slate-900">{tr("আগের ছবি ও ব্যাকগ্রাউন্ড রিমুভের ফলাফল","Before and after comparison")}</h2>{backgroundResults.map((item,index)=><article key={item.name+index} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4"><p className="mb-3 truncate text-xs font-bold text-slate-600">{item.name}</p><div className="grid grid-cols-2 gap-3"><div><p className="mb-2 text-xs font-extrabold text-slate-700">{tr("আগের ছবি","Original")}</p><div className="flex min-h-36 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:min-h-52"><img src={item.originalUrl} alt={tr("মূল ছবি","Original image")} className="max-h-64 max-w-full object-contain"/></div></div><div><p className="mb-2 text-xs font-extrabold text-rose-700">{tr("স্বচ্ছ ব্যাকগ্রাউন্ড","Transparent result")}</p><div className="flex min-h-36 items-center justify-center overflow-hidden rounded-xl bg-white sm:min-h-52" style={{backgroundImage:"repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%)",backgroundSize:"18px 18px"}}><img src={item.resultUrl} alt={tr("ব্যাকগ্রাউন্ড সরানো ছবি","Transparent image")} className="max-h-64 max-w-full object-contain"/></div></div></div><button type="button" onClick={()=>saveBlob(item.blob,item.name)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-extrabold text-white sm:w-auto"><Download size={16}/>{tr("PNG ডাউনলোড","Download PNG")}</button></article>)}</section>}
          {["ocr","pdfinfo","pdftotext"].includes(mode)&&resultText&&<section className="mt-5 rounded-xl border border-slate-200 bg-white p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-extrabold text-slate-900">{tr("প্রাপ্ত লেখা / তথ্য","Extracted text / details")}</h2><div className="flex gap-2"><button type="button" onClick={copyText} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><Copy size={14}/>{tr("কপি","Copy")}</button><button type="button" onClick={()=>saveBlob(new Blob([resultText],{type:"text/plain;charset=utf-8"}),"extracted-text.txt")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white"><Download size={14}/>{tr("TXT ডাউনলোড","Download TXT")}</button></div></div><textarea readOnly value={resultText} rows={10} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-800"/></section>}
        </div>
        <aside className="flex flex-col gap-3">
          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-sm"><p className="text-xs font-black text-slate-800">{tr("কীভাবে কাজ করবে","How it works")}</p><ol className="mt-3 space-y-3 text-xs text-slate-600">{(mode==="qr"?[tr("লিংক বা লেখা লিখুন","Enter a link or text"),tr("QR কোড তৈরি করুন","Generate the QR code"),tr("PNG ফাইল সংরক্ষণ করুন","Save the PNG file")]:mode==="textpdf"?[tr("আপনার লেখা লিখুন","Enter your text"),tr("PDF তৈরি করুন","Create the PDF"),tr("ফাইল সংরক্ষণ করুন","Save the file")]:[tr("ডিভাইস থেকে ফাইল নির্বাচন করুন","Choose a file from your device"),tr("প্রয়োজনীয় সেটিংস ঠিক করুন","Adjust the available settings"),tr("প্রসেসিং শেষ হলে ফলাফল নিন","Get your result when processing finishes")]).map((step,i)=><li key={i} className="flex items-start gap-2"><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-black ${visual.chip}`}>{i+1}</span><span className="pt-1 leading-5">{step}</span></li>)}</ol></div>
          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-sm"><p className="text-xs font-black text-slate-800">{tr("আপনার ফাইল নিরাপদ","Your files stay private")}</p><p className="mt-2 text-[11px] leading-5 text-slate-500">{tr("ফাইল আপনার ব্রাউজারেই প্রক্রিয়া হয়; আমাদের সার্ভারে আপলোড করা হয় না।","Files are processed in your browser and are not uploaded to our server.")}</p><span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"><CheckCircle2 size={12}/>{tr("লোকাল প্রসেসিং","Local processing")}</span></div>
        </aside>
      </div>
    </section>
  </main>;
}

import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Upload, ScanText, FileImage, FileOutput, Download, Copy, X, LoaderCircle, CheckCircle2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { jsPDF } from "jspdf";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const CONFIG = {
  "image-to-text": { title: ["ইমেজ টু টেক্সট", "Image to Text"], description: ["ছবি থেকে বাংলা ও ইংরেজি লেখা বের করুন।", "Extract Bengali and English text from an image."], accept: "image/*", Icon: ScanText },
  "jpg-to-pdf": { title: ["JPG to PDF", "JPG to PDF"], description: ["এক বা একাধিক JPG, PNG বা WebP ছবি দিয়ে PDF তৈরি করুন।", "Create a PDF from one or more JPG, PNG or WebP images."], accept: "image/jpeg,image/png,image/webp", Icon: FileOutput },
  "pdf-to-jpg": { title: ["PDF to JPG", "PDF to JPG"], description: ["PDF-এর প্রতিটি পৃষ্ঠা আলাদা JPG ছবিতে রূপান্তর করুন।", "Convert every PDF page into a separate JPG image."], accept: "application/pdf,.pdf", Icon: FileImage },
};

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ToolConverter() {
  const { tool } = useParams();
  const { language, t } = useLanguage();
  const config = CONFIG[tool];
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [resultText, setResultText] = useState("");
  const [progress, setProgress] = useState(0);
  const [ocrLanguage, setOcrLanguage] = useState("ben+eng");
  const inputRef = useRef(null);
  const tr = (bn, en) => t(bn, en);

  useEffect(() => {
    setFiles([]);
    setStatus("");
    setError("");
    setResultText("");
    setProgress(0);
  }, [tool]);

  if (!config) return <main className="container-shell py-10"><Link to="/tools" className="text-sm font-bold text-brand-700">{tr("টুলসে ফিরে যান","Back to Tools")}</Link><p className="mt-5">{tr("এই টুলটি পাওয়া যায়নি।","This tool was not found.")}</p></main>;
  const Icon = config.Icon;
  const isOcr = tool === "image-to-text";
  const isJpgPdf = tool === "jpg-to-pdf";
  const accept = config.accept;

  const onSelect = (event) => {
    const chosen = Array.from(event.target.files || []);
    setError("");
    setResultText("");
    setStatus("");
    if (isJpgPdf && chosen.length > 30) {
      setError(tr("একসঙ্গে সর্বোচ্চ ৩০টি ছবি নির্বাচন করুন।","Select up to 30 images at a time."));
      setFiles(chosen.slice(0, 30));
    } else {
      setFiles(chosen);
    }
  };

  const runTool = async () => {
    if (!files.length) {
      setError(tr("প্রথমে একটি ফাইল নির্বাচন করুন।","Please select a file first."));
      return;
    }
    setBusy(true);
    setError("");
    setStatus("");
    setProgress(0);
    try {
      if (isOcr) {
        setStatus(tr("OCR ইঞ্জিন প্রস্তুত হচ্ছে…","Preparing OCR engine…"));
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker(ocrLanguage, 1, {
          logger: (message) => {
            if (message.status) setStatus(message.status === "recognizing text" ? tr("ছবি থেকে লেখা পড়া হচ্ছে…","Recognizing text…") : message.status);
            if (message.progress != null) setProgress(Math.round(message.progress * 100));
          }
        });
        try {
          const result = await worker.recognize(files[0]);
          setResultText(result.data.text || "");
          setStatus(tr("লেখা বের করা সম্পন্ন হয়েছে।","Text extraction completed."));
          setProgress(100);
        } finally {
          await worker.terminate();
        }
      } else if (isJpgPdf) {
        setStatus(tr("PDF তৈরি হচ্ছে…","Creating PDF…"));
        const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4", compress: true });
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const image = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = dataUrl;
          });
          if (i > 0) pdf.addPage();
          const pageW = pdf.internal.pageSize.getWidth();
          const pageH = pdf.internal.pageSize.getHeight();
          const ratio = Math.min(pageW / image.width, pageH / image.height);
          const w = image.width * ratio;
          const h = image.height * ratio;
          pdf.addImage(dataUrl, file.type === "image/png" ? "PNG" : file.type === "image/webp" ? "WEBP" : "JPEG", (pageW - w) / 2, (pageH - h) / 2, w, h, undefined, "FAST");
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        pdf.save("digital-point-images.pdf");
        setStatus(tr("PDF তৈরি হয়েছে এবং ডাউনলোড শুরু হয়েছে।","PDF created. Download has started."));
      } else {
        setStatus(tr("PDF পৃষ্ঠা রূপান্তর হচ্ছে…","Converting PDF pages…"));
        const bytes = await files[0].arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          const page = await pdf.getPage(pageNo);
          const viewport = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: context, viewport }).promise;
          const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.92));
          if (!blob) throw new Error("Could not create JPG image.");
          saveBlob(blob, `page-${String(pageNo).padStart(3, "0")}.jpg`);
          canvas.width = 0;
          canvas.height = 0;
          setProgress(Math.round((pageNo / pdf.numPages) * 100));
        }
        setStatus(tr("সব পৃষ্ঠা JPG হিসেবে ডাউনলোড হয়েছে।","All pages have been downloaded as JPG images."));
      }
    } catch (e) {
      setError(e?.message || tr("ফাইল প্রক্রিয়া করা যায়নি। আবার চেষ্টা করুন।","Could not process the file. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(resultText);
      setStatus(tr("লেখা কপি হয়েছে।","Text copied."));
    } catch {
      setError(tr("কপি করা যায়নি। লেখাটি নির্বাচন করে কপি করুন।","Could not copy. Please select and copy the text."));
    }
  };

  return <main className="container-shell max-w-4xl py-5 sm:py-8">
    <Link to="/tools" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-brand-300 hover:text-brand-700"><ArrowLeft size={16}/>{tr("সব টুলস","All tools")}</Link>
    <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white p-4 sm:p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-700 text-white"><Icon size={24}/></span>
        <div><h1 className="text-xl font-black text-slate-900 sm:text-2xl">{tr(...config.title)}</h1><p className="mt-1 text-sm text-slate-600">{tr(...config.description)}</p></div>
      </div>
      <div className="p-4 sm:p-6">
        <input ref={inputRef} type="file" accept={accept} multiple={isJpgPdf} onChange={onSelect} className="hidden"/>
        <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50">
          <Upload size={27} className="text-brand-700"/>
          <span className="mt-2 text-sm font-extrabold text-slate-800">{tr("ফাইল নির্বাচন করুন","Choose file")}</span>
          <span className="mt-1 text-xs text-slate-500">{isJpgPdf ? tr("একাধিক ছবি নির্বাচন করা যাবে (সর্বোচ্চ ৩০টি)।","You can select multiple images (up to 30).") : tr("আপনার ডিভাইস থেকে ফাইল নির্বাচন করুন।","Select a file from your device.")}</span>
        </button>
        {files.length > 0 && <div className="mt-3 space-y-2">{files.map((file, i) => <div key={file.name + file.size + i} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs"><span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{file.name}</span><span className="shrink-0 text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={() => setFiles(current => current.filter((_, index) => index !== i))} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={tr("ফাইল সরান","Remove file")}><X size={15}/></button></div>)}</div>}
        {isOcr && <div className="mt-4"><label className="mb-1.5 block text-xs font-bold text-slate-700">{tr("লেখার ভাষা","Text language")}</label><select value={ocrLanguage} onChange={e => setOcrLanguage(e.target.value)} className="min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-500 sm:max-w-xs"><option value="ben+eng">{tr("বাংলা ও ইংরেজি","Bengali + English")}</option><option value="ben">{tr("শুধু বাংলা","Bengali only")}</option><option value="eng">{tr("শুধু ইংরেজি","English only")}</option></select></div>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy || !files.length} onClick={runTool} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50">{busy ? <><LoaderCircle size={17} className="animate-spin"/>{tr("কাজ চলছে…","Working…")}</> : <><Icon size={17}/>{isOcr ? tr("লেখা বের করুন","Extract text") : isJpgPdf ? tr("PDF তৈরি করুন","Create PDF") : tr("JPG-তে রূপান্তর করুন","Convert to JPG")}</>}</button>
          {files.length > 0 && <button type="button" disabled={busy} onClick={() => {setFiles([]);setResultText("");setStatus("");setError("");setProgress(0);if(inputRef.current)inputRef.current.value="";}} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><X size={16}/>{tr("মুছুন","Clear")}</button>}
        </div>
        {busy && <div className="mt-4"><div className="mb-1 flex justify-between text-xs text-slate-500"><span>{status}</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-600 transition-all" style={{width: progress + "%"}}/></div></div>}
        {status && !busy && <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17}/>{status}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
        {isOcr && resultText && <section className="mt-5"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-extrabold text-slate-900">{tr("প্রাপ্ত লেখা","Extracted text")}</h2><div className="flex gap-2"><button type="button" onClick={copyText} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Copy size={14}/>{tr("কপি","Copy")}</button><button type="button" onClick={() => saveBlob(new Blob([resultText], {type:"text/plain;charset=utf-8"}), "extracted-text.txt")} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white hover:bg-brand-800"><Download size={14}/>{tr("TXT ডাউনলোড","Download TXT")}</button></div></div><textarea readOnly value={resultText} rows={10} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-800 outline-none"/></section>}
        <p className="mt-5 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-5 text-slate-500">{tr("গোপনীয়তা: ফাইল আপনার ব্রাউজারেই প্রক্রিয়া হয়; আমাদের সার্ভারে আপলোড করা হয় না। OCR-এর ভাষার ডেটা প্রথমবার ইন্টারনেট থেকে লোড হতে পারে।","Privacy: Files are processed in your browser and are not uploaded to our server. OCR language data may be downloaded from the internet the first time.")}</p>
      </div>
    </section>
  </main>;
}

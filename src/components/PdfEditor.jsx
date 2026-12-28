import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Download, FilePlus2, FileText, LoaderCircle, RotateCw, Trash2, Upload, WandSparkles, Hash, ShieldCheck, X, ImagePlus, Type } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { PDFDocument, degrees, StandardFonts, rgb } from "pdf-lib";
import { useLanguage } from "../context/LanguageContext";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function PdfEditor() {
  const { t } = useLanguage();
  const tr = (bn, en) => t(bn, en);
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [pages, setPages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [watermark, setWatermark] = useState("");
  const [pageNumbers, setPageNumbers] = useState(false);
  const [output, setOutput] = useState(null);
  const [outputUrl, setOutputUrl] = useState("");
  const [activeTextPage, setActiveTextPage] = useState("");
  const [textReplacements, setTextReplacements] = useState({});
  const [progress, setProgress] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [textSearch, setTextSearch] = useState("");
  const [overlayText, setOverlayText] = useState("");
  const [overlayFontSize, setOverlayFontSize] = useState(22);
  const [overlayColor, setOverlayColor] = useState("#202020");
  const [overlayPageId, setOverlayPageId] = useState("");
  const [overlayImage, setOverlayImage] = useState(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    if (!busy || !startedAt) return undefined;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy, startedAt]);

  useEffect(() => {
    if (!output) { setOutputUrl(""); return undefined; }
    const url = URL.createObjectURL(output);
    setOutputUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [output]);

  const addFiles = async (list) => {
    const incoming = Array.from(list || []);
    if (!incoming.length) return;
    setError(""); setStatus(""); setOutput(null);
    const valid = incoming.filter(file => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
    if (valid.length !== incoming.length) setError(tr("শুধু PDF ফাইল নেওয়া হবে; অন্য ফাইল বাদ দেওয়া হয়েছে।", "Only PDF files are accepted; other files were skipped."));
    const sized = valid.filter(file => file.size <= 50 * 1024 * 1024);
    if (sized.length !== valid.length) setError(tr("৫০ MB-এর বেশি ফাইল বাদ দেওয়া হয়েছে।", "Files larger than 50 MB were skipped."));
    const room = Math.max(0, 20 - files.length);
    const selected = sized.slice(0, room);
    if (selected.length < sized.length) setError(tr("একসঙ্গে সর্বোচ্চ ২০টি PDF নেওয়া যাবে।", "You can add up to 20 PDF files."));
    if (!selected.length) return;
    setBusy(true); setProgress(1); setStartedAt(Date.now()); setElapsed(0);
    try {
      const startIndex = files.length;
      const newPages = [];
      for (let f = 0; f < selected.length; f++) {
        const file = selected[f];
        setStatus(tr(`PDF ${f + 1}/${selected.length}: পৃষ্ঠা পড়া হচ্ছে…`, `PDF ${f + 1}/${selected.length}: reading pages…`));
        const task = pdfjsLib.getDocument({ data: await file.arrayBuffer() });
        const pdf = await task.promise;
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = Math.min(0.42, 190 / Math.max(base.width, base.height));
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("PDF page preview could not be created.");
          await page.render({ canvasContext: context, viewport }).promise;
          const textContent = await page.getTextContent();
          const textItems = textContent.items.filter(item => typeof item.str === "string" && item.str.trim() && item.transform).map((item, textIndex) => ({ index: textIndex, text: item.str, x: item.transform[4], y: item.transform[5], width: Math.max(2, item.width || 2), height: Math.max(6, item.height || Math.abs(item.transform[3]) || 10) }));
          newPages.push({ id: uid(), fileIndex: startIndex + f, pageIndex: n - 1, rotation: 0, thumbnail: canvas.toDataURL("image/jpeg", 0.78), width: base.width, height: base.height, textItems });
          canvas.width = 0; canvas.height = 0;
          const completedBefore = newPages.length;
          const totalExpected = selected.reduce((sum, selectedFile, index) => sum + (index < f ? 0 : index === f ? pdf.numPages : 0), 0) + Math.max(0, selected.length - f - 1);
          setProgress(Math.min(94, Math.round(((completedBefore + 1) / Math.max(1, completedBefore + 1 + totalExpected)) * 94)));
          setStatus(tr(`পৃষ্ঠা ${n}/${pdf.numPages} প্রস্তুত…`, `Preparing page ${n}/${pdf.numPages}…`));
        }
        await pdf.destroy();
      }
      setFiles(current => [...current, ...selected]);
      setPages(current => [...current, ...newPages]);
      if (!activeTextPage && newPages[0]) setActiveTextPage(newPages[0].id);
      if (!overlayPageId && newPages[0]) setOverlayPageId(newPages[0].id);
      setProgress(100);
      setStatus(tr(`${newPages.length}টি পৃষ্ঠা এডিটরের জন্য প্রস্তুত।`, `${newPages.length} pages are ready to edit.`));
    } catch (e) {
      setError(e?.message || tr("PDF পড়া যায়নি। ফাইলটি ক্ষতিগ্রস্ত বা পাসওয়ার্ড-সুরক্ষিত হতে পারে।", "Could not read this PDF. It may be damaged or password-protected."));
    } finally { setBusy(false); setStartedAt(0); if (inputRef.current) inputRef.current.value = ""; }
  };

  const updatePage = (index, action) => {
    setOutput(null);
    setPages(current => {
      const next = [...current];
      if (action === "delete") next.splice(index, 1);
      if (action === "rotate") next[index] = { ...next[index], rotation: (next[index].rotation + 90) % 360 };
      if (action === "up" && index > 0) [next[index - 1], next[index]] = [next[index], next[index - 1]];
      if (action === "down" && index < next.length - 1) [next[index + 1], next[index]] = [next[index], next[index + 1]];
      return next;
    });
  };

  const createPdf = async () => {
    if (!pages.length) { setError(tr("প্রথমে অন্তত একটি PDF যোগ করুন।", "Add at least one PDF first.")); return; }
    setBusy(true); setError(""); setStatus(""); setOutput(null); setProgress(2); setStartedAt(Date.now()); setElapsed(0);
    try {
      const sourceDocs = await Promise.all(files.map(async file => PDFDocument.load(await file.arrayBuffer())));
      const result = await PDFDocument.create();
      const font = await result.embedFont(StandardFonts.Helvetica);
      let stampImage = null;
      if (overlayImage) {
        const imageBytes = await overlayImage.arrayBuffer();
        stampImage = overlayImage.type === "image/png" ? await result.embedPng(imageBytes) : await result.embedJpg(imageBytes);
      }
      for (let i = 0; i < pages.length; i++) {
        const item = pages[i];
        const [page] = await result.copyPages(sourceDocs[item.fileIndex], [item.pageIndex]);
        if (item.rotation) page.setRotation(degrees((page.getRotation().angle + item.rotation) % 360));
        const { width, height } = page.getSize();
        for (const textItem of item.textItems || []) {
          const replacement = textReplacements[`${item.id}:${textItem.index}`];
          if (typeof replacement !== "string" || replacement === textItem.text) continue;
          if (/[\u0980-\u09FF]/.test(replacement)) throw new Error(tr("এই সংস্করণে মূল PDF টেক্সট প্রতিস্থাপনে ইংরেজি/ল্যাটিন অক্ষর ব্যবহার করুন। বাংলা ফন্ট এমবেডিং পরবর্তী আপডেটে যুক্ত করতে হবে।", "This version supports Latin text replacement only; Bengali font embedding is not yet available."));
          const fontSize = Math.max(6, Math.min(48, textItem.height * 0.92));
          page.drawRectangle({ x: Math.max(0, textItem.x - 1), y: Math.max(0, textItem.y - textItem.height * 0.28), width: Math.min(width - textItem.x, textItem.width + 3), height: textItem.height * 1.35, color: rgb(1, 1, 1) });
          if (replacement.trim()) page.drawText(replacement.slice(0, 240), { x: textItem.x, y: textItem.y, size: fontSize, font, color: rgb(0.08, 0.08, 0.08), maxWidth: Math.max(10, Math.min(width - textItem.x - 8, textItem.width * 2.5)) });
        }
        if (item.id === overlayPageId && overlayText.trim()) {
          const canvas = document.createElement("canvas");
          canvas.width = 1400; canvas.height = 260;
          const context = canvas.getContext("2d");
          if (context) {
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = overlayColor;
            context.font = `600 ${Math.max(12, Math.min(72, overlayFontSize * 2))}px Arial, sans-serif`;
            context.textAlign = "center"; context.textBaseline = "middle";
            context.fillText(overlayText.slice(0, 180), canvas.width / 2, canvas.height / 2, 1320);
            const textImage = await result.embedPng(canvas.toDataURL("image/png"));
            const drawWidth = width * 0.82;
            const drawHeight = drawWidth * textImage.height / textImage.width;
            page.drawImage(textImage, { x: (width - drawWidth) / 2, y: height * 0.45 - drawHeight / 2, width: drawWidth, height: drawHeight });
          }
          canvas.width = 0; canvas.height = 0;
        }
        if (item.id === overlayPageId && stampImage) {
          const drawWidth = Math.min(width * 0.32, stampImage.width);
          const drawHeight = drawWidth * stampImage.height / stampImage.width;
          page.drawImage(stampImage, { x: (width - drawWidth) / 2, y: height * 0.28, width: drawWidth, height: drawHeight });
        }
        if (watermark.trim()) {
          const text = watermark.trim().slice(0, 80);
          const size = Math.max(14, Math.min(34, width / 18));
          const textWidth = font.widthOfTextAtSize(text, size);
          page.drawText(text, { x: Math.max(12, (width - textWidth) / 2), y: height / 2, size, font, color: rgb(0.35, 0.38, 0.42), opacity: 0.22, rotate: degrees(-32) });
        }
        if (pageNumbers) {
          const label = `${i + 1} / ${pages.length}`;
          const size = 9;
          page.drawText(label, { x: Math.max(16, width - font.widthOfTextAtSize(label, size) - 24), y: 16, size, font, color: rgb(0.35, 0.38, 0.42), opacity: 0.85 });
        }
        result.addPage(page);
        setProgress(Math.round(((i + 1) / pages.length) * 95));
        setStatus(tr(`PDF তৈরি হচ্ছে… ${i + 1}/${pages.length}`, `Building PDF… ${i + 1}/${pages.length}`));
      }
      const bytes = await result.save({ useObjectStreams: true, addDefaultPage: false });
      setOutput(new Blob([bytes], { type: "application/pdf" }));
      setProgress(100);
      setStatus(tr("আপনার সম্পাদিত PDF প্রস্তুত। প্রিভিউ দেখে ডাউনলোড করুন।", "Your edited PDF is ready. Preview and download it."));
    } catch (e) {
      setError(e?.message || tr("PDF তৈরি করা যায়নি। ফাইলগুলো আবার পরীক্ষা করুন।", "Could not create the PDF. Please check the source files."));
    } finally { setBusy(false); setStartedAt(0); }
  };

  const clearAll = () => { setFiles([]); setPages([]); setOutput(null); setError(""); setStatus(""); setWatermark(""); setPageNumbers(false); setActiveTextPage(""); setTextReplacements({}); setProgress(0); setElapsed(0); setTextSearch(""); setOverlayText(""); setOverlayImage(null); setOverlayPageId(""); if (inputRef.current) inputRef.current.value = ""; if (imageInputRef.current) imageInputRef.current.value = ""; };
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const changedTextCount = Object.entries(textReplacements).filter(([key, value]) => {
    const [pageId, itemIndex] = key.split(":");
    const page = pages.find(entry => entry.id === pageId);
    const original = page?.textItems?.find(item => String(item.index) === itemIndex)?.text;
    return typeof value === "string" && value !== original;
  }).length;
  const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return <main className="container-shell max-w-6xl py-5 sm:py-8">
    <Link to="/tools" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-brand-300 hover:text-brand-700"><ArrowLeft size={16}/>{tr("সব টুলস","All tools")}</Link>
    <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center gap-3 border-b border-violet-100 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-4 sm:p-6">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-violet-700 shadow-sm ring-1 ring-violet-100"><FileText size={25}/></span>
        <div className="min-w-0 flex-1"><h1 className="text-xl font-black text-slate-900 sm:text-2xl">{tr("অ্যাডভান্সড PDF এডিটর","Advanced PDF Editor")}</h1><p className="mt-1 text-sm text-slate-600">{tr("PDF পৃষ্ঠা সাজান, ঘোরান, বাদ দিন, একাধিক ফাইল একত্র করুন এবং ওয়াটারমার্ক যোগ করুন।","Reorder, rotate and delete pages, combine PDFs, and add watermarks.")}</p></div>
        <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-extrabold text-emerald-800"><ShieldCheck size={12} className="mr-1 inline"/>{tr("ডিভাইসেই প্রসেসিং","On-device")}</span>
      </header>
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6"><ol className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold sm:text-xs"><li className={`rounded-xl px-2 py-2 ${files.length ? "bg-violet-100 text-violet-800" : "bg-white text-slate-500 shadow-sm"}`}>1 · {tr("PDF যোগ","Add PDFs")}{files.length ? " ✓" : ""}</li><li className={`rounded-xl px-2 py-2 ${pages.length ? "bg-violet-100 text-violet-800" : "bg-white text-slate-500 shadow-sm"}`}>2 · {tr("পৃষ্ঠা সম্পাদনা","Edit pages")}{pages.length ? " ✓" : ""}</li><li className={`rounded-xl px-2 py-2 ${outputUrl ? "bg-emerald-100 text-emerald-800" : "bg-white text-slate-500 shadow-sm"}`}>3 · {tr("এক্সপোর্ট","Export")}{outputUrl ? " ✓" : ""}</li></ol></div>
      <div className="p-4 sm:p-6">
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple onChange={e => addFiles(e.target.files)} className="hidden"/>
        <div onClick={() => !busy && inputRef.current?.click()} onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add("border-violet-500","bg-violet-50"); }} onDragLeave={e => e.currentTarget.classList.remove("border-violet-500","bg-violet-50")} onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove("border-violet-500","bg-violet-50"); if (!busy) addFiles(e.dataTransfer.files); }} role="button" tabIndex={0} onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && !busy) { e.preventDefault(); inputRef.current?.click(); } }} className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/40 px-4 py-6 text-center transition hover:border-violet-400">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-violet-700 shadow-sm"><Upload size={22}/></span><strong className="mt-2 text-sm text-slate-800">{tr("PDF নির্বাচন করুন বা টেনে এনে ছাড়ুন","Choose PDFs or drag them here")}</strong><span className="mt-1 text-xs text-slate-500">{tr("সর্বোচ্চ ২০টি PDF · প্রতিটি ৫০ MB পর্যন্ত","Up to 20 PDFs · 50 MB each")}</span>
        </div>
        {busy && <div className="mt-4 rounded-2xl border border-violet-100 bg-violet-50/70 p-4" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2 text-sm font-bold text-violet-900"><LoaderCircle size={17} className="shrink-0 animate-spin"/><span className="truncate">{status || tr("PDF প্রস্তুত হচ্ছে…","Preparing your PDF…")}</span></div><span className="shrink-0 text-xs font-black tabular-nums">{progress}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-violet-600 transition-all duration-300" style={{width:`${progress}%`}}/></div><div className="mt-2 flex justify-between text-[10px] text-violet-700"><span>{tr("প্রক্রিয়াকরণের সময়","Elapsed time")} · {formatTime(elapsed)}</span><span>{tr("পেজ খোলা রাখুন","Keep this page open")}</span></div></div>}
        {files.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-slate-600">{files.length} {tr("টি PDF ·","PDFs ·")} {pages.length} {tr("টি পৃষ্ঠা ·","pages ·")} {(totalSize / (1024 * 1024)).toFixed(1)} MB</p><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-violet-200 px-3 text-xs font-bold text-violet-700 disabled:opacity-50"><FilePlus2 size={14}/>{tr("আরও PDF যোগ","Add more")}</button><button type="button" disabled={busy} onClick={clearAll} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 disabled:opacity-50"><X size={14}/>{tr("সব মুছুন","Clear all")}</button></div></div>}
        {pages.length > 0 && <section className="mt-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-black text-slate-900">{tr("পৃষ্ঠা সাজান","Arrange pages")}</h2><span className="text-[11px] text-slate-500">{tr("উপরে/নিচে দিয়ে ক্রম বদলান","Use arrows to change order")}</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pages.map((page, index) => <article key={page.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-slate-100 p-2"><img src={page.thumbnail} alt={tr("PDF পৃষ্ঠা","PDF page")+" "+(index+1)} className="max-h-full max-w-full object-contain" style={{ transform: `rotate(${page.rotation}deg)` }}/><span className="absolute left-2 top-2 rounded-md bg-slate-900/75 px-2 py-1 text-[10px] font-bold text-white">{tr("পৃষ্ঠা","Page")} {index+1}</span></div><div className="flex flex-wrap items-center justify-center gap-1.5 p-2"><button type="button" title={tr("আগে সরান","Move up")} aria-label={tr("পৃষ্ঠা উপরে সরান","Move page up")} disabled={busy || index===0} onClick={()=>updatePage(index,"up")} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"><ArrowUp size={15}/></button><button type="button" title={tr("পরে সরান","Move down")} aria-label={tr("পৃষ্ঠা নিচে সরান","Move page down")} disabled={busy || index===pages.length-1} onClick={()=>updatePage(index,"down")} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-30"><ArrowDown size={15}/></button><button type="button" title={tr("৯০° ঘোরান","Rotate 90°")} aria-label={tr("পৃষ্ঠা ঘোরান","Rotate page")} disabled={busy} onClick={()=>updatePage(index,"rotate")} className="grid h-9 w-9 place-items-center rounded-lg border border-violet-200 text-violet-700 disabled:opacity-30"><RotateCw size={15}/></button><button type="button" title={tr("পৃষ্ঠা বাদ দিন","Delete page")} aria-label={tr("পৃষ্ঠা বাদ দিন","Delete page")} disabled={busy} onClick={()=>updatePage(index,"delete")} className="grid h-9 w-9 place-items-center rounded-lg border border-rose-200 text-rose-600 disabled:opacity-30"><Trash2 size={15}/></button></div></article>)}
        </div></section>}
        {pages.length > 0 && <section className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="mb-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-black text-slate-900">{tr("PDF-এর বিদ্যমান টেক্সট সম্পাদনা","Edit existing PDF text")}</h2><span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-700">{changedTextCount} {tr("টি পরিবর্তন","changes")}</span></div><p className="mt-1 text-[11px] leading-5 text-slate-600">{tr("একটি পৃষ্ঠা বেছে শনাক্ত করা টেক্সটের পাশে নতুন লেখা দিন। পুরোনো লেখার জায়গায় সাদা ব্যাকগ্রাউন্ড দিয়ে নতুন লেখা বসানো হবে। আপাতত ইংরেজি/ল্যাটিন টেক্সট সমর্থিত।","Choose a page and replace detected text. The original text area is covered with white and the replacement is drawn on top. English/Latin text is supported for now.")}</p></div>
          <label className="mb-3 block text-xs font-semibold text-slate-700">{tr("টেক্সট খুঁজুন","Find text")}<input value={textSearch} onChange={e=>setTextSearch(e.target.value)} placeholder={tr("পৃষ্ঠার লেখা ফিল্টার করুন…","Filter page text…")} className="mt-1.5 min-h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm"/></label>
          <div className="mb-3 flex flex-wrap gap-2">{pages.map((page,index)=><button key={page.id} type="button" onClick={()=>setActiveTextPage(page.id)} className={`min-h-9 rounded-lg px-3 text-xs font-bold ${activeTextPage===page.id?"bg-indigo-700 text-white":"border border-indigo-200 bg-white text-indigo-800"}`}>{tr("পৃষ্ঠা","Page")} {index+1} · {(page.textItems||[]).length}</button>)}</div>
          {(() => { const page=pages.find(item=>item.id===activeTextPage)||pages[0]; const items=(page?.textItems||[]).filter(item=>!textSearch.trim()||item.text.toLowerCase().includes(textSearch.trim().toLowerCase())).slice(0,100); return <div className="space-y-2">{items.length ? items.map(item=><label key={page.id+":"+item.index} className="grid gap-1 text-[11px] font-bold text-slate-700 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center"><span className="truncate" title={item.text}>{item.text}</span><input value={textReplacements[`${page.id}:${item.index}`] ?? item.text} onChange={event=>{setTextReplacements(current=>({...current,[`${page.id}:${item.index}`]:event.target.value}));setOutput(null);}} disabled={busy} className="min-h-10 w-full rounded-lg border border-indigo-200 bg-white px-3 text-xs font-normal"/></label>) : <p className="rounded-lg bg-white p-3 text-xs text-slate-500">{tr("এই পৃষ্ঠায় selectable text পাওয়া যায়নি। এটি স্ক্যান করা ছবি হতে পারে; OCR দরকার হবে।","No selectable text was found on this page. It may be a scanned image and needs OCR.")}</p>}</div>; })()}
          <p className="mt-3 text-[10px] leading-5 text-slate-500">{tr("সতর্কতা: এটি PDF-এর মূল টেক্সট অবজেক্ট সরাসরি বদলায় না; নির্দিষ্ট জায়গা ঢেকে নতুন টেক্সট বসায়। জটিল ব্যাকগ্রাউন্ডে সাদা প্যাচ দেখা যেতে পারে।","Note: This overlays replacement text rather than modifying the original PDF text object. White patches may be visible on complex backgrounds.")}</p>
        </section>}
        {pages.length > 0 && <section className="mt-5 grid gap-3 rounded-2xl border border-violet-100 bg-violet-50/50 p-4 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">{tr("ওয়াটারমার্ক লেখা (ঐচ্ছিক)","Watermark text (optional)")}<input value={watermark} onChange={e=>{setWatermark(e.target.value);setOutput(null);}} maxLength={80} disabled={busy} placeholder={tr("যেমন: Digital Point","e.g. Digital Point")} className="mt-1.5 min-h-11 w-full rounded-xl border border-violet-200 bg-white px-3 text-sm"/></label><label className="flex items-center gap-2 self-end rounded-xl border border-violet-100 bg-white p-3 text-xs font-bold text-slate-700"><input type="checkbox" checked={pageNumbers} disabled={busy} onChange={e=>{setPageNumbers(e.target.checked);setOutput(null);}} className="h-4 w-4 accent-violet-700"/><Hash size={15} className="text-violet-700"/>{tr("পৃষ্ঠা নম্বর যোগ করুন","Add page numbers")}</label><p className="text-[11px] leading-5 text-slate-500 sm:col-span-2">{tr("নোট: পাসওয়ার্ড-সুরক্ষিত PDF আনলক করে আপলোড করুন। ওয়াটারমার্ক ও পৃষ্ঠা নম্বরে স্ট্যান্ডার্ড PDF ফন্ট ব্যবহার হয়; বাংলা ওয়াটারমার্ক সব PDF রিডারে নাও দেখা যেতে পারে।","Note: Unlock password-protected PDFs before uploading. Watermarks and page numbers use a standard PDF font; Bengali watermark glyphs may not display in every PDF reader.")}</p></section>}
        {pages.length > 0 && <section className="mt-5 rounded-2xl border border-fuchsia-100 bg-fuchsia-50/40 p-4">
          <div className="mb-3"><h2 className="flex items-center gap-2 text-sm font-black text-slate-900"><Type size={16}/>{tr("নতুন লেখা ও ছবি যোগ করুন","Add text and image")}</h2><p className="mt-1 text-[11px] leading-5 text-slate-600">{tr("নির্বাচিত পৃষ্ঠার মাঝামাঝি নতুন লেখা বা স্বাক্ষর/লোগো বসাতে পারবেন। বাংলা লেখাটি ছবি হিসেবে এমবেড হবে।","Place new text or a signature/logo near the center of the selected page. New text is embedded as an image to support Bengali glyphs.")}</p></div>
          <label className="mb-3 block text-xs font-bold text-slate-700">{tr("কোন পৃষ্ঠায় যোগ করবেন","Apply to page")}<select value={overlayPageId} onChange={e=>{setOverlayPageId(e.target.value);setOutput(null);}} className="mt-1.5 min-h-10 w-full rounded-xl border border-fuchsia-200 bg-white px-3 text-sm">{pages.map((page,index)=><option key={page.id} value={page.id}>{tr("পৃষ্ঠা","Page")} {index+1}</option>)}</select></label>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_100px_54px]"><label className="text-xs font-bold text-slate-700">{tr("নতুন লেখা","New text")}<input value={overlayText} onChange={e=>{setOverlayText(e.target.value);setOutput(null);}} maxLength={180} placeholder={tr("এখানে লেখা লিখুন…","Type text here…")} className="mt-1.5 min-h-10 w-full rounded-xl border border-fuchsia-200 bg-white px-3 text-sm"/></label><label className="text-xs font-bold text-slate-700">{tr("ফন্ট সাইজ","Font size")}<input type="number" min="8" max="72" value={overlayFontSize} onChange={e=>{setOverlayFontSize(Math.max(8,Math.min(72,Number(e.target.value)||8)));setOutput(null);}} className="mt-1.5 min-h-10 w-full rounded-xl border border-fuchsia-200 bg-white px-2 text-sm"/></label><label className="text-xs font-bold text-slate-700">{tr("রং","Color")}<input type="color" value={overlayColor} onChange={e=>{setOverlayColor(e.target.value);setOutput(null);}} className="mt-1.5 h-10 w-full rounded-lg border border-fuchsia-200 bg-white p-1"/></label></div>
          <input ref={imageInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(file){setOverlayImage(file);setOutput(null);}}}/>
          <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={()=>imageInputRef.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-fuchsia-200 bg-white px-3 text-xs font-bold text-fuchsia-800"><ImagePlus size={15}/>{tr("স্বাক্ষর/লোগো ছবি যোগ","Add signature/logo image")}</button>{overlayImage && <span className="max-w-[190px] truncate text-xs text-slate-600">{overlayImage.name}</span>}{overlayImage && <button type="button" onClick={()=>{setOverlayImage(null);if(imageInputRef.current)imageInputRef.current.value="";setOutput(null);}} className="text-xs font-bold text-rose-600">{tr("ছবি সরান","Remove image")}</button>}</div>
          <p className="mt-2 text-[10px] leading-5 text-slate-500">{tr("নতুন লেখা/ছবি নির্বাচিত পৃষ্ঠার মাঝামাঝি বসবে। ছবি PNG বা JPG হতে হবে।","New text/image is placed near the center of the selected page. Image must be PNG or JPG.")}</p>
        </section>}
        <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={busy || !pages.length} onClick={createPdf} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-800 disabled:opacity-50">{busy?<><LoaderCircle size={17} className="animate-spin"/>{tr("প্রসেস হচ্ছে…","Processing…")}</>:<><WandSparkles size={17}/>{tr("সম্পাদিত PDF তৈরি করুন","Create edited PDF")}</>}</button></div>
        {busy && <p className="mt-2 text-[10px] text-slate-500">{tr("বড় PDF হলে ডিভাইসের গতির ওপর সময় নির্ভর করবে।","Processing time depends on your device and PDF size.")}</p>}
        {status && !busy && <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800">{status}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
        {outputUrl && <section className="mt-5 overflow-hidden rounded-2xl border border-emerald-200"><div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 px-4 py-3"><h2 className="text-sm font-black text-emerald-900">{tr("PDF প্রিভিউ","PDF preview")}</h2><button type="button" onClick={()=>{const a=document.createElement("a");a.href=outputUrl;a.download="digital-point-edited.pdf";a.click();}} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-extrabold text-white hover:bg-emerald-800"><Download size={15}/>{tr("PDF ডাউনলোড","Download PDF")}</button></div><iframe title="Edited PDF preview" src={outputUrl} className="h-[520px] w-full bg-slate-100"/></section>}
        <p className="mt-5 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-5 text-slate-500">{tr("গোপনীয়তা: PDF ফাইল আপনার ডিভাইসেই প্রসেস হয়; Digital Point সার্ভারে আপলোড হয় না।", "Privacy: PDF files are processed on your device and are not uploaded to Digital Point servers.")}</p>
      </div>
    </section>
  </main>;
}

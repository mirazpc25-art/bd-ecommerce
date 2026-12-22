import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Upload, Scan, RotateCcw, RotateCw, Trash2, ChevronLeft, ChevronRight, Download, FileText, LoaderCircle, Crop, Plus, Check, Move, WandSparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import { useLanguage } from "../context/LanguageContext";
import { detectDocumentCorners, renderDocumentScan } from "../utils/documentScanner";

const FILTERS = [
  { id: "auto", bn: "অটো", en: "Auto" },
  { id: "color", bn: "রঙিন", en: "Color" },
  { id: "enhanced", bn: "ক্লিয়ার", en: "Clear" },
  { id: "shadow", bn: "ছায়া কমান", en: "Shadow fix" },
  { id: "gray", bn: "গ্রেস্কেল", en: "Gray" },
  { id: "bw", bn: "সাদা-কালো", en: "B&W" },
  { id: "light", bn: "উজ্জ্বল", en: "Light" },
  { id: "original", bn: "মূল", en: "Original" }
];

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export default function DocumentScanEditor() {
  const { t } = useLanguage();
  const tr = (bn, en) => t(bn, en);
  const inputRef = useRef(null);
  const svgRef = useRef(null);
  const draggingRef = useRef(false);
  const [pages, setPages] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewTick, setPreviewTick] = useState(0);
  const [dragPoint, setDragPoint] = useState(-1);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfBlob, setPdfBlob] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const pagesRef = useRef([]);
  const previewUrlRef = useRef("");
  const pdfUrlRef = useRef("");

  const active = pages.find(page => page.id === activeId) || pages[0] || null;
  const activeIndex = pages.findIndex(page => page.id === active?.id);
  const dimensions = active?.dimensions || { width: 4, height: 5 };

  useEffect(() => { pagesRef.current = pages; }, [pages]);
  useEffect(() => { previewUrlRef.current = previewUrl; }, [previewUrl]);
  useEffect(() => { pdfUrlRef.current = pdfUrl; }, [pdfUrl]);
  useEffect(() => () => {
    pagesRef.current.forEach(page => { if (page.originalUrl) URL.revokeObjectURL(page.originalUrl); });
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
  }, []);

  useEffect(() => {
    if (!active || draggingRef.current) return;
    let cancelled = false;
    setPreviewBusy(true);
    const timer = setTimeout(async () => {
      try {
        const blob = await renderDocumentScan(active.file, active.corners, active.filter, active.rotation);
        if (cancelled) return;
        const nextUrl = URL.createObjectURL(blob);
        setPreviewUrl(old => { if (old) URL.revokeObjectURL(old); return nextUrl; });
        setError("");
      } catch (e) {
        if (!cancelled) setError(e?.message || tr("প্রিভিউ তৈরি করা যায়নি।","Could not create preview."));
      } finally {
        if (!cancelled) setPreviewBusy(false);
      }
    }, 180);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [active?.id, JSON.stringify(active?.corners || []), active?.filter, active?.rotation, previewTick]);

  const addFiles = async event => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const oversized = selected.filter(file => file.size > 25 * 1024 * 1024);
    const chosen = selected.filter(file => file.type.startsWith("image/") && file.size <= 25 * 1024 * 1024);
    if (oversized.length) setError(tr("২৫ MB-এর বেশি বড় ছবি বাদ দেওয়া হয়েছে।","Images larger than 25 MB were skipped."));
    if (!chosen.length) { if (!oversized.length) setError(tr("JPG, PNG বা WebP ছবি নির্বাচন করুন।","Choose JPG, PNG or WebP images.")); return; }
    if (pages.length + chosen.length > 30) { setError(tr("একসঙ্গে সর্বোচ্চ ৩০টি পৃষ্ঠা যোগ করা যাবে।","You can add up to 30 pages.")); return; }
    setBusy(true); setError(oversized.length ? tr("২৫ MB-এর বেশি বড় ছবি বাদ দেওয়া হয়েছে।","Images larger than 25 MB were skipped.") : ""); setStatus(tr("ছবির কাগজের চার কোণা খোঁজা হচ্ছে…","Automatically detecting page corners…"));
    const added = [];
    for (let i = 0; i < chosen.length; i++) {
      const file = chosen[i];
      // Let the browser paint the progress update between pages on large batches.
      await new Promise(resolve => requestAnimationFrame(() => resolve()));
      const originalUrl = URL.createObjectURL(file);
      try {
        const bitmap = await createImageBitmap(file);
        const dimensions = { width: bitmap.width, height: bitmap.height };
        bitmap.close?.();
        let corners, detected = true, detectError = "";
        try { corners = await detectDocumentCorners(file); }
        catch (e) {
          detected = false; detectError = e?.message || tr("কাগজ শনাক্ত করা যায়নি।","Page detection failed.");
          corners = [{x:.06,y:.06},{x:.94,y:.06},{x:.94,y:.94},{x:.06,y:.94}];
        }
        added.push({ id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2)}`, file, originalUrl, dimensions, corners, detected, detectError, filter:"auto", rotation:0 });
      } catch (e) {
        URL.revokeObjectURL(originalUrl);
        setError(e?.message || tr("ছবি খোলা যায়নি।","Could not open image."));
      }
      setStatus(tr(`${i+1}/${chosen.length}টি ছবি প্রস্তুত হয়েছে…`, `${i+1}/${chosen.length} images prepared…`));
    }
    if (added.length) {
      setPages(current => [...current, ...added]);
      setActiveId(added[0].id);
      setPdfBlob(null); if (pdfUrl) URL.revokeObjectURL(pdfUrl); setPdfUrl("");
      setStatus(tr(`${added.length}টি ছবি যোগ হয়েছে। প্রতিটি পৃষ্ঠা যাচাই ও এডিট করুন।`, `${added.length} image(s) added. Review and edit each page.`));
    }
    setBusy(false);
  };

  const updateActive = patch => setPages(current => current.map(page => page.id === active?.id ? { ...page, ...patch } : page));
  const rotate = amount => updateActive({ rotation: (active.rotation + amount + 360) % 360 });
  const detectActiveAgain = async () => {
    if (!active || detecting || busy) return;
    setDetecting(true); setError(""); setStatus(tr("আবার কাগজের সীমানা শনাক্ত করা হচ্ছে…","Detecting page edges again…"));
    try {
      const corners = await detectDocumentCorners(active.file);
      updateActive({ corners, detected: true, detectError: "" });
      setPreviewTick(value => value + 1);
      setStatus(tr("কাগজের চার কোণা নতুন করে শনাক্ত হয়েছে।","Page corners were detected again."));
    } catch (e) {
      updateActive({ detected: false, detectError: e?.message || tr("কাগজ শনাক্ত করা যায়নি।","Page detection failed.") });
      setError(e?.message || tr("কাগজ শনাক্ত করা যায়নি।","Page detection failed."));
    } finally { setDetecting(false); }
  };
  const resetCorners = () => {
    updateActive({ corners: [{x:.04,y:.04},{x:.96,y:.04},{x:.96,y:.96},{x:.04,y:.96}], detected: false });
    setPreviewTick(value => value + 1);
  };
  const removePage = id => {
    const page = pages.find(item => item.id === id);
    if (page?.originalUrl) URL.revokeObjectURL(page.originalUrl);
    const remaining = pages.filter(item => item.id !== id);
    setPages(remaining); setActiveId(remaining[0]?.id || "");
    setPdfBlob(null); if (pdfUrl) URL.revokeObjectURL(pdfUrl); setPdfUrl("");
  };
  const movePage = direction => {
    const target = activeIndex + direction;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages]; [next[activeIndex], next[target]] = [next[target], next[activeIndex]];
    setPages(next);
  };
  const handlePointerMove = event => {
    if (!draggingRef.current || dragPoint < 0 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setPages(current => current.map(page => page.id !== active?.id ? page : {
      ...page, corners: page.corners.map((point, index) => index === dragPoint ? {x,y} : point)
    }));
  };
  const stopDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false; setDragPoint(-1); setPreviewTick(value => value + 1);
  };

  const makePdf = async () => {
    if (!pages.length) return;
    setBusy(true); setError(""); setStatus(tr("সব পৃষ্ঠা থেকে PDF তৈরি হচ্ছে…","Building PDF from edited pages…"));
    try {
      let pdf = null;
      for (let i = 0; i < pages.length; i++) {
        // Yield between page renders so progress remains responsive on mobile.
        await new Promise(resolve => requestAnimationFrame(() => resolve()));
        const page = pages[i];
        const blob = await renderDocumentScan(page.file, page.corners, page.filter, page.rotation);
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("Could not read scanned page.")); reader.readAsDataURL(blob);
        });
        const bitmap = await createImageBitmap(blob);
        const landscape = bitmap.width > bitmap.height;
        if (!pdf) pdf = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit:"mm", format:"a4", compress:true });
        else pdf.addPage("a4", landscape ? "landscape" : "portrait");
        const pageWidth = landscape ? 297 : 210, pageHeight = landscape ? 210 : 297, margin = 7;
        const ratio = Math.min((pageWidth - margin*2) / bitmap.width, (pageHeight - margin*2) / bitmap.height);
        const w = bitmap.width * ratio, h = bitmap.height * ratio;
        pdf.addImage(dataUrl, "JPEG", (pageWidth-w)/2, (pageHeight-h)/2, w, h, undefined, "FAST");
        bitmap.close?.();
        setStatus(tr(`PDF তৈরি হচ্ছে: ${i+1}/${pages.length} পৃষ্ঠা`, `Building PDF: page ${i+1} of ${pages.length}`));
      }
      const result = pdf.output("blob");
      setPdfBlob(result);
      setPdfUrl(old => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(result); });
      setStatus(tr(`${pages.length} পৃষ্ঠার PDF তৈরি হয়েছে। প্রিভিউ দেখে ডাউনলোড করুন।`, `A ${pages.length}-page PDF is ready. Preview and download it.`));
    } catch (e) { setError(e?.message || tr("PDF তৈরি করা যায়নি।","Could not create PDF.")); }
    finally { setBusy(false); }
  };

  const cornerPoints = useMemo(() => (active?.corners || []).map(point => `${point.x*1000},${point.y*1000}`).join(" "), [active?.corners]);

  return <main className="container-shell max-w-5xl py-5 sm:py-8">
    <Link to="/tools" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700"><ArrowLeft size={16}/>{tr("সব টুলস","All tools")}</Link>
    <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-cyan-50 to-white p-4 sm:p-6">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-700 text-white"><Scan size={24}/></span>
        <div><h1 className="text-xl font-black text-slate-900 sm:text-2xl">{tr("স্মার্ট ডকুমেন্ট স্ক্যানার","Smart Document Scanner")}</h1><p className="mt-1 text-sm text-slate-600">{tr("কাগজ শনাক্ত, কর্নার ঠিক, ফিল্টার ও PDF তৈরি করুন।","Detect page edges, adjust corners, apply filters and create a PDF.")}</p></div>
      </header>
      <div className="p-4 sm:p-6">
        <input ref={inputRef} type="file" accept="image/*" multiple onChange={addFiles} className="hidden"/>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm font-extrabold text-slate-800">{tr("ডকুমেন্ট পৃষ্ঠা","Document pages")} <span className="text-cyan-700">({pages.length}/30)</span></p><p className="text-xs text-slate-500">{tr("একসঙ্গে ৩০টি পর্যন্ত ছবি যোগ করতে পারবেন।","Add up to 30 photos in one scan session.")}</p></div>
          <button type="button" disabled={busy || pages.length>=30} onClick={()=>inputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"><Plus size={17}/><Upload size={16}/>{tr("ছবি যোগ করুন","Add photos")}</button>
        </div>
        {busy && <div className="mt-4 flex items-center gap-2 rounded-xl bg-cyan-50 p-3 text-sm font-semibold text-cyan-800"><LoaderCircle size={17} className="animate-spin"/>{status || tr("প্রসেস হচ্ছে…","Processing…")}</div>}
        {pages.length>0 && <>
          <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {pages.map((page,index)=><button key={page.id} type="button" onClick={()=>setActiveId(page.id)} className={`relative overflow-hidden rounded-xl border-2 ${page.id===active?.id?"border-cyan-600 ring-2 ring-cyan-100":"border-slate-200"}`}>
              <img src={page.originalUrl} alt={page.file.name} className="aspect-[3/4] w-full bg-slate-100 object-cover"/>
              <span className="absolute bottom-1 left-1 rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white">{index+1}</span>
              {page.detected && <span className="absolute right-1 top-1 rounded-full bg-emerald-600 p-1 text-white"><Check size={10}/></span>}
            </button>)}
          </div>
          {active && <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)]">
            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-extrabold text-slate-800">{active.file.name}</p><p className="text-[11px] text-slate-500">{active.detected?tr("কাগজের কোণা শনাক্ত হয়েছে — প্রয়োজনে টেনে ঠিক করুন","Page detected — drag corners to adjust"):tr("অটো শনাক্ত হয়নি — চারটি নীল পয়েন্ট কাগজের কোণায় বসান","Auto-detection failed — place the four blue points on the page corners")}</p></div><div className="flex shrink-0 flex-wrap gap-1.5">
                <button type="button" onClick={detectActiveAgain} disabled={detecting||busy} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-cyan-50 px-2.5 text-[10px] font-bold text-cyan-800 disabled:opacity-50"><WandSparkles size={13}/>{detecting?tr("খুঁজছে…","Detecting…"):tr("আবার শনাক্ত","Re-detect")}</button>
                <button type="button" onClick={resetCorners} disabled={busy} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[10px] font-bold text-slate-600 disabled:opacity-50"><Crop size={13}/>{tr("কর্নার রিসেট","Reset corners")}</button>
              </div></div>
              <div className="relative mx-auto w-full overflow-hidden rounded-2xl bg-slate-950" style={{aspectRatio:`${dimensions.width}/${dimensions.height}`}}>
                <img src={active.originalUrl} alt="Document to crop" draggable="false" className="absolute inset-0 h-full w-full select-none object-fill"/>
                <svg ref={svgRef} viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 h-full w-full touch-none" onPointerMove={handlePointerMove} onPointerUp={stopDrag} onPointerCancel={stopDrag}>
                  <polygon points={cornerPoints} fill="rgba(6,182,212,.16)" stroke="#06b6d4" strokeWidth="5" vectorEffect="non-scaling-stroke"/>
                  {(active.corners||[]).map((point,index)=><g key={index}>
                    <circle cx={point.x*1000} cy={point.y*1000} r="25" fill="#fff" stroke="#0891b2" strokeWidth="8" vectorEffect="non-scaling-stroke" onPointerDown={event=>{event.preventDefault();draggingRef.current=true;setDragPoint(index);event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);}}/>
                    <circle cx={point.x*1000} cy={point.y*1000} r="7" fill="#0891b2" pointerEvents="none"/>
                  </g>)}
                </svg>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{tr("চারটি গোল পয়েন্ট টেনে কাগজের সীমানায় বসান।","Drag the four round handles to the paper edges.")}</p>
              {active.detectError && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{active.detectError}</p>}
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 p-3">
                <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-extrabold text-slate-800">{tr("স্ক্যান প্রিভিউ","Scan preview")}</h3>{previewBusy&&<LoaderCircle size={15} className="animate-spin text-cyan-700"/>}</div>
                <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-xl bg-slate-100 p-2">
                  {previewUrl?<img src={previewUrl} alt="Cropped scan preview" className="max-h-[420px] max-w-full object-contain"/>:<span className="text-xs text-slate-400">{tr("প্রিভিউ তৈরি হচ্ছে…","Preparing preview…")}</span>}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3">
                <h3 className="mb-1 text-sm font-extrabold text-slate-800">{tr("ফিল্টার নির্বাচন করুন","Choose a filter")}</h3>
                <p className="mb-3 text-[11px] text-slate-500">{tr("ছায়া কমান ফিল্টারটি অসম আলো ও হালকা ছায়ায় সাহায্য করে।","Shadow fix helps with uneven lighting and soft shadows.")}</p>
                <div className="grid grid-cols-3 gap-2">
                  {FILTERS.map(filter=><button key={filter.id} type="button" onClick={()=>updateActive({filter:filter.id})} className={`min-h-10 rounded-lg border px-2 text-xs font-bold ${active.filter===filter.id?"border-cyan-600 bg-cyan-50 text-cyan-800":"border-slate-200 text-slate-600"}`}>{tr(filter.bn,filter.en)}</button>)}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={()=>rotate(-90)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-bold"><RotateCcw size={15}/>{tr("বামে ৯০°","Left 90°")}</button>
                  <button type="button" onClick={()=>rotate(90)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-bold"><RotateCw size={15}/>{tr("ডানে ৯০°","Right 90°")}</button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={()=>movePage(-1)} disabled={activeIndex<=0} className="min-h-10 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-40"><ChevronLeft size={14} className="mr-1 inline"/>{tr("আগের পৃষ্ঠা","Move earlier")}</button>
                <button type="button" onClick={()=>movePage(1)} disabled={activeIndex===pages.length-1} className="min-h-10 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-40">{tr("পরের পৃষ্ঠা","Move later")}<ChevronRight size={14} className="ml-1 inline"/></button>
                <button type="button" onClick={()=>removePage(active.id)} className="col-span-2 min-h-10 rounded-lg border border-rose-200 text-xs font-bold text-rose-700"><Trash2 size={14} className="mr-1 inline"/>{tr("এই পৃষ্ঠা বাদ দিন","Remove this page")}</button>
              </div>
            </div>
          </div>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3">
            <p className="text-xs text-slate-600">{tr("সব পৃষ্ঠা দেখে কর্নার, ফিল্টার ও ঘোরানো ঠিক করার পর PDF তৈরি করুন।","Review every page and adjust corners, filters and rotation before creating the PDF.")}</p>
            <button type="button" disabled={busy||!pages.length||previewBusy} onClick={makePdf} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"><FileText size={17}/>{tr("PDF তৈরি করুন","Create PDF")}</button>
          </div>
        </>}
        {!pages.length && !busy && <button type="button" onClick={()=>inputRef.current?.click()} className="mt-5 flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-200 bg-cyan-50/40 p-6 text-center"><Upload size={32} className="text-cyan-700"/><span className="mt-3 text-sm font-extrabold text-slate-800">{tr("ডকুমেন্টের ছবি আপলোড করুন","Upload document photos")}</span><span className="mt-1 text-xs text-slate-500">{tr("JPG, PNG, WebP · সর্বোচ্চ ৩০টি ছবি","JPG, PNG, WebP · up to 30 images")}</span></button>}
        {status&&!busy&&<p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{status}</p>}
        {error&&<p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {pdfUrl&&<section className="mt-5 rounded-2xl border border-emerald-200 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold text-slate-900">{tr("PDF প্রিভিউ প্রস্তুত","PDF preview ready")}</h2><p className="text-xs text-slate-500">{pages.length} {tr("পৃষ্ঠা","pages")}</p></div><button type="button" onClick={()=>saveFile(pdfBlob,"digital-point-scanned-documents.pdf")} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white"><Download size={16}/>{tr("PDF ডাউনলোড","Download PDF")}</button></div>
          <iframe title="Scanned document PDF preview" src={pdfUrl} className="h-[520px] w-full rounded-xl border border-slate-200 bg-slate-100"/>
        </section>}
        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">{tr("গোপনীয়তা: ছবিগুলো আপনার ব্রাউজারেই প্রসেস হয়; সার্ভারে আপলোড করা হয় না।","Privacy: Images are processed locally in your browser and are not uploaded to our server.")}</p>
      </div>
    </section>
  </main>;
}

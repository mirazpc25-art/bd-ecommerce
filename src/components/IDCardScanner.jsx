import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CreditCard, Download, LoaderCircle, RotateCcw, RotateCw, X } from "lucide-react";
import { Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import { useLanguage } from "../context/LanguageContext";
import { detectDocumentCorners, renderDocumentScan } from "../utils/documentScanner";

const FILTERS = [
  ["auto","অটো","Auto"],["magic","ম্যাজিক কালার","Magic Color"],["color","রঙিন","Color"],
  ["enhanced","শার্প","Sharpen"],["cleanup","ডকুমেন্ট ক্লিন","Document cleanup"],
  ["color-cleanup","ডকুমেন্ট কালার ক্লিন","Document Color Cleanup"],["gray","গ্রেস্কেল","Gray"],
  ["bw","সাদা-কালো","B&W"],["light","লাইটেন","Lighten"],["dark","ডার্কেন","Darken"],["original","মূল","Original"]
];
const CARD_WIDTH_MM = 85.6;
const CARD_HEIGHT_MM = 53.98;
const getFilterPreviewStyle = (filter, adjustment) => {
  const strength = Math.max(50, Math.min(150, Number(adjustment) || 100)) / 100;
  const styles = {
    auto: "contrast(" + (1 + 0.12 * strength) + ") brightness(" + (1 + 0.035 * strength) + ")",
    magic: "saturate(" + (1 + 0.24 * strength) + ") contrast(" + (1 + 0.18 * strength) + ") brightness(" + (1 + 0.025 * strength) + ")",
    color: "saturate(" + (1 + 0.42 * strength) + ") contrast(" + (1 + 0.08 * strength) + ") brightness(" + (1 + 0.025 * strength) + ")",
    enhanced: "contrast(" + (1 + 0.2 * strength) + ")",
    cleanup: "grayscale(1) contrast(" + (1.35 * strength) + ")",
    "color-cleanup": "contrast(" + (1.13 * strength) + ") brightness(" + (1.04 * strength) + ")",
    gray: "grayscale(1)",
    bw: "grayscale(1) contrast(" + (2.2 * strength) + ")",
    light: "brightness(" + (1 + 0.16 * strength) + ") contrast(" + (1 + 0.04 * strength) + ")",
    dark: "brightness(" + Math.max(0.5, 1 - 0.12 * strength) + ") contrast(" + (1.08 * strength) + ")",
    original: "none"
  };
  return { filter: styles[filter] || "none" };
};
const blobToDataUrl = blob => new Promise((resolve,reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export default function IDCardScanner() {
  const { t } = useLanguage();
  const tr = (bn,en) => t(bn,en);
  const [sides,setSides] = useState({front:null,back:null});
  const [activeSide,setActiveSide] = useState("front");
  const [previewModes,setPreviewModes] = useState({front:"edit",back:"edit"});
  const areaSvgRefs = useRef({});
  const dragPointRef = useRef({side:null,index:-1});
  const [pdfPreviewUrl,setPdfPreviewUrl] = useState("");
  const [sideFilters,setSideFilters] = useState({front:"auto",back:"auto"});
  const [sideAdjustments,setSideAdjustments] = useState({front:100,back:100});
  const [results,setResults] = useState({front:"",back:""});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [status,setStatus] = useState("");
  const [pdfReady,setPdfReady] = useState(false);
  const frontInput = useRef(null);
  const backInput = useRef(null);
  const resultsRef = useRef({front:"",back:""});

  useEffect(()=>()=>{ Object.values(resultsRef.current).forEach(url=>url&&URL.revokeObjectURL(url)); },[]);
  useEffect(()=>()=>{ if(pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl); },[pdfPreviewUrl]);
  const setResultUrl = (side,url) => {
    const old = resultsRef.current[side];
    if(old) URL.revokeObjectURL(old);
    resultsRef.current = {...resultsRef.current,[side]:url};
    setResults(current=>({...current,[side]:url}));
  };
  const selectSide = async (side,file) => {
    if(!file) return;
    if(!file.type.startsWith("image/")) { setError(tr("JPG, PNG বা WebP ছবি নির্বাচন করুন।","Choose a JPG, PNG or WebP image.")); return; }
    let imageWidth=0,imageHeight=0;
    try { const bitmap=await createImageBitmap(file); imageWidth=bitmap.width; imageHeight=bitmap.height; bitmap.close?.(); } catch {}
    setSides(current=>({...current,[side]:{file,originalUrl:URL.createObjectURL(file),corners:null,imageWidth,imageHeight}}));
    setResultUrl(side,""); setPdfReady(false); setError(""); setStatus(tr("কার্ডের চারপাশ শনাক্ত হচ্ছে…","Detecting card edges…"));
    try {
      const corners = await detectDocumentCorners(file);
      const insetCorners=corners.map(point=>({x:Math.max(0.035,Math.min(0.965,point.x)),y:Math.max(0.035,Math.min(0.965,point.y))}));
      setSides(current=>({...current,[side]:{...current[side],file,corners:insetCorners,imageWidth:current[side]?.imageWidth||imageWidth,imageHeight:current[side]?.imageHeight||imageHeight}}));
      setStatus(tr(side==="front"?"সামনের পাশ প্রস্তুত।":"পেছনের পাশ প্রস্তুত।",side==="front"?"Front side ready.":"Back side ready."));
    } catch(e) {
      setSides(current=>({...current,[side]:{...current[side],corners:[{x:0.035,y:0.035},{x:0.965,y:0.035},{x:0.965,y:0.965},{x:0.035,y:0.965}]}}));
      setError(tr("কার্ডের সীমানা স্বয়ংক্রিয়ভাবে ধরা যায়নি। পুরো ছবি ব্যবহার করা হবে; কার্ডের চারপাশসহ ছবি দিন।","Card edges could not be detected. The full image will be used; retake with the card edges visible if needed."));
    }
  };

  useEffect(()=>{
    let cancelled=false;
    const run=async()=>{
      if(!sides.front?.corners && !sides.back?.corners) return;
      setBusy(true); setError("");
      try {
        for(const side of ["front","back"]) {
          const item=sides[side];
          if(!item?.corners) { if(!cancelled) setResultUrl(side,""); continue; }
          const blob=await renderDocumentScan(item.file,item.corners,sideFilters[side],0,sideAdjustments[side]);
          if(cancelled) return;
          setResultUrl(side,URL.createObjectURL(blob));
        }
        if(!cancelled) {setPdfReady(Boolean(sides.front?.corners&&sides.back?.corners));setStatus(tr("কার্ডের দুই পাশ প্রসেস সম্পন্ন।","Both card sides processed."));}
      } catch(e) { if(!cancelled) setError(e?.message||tr("কার্ড প্রসেস করা যায়নি।","Could not process the card.")); }
      finally { if(!cancelled) setBusy(false); }
    };
    const timer=setTimeout(run,100);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[sides.front?.file,sides.back?.file,sides.front?.corners,sides.back?.corners,sideFilters.front,sideFilters.back,sideAdjustments.front,sideAdjustments.back]);

  const updateSideCorners = (side,next) => { setSides(current=>({...current,[side]:{...current[side],corners:next}})); setPdfReady(false); };
  const rotateSideImage = async side => {
    const item=sides[side];
    if(!item?.file || busy) return;
    setError("");
    setStatus(tr("ছবি ৯০° ঘোরানো হচ্ছে…","Rotating image 90°…"));
    try {
      const bitmap=await createImageBitmap(item.file);
      const canvas=document.createElement("canvas");
      canvas.width=bitmap.height;
      canvas.height=bitmap.width;
      const context=canvas.getContext("2d");
      if(!context) throw new Error(tr("ছবি ঘোরানো যায়নি।","Could not rotate image."));
      context.translate(canvas.width/2,canvas.height/2);
      context.rotate(Math.PI/2);
      context.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);
      bitmap.close?.();
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error(tr("ছবি ঘোরানো যায়নি।","Could not rotate image."))),item.file.type==="image/png"?"image/png":"image/jpeg",0.96));
      canvas.width=0; canvas.height=0;
      const extension=blob.type==="image/png"?"png":"jpg";
      const baseName=item.file.name.replace(/\.[^.]+$/,"");
      const rotatedFile=new File([blob],`${baseName}-rotated.${extension}`,{type:blob.type,lastModified:Date.now()});
      if(item.originalUrl) URL.revokeObjectURL(item.originalUrl);
      await selectSide(side,rotatedFile);
    } catch(e) {
      setError(e?.message||tr("ছবি ঘোরানো যায়নি।","Could not rotate image."));
    }
  };
  const handleAreaPointerMove = (side,event) => {
    const drag=dragPointRef.current, svg=areaSvgRefs.current[side];
    if(drag.side!==side || drag.index<0 || !svg) return;
    const rect=svg.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    const points=sides[side]?.corners;
    if(points) updateSideCorners(side,points.map((point,index)=>index===drag.index?{x,y}:point));
  };
  const stopAreaDrag = () => { dragPointRef.current={side:null,index:-1}; };
  const resetSideArea = side => updateSideCorners(side,[{x:0.035,y:0.035},{x:0.965,y:0.035},{x:0.965,y:0.965},{x:0.035,y:0.965}]);

  useEffect(()=>{
    let cancelled=false;
    const buildPreview=async()=>{
      if(!results.front||!results.back) { setPdfPreviewUrl(""); return; }
      try {
        const [frontBlob,backBlob]=await Promise.all([fetch(results.front).then(r=>r.blob()),fetch(results.back).then(r=>r.blob())]);
        const [frontData,backData]=await Promise.all([blobToDataUrl(frontBlob),blobToDataUrl(backBlob)]);
        const pdf=new jsPDF({orientation:"p",unit:"mm",format:"a4",compress:true});
        const x=(210-CARD_WIDTH_MM)/2, firstY=68, secondY=firstY+CARD_HEIGHT_MM+18;
        pdf.addImage(frontData,"JPEG",x,firstY,CARD_WIDTH_MM,CARD_HEIGHT_MM,undefined,"FAST");
        pdf.addImage(backData,"JPEG",x,secondY,CARD_WIDTH_MM,CARD_HEIGHT_MM,undefined,"FAST");
        const url=URL.createObjectURL(pdf.output("blob"));
        if(cancelled) URL.revokeObjectURL(url); else setPdfPreviewUrl(current=>{if(current) URL.revokeObjectURL(current);return url;});
      } catch { if(!cancelled) setPdfPreviewUrl(""); }
    };
    buildPreview();
    return ()=>{cancelled=true;};
  },[results.front,results.back]);

  const exportPdf=async()=>{
    if(!results.front||!results.back) return;
    setBusy(true); setError("");
    try {
      const [frontBlob,backBlob]=await Promise.all([fetch(results.front).then(r=>r.blob()),fetch(results.back).then(r=>r.blob())]);
      const [frontData,backData]=await Promise.all([blobToDataUrl(frontBlob),blobToDataUrl(backBlob)]);
      const pdf=new jsPDF({orientation:"p",unit:"mm",format:"a4",compress:true});
      const x=(210-CARD_WIDTH_MM)/2;
      const firstY=68;
      const secondY=firstY+CARD_HEIGHT_MM+18;
      pdf.addImage(frontData,"JPEG",x,firstY,CARD_WIDTH_MM,CARD_HEIGHT_MM,undefined,"FAST");
      pdf.addImage(backData,"JPEG",x,secondY,CARD_WIDTH_MM,CARD_HEIGHT_MM,undefined,"FAST");
      pdf.save("id-card-front-back-a4.pdf");
      setStatus(tr("সামনে ও পেছনের পাশ আসল ID Card মাপে A4 PDF-এ সেভ হয়েছে।","Front and back have been saved on A4 at the original ID-card size."));
    } catch(e) {setError(e?.message||tr("PDF তৈরি করা যায়নি।","Could not create PDF."));}
    finally {setBusy(false);}
  };

  const sideCard=(side,title,subtitle,inputRef)=> {
    const item=sides[side];
    return <section className={`overflow-hidden rounded-2xl border border-slate-200 bg-white ${side===activeSide?"block":"hidden"} sm:block`}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3">
        <div><h2 className="text-sm font-black text-slate-800">{title}</h2><p className="text-[10px] text-slate-500">{subtitle}</p></div>
        {item&&<button type="button" onClick={()=>{if(sides[side]?.originalUrl) URL.revokeObjectURL(sides[side].originalUrl);setSides(current=>({...current,[side]:null}));setResultUrl(side,"");setPdfReady(false);}} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={tr("ছবি সরান","Remove image")}><X size={16}/></button>}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];e.target.value="";selectSide(side,file);}}/>
      {item?.file ? <div className="bg-slate-50 p-3">
        <div className="relative mx-auto w-full overflow-hidden rounded-lg bg-slate-900" style={{aspectRatio:item.imageWidth&&item.imageHeight?`${item.imageWidth} / ${item.imageHeight}`:"4 / 3"}}>
          <img key={`${results[side]||item.originalUrl}-${sideFilters[side]}-${sideAdjustments[side]}`} src={previewModes[side]==="processed"&&results[side]?results[side]:item.originalUrl} alt={title} draggable="false" style={previewModes[side]==="processed"?{filter:"none"}:getFilterPreviewStyle(sideFilters[side],sideAdjustments[side])} className="absolute inset-0 h-full w-full select-none object-fill"/>
          {previewModes[side]!=="processed"&&<svg ref={node=>{areaSvgRefs.current[side]=node;}} viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 h-full w-full touch-none select-none" style={{touchAction:"none"}} onPointerMove={event=>handleAreaPointerMove(side,event)} onPointerUp={stopAreaDrag} onPointerCancel={stopAreaDrag} onLostPointerCapture={stopAreaDrag}>
            <polygon points={(item.corners||[]).map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill="rgba(15,23,42,.25)" stroke="#0ea5e9" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
            {(item.corners||[]).map((p,index)=>{const px=Math.max(0,Math.min(1000,p.x*1000)),py=Math.max(0,Math.min(1000,p.y*1000));return <g key={index}><circle cx={px} cy={py} r="82" fill="transparent" onPointerDown={event=>{event.preventDefault();event.stopPropagation();dragPointRef.current={side,index};event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);}} style={{cursor:"grab",touchAction:"none"}}/><circle cx={px} cy={py} r="5.5" fill="#0284c7" stroke="white" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle cx={px} cy={py} r="3" fill="white" pointerEvents="none"/></g>;})}
          </svg>}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="truncate text-[10px] text-slate-500">{item.file.name}</p><div className="flex gap-1.5"><button type="button" onClick={()=>rotateSideImage(side)} disabled={busy} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-600 disabled:opacity-50"><RotateCw size={11} className="mr-1 inline"/>{tr("৯০° ঘোরান","Rotate 90°")}</button><button type="button" onClick={()=>{setPreviewModes(current=>({...current,[side]:"edit"}));resetSideArea(side);}} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-600"><RotateCcw size={11} className="mr-1 inline"/>{tr("এরিয়া রিসেট","Reset area")}</button><button type="button" onClick={()=>setPreviewModes(current=>({...current,[side]:current[side]==="processed"?"edit":"processed"}))} disabled={!results[side]} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-600 disabled:opacity-40">{previewModes[side]==="processed"?tr("পয়েন্টার ঠিক করুন","Edit corners"):tr("ফিল্টার প্রিভিউ","Filter preview")}</button><button type="button" onClick={()=>inputRef.current?.click()} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-600">{tr("ছবি বদলান","Change image")}</button></div></div>
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <h3 className="mb-2 text-[11px] font-extrabold text-slate-700">{tr("এই ছবির ফিল্টার","Filter for this image")}</h3>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">{FILTERS.map(([id,bn,en])=><button key={id} type="button" onClick={()=>{setSideFilters(current=>({...current,[side]:id}));setPreviewModes(current=>({...current,[side]:"processed"}));setPdfReady(false);}} className={`min-h-9 rounded-lg border px-2 py-1.5 text-[10px] font-bold ${sideFilters[side]===id?"border-emerald-600 bg-emerald-50 text-emerald-800":"border-slate-200 bg-white text-slate-600"}`}>{tr(bn,en)}</button>)}</div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-700"><label>{tr("ফিল্টারের মাত্রা","Filter strength")}</label><span className="tabular-nums">{sideAdjustments[side]}%</span></div>
          <input type="range" min="50" max="150" step="5" value={sideAdjustments[side]} disabled={busy} onChange={e=>{setSideAdjustments(current=>({...current,[side]:Number(e.target.value)}));setPreviewModes(current=>({...current,[side]:"processed"}));setPdfReady(false);}} className="mt-1.5 w-full accent-emerald-600"/>
          <div className="flex justify-between text-[9px] text-slate-400"><span>{tr("কম","Less")}</span><span>{tr("স্বাভাবিক","Normal")}</span><span>{tr("বেশি","More")}</span></div>
          <button type="button" onClick={()=>{setSideFilters(current=>({...current,[side]:"auto"}));setSideAdjustments(current=>({...current,[side]:100}));setPreviewModes(current=>({...current,[side]:"edit"}));}} disabled={busy} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600"><RotateCcw size={11}/>{tr("এই ছবির ফিল্টার রিসেট","Reset this image")}</button>
        </div>
      </div> : <button type="button" onClick={()=>inputRef.current?.click()} className="flex min-h-52 w-full flex-col items-center justify-center gap-2 bg-slate-50 p-3 text-center hover:bg-slate-100"><CreditCard size={32} className="text-brand-600"/><span className="text-xs font-bold text-slate-700">{tr("ছবি আপলোড করুন","Upload image")}</span><span className="text-[10px] text-slate-400">JPG · PNG · WebP</span></button>}
      {item?.file&&<p className="truncate border-t border-slate-100 px-3 py-2 text-[10px] text-slate-500">{item.file.name}</p>}
    </section>;
  };

  return <main className="container-shell max-w-4xl py-5 sm:py-8">
    <Link to="/tools" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:border-brand-300 hover:text-brand-700"><ArrowLeft size={16}/>{tr("সব টুলস","All tools")}</Link>
    <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-4 sm:p-6">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm"><CreditCard size={25}/></span>
        <div><h1 className="text-xl font-black text-slate-900 sm:text-2xl">{tr("ID Card Scanner","ID Card Scanner")}</h1><p className="mt-1 text-sm text-slate-600">{tr("জাতীয় পরিচয়পত্র বা ID কার্ডের সামনে-পেছনের ছবি আলাদাভাবে স্ক্যান করে একই A4 PDF-এ সেভ করুন।","Scan the front and back of an ID card separately and save both on one A4 PDF.")}</p></div>
      </header>
      <div className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-2 sm:hidden"><button type="button" onClick={()=>setActiveSide("front")} className={`rounded-xl border px-3 py-3 text-xs font-extrabold ${activeSide==="front"?"border-sky-600 bg-sky-50 text-sky-800":"border-slate-200 bg-white text-slate-600"}`}>{tr("সামনের পাশ","Front side")}</button><button type="button" onClick={()=>setActiveSide("back")} className={`rounded-xl border px-3 py-3 text-xs font-extrabold ${activeSide==="back"?"border-sky-600 bg-sky-50 text-sky-800":"border-slate-200 bg-white text-slate-600"}`}>{tr("পেছনের পাশ","Back side")}</button></div><p className="text-[11px] text-slate-500 sm:hidden">{tr("এক পাশের চারটি পয়েন্ট ঠিক করে উপরের ট্যাব থেকে অন্য পাশে যান।","Adjust the four points, then switch sides using the tabs above.")}</p><div className="grid gap-3 sm:grid-cols-2">{sideCard("front",tr("সামনের পাশ","Front side"),tr("কার্ডের সামনের ছবি দিন","Upload the front of the card"),frontInput)}{sideCard("back",tr("পেছনের পাশ","Back side"),tr("কার্ডের পেছনের ছবি দিন","Upload the back of the card"),backInput)}</div>
        <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
          <h2 className="mb-2 text-sm font-extrabold text-slate-800">{tr("চূড়ান্ত A4 PDF প্রিভিউ","Final A4 PDF preview")}</h2>
          <p className="mb-3 text-[11px] text-slate-500">{tr("ডাউনলোড করলে যে PDF পাওয়া যাবে, এখানেই সেই একই পৃষ্ঠা দেখানো হবে।","This shows the same A4 page that will be downloaded.")}</p>
          {pdfPreviewUrl ? <iframe title="A4 ID card PDF preview" src={pdfPreviewUrl} className="h-[520px] w-full rounded-lg border border-slate-200 bg-slate-100"/> : <div className="flex min-h-44 items-center justify-center rounded-lg bg-slate-50 text-center text-xs text-slate-400">{tr("সামনে ও পেছনের ছবি আপলোড করে প্রসেস সম্পন্ন করুন।","Upload and process both sides to preview the final PDF.")}</div>}
        </section>
        {busy&&<p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800"><LoaderCircle size={15} className="animate-spin"/>{tr("দুই পাশ প্রসেস করা হচ্ছে…","Processing both sides…")}</p>}
        {status&&!busy&&<p className="text-xs font-semibold text-emerald-700">{status}</p>}
        {error&&<p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-[11px] leading-5 text-blue-900">{tr("PDF সেটিং: A4 পৃষ্ঠা (210 × 297 mm)। দুই পাশই স্ট্যান্ডার্ড ID Card-এর মূল মাপ 85.6 × 53.98 mm-এ বসবে; একটি উপরে, অন্যটি নিচে থাকবে।","PDF layout: A4 page (210 × 297 mm). Both sides are placed at standard ID-card size, 85.6 × 53.98 mm, one above the other.")}</div>
        <button type="button" disabled={!pdfReady||busy||!results.front||!results.back} onClick={exportPdf} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"><Download size={17}/>{tr("দুই পাশ একসাথে A4 PDF সেভ করুন","Save both sides together as A4 PDF")}</button>
      </div>
    </section>
  </main>;
}

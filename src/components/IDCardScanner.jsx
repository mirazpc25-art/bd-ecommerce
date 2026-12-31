import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CreditCard, Download, LoaderCircle, RotateCcw, X } from "lucide-react";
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
  const [selectedSide,setSelectedSide] = useState("front");
  const areaSvgRef = useRef(null);
  const dragPointRef = useRef(-1);
  const [filter,setFilter] = useState("auto");
  const [adjustment,setAdjustment] = useState(100);
  const [results,setResults] = useState({front:"",back:""});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [status,setStatus] = useState("");
  const [pdfReady,setPdfReady] = useState(false);
  const frontInput = useRef(null);
  const backInput = useRef(null);
  const resultsRef = useRef({front:"",back:""});

  useEffect(()=>()=>{ Object.values(resultsRef.current).forEach(url=>url&&URL.revokeObjectURL(url)); },[]);
  const setResultUrl = (side,url) => {
    const old = resultsRef.current[side];
    if(old) URL.revokeObjectURL(old);
    resultsRef.current = {...resultsRef.current,[side]:url};
    setResults(current=>({...current,[side]:url}));
  };
  const selectSide = async (side,file) => {
    if(!file) return;
    if(!file.type.startsWith("image/")) { setError(tr("JPG, PNG বা WebP ছবি নির্বাচন করুন।","Choose a JPG, PNG or WebP image.")); return; }
    setSelectedSide(side);
    setSides(current=>({...current,[side]:{file,originalUrl:URL.createObjectURL(file),corners:null}}));
    setResultUrl(side,""); setPdfReady(false); setError(""); setStatus(tr("কার্ডের চারপাশ শনাক্ত হচ্ছে…","Detecting card edges…"));
    try {
      const corners = await detectDocumentCorners(file);
      setSides(current=>({...current,[side]:{file,corners}}));
      setStatus(tr(side==="front"?"সামনের পাশ প্রস্তুত।":"পেছনের পাশ প্রস্তুত।",side==="front"?"Front side ready.":"Back side ready."));
    } catch(e) {
      setSides(current=>({...current,[side]:{...current[side],corners:[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}]}}));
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
          const blob=await renderDocumentScan(item.file,item.corners,filter,0,adjustment);
          if(cancelled) return;
          setResultUrl(side,URL.createObjectURL(blob));
        }
        if(!cancelled) {setPdfReady(Boolean(sides.front?.corners&&sides.back?.corners));setStatus(tr("কার্ডের দুই পাশ প্রসেস সম্পন্ন।","Both card sides processed."));}
      } catch(e) { if(!cancelled) setError(e?.message||tr("কার্ড প্রসেস করা যায়নি।","Could not process the card.")); }
      finally { if(!cancelled) setBusy(false); }
    };
    const timer=setTimeout(run,100);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[sides.front?.file,sides.back?.file,sides.front?.corners,sides.back?.corners,filter,adjustment]);

  const updateSelectedCorners = next => setSides(current=>({...current,[selectedSide]:{...current[selectedSide],corners:next}}));
  const handleAreaPointerMove = event => {
    if(dragPointRef.current<0 || !areaSvgRef.current) return;
    const rect=areaSvgRef.current.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    const points=sides[selectedSide]?.corners;
    if(points) updateSelectedCorners(points.map((point,index)=>index===dragPointRef.current?{x,y}:point));
  };
  const stopAreaDrag = () => { dragPointRef.current=-1; };
  const resetSelectedArea = () => updateSelectedCorners([{x:.04,y:.04},{x:.96,y:.04},{x:.96,y:.96},{x:.04,y:.96}]);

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
    return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3">
        <div><h2 className="text-sm font-black text-slate-800">{title}</h2><p className="text-[10px] text-slate-500">{subtitle}</p></div>
        {item&&<button type="button" onClick={()=>{if(sides[side]?.originalUrl) URL.revokeObjectURL(sides[side].originalUrl);setSides(current=>({...current,[side]:null}));setResultUrl(side,"");setPdfReady(false);}} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={tr("ছবি সরান","Remove image")}><X size={16}/></button>}
      </div>
      <button type="button" onClick={()=>{setSelectedSide(side);inputRef.current?.click();}} className="flex min-h-52 w-full flex-col items-center justify-center gap-2 bg-slate-50 p-3 text-center hover:bg-slate-100">
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];e.target.value="";selectSide(side,file);}}/>
        {item?.file?<img src={item.originalUrl} alt={title} className="max-h-56 w-full rounded-lg object-contain"/>:<><CreditCard size={32} className="text-brand-600"/><span className="text-xs font-bold text-slate-700">{tr("ছবি আপলোড করুন","Upload image")}</span><span className="text-[10px] text-slate-400">JPG · PNG · WebP</span></>}
      </button>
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
        <div className="grid gap-3 sm:grid-cols-2">{sideCard("front",tr("সামনের পাশ","Front side"),tr("কার্ডের সামনের ছবি দিন","Upload the front of the card"),frontInput)}{sideCard("back",tr("পেছনের পাশ","Back side"),tr("কার্ডের পেছনের ছবি দিন","Upload the back of the card"),backInput)}</div>
        <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-sm font-extrabold text-slate-800">{tr("কাস্টম এরিয়া সিলেক্ট করুন","Custom area selection")}</h2><p className="text-[11px] text-slate-500">{tr("সামনে বা পেছনের পাশ বেছে নিয়ে নীল চারটি পয়েন্ট টেনে কার্ডের সীমানা ঠিক করুন।","Choose a side and drag the four handles to fit the card edges.")}</p></div>
            <div className="flex gap-1.5"><button type="button" onClick={()=>setSelectedSide("front")} className={`rounded-lg px-3 py-2 text-xs font-bold ${selectedSide==="front"?"bg-emerald-700 text-white":"bg-slate-100 text-slate-600"}`}>{tr("সামনে","Front")}</button><button type="button" onClick={()=>setSelectedSide("back")} className={`rounded-lg px-3 py-2 text-xs font-bold ${selectedSide==="back"?"bg-emerald-700 text-white":"bg-slate-100 text-slate-600"}`}>{tr("পেছনে","Back")}</button></div>
          </div>
          {sides[selectedSide]?.file ? <div className="mx-auto max-w-2xl"><div className="relative overflow-hidden rounded-xl bg-slate-950" style={{aspectRatio:"4 / 3"}}>
            <img src={sides[selectedSide].originalUrl} alt={tr("মূল ID কার্ড ছবি","Original ID card image")} draggable="false" className="absolute inset-0 h-full w-full select-none object-fill"/>
            <svg ref={areaSvgRef} viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 h-full w-full touch-none" onPointerMove={handleAreaPointerMove} onPointerUp={stopAreaDrag} onPointerCancel={stopAreaDrag} onLostPointerCapture={stopAreaDrag}>
              <polygon points={(sides[selectedSide].corners||[]).map(p=>`${p.x*1000},${p.y*1000}`).join(" ")} fill="rgba(15,23,42,.25)" stroke="#059669" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
              {(sides[selectedSide].corners||[]).map((p,index)=><g key={index}><circle cx={p.x*1000} cy={p.y*1000} r="42" fill="transparent" onPointerDown={event=>{event.preventDefault();dragPointRef.current=index;event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);}} style={{cursor:"grab",touchAction:"none"}}/><circle cx={p.x*1000} cy={p.y*1000} r="4" fill="#059669" pointerEvents="none"/></g>)}
            </svg></div><div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500"><span>{tr("চারটি পয়েন্ট টেনে কার্ডের চার কোণায় বসান।","Drag each handle to a card corner.")}</span><button type="button" onClick={resetSelectedArea} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold text-slate-600"><RotateCcw size={12}/>{tr("এরিয়া রিসেট","Reset area")}</button></div></div> : <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">{tr("প্রথমে নির্বাচিত পাশের ছবি আপলোড করুন।","Upload the selected side first.")}</p>}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
          <h2 className="mb-3 text-xs font-extrabold text-slate-700">{tr("স্ক্যান ফিল্টার","Scan filter")}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{FILTERS.map(([id,bn,en])=><button key={id} type="button" onClick={()=>{setFilter(id);setPdfReady(false);}} className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-bold ${filter===id?"border-emerald-600 bg-emerald-50 text-emerald-800":"border-slate-200 bg-white text-slate-600"}`}>{tr(bn,en)}</button>)}</div>
          <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-700"><label htmlFor="id-card-strength">{tr("ফিল্টার কনট্রাস্ট / মাত্রা","Filter contrast / strength")}</label><span className="tabular-nums">{adjustment}%</span></div>
          <input id="id-card-strength" type="range" min="50" max="150" step="5" value={adjustment} disabled={busy} onChange={e=>{setAdjustment(Number(e.target.value));setPdfReady(false);}} className="mt-2 w-full accent-emerald-600"/>
          <div className="flex justify-between text-[10px] text-slate-400"><span>{tr("কম","Less")}</span><span>{tr("স্বাভাবিক","Normal")}</span><span>{tr("বেশি","More")}</span></div>
          <button type="button" onClick={()=>{setFilter("auto");setAdjustment(100);}} disabled={busy} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600"><RotateCcw size={13}/>{tr("রিসেট","Reset")}</button>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
          <h2 className="mb-3 text-sm font-extrabold text-slate-800">{tr("প্রসেস করা স্ক্যান প্রিভিউ","Processed scan preview")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["front","back"]).map(side=><div key={side} className="rounded-xl bg-slate-50 p-2"><p className="mb-2 text-xs font-bold text-slate-600">{side==="front"?tr("সামনের পাশ","Front side"):tr("পেছনের পাশ","Back side")}</p>
              {results[side]?<img src={results[side]} alt={side==="front"?"Processed front":"Processed back"} className="max-h-48 w-full rounded-lg object-contain"/>:<p className="flex min-h-28 items-center justify-center text-xs text-slate-400">{tr("ছবি আপলোড করুন","Upload an image")}</p>}
            </div>)}
          </div>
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

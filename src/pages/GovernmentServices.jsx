import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search, ArrowRight, ArrowLeft, ExternalLink, ShieldCheck, FileText, Clock3, CheckCircle2, AlertCircle, Landmark, IdCard, Baby, BookOpen, FileCheck, ChevronRight, CarFront, Receipt, Building2 } from "lucide-react";
import governmentServices from "../data/government-services";

const iconMap = { "id-card": IdCard, baby: Baby, "book-open": BookOpen, "file-check": FileCheck, landmark: Landmark, car: CarFront, shield: ShieldCheck, receipt: Receipt, building: Building2, file: FileText };
const categories = ["সব সেবা", ...new Set(governmentServices.map(item => item.category))];

function OfficialLink({ item }) {
  return <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">{item.label}<ExternalLink size={15}/></a>;
}

function ServiceDetail({ service }) {
  const Icon = iconMap[service.icon] || FileText;
  return <article className="container-shell max-w-4xl py-4 sm:py-6">
    <Link to="/government-services" className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900"><ArrowLeft size={17}/> সব সরকারি সেবা</Link>
    <div className="mt-3 rounded-3xl border border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-800"><span className="rounded-full bg-white px-3 py-1.5">{service.category}</span><span className="rounded-full bg-white px-3 py-1.5">সর্বশেষ যাচাই: {service.updatedAt}</span></div>
      <div className="mt-3 flex items-start gap-4"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-700 text-white"><Icon size={27}/></span><div><h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">{service.title}</h1><p className="mt-2 text-sm leading-7 text-slate-600">{service.intro}</p></div></div>
      <div className="mt-3 rounded-2xl border border-emerald-200 bg-white/90 p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">অফিসিয়াল কর্তৃপক্ষ</p><p className="mt-1 font-bold text-slate-800">{service.officialName}</p><a href={service.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 break-all text-sm font-bold text-emerald-700 hover:underline">{service.officialUrl}<ExternalLink size={14}/></a></div>
    </div>

    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"><h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><FileText className="text-emerald-700" size={20}/> প্রয়োজনীয় কাগজপত্র ও তথ্য</h2><p className="mt-1 text-xs leading-5 text-slate-500">আবেদনের আগে নিচের কাগজপত্র/তথ্য প্রস্তুত রাখুন। আবেদন ধরন ও ব্যক্তিভেদে অতিরিক্ত নথি লাগতে পারে।</p><ul className="mt-2 space-y-2">{(service.documents || service.before).map((line,i)=><li key={i} className="flex gap-2.5 text-sm leading-6 text-slate-600"><CheckCircle2 size={17} className="mt-1 shrink-0 text-emerald-600"/><span>{line}</span></li>)}</ul></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Clock3 className="text-emerald-700" size={20}/> ধাপে ধাপে প্রক্রিয়া</h2><ol className="mt-2 space-y-2">{service.steps.map((line,i)=><li key={i} className="flex gap-3 text-sm leading-6 text-slate-600"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-800">{i+1}</span><span className="pt-0.5">{line}</span></li>)}</ol></section>
    </div>


    {service.guideHelp && <div className="mt-4 space-y-3">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><h2 className="text-lg font-extrabold text-slate-900">এই সেবাটি কোন কোন কাজে লাগে?</h2><p className="mt-2 text-sm leading-7 text-slate-600">{service.guideHelp.purpose}</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{service.guideHelp.scenarios.map((item,i)=><div key={i} className="rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{item}</div>)}</div></section>
      <section className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 sm:p-5"><h2 className="text-lg font-extrabold text-slate-900">কাগজপত্র প্রস্তুত করার বিস্তারিত তালিকা</h2><p className="mt-1 text-xs leading-5 text-slate-500">নিচের তালিকা প্রস্তুতির সহায়ক। আপনার আবেদন ধরন অনুযায়ী সরকারি পোর্টালে প্রদর্শিত চূড়ান্ত তালিকাই অনুসরণ করবেন।</p><ul className="mt-3 space-y-2">{service.guideHelp.checklist.map((item,i)=><li key={i} className="flex gap-2.5 text-sm leading-6 text-slate-700"><CheckCircle2 size={17} className="mt-1 shrink-0 text-sky-700"/><span>{item}</span></li>)}</ul></section>
      <div className="grid gap-3 sm:grid-cols-2"><section className="rounded-2xl border border-violet-200 bg-violet-50/40 p-4"><h2 className="font-extrabold text-slate-900">আবেদনের আগে যা মিলিয়ে নেবেন</h2><ul className="mt-2 space-y-2">{service.guideHelp.verify.map((item,i)=><li key={i} className="text-sm leading-6 text-slate-700">• {item}</li>)}</ul></section><section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4"><h2 className="font-extrabold text-slate-900">আবেদন জমার পর করণীয়</h2><ul className="mt-2 space-y-2">{service.guideHelp.after.map((item,i)=><li key={i} className="text-sm leading-6 text-slate-700">• {item}</li>)}</ul></section></div>
      <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4"><h2 className="font-extrabold text-rose-900">যে ভুলগুলো এড়িয়ে চলবেন</h2><ul className="mt-2 space-y-2">{service.guideHelp.pitfalls.map((item,i)=><li key={i} className="text-sm leading-6 text-rose-950/80">• {item}</li>)}</ul></section>
    </div>}

    <section className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4"><h2 className="flex items-center gap-2 text-lg font-extrabold text-amber-900"><AlertCircle size={20}/> গুরুত্বপূর্ণ সতর্কতা</h2><ul className="mt-2 space-y-1.5">{service.notes.map((line,i)=><li key={i} className="text-sm leading-6 text-amber-950/80">• {line}</li>)}</ul></section>

    <section className="mt-3 rounded-2xl border border-slate-200 bg-white p-4"><h2 className="text-lg font-extrabold text-slate-900">অফিসিয়াল ওয়েবসাইট ও প্রয়োজনীয় লিংক</h2><p className="mt-1 text-sm text-slate-500">আবেদন, ফি ও সর্বশেষ নিয়মের জন্য সরকারি উৎসই অনুসরণ করুন।</p><div className="mt-4 flex flex-wrap gap-2.5">{service.links.map(link=><OfficialLink key={link.url} item={link}/>)}</div><p className="mt-4 text-sm leading-6 text-slate-500">{service.contact}</p></section>

    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-500"><ShieldCheck size={17} className="mb-2 text-emerald-700"/>এই গাইডটি সাধারণ তথ্যের জন্য। Digital Point কোনো সরকারি কর্তৃপক্ষ নয় এবং আবেদন অনুমোদন, সরকারি ফি, সময়সীমা বা ফলাফলের নিশ্চয়তা দেয় না। নিয়ম পরিবর্তিত হতে পারে—আবেদনের আগে সংশ্লিষ্ট সরকারি পোর্টালের সর্বশেষ নির্দেশনা যাচাই করুন। তথ্য সর্বশেষ যাচাই: {service.updatedAt}।</div>
  </article>;
}

export default function GovernmentServices() {
  const { slug } = useParams();
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("সব সেবা");
  const service = slug ? governmentServices.find(item => item.slug === slug) : null;
  useEffect(() => { document.title = service ? service.title + " | সরকারি সেবা গাইড | Digital Point" : "বাংলাদেশের সরকারি সেবা গাইড | Digital Point"; const meta = document.querySelector("meta[name=description]"); if (meta) meta.content = service ? service.short : "বাংলাদেশের সরকারি সেবার নিয়ম, প্রয়োজনীয় প্রস্তুতি, আবেদন প্রক্রিয়া ও অফিসিয়াল লিংক সহজ বাংলায় জানুন।"; }, [service]);
  const filtered = useMemo(() => governmentServices.filter(item => (category === "সব সেবা" || item.category === category) && (item.title+" "+item.short+" "+item.category).toLowerCase().includes(query.trim().toLowerCase())),[category,query]);

  if (slug) return service ? <ServiceDetail service={service}/> : <main className="container-shell py-10 text-center"><h1 className="text-2xl font-extrabold">সেবাটি পাওয়া যায়নি</h1><Link to="/government-services" className="mt-4 inline-flex items-center gap-2 font-bold text-emerald-700">সব সরকারি সেবা দেখুন<ArrowRight size={16}/></Link></main>;

  return <section className="container-shell py-3 sm:py-5">
    <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-800 px-3.5 py-3 text-white sm:px-5 sm:py-3.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-emerald-100"><Landmark size={13}/> সরকারি সেবা গাইড</span>
          <h1 className="mt-1.5 text-xl font-extrabold leading-tight sm:text-2xl">সরকারি সেবা বুঝুন, সঠিকভাবে এগিয়ে যান</h1>
          <p className="mt-1 text-[11px] leading-5 text-emerald-50/85 sm:text-xs">প্রয়োজনীয় কাগজপত্র, আবেদন প্রক্রিয়া ও অফিসিয়াল লিংক—এক জায়গায়।</p>
        </div>
        <div className="flex w-full shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2 text-slate-500 shadow sm:w-[min(38%,320px)]"><Search size={17} className="shrink-0"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="সেবা খুঁজুন..." className="w-full min-w-0 border-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400" aria-label="সরকারি সেবা খুঁজুন"/></div>
      </div>
      <p className="mt-2 border-t border-white/10 pt-1.5 text-[10px] text-emerald-100/75">তথ্যভিত্তিক গাইড · আবেদন সরাসরি সরকারি পোর্টালে</p>
    </div>

    <div className="mt-2.5 overflow-x-auto pb-1"><div className="flex w-max min-w-full gap-1.5">{categories.map(item=><button key={item} type="button" onClick={()=>setCategory(item)} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${category===item?"border-emerald-700 bg-emerald-700 text-white":"border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800"}`}>{item}</button>)}</div></div>

    <div className="mt-3 flex items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">সরকারি সেবা নির্দেশিকা</p><h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">আপনার প্রয়োজনীয় তথ্য খুঁজুন</h2></div><span className="text-xs text-slate-500">{filtered.length}টি গাইড</span></div>
    {filtered.length ? <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(item=>{const Icon=iconMap[item.icon]||FileText;return <article key={item.slug} className="flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"><div className="flex items-start justify-between"><span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Icon size={19}/></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">{item.category}</span></div><h3 className="mt-2 text-base font-extrabold text-slate-900">{item.title}</h3><p className="mt-1 flex-1 text-xs leading-5 text-slate-500">{item.short}</p><div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2"><span className="text-[11px] text-slate-400">আপডেট: {item.updatedAt}</span><Link to={`/government-services/${item.slug}`} className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-700 hover:text-emerald-900">বিস্তারিত<ChevronRight size={16}/></Link></div></article>;})}</div>:<div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500">কোনো সেবা পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।</div>}

    <div className="mt-4 grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"><h3 className="font-extrabold text-emerald-950">কীভাবে এই গাইড ব্যবহার করবেন?</h3><p className="mt-2 text-sm leading-6 text-emerald-900/75">প্রথমে আপনার প্রয়োজনীয় সেবাটি নির্বাচন করুন। প্রয়োজনীয় প্রস্তুতি ও ধাপগুলো পড়ুন, তারপর অফিসিয়াল সরকারি লিংকে গিয়ে আবেদন করুন।</p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="font-extrabold text-slate-900">তথ্যের নির্ভরযোগ্যতা</h3><p className="mt-2 text-sm leading-6 text-slate-600">গাইডে সরকারি পোর্টাল ও কর্তৃপক্ষের লিংক দেওয়া হয়েছে। ফি, যোগ্যতা, কাগজপত্র ও সময়সীমা পরিবর্তিত হতে পারে—চূড়ান্ত তথ্য সরকারি উৎস থেকে যাচাই করুন।</p></div></div>
  </section>;
}

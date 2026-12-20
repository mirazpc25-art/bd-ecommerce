import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search, ArrowRight, ArrowLeft, ExternalLink, ShieldCheck, FileText, Clock3, CheckCircle2, AlertCircle, Landmark, IdCard, Baby, BookOpen, FileCheck, ChevronRight, CarFront, Receipt, Building2, Store, LandPlot, Calculator, Trees, Siren, Flame, PanelsTopLeft, TrainFront, Wrench, Route, TicketCheck, Zap, Cable, FlameKindling, Droplets, MessageSquareWarning, FileQuestion, Scale, Gavel, GraduationCap, BadgeCheck, HandHeart, UsersRound, Tractor, Fish, Beef, ClipboardList, MapPinned, ContactRound, FilePenLine, Flower2, HeartHandshake, FileX2, House, Users, DraftingCompass, Map, Handshake, Network, Copyright, Lightbulb, Shapes, PackageOpen, Ship, Award, Utensils, Pill, Factory, Gauge, BriefcaseBusiness, Plane, Banknote, HelpingHand, Presentation, School, ClipboardCheck, University, ScrollText, Hammer, Wallet, Stethoscope, HeartPulse, Hospital, Microscope, CreditCard, ShoppingBasket, LifeBuoy, Accessibility, Sprout, Flower, SprayCan, Cog, FileUser, Fingerprint, PlaneTakeoff, Smartphone, ScanSearch, MessageSquareText, Percent, Stamp, Briefcase, RefreshCw, Car, Fuel, FileHeart, Files, BookMarked, HousePlus, PlugZap, WalletCards, BookOpenCheck, PersonStanding, UserRoundCheck } from "lucide-react";
import governmentServices from "../data/government-services";

const iconMap = { "Store": Store, "LandPlot": LandPlot, "Calculator": Calculator, "CarFront": CarFront, "ShieldCheck": ShieldCheck, "Trees": Trees, "Siren": Siren, "Flame": Flame, "PanelsTopLeft": PanelsTopLeft, "TrainFront": TrainFront, "Wrench": Wrench, "Route": Route, "TicketCheck": TicketCheck, "Zap": Zap, "Cable": Cable, "FlameKindling": FlameKindling, "Droplets": Droplets, "MessageSquareWarning": MessageSquareWarning, "FileQuestion": FileQuestion, "Scale": Scale, "Gavel": Gavel, "GraduationCap": GraduationCap, "BadgeCheck": BadgeCheck, "HandHeart": HandHeart, "UsersRound": UsersRound, "Tractor": Tractor, "Fish": Fish, "Beef": Beef, "ClipboardList": ClipboardList, "MapPinned": MapPinned, "ContactRound": ContactRound, "FilePenLine": FilePenLine, "Flower2": Flower2, "HeartHandshake": HeartHandshake, "FileX2": FileX2, "House": House, "Users": Users, "DraftingCompass": DraftingCompass, "Building2": Building2, "Map": Map, "Handshake": Handshake, "Network": Network, "Copyright": Copyright, "Lightbulb": Lightbulb, "Shapes": Shapes, "PackageOpen": PackageOpen, "Ship": Ship, "Award": Award, "Utensils": Utensils, "Pill": Pill, "Factory": Factory, "Gauge": Gauge, "BriefcaseBusiness": BriefcaseBusiness, "Plane": Plane, "Banknote": Banknote, "HelpingHand": HelpingHand, "Presentation": Presentation, "School": School, "ClipboardCheck": ClipboardCheck, "University": University, "ScrollText": ScrollText, "Hammer": Hammer, "Wallet": Wallet, "Stethoscope": Stethoscope, "HeartPulse": HeartPulse, "Hospital": Hospital, "Microscope": Microscope, "CreditCard": CreditCard, "ShoppingBasket": ShoppingBasket, "LifeBuoy": LifeBuoy, "Accessibility": Accessibility, "Sprout": Sprout, "Flower": Flower, "SprayCan": SprayCan, "Cog": Cog, "FileUser": FileUser, "Fingerprint": Fingerprint, "Baby": Baby, "PlaneTakeoff": PlaneTakeoff, "Receipt": Receipt, "Smartphone": Smartphone, "ScanSearch": ScanSearch, "MessageSquareText": MessageSquareText, "Percent": Percent, "Stamp": Stamp, "Briefcase": Briefcase, "RefreshCw": RefreshCw, "Car": Car, "Fuel": Fuel, "FileCheck": FileCheck, "FileHeart": FileHeart, "Files": Files, "BookMarked": BookMarked, "HousePlus": HousePlus, "PlugZap": PlugZap, "WalletCards": WalletCards, "BookOpenCheck": BookOpenCheck, "BookOpen": BookOpen, "PersonStanding": PersonStanding, "UserRoundCheck": UserRoundCheck };
const categories = ["সব সেবা", ...new Set(governmentServices.map(item => item.category))];

function OfficialLink({ item }) {
  return <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">{item.label}<ExternalLink size={15}/></a>;
}

function ServiceDetail({ service }) {
  const Icon = iconMap[service.icon] || FileText;
  const guide = service.guideHelp;
  const SectionTitle = ({ eyebrow, children, icon: SectionIcon }) => <div className="mb-4 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><SectionIcon size={20}/></span><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">{eyebrow}</p><h2 className="mt-0.5 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{children}</h2></div></div>;
  const InfoList = ({ items, tone = "emerald" }) => <ul className="space-y-2.5">{(items || []).map((item,i)=><li key={i} className="flex gap-3 rounded-xl bg-white/80 p-3 text-sm leading-6 text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,.04)]"><span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${tone === "sky" ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"}`}>{i+1}</span><span>{item}</span></li>)}</ul>;
  return <article className="container-shell max-w-5xl py-4 sm:py-7">
    <Link to="/government-services" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft size={16}/> সব সরকারি সেবা</Link>

    <header className="relative mt-4 overflow-hidden rounded-[1.6rem] border border-emerald-100 bg-gradient-to-br from-[#f0fdf7] via-white to-[#eff8ff] p-4 shadow-sm sm:p-6">
      <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-emerald-100/60 blur-2xl"/>
      <div className="absolute bottom-0 right-8 h-20 w-20 rounded-full bg-sky-100/70 blur-2xl"/>
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800"><Icon size={13}/>{service.category}</span>
          <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-slate-500">গাইড সম্পাদনা: {service.updatedAt}</span>
        </div>
        <div className="mt-4 flex items-start gap-3.5 sm:mt-5 sm:gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-700 text-white shadow-md shadow-emerald-900/15 sm:h-14 sm:w-14"><Icon size={26}/></span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700">সরকারি সেবা নির্দেশিকা</p>
            <h1 className="mt-1 text-xl font-black leading-snug tracking-tight text-slate-900 sm:text-3xl">{service.title}</h1>
          </div>
        </div>
        <p className="mt-4 max-w-3xl border-l-[3px] border-emerald-300 pl-3 text-sm leading-7 text-slate-600 sm:mt-3 sm:text-[15px]">{service.intro}</p>
        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-white bg-white/85 p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">সংশ্লিষ্ট সরকারি কর্তৃপক্ষ</p><p className="mt-1 text-sm font-bold text-slate-800">{service.officialName}</p></div>
          <a href={service.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800">সরকারি ওয়েবসাইটে যান <ExternalLink size={14} className="shrink-0"/></a>
        </div>
      </div>
    </header>

    <nav aria-label="এই গাইডের অংশ" className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-emerald-50/70 px-4 py-3">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">গাইড নেভিগেশন</p><h2 className="mt-0.5 text-sm font-extrabold text-slate-900 sm:text-base">কাগজপত্র, যোগ্যতা, ফি বা আবেদন ধাপে সরাসরি যান</h2></div>
        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">দ্রুত যান <ChevronRight size={12} className="ml-0.5 inline"/></span>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 sm:gap-3 sm:p-4">
        {[[ "#documents","কাগজপত্র ও তথ্য",FileText,"০১"],["#steps","আবেদন প্রক্রিয়া",Clock3,"০২"],["#eligibility","কারা আবেদন করবেন",ShieldCheck,"০৩"],["#fees","সরকারি ফি",Receipt,"০৪"],...(guide ? [["#details","বিস্তারিত প্রস্তুতি",BookOpen,"০৫"]] : []),["#official-links","সরকারি লিংক",Landmark,guide ? "০৬" : "০৫"]].map(([href,label,NavIcon,num])=><a key={href} href={href} className="group flex min-h-[76px] items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm transition group-hover:bg-emerald-700 group-hover:text-white"><NavIcon size={18}/></span><span className="min-w-0"><span className="block text-[9px] font-extrabold tracking-wider text-slate-400">{num}</span><span className="mt-0.5 block text-xs font-extrabold leading-snug text-slate-800 group-hover:text-emerald-800">{label}</span></span><ChevronRight size={14} className="ml-auto shrink-0 text-slate-300 group-hover:text-emerald-700"/></a>)}
      </div>
    </nav>

    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <section id="documents" className="scroll-mt-24 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5">
        <SectionTitle eyebrow="প্রস্তুতি · ০১" icon={FileText}>প্রয়োজনীয় কাগজপত্র ও প্রস্তুতির বিস্তারিত তালিকা</SectionTitle>
        <p className="mb-4 rounded-xl border border-emerald-100 bg-white/80 px-3 py-2.5 text-xs leading-5 text-slate-600">আবেদন শুরু করার আগে প্রয়োজনীয় কাগজপত্র, ব্যক্তিগত তথ্য ও প্রস্তুতির বিষয়গুলো এক জায়গায় গুছিয়ে নিন। আবেদন ধরন বা ব্যক্তির অবস্থাভেদে অতিরিক্ত নথি চাইতে পারে।</p>
        <div>
          <h3 className="mb-2 text-sm font-extrabold text-emerald-900">প্রয়োজনীয় তথ্য ও কাগজপত্র</h3>
          <InfoList items={guide?.checklist?.length ? guide.checklist : (service.documents?.length ? service.documents : service.before)}/>
        </div>
      </section>
      <section id="steps" className="scroll-mt-24 rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4 sm:p-5">
        <SectionTitle eyebrow="আবেদন · ০২" icon={Clock3}>ধাপে ধাপে আবেদন প্রক্রিয়া</SectionTitle>
        <ol className="relative space-y-3 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-sky-200">{service.steps.map((line,i)=><li key={i} className="relative flex gap-3"><span className="z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-white bg-sky-700 text-xs font-extrabold text-white shadow-sm">{i+1}</span><div className="flex-1 rounded-xl border border-sky-100 bg-white/90 p-3 text-sm leading-6 text-slate-700">{line}</div></li>)}</ol>
      </section>
    </div>

    <div className="mt-5 grid gap-4 md:grid-cols-2">
      <section id="eligibility" className="scroll-mt-24 rounded-3xl border border-violet-200 bg-violet-50/60 p-4 sm:p-5">
        <SectionTitle eyebrow="যোগ্যতা" icon={ShieldCheck}>কারা এই সেবার জন্য আবেদন করতে পারবেন?</SectionTitle>
        <p className="text-sm leading-7 text-slate-700">{service.eligibilityInfo}</p>
        <a href={service.eligibilitySourceUrl || service.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-violet-800 underline underline-offset-4">সরকারি যোগ্যতার নির্দেশনা দেখুন <ExternalLink size={13}/></a>
      </section>
      <section id="fees" className="scroll-mt-24 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
        <SectionTitle eyebrow="সরকারি ফি" icon={Receipt}>আবেদন করতে কত টাকা লাগবে?</SectionTitle>
        <p className="text-sm leading-7 text-slate-700">{service.feeInfo}</p>
        <a href={service.feeSourceUrl || service.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-amber-900 underline underline-offset-4">সরকারি ফি-তালিকা/ক্যালকুলেটর দেখুন <ExternalLink size={13}/></a>
        <p className="mt-3 border-t border-amber-200 pt-2 text-[11px] leading-5 text-amber-950/75">ফি পরিবর্তন হতে পারে। টাকা জমা দেওয়ার আগে সরকারি পোর্টালের সর্বশেষ চালান/পেমেন্ট স্ক্রিনের অঙ্ক মিলিয়ে নিন।</p>
      </section>
    </div>

    {guide && <div id="details" className="scroll-mt-24 mt-5 space-y-4">
      <div className="flex items-center gap-3 px-1"><span className="h-8 w-1.5 rounded-full bg-emerald-600"/><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">আরও জানুন</p><h2 className="text-xl font-black text-slate-900 sm:text-2xl">আবেদনের আগে থেকে পরে—সম্পূর্ণ প্রস্তুতি</h2></div></div>
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle eyebrow="কেন প্রয়োজন" icon={BookOpen}>এই সেবাটি কোন কোন কাজে লাগে?</SectionTitle><p className="text-sm leading-7 text-slate-600">{guide.purpose}</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{guide.scenarios.map((item,i)=><div key={i} className="flex gap-3 rounded-2xl bg-slate-50 p-3.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-xs font-extrabold text-slate-700 shadow-sm">{i+1}</span><p className="text-sm leading-6 text-slate-700">{item}</p></div>)}</div></section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-violet-200 bg-violet-50/60 p-4 sm:p-5"><SectionTitle eyebrow="জমা দেওয়ার আগে" icon={CheckCircle2}>আবেদনের আগে যা মিলিয়ে নেবেন</SectionTitle><InfoList items={guide.verify} tone="sky"/></section>
      </div>
      <section className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 sm:p-5"><SectionTitle eyebrow="সতর্ক থাকুন" icon={AlertCircle}>যে ভুলগুলো এড়িয়ে চলবেন</SectionTitle><ul className="grid gap-2 sm:grid-cols-2">{guide.pitfalls.map((item,i)=><li key={i} className="flex gap-2.5 rounded-xl border border-rose-100 bg-white/80 p-3 text-sm leading-6 text-rose-950/85"><AlertCircle size={16} className="mt-1 shrink-0 text-rose-600"/><span>{item}</span></li>)}</ul></section>
    </div>}

    {service.postSubmissionActions?.length > 0 && <section className="mt-5 rounded-3xl border border-teal-200 bg-teal-50/60 p-4 sm:p-5"><SectionTitle eyebrow="আবেদন সম্পন্ন হলে" icon={ShieldCheck}>আবেদন জমার পর করণীয়</SectionTitle><InfoList items={service.postSubmissionActions}/></section>}

    <section className="mt-5 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5"><SectionTitle eyebrow="গুরুত্বপূর্ণ" icon={AlertCircle}>আবেদনের আগে এই সতর্কতাগুলো পড়ুন</SectionTitle><ul className="space-y-2">{service.notes.map((line,i)=><li key={i} className="flex gap-2.5 text-sm leading-6 text-amber-950/85"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600"/><span>{line}</span></li>)}</ul></section>

    <section id="official-links" className="scroll-mt-24 mt-5 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5"><SectionTitle eyebrow="সরকারি উৎস" icon={Landmark}>অফিসিয়াল ওয়েবসাইট ও প্রয়োজনীয় লিংক</SectionTitle><p className="text-sm leading-6 text-slate-600">আবেদন জমা, ফি পরিশোধ এবং সর্বশেষ নিয়ম যাচাই করতে নিচের সরকারি লিংকগুলো ব্যবহার করুন।</p><div className="mt-4 flex flex-wrap gap-2.5">{service.links.map(link=><OfficialLink key={link.url} item={link}/>)}</div><p className="mt-4 border-t border-emerald-100 pt-3 text-sm leading-6 text-slate-600">{service.contact}</p></section>

    <footer className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"><div className="flex items-start gap-3"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-emerald-700"/><div><h2 className="text-sm font-extrabold text-slate-800">তথ্য ব্যবহারের গুরুত্বপূর্ণ নোট</h2><p className="mt-1 text-xs leading-6 text-slate-600">এই গাইডটি সাধারণ তথ্য ও প্রস্তুতির সহায়তার জন্য। Digital Point কোনো সরকারি কর্তৃপক্ষ নয় এবং আবেদন অনুমোদন, সরকারি ফি, সময়সীমা বা ফলাফলের নিশ্চয়তা দেয় না। নিয়ম পরিবর্তিত হতে পারে—আবেদনের আগে সংশ্লিষ্ট সরকারি পোর্টালের সর্বশেষ নির্দেশনা যাচাই করুন। গাইড সম্পাদনা: {service.updatedAt}।</p></div></div></footer>
  </article>;
}

export default function GovernmentServices() {
  const { slug } = useParams();
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("সব সেবা");
  const service = slug ? governmentServices.find(item => item.slug === slug) : null;
  useEffect(() => { document.title = service ? service.title + " | সরকারি সেবা গাইড | Digital Point" : "বাংলাদেশের সরকারি সেবা গাইড | Digital Point"; const meta = document.querySelector("meta[name=description]"); if (meta) meta.content = service ? service.short : "বাংলাদেশের সরকারি সেবার নিয়ম, প্রয়োজনীয় প্রস্তুতি, আবেদন প্রক্রিয়া ও অফিসিয়াল লিংক সহজ বাংলায় জানুন।"; }, [service]);
  const filtered = useMemo(() => governmentServices.filter(item => (category === "সব সেবা" || item.category === category) && [item.title,item.short,item.category,item.officialName,item.eligibilityInfo,item.feeInfo,item.guideHelp?.purpose,...(item.guideHelp?.scenarios || [])].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase())),[category,query]);

  if (slug) return service ? <ServiceDetail service={service}/> : <main className="container-shell py-10 text-center"><h1 className="text-2xl font-extrabold">সেবাটি পাওয়া যায়নি</h1><Link to="/government-services" className="mt-4 inline-flex items-center gap-2 font-bold text-emerald-700">সব সরকারি সেবা দেখুন<ArrowRight size={16}/></Link></main>;

  return <section className="container-shell py-3 sm:py-5">
    <style>{`
      @keyframes dp-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-9px) } }
      @keyframes dp-drift { 0% { transform: translate3d(0,0,0) rotate(0deg) } 50% { transform: translate3d(12px,-10px,0) rotate(8deg) } 100% { transform: translate3d(0,0,0) rotate(0deg) } }
      @keyframes dp-shimmer { 0% { background-position: 0% 50% } 100% { background-position: 200% 50% } }
      @keyframes dp-pulse-ring { 0% { transform: scale(.86); opacity:.65 } 100% { transform: scale(1.22); opacity:0 } }
      @media (prefers-reduced-motion: reduce) { .dp-motion, .dp-motion * { animation: none !important; transition: none !important } }
    `}</style>
    <div className="dp-motion relative isolate overflow-hidden rounded-[1.7rem] border border-[#193d55] bg-[#071c2c] px-4 py-5 shadow-[0_18px_50px_rgba(7,28,44,.18)] sm:px-7 sm:py-7 lg:px-9">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_8%,rgba(20,184,166,.30),transparent_34%),radial-gradient(ellipse_at_88%_82%,rgba(59,130,246,.28),transparent_36%),linear-gradient(115deg,#071c2c_0%,#0c3042_55%,#102b4a_100%)]"/>
      <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full border border-cyan-200/10" style={{animation:"dp-drift 12s ease-in-out infinite"}}/>
      <div className="pointer-events-none absolute -right-5 -top-12 -z-10 h-52 w-52 rounded-full border border-cyan-200/15"/>
      <div className="pointer-events-none absolute right-[22%] top-4 -z-10 h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_18px_5px_rgba(103,232,249,.45)]" style={{animation:"dp-float 4s ease-in-out infinite"}}/>
      <div className="pointer-events-none absolute bottom-5 left-[42%] -z-10 h-1.5 w-1.5 rounded-full bg-teal-300 shadow-[0_0_15px_4px_rgba(94,234,212,.4)]" style={{animation:"dp-float 5s ease-in-out infinite .7s"}}/>
      <div className="relative grid items-center gap-6 lg:grid-cols-[1.12fr_.88fr] lg:gap-10">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-200/[0.09] px-3 py-1.5 text-[10px] font-extrabold tracking-[.14em] text-teal-200 sm:text-[11px]">
            <span className="relative grid h-2 w-2 place-items-center"><span className="absolute h-2 w-2 rounded-full bg-teal-300" style={{animation:"dp-pulse-ring 1.8s ease-out infinite"}}/><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/></span>
            DIGITAL POINT <span className="text-teal-100/40">/</span> SMART SERVICE GUIDE
          </div>
          <h1 className="mt-4 max-w-2xl text-[26px] font-black leading-[1.2] tracking-tight text-white sm:text-4xl lg:text-[42px]">সরকারি কাজের <span className="bg-gradient-to-r from-teal-200 via-cyan-200 to-sky-300 bg-clip-text text-transparent" style={{backgroundSize:"200% 100%",animation:"dp-shimmer 5s linear infinite"}}>সহজ পথনির্দেশ</span></h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300 sm:text-[15px]">কোন সেবায় কী লাগবে, কোথায় আবেদন করবেন, কত ফি—জেনে নিন ধাপে ধাপে। সিদ্ধান্ত নিন সঠিক তথ্যের ভিত্তিতে, আবেদন করুন সরকারি ওয়েবসাইটে।</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-2 text-[11px] font-bold text-slate-200"><FileCheck size={14} className="text-teal-300"/> প্রয়োজনীয় কাগজপত্র</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-2 text-[11px] font-bold text-slate-200"><Clock3 size={14} className="text-cyan-300"/> আবেদন ধাপ</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-2 text-[11px] font-bold text-slate-200"><ShieldCheck size={14} className="text-sky-300"/> সরকারি উৎস</span>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:ml-auto">
          <div className="pointer-events-none absolute -inset-3 rounded-[1.8rem] border border-cyan-200/15" style={{animation:"dp-pulse-ring 4s ease-out infinite"}}/>
          <div className="relative overflow-hidden rounded-[1.4rem] border border-white/15 bg-white/[0.97] p-4 shadow-[0_22px_55px_rgba(0,0,0,.28)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-[10px] font-extrabold tracking-[.15em] text-teal-700">FIND YOUR SERVICE</p><h2 className="mt-1 text-lg font-black text-slate-900 sm:text-xl">আপনার কাজটি খুঁজুন</h2></div>
              <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-lg shadow-teal-900/20" style={{animation:"dp-float 4s ease-in-out infinite"}}><Search size={21}/><span className="absolute -inset-1 rounded-2xl border border-teal-400/50"/></div>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">সেবার নাম, কাজ বা দপ্তরের নাম লিখে ১০০টি গাইডের মধ্যে খুঁজুন।</p>
            <label htmlFor="government-guide-search" className="sr-only">সরকারি সেবা খুঁজুন</label>
            <div className="mt-4 flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-teal-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-teal-500/10">
              <Search size={18} className="shrink-0 text-teal-700"/>
              <input id="government-guide-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="যেমন: জন্ম নিবন্ধন, জমির নামজারি..." className="w-full min-w-0 border-0 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400" aria-label="সেবা বা দপ্তরের নাম লিখে সরকারি গাইড খুঁজুন"/>
              {query ? <button type="button" onClick={()=>setQuery("")} className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50" aria-label="অনুসন্ধান মুছুন">মুছুন</button> : null}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-[11px]"><span className="text-slate-500">জনপ্রিয়: পাসপোর্ট · ট্রেড লাইসেন্স · ড্রাইভিং</span><span className="inline-flex shrink-0 items-center gap-1 font-extrabold text-teal-700"><Landmark size={13}/> সরকারি গাইড</span></div>
          </div>
          <div className="pointer-events-none absolute -bottom-3 -left-3 hidden rounded-xl border border-white/20 bg-[#12394a] px-3 py-2 text-[10px] font-bold text-teal-100 shadow-lg sm:block" style={{animation:"dp-float 4.8s ease-in-out infinite .5s"}}><CheckCircle2 size={13} className="mr-1 inline"/> সহজ ভাষায়, ধাপে ধাপে</div>
        </div>
      </div>
    </div>

    <div className="mt-2.5 overflow-x-auto pb-1"><div className="flex w-max min-w-full gap-1.5">{categories.map(item=><button key={item} type="button" onClick={()=>setCategory(item)} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${category===item?"border-emerald-700 bg-emerald-700 text-white":"border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800"}`}>{item}</button>)}</div></div>

    <div className="mt-3 flex items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">সরকারি সেবা নির্দেশিকা</p><h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">আপনার প্রয়োজনীয় তথ্য খুঁজুন</h2></div><span aria-live="polite" className="text-xs text-slate-500">{filtered.length}টি গাইড পাওয়া গেছে</span></div>
    {filtered.length ? <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(item=>{const Icon=iconMap[item.icon]||FileText;return <Link key={item.slug} to={`/government-services/${item.slug}`} aria-label={`${item.title} — বিস্তারিত গাইড পড়ুন`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"><div className="flex items-start justify-between gap-2"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white"><Icon size={20}/></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">{item.category}</span></div><h3 className="mt-2 text-base font-extrabold text-slate-900 group-hover:text-emerald-800">{item.title}</h3><p className="mt-1 flex-1 text-xs leading-5 text-slate-500">{item.short}</p><p className="mt-2 text-[10px] font-semibold text-slate-400">কাগজপত্র · আবেদন ধাপ · যোগ্যতা · সরকারি ফি</p><div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2"><span className="text-[11px] text-slate-400">আপডেট: {item.updatedAt}</span><span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-700 group-hover:text-emerald-900">গাইডটি পড়ুন<ChevronRight size={16}/></span></div></Link>;})}</div>:<div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-10 text-center"><p className="text-sm text-slate-500">কোনো সেবা পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।</p><button type="button" onClick={()=>{setQuery("");setCategory("সব সেবা");}} className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800">সব গাইড দেখুন</button></div>}

    <div className="mt-4 grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"><h3 className="font-extrabold text-emerald-950">কীভাবে এই গাইড ব্যবহার করবেন?</h3><p className="mt-2 text-sm leading-6 text-emerald-900/75">প্রথমে আপনার প্রয়োজনীয় সেবাটি নির্বাচন করুন। প্রয়োজনীয় প্রস্তুতি ও ধাপগুলো পড়ুন, তারপর অফিসিয়াল সরকারি লিংকে গিয়ে আবেদন করুন।</p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="font-extrabold text-slate-900">তথ্যের নির্ভরযোগ্যতা</h3><p className="mt-2 text-sm leading-6 text-slate-600">গাইডে সরকারি পোর্টাল ও কর্তৃপক্ষের লিংক দেওয়া হয়েছে। ফি, যোগ্যতা, কাগজপত্র ও সময়সীমা পরিবর্তিত হতে পারে—চূড়ান্ত তথ্য সরকারি উৎস থেকে যাচাই করুন।</p></div></div>
  </section>;
}

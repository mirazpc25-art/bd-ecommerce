import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search, ArrowRight, ArrowLeft, ExternalLink, ShieldCheck, FileText, Clock3, CheckCircle2, AlertCircle, Landmark, IdCard, Baby, BookOpen, FileCheck, ChevronRight, CarFront, Receipt, Building2, Store, LandPlot, Calculator, Trees, Siren, Flame, PanelsTopLeft, TrainFront, Wrench, Route, TicketCheck, Zap, Cable, FlameKindling, Droplets, MessageSquareWarning, FileQuestion, Scale, Gavel, GraduationCap, BadgeCheck, HandHeart, UsersRound, Tractor, Fish, Beef, ClipboardList, MapPinned, ContactRound, FilePenLine, Flower2, HeartHandshake, FileX2, House, Users, DraftingCompass, Map, Handshake, Network, Copyright, Lightbulb, Shapes, PackageOpen, Ship, Award, Utensils, Pill, Factory, Gauge, BriefcaseBusiness, Plane, Banknote, HelpingHand, Presentation, School, ClipboardCheck, University, ScrollText, Hammer, Wallet, Stethoscope, HeartPulse, Hospital, Microscope, CreditCard, ShoppingBasket, LifeBuoy, Accessibility, Sprout, Flower, SprayCan, Cog, FileUser, Fingerprint, PlaneTakeoff, Smartphone, ScanSearch, MessageSquareText, Percent, Stamp, Briefcase, RefreshCw, Car, Fuel, FileHeart, Files, BookMarked, HousePlus, PlugZap, WalletCards, BookOpenCheck, PersonStanding, UserRoundCheck } from "lucide-react";
import governmentServices from "../data/government-services";
import { useLanguage } from "../context/LanguageContext";
import { translateBengaliTexts, translateGuideObject } from "../utils/guide-translation";

const iconMap = { "Store": Store, "LandPlot": LandPlot, "Calculator": Calculator, "CarFront": CarFront, "ShieldCheck": ShieldCheck, "Trees": Trees, "Siren": Siren, "Flame": Flame, "PanelsTopLeft": PanelsTopLeft, "TrainFront": TrainFront, "Wrench": Wrench, "Route": Route, "TicketCheck": TicketCheck, "Zap": Zap, "Cable": Cable, "FlameKindling": FlameKindling, "Droplets": Droplets, "MessageSquareWarning": MessageSquareWarning, "FileQuestion": FileQuestion, "Scale": Scale, "Gavel": Gavel, "GraduationCap": GraduationCap, "BadgeCheck": BadgeCheck, "HandHeart": HandHeart, "UsersRound": UsersRound, "Tractor": Tractor, "Fish": Fish, "Beef": Beef, "ClipboardList": ClipboardList, "MapPinned": MapPinned, "ContactRound": ContactRound, "FilePenLine": FilePenLine, "Flower2": Flower2, "HeartHandshake": HeartHandshake, "FileX2": FileX2, "House": House, "Users": Users, "DraftingCompass": DraftingCompass, "Building2": Building2, "Map": Map, "Handshake": Handshake, "Network": Network, "Copyright": Copyright, "Lightbulb": Lightbulb, "Shapes": Shapes, "PackageOpen": PackageOpen, "Ship": Ship, "Award": Award, "Utensils": Utensils, "Pill": Pill, "Factory": Factory, "Gauge": Gauge, "BriefcaseBusiness": BriefcaseBusiness, "Plane": Plane, "Banknote": Banknote, "HelpingHand": HelpingHand, "Presentation": Presentation, "School": School, "ClipboardCheck": ClipboardCheck, "University": University, "ScrollText": ScrollText, "Hammer": Hammer, "Wallet": Wallet, "Stethoscope": Stethoscope, "HeartPulse": HeartPulse, "Hospital": Hospital, "Microscope": Microscope, "CreditCard": CreditCard, "ShoppingBasket": ShoppingBasket, "LifeBuoy": LifeBuoy, "Accessibility": Accessibility, "Sprout": Sprout, "Flower": Flower, "SprayCan": SprayCan, "Cog": Cog, "FileUser": FileUser, "Fingerprint": Fingerprint, "Baby": Baby, "PlaneTakeoff": PlaneTakeoff, "Receipt": Receipt, "Smartphone": Smartphone, "ScanSearch": ScanSearch, "MessageSquareText": MessageSquareText, "Percent": Percent, "Stamp": Stamp, "Briefcase": Briefcase, "RefreshCw": RefreshCw, "Car": Car, "Fuel": Fuel, "FileCheck": FileCheck, "FileHeart": FileHeart, "Files": Files, "BookMarked": BookMarked, "HousePlus": HousePlus, "PlugZap": PlugZap, "WalletCards": WalletCards, "BookOpenCheck": BookOpenCheck, "BookOpen": BookOpen, "PersonStanding": PersonStanding, "UserRoundCheck": UserRoundCheck };
const UI_TEXTS = [
"সব সরকারি সেবা","এই গাইডের অংশ","বিস্তারিত গাইড পড়ুন","টি গাইড পাওয়া গেছে","গাইড সম্পাদনা:","সরকারি সেবা নির্দেশিকা","সংশ্লিষ্ট সরকারি কর্তৃপক্ষ","সরকারি ওয়েবসাইটে যান","গাইড নেভিগেশন","কাগজপত্র, যোগ্যতা, ফি বা আবেদন ধাপে সরাসরি যান","দ্রুত যান","কাগজপত্র ও তথ্য","আবেদন প্রক্রিয়া","কারা আবেদন করবেন","সরকারি ফি","বিস্তারিত প্রস্তুতি","সরকারি লিংক","প্রস্তুতি","প্রয়োজনীয় কাগজপত্র ও প্রস্তুতির বিস্তারিত তালিকা","আবেদন শুরু করার আগে প্রয়োজনীয় কাগজপত্র, ব্যক্তিগত তথ্য ও প্রস্তুতির বিষয়গুলো এক জায়গায় গুছিয়ে নিন। আবেদন ধরন বা ব্যক্তির অবস্থাভেদে অতিরিক্ত নথি চাইতে পারে।","প্রয়োজনীয় তথ্য ও কাগজপত্র","আবেদন","ধাপে ধাপে আবেদন প্রক্রিয়া","যোগ্যতা","কারা এই সেবার জন্য আবেদন করতে পারবেন?","সরকারি যোগ্যতার নির্দেশনা দেখুন","আবেদন করতে কত টাকা লাগবে?","সরকারি ফি-তালিকা/ক্যালকুলেটর দেখুন","ফি পরিবর্তন হতে পারে। টাকা জমা দেওয়ার আগে সরকারি পোর্টালের সর্বশেষ চালান/পেমেন্ট স্ক্রিনের অঙ্ক মিলিয়ে নিন।","আরও জানুন","আবেদনের আগে থেকে পরে—সম্পূর্ণ প্রস্তুতি","কেন প্রয়োজন","এই সেবাটি কোন কোন কাজে লাগে?","জমা দেওয়ার আগে","আবেদনের আগে যা মিলিয়ে নেবেন","সতর্ক থাকুন","যে ভুলগুলো এড়িয়ে চলবেন","আবেদন সম্পন্ন হলে","আবেদন জমার পর করণীয়","গুরুত্বপূর্ণ","আবেদনের আগে এই সতর্কতাগুলো পড়ুন","সরকারি উৎস","অফিসিয়াল ওয়েবসাইট ও প্রয়োজনীয় লিংক","আবেদন জমা, ফি পরিশোধ এবং সর্বশেষ নিয়ম যাচাই করতে নিচের সরকারি লিংকগুলো ব্যবহার করুন।","তথ্য ব্যবহারের গুরুত্বপূর্ণ নোট","এই গাইডটি সাধারণ তথ্য ও প্রস্তুতির সহায়তার জন্য। Digital Point কোনো সরকারি কর্তৃপক্ষ নয় এবং আবেদন অনুমোদন, সরকারি ফি, সময়সীমা বা ফলাফলের নিশ্চয়তা দেয় না। নিয়ম পরিবর্তিত হতে পারে—আবেদনের আগে সংশ্লিষ্ট সরকারি পোর্টালের সর্বশেষ নির্দেশনা যাচাই করুন। গাইড সম্পাদনা:","সেবাটি পাওয়া যায়নি","সব সরকারি সেবা দেখুন","সরকারি তথ্যকেন্দ্র","জানুন · প্রস্তুতি নিন · সরকারি উৎসে আবেদন করুন","কোন সরকারি সেবা নিতে কী লাগবে,","জেনে নিন আগে থেকেই","যোগ্যতা, প্রয়োজনীয় কাগজপত্র, আবেদন ধাপ, সরকারি ফি ও আবেদন-পরবর্তী করণীয়—সেবা অনুযায়ী সাজানো তথ্য।","আপনার প্রয়োজনীয় সেবাটি খুঁজুন","সেবার নাম বা সংশ্লিষ্ট সরকারি দপ্তরের নাম লিখুন।","কোন সেবার তথ্য প্রয়োজন?","যেমন: জন্ম নিবন্ধন, পাসপোর্ট, নামজারি","সেবা বা দপ্তরের নাম লিখে সরকারি গাইড খুঁজুন","মুছুন","উদাহরণ: ট্রেড লাইসেন্স · ড্রাইভিং লাইসেন্স · আয়কর রিটার্ন","সব সেবা","সেবা তালিকা","কোন সেবা খুঁজছেন?","টি গাইড পাওয়া গেছে","পড়ুন","এই নামে কোনো গাইড মেলেনি। সেবার নাম বা সংশ্লিষ্ট দপ্তরের নাম দিয়ে আবার খুঁজুন।","সব গাইড দেখুন","কীভাবে এই গাইড ব্যবহার করবেন?","প্রথমে আপনার প্রয়োজনীয় সেবাটি নির্বাচন করুন। প্রয়োজনীয় প্রস্তুতি ও ধাপগুলো পড়ুন, তারপর অফিসিয়াল সরকারি লিংকে গিয়ে আবেদন করুন।","তথ্যের নির্ভরযোগ্যতা","গাইডে সরকারি পোর্টাল ও কর্তৃপক্ষের লিংক দেওয়া হয়েছে। ফি, যোগ্যতা, কাগজপত্র ও সময়সীমা পরিবর্তিত হতে পারে—চূড়ান্ত তথ্য সরকারি উৎস থেকে যাচাই করুন।","আপডেট:"
];

function OfficialLink({ item }) {
  return <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">{item.label}<ExternalLink size={15}/></a>;
}

function ServiceDetail({ service, tr }) {
  const Icon = iconMap[service.icon] || FileText;
  const guide = service.guideHelp;
  const SectionTitle = ({ eyebrow, children, icon: SectionIcon }) => <div className="mb-4 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><SectionIcon size={20}/></span><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">{eyebrow}</p><h2 className="mt-0.5 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{children}</h2></div></div>;
  const InfoList = ({ items, tone = "emerald" }) => <ul className="space-y-2.5">{(items || []).map((item,i)=><li key={i} className="flex gap-3 rounded-xl bg-white/80 p-3 text-sm leading-6 text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,.04)]"><span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${tone === "sky" ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"}`}>{i+1}</span><span>{item}</span></li>)}</ul>;
  return <article className="container-shell max-w-5xl py-4 sm:py-7">
    <Link to="/government-services" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-[#19c7a2] hover:text-[#087d69]"><ArrowLeft size={16}/> সব সরকারি সেবা</Link>

    <header className="relative mt-4 overflow-hidden rounded-[1.6rem] border border-emerald-100 bg-gradient-to-br from-[#f0fdf7] via-white to-[#eff8ff] p-4 shadow-sm sm:p-6">
      <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-emerald-100/60 blur-2xl"/>
      <div className="absolute bottom-0 right-8 h-20 w-20 rounded-full bg-sky-100/70 blur-2xl"/>
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800"><Icon size={13}/>{service.category}</span>
          <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-slate-500">{tr("গাইড সম্পাদনা:")} {service.updatedAt}</span>
        </div>
        <div className="mt-4 flex items-start gap-3.5 sm:mt-5 sm:gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-700 text-white shadow-md shadow-emerald-900/15 sm:h-14 sm:w-14"><Icon size={26}/></span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700">{tr("সরকারি সেবা নির্দেশিকা")}</p>
            <h1 className="mt-1 text-xl font-black leading-snug tracking-tight text-slate-900 sm:text-3xl">{service.title}</h1>
          </div>
        </div>
        <p className="mt-4 max-w-3xl border-l-[3px] border-emerald-300 pl-3 text-sm leading-7 text-slate-600 sm:mt-3 sm:text-[15px]">{service.intro}</p>
        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-white bg-white/85 p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">{tr("সংশ্লিষ্ট সরকারি কর্তৃপক্ষ")}</p><p className="mt-1 text-sm font-bold text-slate-800">{service.officialName}</p></div>
          <a href={service.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800">{tr("সরকারি ওয়েবসাইটে যান")} <ExternalLink size={14} className="shrink-0"/></a>
        </div>
      </div>
    </header>

    <nav aria-label={tr("এই গাইডের অংশ")} className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-emerald-50/70 px-4 py-3">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">{tr("গাইড নেভিগেশন")}</p><h2 className="mt-0.5 text-sm font-extrabold text-slate-900 sm:text-base">{tr("কাগজপত্র, যোগ্যতা, ফি বা আবেদন ধাপে সরাসরি যান")}</h2></div>
        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">{tr("দ্রুত যান")} <ChevronRight size={12} className="ml-0.5 inline"/></span>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 sm:gap-3 sm:p-4">
        {[[ "#documents",tr("কাগজপত্র ও তথ্য"),FileText,"01"],["#steps",tr("আবেদন প্রক্রিয়া"),Clock3,"০২"],["#eligibility",tr("কারা আবেদন করবেন"),ShieldCheck,"০৩"],["#fees",tr("সরকারি ফি"),Receipt,"০৪"],...(guide ? [["#details",tr("বিস্তারিত প্রস্তুতি"),BookOpen,"০৫"]] : []),["#official-links",tr("সরকারি লিংক"),Landmark,guide ? "০৬" : "০৫"]].map(([href,label,NavIcon,num])=><a key={href} href={href} className="group flex min-h-[76px] items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm transition group-hover:bg-emerald-700 group-hover:text-white"><NavIcon size={18}/></span><span className="min-w-0"><span className="block text-[9px] font-extrabold tracking-wider text-slate-400">{num}</span><span className="mt-0.5 block text-xs font-extrabold leading-snug text-slate-800 group-hover:text-emerald-800">{label}</span></span><ChevronRight size={14} className="ml-auto shrink-0 text-slate-300 group-hover:text-emerald-700"/></a>)}
      </div>
    </nav>

    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <section id="documents" className="scroll-mt-24 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5">
        <SectionTitle eyebrow={tr("প্রস্তুতি") + " · 01"} icon={FileText}>{tr("প্রয়োজনীয় কাগজপত্র ও প্রস্তুতির বিস্তারিত তালিকা")}</SectionTitle>
        <p className="mb-4 rounded-xl border border-emerald-100 bg-white/80 px-3 py-2.5 text-xs leading-5 text-slate-600">{tr("আবেদন শুরু করার আগে প্রয়োজনীয় কাগজপত্র, ব্যক্তিগত তথ্য ও প্রস্তুতির বিষয়গুলো এক জায়গায় গুছিয়ে নিন। আবেদন ধরন বা ব্যক্তির অবস্থাভেদে অতিরিক্ত নথি চাইতে পারে।")}</p>
        <div>
          <h3 className="mb-2 text-sm font-extrabold text-emerald-900">{tr("প্রয়োজনীয় তথ্য ও কাগজপত্র")}</h3>
          <InfoList items={guide?.checklist?.length ? guide.checklist : (service.documents?.length ? service.documents : service.before)}/>
        </div>
      </section>
      <section id="steps" className="scroll-mt-24 rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4 sm:p-5">
        <SectionTitle eyebrow={tr("আবেদন") + " · 02"} icon={Clock3}>{tr("ধাপে ধাপে আবেদন প্রক্রিয়া")}</SectionTitle>
        <ol className="relative space-y-3 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-sky-200">{service.steps.map((line,i)=><li key={i} className="relative flex gap-3"><span className="z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-white bg-sky-700 text-xs font-extrabold text-white shadow-sm">{i+1}</span><div className="flex-1 rounded-xl border border-sky-100 bg-white/90 p-3 text-sm leading-6 text-slate-700">{line}</div></li>)}</ol>
      </section>
    </div>

    <div className="mt-5 grid gap-4 md:grid-cols-2">
      <section id="eligibility" className="scroll-mt-24 rounded-3xl border border-violet-200 bg-violet-50/60 p-4 sm:p-5">
        <SectionTitle eyebrow={tr("যোগ্যতা")} icon={ShieldCheck}>{tr("কারা এই সেবার জন্য আবেদন করতে পারবেন?")}</SectionTitle>
        <p className="text-sm leading-7 text-slate-700">{service.eligibilityInfo}</p>
        <a href={service.eligibilitySourceUrl || service.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-violet-800 underline underline-offset-4">{tr("সরকারি যোগ্যতার নির্দেশনা দেখুন")} <ExternalLink size={13}/></a>
      </section>
      <section id="fees" className="scroll-mt-24 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
        <SectionTitle eyebrow={tr("সরকারি ফি")} icon={Receipt}>{tr("আবেদন করতে কত টাকা লাগবে?")}</SectionTitle>
        <p className="text-sm leading-7 text-slate-700">{service.feeInfo}</p>
        <a href={service.feeSourceUrl || service.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-amber-900 underline underline-offset-4">{tr("সরকারি ফি-তালিকা/ক্যালকুলেটর দেখুন")} <ExternalLink size={13}/></a>
        <p className="mt-3 border-t border-amber-200 pt-2 text-[11px] leading-5 text-amber-950/75">{tr("ফি পরিবর্তন হতে পারে। টাকা জমা দেওয়ার আগে সরকারি পোর্টালের সর্বশেষ চালান/পেমেন্ট স্ক্রিনের অঙ্ক মিলিয়ে নিন।")}</p>
      </section>
    </div>

    {guide && <div id="details" className="scroll-mt-24 mt-5 space-y-4">
      <div className="flex items-center gap-3 px-1"><span className="h-8 w-1.5 rounded-full bg-emerald-600"/><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">{tr("আরও জানুন")}</p><h2 className="text-xl font-black text-slate-900 sm:text-2xl">{tr("আবেদনের আগে থেকে পরে—সম্পূর্ণ প্রস্তুতি")}</h2></div></div>
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle eyebrow={tr("কেন প্রয়োজন")} icon={BookOpen}>{tr("এই সেবাটি কোন কোন কাজে লাগে?")}</SectionTitle><p className="text-sm leading-7 text-slate-600">{guide.purpose}</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{guide.scenarios.map((item,i)=><div key={i} className="flex gap-3 rounded-2xl bg-slate-50 p-3.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-xs font-extrabold text-slate-700 shadow-sm">{i+1}</span><p className="text-sm leading-6 text-slate-700">{item}</p></div>)}</div></section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-violet-200 bg-violet-50/60 p-4 sm:p-5"><SectionTitle eyebrow={tr("জমা দেওয়ার আগে")} icon={CheckCircle2}>{tr("আবেদনের আগে যা মিলিয়ে নেবেন")}</SectionTitle><InfoList items={guide.verify} tone="sky"/></section>
      </div>
      <section className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 sm:p-5"><SectionTitle eyebrow={tr("সতর্ক থাকুন")} icon={AlertCircle}>{tr("যে ভুলগুলো এড়িয়ে চলবেন")}</SectionTitle><ul className="grid gap-2 sm:grid-cols-2">{guide.pitfalls.map((item,i)=><li key={i} className="flex gap-2.5 rounded-xl border border-rose-100 bg-white/80 p-3 text-sm leading-6 text-rose-950/85"><AlertCircle size={16} className="mt-1 shrink-0 text-rose-600"/><span>{item}</span></li>)}</ul></section>
    </div>}

    {service.postSubmissionActions?.length > 0 && <section className="mt-5 rounded-3xl border border-teal-200 bg-teal-50/60 p-4 sm:p-5"><SectionTitle eyebrow={tr("আবেদন সম্পন্ন হলে")} icon={ShieldCheck}>{tr("আবেদন জমার পর করণীয়")}</SectionTitle><InfoList items={service.postSubmissionActions}/></section>}

    <section className="mt-5 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5"><SectionTitle eyebrow={tr("গুরুত্বপূর্ণ")} icon={AlertCircle}>{tr("আবেদনের আগে এই সতর্কতাগুলো পড়ুন")}</SectionTitle><ul className="space-y-2">{service.notes.map((line,i)=><li key={i} className="flex gap-2.5 text-sm leading-6 text-amber-950/85"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600"/><span>{line}</span></li>)}</ul></section>

    <section id="official-links" className="scroll-mt-24 mt-5 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5"><SectionTitle eyebrow={tr("সরকারি উৎস")} icon={Landmark}>{tr("অফিসিয়াল ওয়েবসাইট ও প্রয়োজনীয় লিংক")}</SectionTitle><p className="text-sm leading-6 text-slate-600">{tr("আবেদন জমা, ফি পরিশোধ এবং সর্বশেষ নিয়ম যাচাই করতে নিচের সরকারি লিংকগুলো ব্যবহার করুন।")}</p><div className="mt-4 flex flex-wrap gap-2.5">{service.links.map(link=><OfficialLink key={link.url} item={link}/>)}</div><p className="mt-4 border-t border-emerald-100 pt-3 text-sm leading-6 text-slate-600">{service.contact}</p></section>

    <footer className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"><div className="flex items-start gap-3"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-emerald-700"/><div><h2 className="text-sm font-extrabold text-slate-800">{tr("তথ্য ব্যবহারের গুরুত্বপূর্ণ নোট")}</h2><p className="mt-1 text-xs leading-6 text-slate-600">{tr("এই গাইডটি সাধারণ তথ্য ও প্রস্তুতির সহায়তার জন্য। Digital Point কোনো সরকারি কর্তৃপক্ষ নয় এবং আবেদন অনুমোদন, সরকারি ফি, সময়সীমা বা ফলাফলের নিশ্চয়তা দেয় না। নিয়ম পরিবর্তিত হতে পারে—আবেদনের আগে সংশ্লিষ্ট সরকারি পোর্টালের সর্বশেষ নির্দেশনা যাচাই করুন। গাইড সম্পাদনা:")} {service.updatedAt}。</p></div></div></footer>
  </article>;
}

export default function GovernmentServices() {
  const { slug } = useParams();
  const { language } = useLanguage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("সব সেবা");
  const [uiTranslations, setUiTranslations] = useState({});
  const [translatedSummaries, setTranslatedSummaries] = useState([]);
  const [translatedDetail, setTranslatedDetail] = useState(null);
  const [translationLoading, setTranslationLoading] = useState(false);
  const tr = (text) => language === "bn" ? text : (uiTranslations[text] || text);
  const service = slug ? governmentServices.find(item => item.slug === slug) : null;
  const categories = ["সব সেবা", ...new Set(governmentServices.map(item => item.category))];

  useEffect(() => {
    let active = true;
    if (language === "bn") {
      setUiTranslations({});
      setTranslatedSummaries([]);
      setTranslatedDetail(null);
      setTranslationLoading(false);
      return () => { active = false; };
    }
    setTranslationLoading(true);
    const summarySource = governmentServices.map(item => ({
      slug: item.slug,
      icon: item.icon,
      updatedAt: item.updatedAt,
      title: item.title,
      short: item.short,
      category: item.category,
      officialName: item.officialName
    }));
    Promise.all([
      translateBengaliTexts(UI_TEXTS),
      service ? translateGuideObject(service) : translateGuideObject(summarySource)
    ]).then(([ui, translatedData]) => {
      if (!active) return;
      setUiTranslations(ui);
      if (service) setTranslatedDetail(translatedData);
      else setTranslatedSummaries(translatedData);
    }).catch(() => {
      if (!active) return;
      setUiTranslations({});
      if (service) setTranslatedDetail(service);
      else setTranslatedSummaries(summarySource);
    }).finally(() => {
      if (active) setTranslationLoading(false);
    });
    return () => { active = false; };
  }, [language, slug]);

  const displayService = language === "bn" ? service : (translatedDetail || service);
  const summaryBySlug = useMemo(
    () => Object.fromEntries(translatedSummaries.map(item => [item.slug, item])),
    [translatedSummaries]
  );
  const filtered = useMemo(() => governmentServices.filter(item => {
    const display = language === "bn" ? item : (summaryBySlug[item.slug] || item);
    const matchesCategory = category === "সব সেবা" || item.category === category;
    const searchable = [display.title, display.short, display.category, display.officialName]
      .filter(Boolean).join(" ").toLowerCase();
    return matchesCategory && searchable.includes(query.trim().toLowerCase());
  }), [category, query, language, summaryBySlug]);
  const visibleServices = filtered.map(item => ({
    ...item,
    ...(language === "bn" ? {} : (summaryBySlug[item.slug] || {}))
  }));

  useEffect(() => {
    const title = displayService
      ? displayService.title
      : (language === "bn" ? "বাংলাদেশের সরকারি সেবা গাইড" : "Bangladesh Government Service Guide");
    document.title = title + " | " + (language === "bn" ? "সরকারি সেবা গাইড" : "Government Service Guide") + " | Digital Point";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = displayService
      ? displayService.short
      : (language === "bn"
        ? "বাংলাদেশের সরকারি সেবার নিয়ম, প্রয়োজনীয় প্রস্তুতি, আবেদন প্রক্রিয়া ও অফিসিয়াল লিংক সহজ বাংলায় জানুন।"
        : "Understand Bangladesh government services, eligibility, required documents, application steps, fees and official links.");
  }, [displayService, language]);

  if (slug) {
    if (!service) return <main className="container-shell py-10 text-center">
      <h1 className="text-2xl font-extrabold">{tr("সেবাটি পাওয়া যায়নি")}</h1>
      <Link to="/government-services" className="mt-4 inline-flex items-center gap-2 font-bold text-emerald-700">{tr("সব সরকারি সেবা দেখুন")}<ArrowRight size={16}/></Link>
    </main>;
    if (translationLoading && language === "en") return <main className="container-shell grid min-h-[40vh] place-items-center text-sm font-semibold text-slate-500">Translating this service guide…</main>;
    return <ServiceDetail service={displayService || service} tr={tr}/>;
  }

  return <section className="container-shell py-3 sm:py-5">
    <header className="overflow-hidden rounded-2xl border border-[#cceee5] bg-white shadow-sm sm:rounded-3xl">
      <div className="h-1 bg-[#19c7a2]"/>
      <div className="grid lg:grid-cols-[1.1fr_.9fr]">
        <div className="px-3 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2 text-[10px] font-extrabold tracking-[.16em] text-[#087d69]">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#e4f8f2] text-[#087d69]"><Landmark size={15}/></span>
            <span> DIGITAL POINT</span><span className="text-[#9bdccc]">/</span><span className="font-semibold tracking-normal">{tr("সরকারি তথ্যকেন্দ্র")}</span>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 border-l-[3px] border-[#19c7a2] pl-2.5 text-[10px] font-extrabold tracking-[.12em] text-[#087d69]">{tr("জানুন · প্রস্তুতি নিন · সরকারি উৎসে আবেদন করুন")}</p>
          <h1 className="mt-2 max-w-2xl text-xl font-black leading-tight tracking-tight text-[#123b33] sm:text-2xl">{tr("কোন সরকারি সেবা নিতে কী লাগবে,")} <span className="text-[#0b9b7d]">{tr("জেনে নিন আগে থেকেই")}</span></h1>
          <p className="mt-2 max-w-xl text-[11px] leading-5 text-slate-600 sm:text-sm">{tr("যোগ্যতা, প্রয়োজনীয় কাগজপত্র, আবেদন ধাপ, সরকারি ফি ও আবেদন-পরবর্তী করণীয়—সেবা অনুযায়ী সাজানো তথ্য।")}</p>
        </div>
        <div className="flex flex-col justify-center bg-[#e9f8f3] px-3 py-3 sm:px-5 sm:py-4">
          <div className="max-w-lg">
            <p className="text-xs font-black text-[#075b4e]">{tr("আপনার প্রয়োজনীয় সেবাটি খুঁজুন")}</p>
            <p className="mt-0.5 text-[10px] leading-4 text-[#47776b]">{tr("সেবার নাম বা সংশ্লিষ্ট সরকারি দপ্তরের নাম লিখুন।")}</p>
            <label htmlFor="government-guide-search" className="sr-only">{tr("কোন সেবার তথ্য প্রয়োজন?")}</label>
            <div className="mt-2 flex min-h-10 items-center gap-2.5 rounded-xl border border-[#b7e6d8] bg-white px-3.5 transition focus-within:border-[#087d69] focus-within:ring-2 focus-within:ring-[#19c7a2]/20">
              <Search size={19} className="shrink-0 text-[#087d69}"/>
              <input id="government-guide-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr("যেমন: জন্ম নিবন্ধন, পাসপোর্ট, নামজারি")} className="w-full min-w-0 border-0 bg-transparent py-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400" aria-label={tr("সেবা বা দপ্তরের নাম লিখে সরকারি গাইড খুঁজুন")}/>
              {query ? <button type="button" onClick={() => setQuery("")} className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-[#087d69] hover:bg-[#e4f8f2]" aria-label={tr("মুছুন")}>{tr("মুছুন")}</button> : null}
            </div>
            <p className="mt-1.5 text-[9px] font-medium text-[#47776b]">{tr("উদাহরণ: ট্রেড লাইসেন্স · ড্রাইভিং লাইসেন্স · আয়কর রিটার্ন")}</p>
          </div>
        </div>
      </div>
    </header>

    <div className="mt-2.5 overflow-x-auto pb-1"><div className="flex w-max min-w-full gap-1.5">
      {categories.map(item => <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${category === item ? "border-[#087d69] bg-[#087d69] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-[#19c7a2] hover:text-[#087d69]"}`}>
        {item === "সব সেবা" ? tr("সব সেবা") : (language === "bn" ? item : (summaryBySlug[governmentServices.find(serviceItem => serviceItem.category === item)?.slug]?.category || item))}
      </button>)}
    </div></div>

    <div className="mt-3 flex items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#8b6b43]">{tr("সেবা তালিকা")}</p><h2 className="mt-1 text-base font-extrabold text-slate-900 sm:text-lg">{tr("কোন সেবা খুঁজছেন?")}</h2></div><span aria-live="polite" className="text-xs text-slate-500">{filtered.length} {tr("টি গাইড পাওয়া গেছে")}</span></div>
    {translationLoading && language === "en" ? <p className="mt-4 text-center text-xs text-slate-500">Translating service guides…</p> : filtered.length ? <div className="mt-2 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
      {visibleServices.map((item, index) => {
        const Icon = iconMap[item.icon] || FileText;
        const tones = ["border-[#a5eddd] bg-gradient-to-br from-[#d9fbf2] to-white","border-[#8de5d2] bg-gradient-to-br from-[#c9f5e9] to-white","border-[#b8f0e2] bg-gradient-to-br from-[#e5fcf6] to-white","border-[#75dfc8] bg-gradient-to-br from-[#bff3e7] to-white","border-[#9ce9d9] bg-gradient-to-br from-[#d0f8ef] to-white","border-[#c0f2e6] bg-gradient-to-br from-[#eafcf7] to-white"];
        return <Link key={item.slug} to={`/government-services/${item.slug}`} aria-label={`${item.title} — ${tr("বিস্তারিত গাইড পড়ুন")}`} className={`group flex min-w-0 flex-col rounded-xl border p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19c7a2] sm:rounded-2xl sm:p-3 ${tones[index % tones.length]}`}>
          <div className="flex items-start justify-between gap-1.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/90 text-[#087d69] shadow-sm transition group-hover:bg-[#087d69] group-hover:text-white sm:h-9 sm:w-9"><Icon size={17}/></span><span className="max-w-[68%] truncate rounded-full border border-white/80 bg-white/75 px-1.5 py-1 text-[9px] font-bold text-slate-700 sm:text-[10px]">{item.category}</span></div>
          <h3 className="mt-2 line-clamp-2 text-xs font-extrabold leading-snug text-slate-950 group-hover:text-[#087d69] sm:text-sm">{item.title}</h3>
          <p className="mt-1 line-clamp-2 min-h-[2.5rem] flex-1 text-[10px] leading-4 text-slate-700 sm:text-xs sm:leading-5">{item.short}</p>
          <div className="mt-2 flex items-center justify-between gap-1 border-t border-white/80 pt-1.5"><span className="truncate text-[9px] font-medium text-slate-600 sm:text-[10px]">{tr("আপডেট:")} {item.updatedAt}</span><span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-extrabold text-[#087d69] sm:text-xs">{tr("পড়ুন")}<ChevronRight size={13}/></span></div>
        </Link>;
      })}
    </div> : <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-10 text-center"><p className="text-sm text-slate-500">{tr("এই নামে কোনো গাইড মেলেনি। সেবার নাম বা সংশ্লিষ্ট দপ্তরের নাম দিয়ে আবার খুঁজুন।")}</p><button type="button" onClick={() => { setQuery(""); setCategory("সব সেবা"); }} className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800">{tr("সব গাইড দেখুন")}</button></div>}

    <div className="mt-4 grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"><h3 className="font-extrabold text-emerald-950">{tr("কীভাবে এই গাইড ব্যবহার করবেন?")}</h3><p className="mt-2 text-sm leading-6 text-emerald-900/75">{tr("প্রথমে আপনার প্রয়োজনীয় সেবাটি নির্বাচন করুন। প্রয়োজনীয় প্রস্তুতি ও ধাপগুলো পড়ুন, তারপর অফিসিয়াল সরকারি লিংকে গিয়ে আবেদন করুন।")}</p></div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="font-extrabold text-slate-900">{tr("তথ্যের নির্ভরযোগ্যতা")}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{tr("গাইডে সরকারি পোর্টাল ও কর্তৃপক্ষের লিংক দেওয়া হয়েছে। ফি, যোগ্যতা, কাগজপত্র ও সময়সীমা পরিবর্তিত হতে পারে—চূড়ান্ত তথ্য সরকারি উৎস থেকে যাচাই করুন।")}</p></div></div>
  </section>;
}

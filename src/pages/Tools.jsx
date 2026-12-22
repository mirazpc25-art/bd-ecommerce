import { Link } from "react-router-dom";
import { ArrowRight, Wrench, ScanText, FileImage, FileOutput, Images, ImageDown, Maximize2, Files, Scissors, RotateCw, Palette, Crop, QrCode, FileText, Info, FileSearch } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function Tools() {
  const { t } = useLanguage();
  const items = [
    { to: "/tools/image-to-text", title: t("ইমেজ টু টেক্সট", "Image to Text"), desc: t("ছবি থেকে বাংলা ও ইংরেজি লেখা বের করুন।", "Extract Bengali and English text from images."), Icon: ScanText, tone: "violet" },
    { to: "/tools/jpg-to-pdf", title: t("JPG to PDF", "JPG to PDF"), desc: t("এক বা একাধিক ছবি দিয়ে PDF তৈরি করুন।", "Create a PDF from one or more images."), Icon: FileOutput, tone: "rose" },
    { to: "/tools/pdf-to-jpg", title: t("PDF to JPG", "PDF to JPG"), desc: t("PDF-এর প্রতিটি পৃষ্ঠা JPG ছবিতে রূপান্তর করুন।", "Convert each PDF page into a JPG image."), Icon: FileImage, tone: "amber" },
    { to: "/tools/png-to-jpg", title: t("PNG to JPG", "PNG to JPG"), desc: t("PNG ছবি JPG ফরম্যাটে রূপান্তর করুন।", "Convert PNG images to JPG format."), Icon: Images, tone: "orange" },
    { to: "/tools/image-compressor", title: t("ইমেজ কমপ্রেসর", "Image Compressor"), desc: t("ছবির ফাইল সাইজ কমিয়ে সহজে শেয়ার করুন।", "Reduce image file size for easier sharing."), Icon: ImageDown, tone: "emerald" },
    { to: "/tools/image-resizer", title: t("ইমেজ রিসাইজার", "Image Resizer"), desc: t("ছবির প্রস্থ ও উচ্চতা প্রয়োজনমতো পরিবর্তন করুন।", "Resize images to your required dimensions."), Icon: Maximize2, tone: "cyan" },
    { to: "/tools/merge-pdf", title: t("PDF মার্জ", "Merge PDF"), desc: t("একাধিক PDF এক ফাইলে যুক্ত করুন।", "Combine multiple PDF files into one."), Icon: Files, tone: "blue" },
    { to: "/tools/split-pdf", title: t("PDF স্প্লিটার", "Split PDF"), desc: t("PDF-এর প্রতিটি পৃষ্ঠা আলাদা PDF হিসেবে নিন।", "Save each PDF page as a separate PDF."), Icon: Scissors, tone: "indigo" },
    { to: "/tools/jpg-to-png", title: t("JPG to PNG", "JPG to PNG"), desc: t("JPG ছবি PNG ফরম্যাটে রূপান্তর।", "Convert JPG images to PNG."), Icon: Images, tone: "pink" },
    { to: "/tools/webp-to-png", title: t("WebP to PNG", "WebP to PNG"), desc: t("WebP ছবি PNG ফরম্যাটে রূপান্তর।", "Convert WebP images to PNG."), Icon: Images, tone: "teal" },
    { to: "/tools/image-rotate", title: t("ইমেজ রোটেট", "Image Rotate"), desc: t("ছবি ৯০°, ১৮০° বা ২৭০° ঘোরান।", "Rotate images."), Icon: RotateCw, tone: "lime" },
    { to: "/tools/grayscale-image", title: t("সাদা-কালো ছবি", "Grayscale Image"), desc: t("ছবিকে সাদা-কালো করুন।", "Convert images to grayscale."), Icon: Palette, tone: "slate" },
    { to: "/tools/image-crop", title: t("ইমেজ ক্রপ", "Image Crop"), desc: t("ছবির নির্দিষ্ট অংশ কেটে নিন।", "Crop an image."), Icon: Crop, tone: "fuchsia" },
    { to: "/tools/qr-generator", title: t("QR কোড জেনারেটর", "QR Code Generator"), desc: t("লিংক বা লেখা থেকে QR কোড তৈরি করুন।", "Create a QR code."), Icon: QrCode, tone: "green" },
    { to: "/tools/pdf-info", title: t("PDF তথ্য", "PDF Info"), desc: t("PDF-এর পৃষ্ঠা সংখ্যা ও তথ্য দেখুন।", "View PDF information."), Icon: Info, tone: "sky" },
    { to: "/tools/rotate-pdf", title: t("PDF রোটেট", "Rotate PDF"), desc: t("PDF-এর সব পৃষ্ঠা ঘোরান।", "Rotate PDF pages."), Icon: RotateCw, tone: "purple" },
    { to: "/tools/pdf-to-text", title: t("PDF to Text", "PDF to Text"), desc: t("PDF থেকে লেখা বের করুন।", "Extract text from PDF."), Icon: FileSearch, tone: "yellow" },
    { to: "/tools/text-to-pdf", title: t("Text to PDF", "Text to PDF"), desc: t("লেখা দিয়ে PDF তৈরি করুন।", "Create PDF from text."), Icon: FileText, tone: "red" },
  ];
  const tones = {
    violet: "bg-violet-50 text-violet-700 ring-violet-100", rose: "bg-rose-50 text-rose-700 ring-rose-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100", orange: "bg-orange-50 text-orange-700 ring-orange-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100", cyan: "bg-cyan-50 text-cyan-700 ring-cyan-100",
    blue: "bg-blue-50 text-blue-700 ring-blue-100", indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    pink: "bg-pink-50 text-pink-700 ring-pink-100", teal: "bg-teal-50 text-teal-700 ring-teal-100",
    lime: "bg-lime-50 text-lime-700 ring-lime-100", slate: "bg-slate-100 text-slate-700 ring-slate-200",
    fuchsia: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100", green: "bg-green-50 text-green-700 ring-green-100",
    sky: "bg-sky-50 text-sky-700 ring-sky-100", purple: "bg-purple-50 text-purple-700 ring-purple-100",
    yellow: "bg-yellow-50 text-yellow-700 ring-yellow-100", red: "bg-red-50 text-red-700 ring-red-100",
  };
  return <main className="container-shell py-5 md:py-9">
    <header className="mb-5 flex items-center gap-3 sm:mb-7">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-200"><Wrench size={21}/></span>
      <div className="min-w-0"><h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{t("টুলস","Tools")}</h1><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{t("দৈনন্দিন কাজের দরকারি অনলাইন টুলস—দ্রুত, সহজ ও নিরাপদ।","Useful online tools for everyday tasks—fast, simple and private.")}</p></div>
      <span className="ml-auto shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700 sm:px-3 sm:text-xs">{items.length} {t("টি টুল","TOOLS")}</span>
    </header>
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
      {items.map(({to,title,desc,Icon,tone},index)=><Link key={to} to={to} aria-label={title+" — "+desc} className="group relative flex min-h-[112px] min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-1.5 py-3 text-center shadow-[0_2px_9px_rgba(15,23,42,0.045)] transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/10 active:scale-[.97] sm:min-h-[142px] sm:items-start sm:justify-start sm:rounded-2xl sm:p-4 sm:text-left">
        <span className={"mb-2 grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition duration-200 group-hover:scale-110 sm:mb-3 sm:h-11 sm:w-11 sm:rounded-2xl "+tones[tone]}><Icon size={19} strokeWidth={2.1} className="sm:h-[22px] sm:w-[22px]"/></span>
        <span className="line-clamp-2 min-h-[30px] w-full break-words text-[10px] font-extrabold leading-[1.35] text-slate-800 group-hover:text-emerald-800 sm:min-h-0 sm:text-sm sm:leading-5">{title}</span>
        <span className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block">{desc}</span>
        <span className="absolute right-2 top-2 hidden text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600 sm:block"><ArrowRight size={15}/></span>
        <span className="absolute inset-x-4 bottom-0 h-[2px] origin-center scale-x-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-transform duration-200 group-hover:scale-x-100"/>
      </Link>)}
    </div>
    <p className="mt-4 text-center text-[10px] leading-5 text-slate-400 sm:text-xs">{t("সব টুল সরাসরি আপনার ডিভাইসের ব্রাউজারে কাজ করে।","Tools run directly in your device browser.")}</p>
  </main>;
}

import { Link } from "react-router-dom";
import { ArrowRight, GitCompareArrows, Search, Landmark, MessageCircle, BookOpen, Wrench, ScanText, FileImage, FileOutput, Images, ImageDown, Maximize2, Files, Scissors, RotateCw, Palette, Crop, QrCode, FileText, Info, FileSearch } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function Tools() {
  const { t } = useLanguage();
  const items = [
    { to: "/compare", title: t("পণ্য তুলনা", "Product Comparison"), desc: t("একাধিক পণ্যের বৈশিষ্ট্য পাশাপাশি মিলিয়ে দেখুন।", "Compare product features side by side."), Icon: GitCompareArrows },
    { to: "/order-lookup", title: t("অর্ডার ট্র্যাকিং", "Order Tracking"), desc: t("আপনার অর্ডারের বর্তমান অবস্থা খুঁজে দেখুন।", "Check the current status of your order."), Icon: Search },
    { to: "/government-services", title: t("সরকারি সেবা গাইড", "Government Service Guide"), desc: t("বিভিন্ন সরকারি সেবার আবেদন প্রক্রিয়া ও প্রয়োজনীয় তথ্য জানুন।", "Find application steps and information for government services."), Icon: Landmark },
    { to: "/faq", title: t("সাহায্য ও প্রশ্নোত্তর", "Help & FAQs"), desc: t("অর্ডার, ডেলিভারি ও সার্ভিস বিষয়ে উত্তর দেখুন।", "Find answers about orders, delivery and services."), Icon: MessageCircle },
    { to: "/blog", title: t("তথ্য ও পরামর্শ", "Tips & Information"), desc: t("প্রযুক্তি, পণ্য ও প্রয়োজনীয় সেবা বিষয়ে পড়ুন।", "Read about technology, products and useful services."), Icon: BookOpen },
    { to: "/tools/image-to-text", title: t("ইমেজ টু টেক্সট", "Image to Text"), desc: t("ছবি থেকে বাংলা ও ইংরেজি লেখা বের করুন।", "Extract Bengali and English text from images."), Icon: ScanText },
    { to: "/tools/jpg-to-pdf", title: t("JPG to PDF", "JPG to PDF"), desc: t("এক বা একাধিক ছবি দিয়ে PDF তৈরি করুন।", "Create a PDF from one or more images."), Icon: FileOutput },
    { to: "/tools/pdf-to-jpg", title: t("PDF to JPG", "PDF to JPG"), desc: t("PDF-এর প্রতিটি পৃষ্ঠা JPG ছবিতে রূপান্তর করুন।", "Convert each PDF page into a JPG image."), Icon: FileImage },
    { to: "/tools/png-to-jpg", title: t("PNG to JPG", "PNG to JPG"), desc: t("PNG ছবি JPG ফরম্যাটে রূপান্তর করুন।", "Convert PNG images to JPG format."), Icon: Images },
    { to: "/tools/image-compressor", title: t("ইমেজ কমপ্রেসর", "Image Compressor"), desc: t("ছবির ফাইল সাইজ কমিয়ে সহজে শেয়ার করুন।", "Reduce image file size for easier sharing."), Icon: ImageDown },
    { to: "/tools/image-resizer", title: t("ইমেজ রিসাইজার", "Image Resizer"), desc: t("ছবির প্রস্থ ও উচ্চতা প্রয়োজনমতো পরিবর্তন করুন।", "Resize images to your required dimensions."), Icon: Maximize2 },
    { to: "/tools/merge-pdf", title: t("PDF মার্জ", "Merge PDF"), desc: t("একাধিক PDF এক ফাইলে যুক্ত করুন।", "Combine multiple PDF files into one."), Icon: Files },
    { to: "/tools/split-pdf", title: t("PDF স্প্লিটার", "Split PDF"), desc: t("PDF-এর প্রতিটি পৃষ্ঠা আলাদা PDF হিসেবে নিন।", "Save each PDF page as a separate PDF."), Icon: Scissors },
    { to: "/tools/jpg-to-png", title: t("JPG to PNG", "JPG to PNG"), desc: t("JPG ছবি PNG ফরম্যাটে রূপান্তর।", "Convert JPG images to PNG."), Icon: Images },
    { to: "/tools/webp-to-png", title: t("WebP to PNG", "WebP to PNG"), desc: t("WebP ছবি PNG ফরম্যাটে রূপান্তর।", "Convert WebP images to PNG."), Icon: Images },
    { to: "/tools/image-rotate", title: t("ইমেজ রোটেট", "Image Rotate"), desc: t("ছবি ৯০°, ১৮০° বা ২৭০° ঘোরান।", "Rotate images."), Icon: RotateCw },
    { to: "/tools/grayscale-image", title: t("সাদা-কালো ছবি", "Grayscale Image"), desc: t("ছবিকে সাদা-কালো করুন।", "Convert images to grayscale."), Icon: Palette },
    { to: "/tools/image-crop", title: t("ইমেজ ক্রপ", "Image Crop"), desc: t("ছবির নির্দিষ্ট অংশ কেটে নিন।", "Crop an image."), Icon: Crop },
    { to: "/tools/qr-generator", title: t("QR কোড জেনারেটর", "QR Code Generator"), desc: t("লিংক বা লেখা থেকে QR কোড তৈরি করুন।", "Create a QR code."), Icon: QrCode },
    { to: "/tools/pdf-info", title: t("PDF তথ্য", "PDF Info"), desc: t("PDF-এর পৃষ্ঠা সংখ্যা ও তথ্য দেখুন।", "View PDF information."), Icon: Info },
    { to: "/tools/rotate-pdf", title: t("PDF রোটেট", "Rotate PDF"), desc: t("PDF-এর সব পৃষ্ঠা ঘোরান।", "Rotate PDF pages."), Icon: RotateCw },
    { to: "/tools/pdf-to-text", title: t("PDF to Text", "PDF to Text"), desc: t("PDF থেকে লেখা বের করুন।", "Extract text from PDF."), Icon: FileSearch },
    { to: "/tools/text-to-pdf", title: t("Text to PDF", "Text to PDF"), desc: t("লেখা দিয়ে PDF তৈরি করুন।", "Create PDF from text."), Icon: FileText },
  ];
  return <main className="container-shell py-6 md:py-10">
    <div className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Wrench size={22}/></span><div><h1 className="text-2xl font-extrabold text-slate-900">{t("টুলস","Tools")}</h1><p className="mt-1 text-sm text-slate-500">{t("Digital Point-এর প্রয়োজনীয় সহায়ক টুলস ও দ্রুত লিংক।","Useful tools and quick links from Digital Point.")}</p></div></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(({to,title,desc,Icon})=><Link key={to} to={to} className="group flex min-h-28 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-50 text-brand-700 group-hover:bg-brand-50"><Icon size={20}/></span><span className="min-w-0 flex-1"><span className="block font-extrabold text-slate-900">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{desc}</span></span><ArrowRight size={16} className="mt-1 shrink-0 text-slate-400 group-hover:text-brand-700"/></Link>)}</div>
  </main>;
}

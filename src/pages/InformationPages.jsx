import { Link, useParams } from "react-router-dom";
import { ChevronDown, ShieldCheck, FileText, RotateCcw, Wallet, Ban, Truck, Headset, BadgeCheck, Phone, Mail, MapPin, MessageCircle, ArrowRight, Home, Info, LockKeyhole } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

const pages = {
  about: {
    bn: ["Digital Point সম্পর্কে", ["Digital Point একটি কম্পিউটার ও ডিজিটাল সেবা কেন্দ্র। আমাদের লক্ষ্য হলো প্রয়োজনীয় কম্পিউটার পণ্য এবং দৈনন্দিন ডিজিটাল সেবা সহজে গ্রাহকের কাছে পৌঁছে দেওয়া।", "পণ্য, মূল্য, স্টক ও সার্ভিসের বিস্তারিত তথ্য সংশ্লিষ্ট পেজে দেওয়া থাকে। অর্ডার করার আগে পণ্যের বিবরণ ভালোভাবে দেখে নিন।"]],
    en: ["About Digital Point", ["Digital Point is a computer and digital services store. Our goal is to make useful computer products and everyday digital services accessible to customers.", "Product, price, stock and service details are shown on their respective pages. Please review the details before placing an order."]]
  },
  "privacy-policy": {
    bn: ["গোপনীয়তা নীতিমালা", ["অর্ডার সম্পন্ন ও গ্রাহকসেবা দেওয়ার জন্য প্রয়োজনীয় তথ্য—যেমন নাম, মোবাইল নম্বর, ঠিকানা এবং অর্ডারের বিবরণ—সংগ্রহ করা হতে পারে।", "এই তথ্য অর্ডার পরিচালনা, ডেলিভারি, গ্রাহকের অ্যাকাউন্ট এবং প্রয়োজনীয় যোগাযোগের কাজে ব্যবহার করা হয়। আইনগত বাধ্যবাধকতা ছাড়া ব্যক্তিগত তথ্য বিক্রি করা হয় না।", "অ্যাকাউন্টের পাসওয়ার্ড নিরাপদভাবে সংরক্ষণের ব্যবস্থা রাখা হয়। নিজের পাসওয়ার্ড অন্য কারও সঙ্গে শেয়ার করবেন না। তথ্য সংশোধন বা অ্যাকাউন্ট-সংক্রান্ত সহায়তার জন্য Contact Us পেজে দেওয়া মাধ্যমে যোগাযোগ করুন।"]],
    en: ["Privacy Policy", ["We may collect information needed to process orders and provide support, such as your name, mobile number, address and order details.", "This information is used to manage orders, delivery, customer accounts and necessary communication. Personal information is not sold, except where disclosure is required by law.", "Passwords are handled using security measures. Do not share your password with anyone. Contact us through the Contact Us page for help with your information or account."]]
  },
  "terms-conditions": {
    bn: ["শর্তাবলি", ["ওয়েবসাইট ব্যবহার বা অর্ডার করার মাধ্যমে আপনি এই শর্তাবলি মেনে নিচ্ছেন।", "পণ্যের মূল্য, স্টক, ছবি ও বিবরণ পরিবর্তিত হতে পারে। অর্ডার নিশ্চিত করার আগে প্রয়োজনে আমাদের পক্ষ থেকে তথ্য যাচাই করা হবে।", "ভুল তথ্য, অনুপলব্ধ স্টক বা অনিবার্য কারণে অর্ডার বাতিল বা সংশোধনের প্রয়োজন হতে পারে। ওয়েবসাইটের অপব্যবহার বা প্রতারণামূলক অর্ডার গ্রহণযোগ্য নয়।", "প্রযোজ্য আইন অনুযায়ী এই শর্তাবলি পরিচালিত হবে।"]],
    en: ["Terms & Conditions", ["By using this website or placing an order, you agree to these terms.", "Product prices, availability, images and descriptions may change. Order details may be verified before confirmation.", "An order may need to be changed or cancelled due to incorrect information, unavailable stock or circumstances beyond our control. Misuse of the website or fraudulent orders are not accepted.", "These terms are governed by applicable laws."]]
  },
  "return-policy": {
    bn: ["রিটার্ন নীতিমালা", ["পণ্য হাতে পাওয়ার পর ভুল পণ্য, দৃশ্যমান ক্ষতি বা বর্ণনার সঙ্গে উল্লেখযোগ্য অমিল থাকলে দ্রুত আমাদের জানান।", "রিটার্নের আগে পণ্য, প্যাকেজিং, আনুষঙ্গিক সামগ্রী ও ক্রয়ের প্রমাণ অক্ষত রাখুন। যাচাই শেষে রিটার্ন গ্রহণযোগ্য কি না জানানো হবে।", "ব্যবহৃত, ভাঙা, পরিবর্তিত বা গ্রাহকের ভুল ব্যবহারে ক্ষতিগ্রস্ত পণ্য সাধারণত রিটার্নের আওতায় পড়ে না—তবে প্রযোজ্য ভোক্তা অধিকার আইন অগ্রাধিকার পাবে।"]],
    en: ["Return Policy", ["Please notify us promptly if you receive an incorrect item, visible damage or a product that materially differs from its description.", "Keep the item, packaging, accessories and proof of purchase for review. We will confirm whether the return is eligible after inspection.", "Used, broken, altered or customer-damaged items are generally not eligible for return, subject to applicable consumer protection law."]]
  },
  "refund-policy": {
    bn: ["রিফান্ড নীতিমালা", ["অনুমোদিত রিটার্ন, বাতিল অর্ডার বা যাচাইকৃত অতিরিক্ত পেমেন্টের ক্ষেত্রে রিফান্ড প্রযোজ্য হতে পারে।", "রিফান্ডের আগে অর্ডার ও পেমেন্টের তথ্য যাচাই করা হবে। Cash on Delivery অর্ডারে পেমেন্ট গ্রহণ না হয়ে থাকলে রিফান্ডের প্রয়োজন হয় না।", "রিফান্ডের পদ্ধতি ও সম্ভাব্য সময় গ্রাহকের সঙ্গে নিশ্চিত করে জানানো হবে।"]],
    en: ["Refund Policy", ["A refund may apply to an approved return, cancelled order or verified excess payment.", "Order and payment details will be checked before a refund is approved. No refund is due for a Cash on Delivery order where payment has not been collected.", "The refund method and expected processing time will be confirmed with the customer."]]
  },
  "cancellation-policy": {
    bn: ["অর্ডার বাতিল নীতিমালা", ["অর্ডার প্রক্রিয়াকরণ বা পাঠানোর আগে বাতিলের অনুরোধ জানাতে আমাদের সঙ্গে দ্রুত যোগাযোগ করুন।", "অর্ডার ইতোমধ্যে পাঠানো হয়ে গেলে বাতিলের পরিবর্তে Return Policy প্রযোজ্য হতে পারে।", "স্টক না থাকা, ভুল মূল্য বা যাচাইয়ে সমস্যা হলে Digital Point অর্ডার বাতিল করে গ্রাহককে জানাতে পারে।"]],
    en: ["Cancellation Policy", ["Contact us as soon as possible to request cancellation before an order is processed or dispatched.", "If an order has already been dispatched, the Return Policy may apply instead of cancellation.", "Digital Point may cancel an order due to unavailable stock, incorrect pricing or verification issues and will notify the customer."]]
  },
  "shipping-delivery-policy": {
    bn: ["শিপিং ও ডেলিভারি নীতিমালা", ["ঢাকার ভিতরে ও ঢাকার বাইরে ডেলিভারি চার্জ আলাদা হতে পারে। Checkout পেজে প্রদর্শিত চার্জ অর্ডারের মোটের সঙ্গে যোগ হবে।", "ডেলিভারির সময় এলাকা, কুরিয়ার সেবা, আবহাওয়া ও অন্যান্য পরিস্থিতির ওপর নির্ভর করে। অর্ডার নিশ্চিত করার সময় সম্ভাব্য সময় জানানো হবে।", "পণ্য গ্রহণের সময় প্যাকেট ও পণ্যের অবস্থা যাচাই করুন। সমস্যা থাকলে দ্রুত আমাদের জানান।"]],
    en: ["Shipping & Delivery Policy", ["Delivery charges may differ inside and outside Dhaka. The charge shown at checkout is added to the order total.", "Delivery time depends on location, courier availability, weather and other conditions. An estimated timeframe will be shared when the order is confirmed.", "Please check the package and item condition upon receipt and notify us promptly if there is an issue."]]
  },
  "service-policy": {
    bn: ["সার্ভিস নীতিমালা", ["সার্ভিসের কাজের পরিধি, মূল্য, প্রয়োজনীয় কাগজপত্র ও ডেলিভারি সময় সংশ্লিষ্ট সার্ভিসের বিবরণে উল্লেখ থাকবে।", "কাজ শুরুর আগে গ্রাহকের কাছ থেকে প্রয়োজনীয় তথ্য ও ফাইল নিশ্চিত করা হবে। অতিরিক্ত কাজ বা পরিবর্তনের জন্য আলাদা মূল্য প্রযোজ্য হতে পারে।", "সরকারি অনলাইন সেবার ক্ষেত্রে আবেদনকারীর দেওয়া সঠিক তথ্য ও বৈধ কাগজপত্র প্রয়োজন। কোনো অবৈধ পদ্ধতি বা অনুমোদনবিহীন নিশ্চয়তা দেওয়া হয় না।"]],
    en: ["Service Policy", ["The scope, price, required documents and delivery time for a service are described on its service page.", "Required information and files will be confirmed before work begins. Additional work or revisions may involve an additional charge.", "Government online services require accurate applicant information and valid documents. We do not offer illegal methods or guarantees beyond our control."]]
  },
  "warranty-policy": {
    bn: ["ওয়ারেন্টি নীতিমালা", ["যেসব পণ্যে প্রস্তুতকারক বা সরবরাহকারীর ওয়ারেন্টি প্রযোজ্য, তা পণ্যের বিবরণ, চালান বা ওয়ারেন্টি কার্ডে উল্লেখ থাকবে।", "ওয়ারেন্টি দাবি করতে ক্রয়ের প্রমাণ এবং প্রযোজ্য ক্ষেত্রে ওয়ারেন্টি কার্ড দেখাতে হবে। যাচাই ও সার্ভিসিংয়ের নিয়ম সংশ্লিষ্ট ব্র্যান্ড বা সরবরাহকারীর নীতির ওপর নির্ভর করবে।", "যেসব পণ্যে ওয়ারেন্টি উল্লেখ নেই, সেগুলোতে ওয়ারেন্টি প্রযোজ্য ধরে নেওয়া যাবে না।"]],
    en: ["Warranty Policy", ["Where a manufacturer or supplier warranty applies, it will be stated in the product description, invoice or warranty card.", "Proof of purchase and, where applicable, the warranty card are required for a claim. Inspection and service procedures depend on the relevant brand or supplier policy.", "A product should not be assumed to have a warranty unless one is stated."]]
  }
};

const policyLinks = [
  ["privacy-policy", "গোপনীয়তা নীতিমালা", "Privacy Policy", LockKeyhole],
  ["terms-conditions", "শর্তাবলি", "Terms & Conditions", FileText],
  ["return-policy", "রিটার্ন নীতিমালা", "Return Policy", RotateCcw],
  ["refund-policy", "রিফান্ড নীতিমালা", "Refund Policy", Wallet],
  ["cancellation-policy", "অর্ডার বাতিল নীতিমালা", "Cancellation Policy", Ban],
  ["shipping-delivery-policy", "শিপিং ও ডেলিভারি", "Shipping & Delivery Policy", Truck],
  ["service-policy", "সার্ভিস নীতিমালা", "Service Policy", Headset],
  ["warranty-policy", "ওয়ারেন্টি নীতিমালা", "Warranty Policy", BadgeCheck]
];

function PageIntro({eyebrow, title, description, icon: Icon = Info}) {
  return <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-800 px-5 py-6 text-white shadow-sm sm:px-7 sm:py-7">
    <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full border-[24px] border-white/5"/>
    <div className="relative flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15"><Icon size={23}/></span>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-100">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-xs leading-6 text-white/80 sm:text-sm">{description}</p>}
      </div>
    </div>
  </div>;
}

export default function InformationPages({ slug: pageSlug }) {
  const params = useParams();
  const slug = pageSlug || params.slug;
  const { language, t } = useLanguage();
  const { settings } = useSiteSettings();

  if (slug === "policies") {
    return <main className="container-shell max-w-5xl py-4 md:py-6">
      <PageIntro eyebrow="DIGITAL POINT • CUSTOMER GUIDE" title={t("নীতিমালা ও তথ্য", "Policies & Information")} description={t("অর্ডার, পেমেন্ট, ডেলিভারি, রিটার্ন ও সার্ভিস সম্পর্কে প্রয়োজনীয় তথ্য এক জায়গায়। বিস্তারিত জানতে প্রতিটি বিভাগ খুলুন।", "Important information about orders, payments, delivery, returns and services. Open any section to read the details.")} icon={ShieldCheck}/>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {policyLinks.map(([policySlug, bn, en, Icon], index) => {
          const policy = pages[policySlug];
          const [heading, paragraphs] = policy[language] || policy.bn;
          return <details key={policySlug} className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition open:border-emerald-200 open:shadow-md">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 marker:hidden sm:p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={19}/></span>
              <span className="min-w-0 flex-1"><span className="block text-[10px] font-bold text-slate-400">{String(index + 1).padStart(2,"0")} / 08</span><span className="mt-0.5 block text-sm font-extrabold text-slate-800">{t(bn, en)}</span></span>
              <ChevronDown size={18} className="shrink-0 text-emerald-700 transition-transform group-open:rotate-180"/>
            </summary>
            <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
              <h2 className="mb-2 text-sm font-extrabold text-slate-800">{heading}</h2>
              <div className="space-y-2.5 text-xs leading-6 text-slate-600 sm:text-sm">{paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}</div>
            </div>
          </details>;
        })}
      </div>
      <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
        <div><p className="text-sm font-extrabold text-slate-800">{t("আরও কিছু জানতে চান?", "Need more help?")}</p><p className="mt-0.5 text-xs text-slate-600">{t("নীতিমালা সম্পর্কে প্রশ্ন থাকলে আমাদের সঙ্গে যোগাযোগ করুন।", "Contact us if you have questions about these policies.")}</p></div>
        <Link to="/contact" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800">{t("যোগাযোগ করুন", "Contact Us")}<ArrowRight size={14}/></Link>
      </div>
    </main>;
  }

  if (slug === "contact") {
    const phone = settings.contact.phone || "";
    const phoneDigits = phone.replace(/\D/g, "");
    const whatsappDigits = (settings.contact.whatsapp || phone).replace(/\D/g, "");
    const whatsappNumber = whatsappDigits.startsWith("0") ? `88${whatsappDigits}` : whatsappDigits;
    const email = settings.contact.email || "";
    return <main className="container-shell max-w-5xl py-4 md:py-6">
      <PageIntro eyebrow="WE ARE HERE TO HELP" title={t("যোগাযোগ করুন", "Contact Us")} description={t("অর্ডার, পণ্য বা সার্ভিস সম্পর্কে যেকোনো প্রয়োজনে Digital Point-এর সঙ্গে যোগাযোগ করুন।", "Reach Digital Point for help with orders, products or services.")} icon={MessageCircle}/>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Phone size={19}/></span><div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{t("মোবাইল", "Phone")}</p>{phone ? <a href={`tel:${phoneDigits}`} className="mt-1 block break-all text-sm font-extrabold text-slate-900 hover:text-emerald-700">{phone}</a> : <p className="mt-1 text-sm font-bold text-slate-700">{t("যোগাযোগ নম্বর শীঘ্রই যুক্ত করা হবে", "Phone number will be added soon")}</p>}</div></div>
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><Mail size={19}/></span><div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{t("ইমেইল", "Email")}</p>{email ? <a href={`mailto:${email}`} className="mt-1 block break-all text-sm font-extrabold text-slate-900 hover:text-emerald-700">{email}</a> : <p className="mt-1 text-sm font-bold text-slate-700">{t("ইমেইল শীঘ্রই যুক্ত করা হবে", "Email will be added soon")}</p>}</div></div>
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:col-span-2"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><MapPin size={19}/></span><div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{t("ঠিকানা", "Address")}</p><p className="mt-1 text-sm font-extrabold text-slate-900">{settings.contact.address || t("ঠিকানা শীঘ্রই যুক্ত করা হবে", "Address will be added soon")}</p></div></div>
      </div>
      <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-slate-900 p-4 text-white sm:flex-row sm:items-center sm:p-5">
        <div><p className="text-sm font-extrabold">{t("সরাসরি কথা বলতে চান?", "Prefer to chat directly?")}</p><p className="mt-1 text-xs text-slate-300">{t("WhatsApp-এ আমাদের মেসেজ পাঠান।", "Send us a message on WhatsApp.")}</p></div>
        {whatsappNumber ? <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"><MessageCircle size={15}/>{t("WhatsApp-এ মেসেজ দিন", "Message on WhatsApp")}</a> : <Link to="/products" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-slate-900">{t("পণ্য দেখুন", "Browse Products")}<ArrowRight size={14}/></Link>}
      </div>
    </main>;
  }

  const page = pages[slug] || pages.about;
  const [heading, paragraphs] = page[language] || page.bn;
  const isAbout = slug === "about";
  return <main className="container-shell max-w-5xl py-4 md:py-6">
    <PageIntro eyebrow={isAbout ? "GET TO KNOW US" : "DIGITAL POINT • INFORMATION"} title={heading} description={isAbout ? t("প্রয়োজনীয় পণ্য ও দৈনন্দিন ডিজিটাল সেবার সহজ সমাধান—এক ঠিকানায়।", "A convenient destination for useful products and everyday digital services.") : t("Digital Point-এর প্রাসঙ্গিক তথ্য ও নিয়মাবলি নিচে দেওয়া হলো।", "Please review the information and guidelines below.")} icon={isAbout ? Info : FileText}/>
    <article className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="space-y-3 text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Link to="/" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"><Home size={14}/>{t("হোমে ফিরে যান", "Back to Home")}</Link>
        <Link to="/contact" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"><MessageCircle size={14}/>{t("যোগাযোগ করুন", "Contact Us")}</Link>
      </div>
    </article>
  </main>;
}

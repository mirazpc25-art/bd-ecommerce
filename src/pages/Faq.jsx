import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle, HelpCircle, ShoppingBag, Truck, CreditCard, ClipboardCheck, Headphones } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function Faq() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const faqs = [
    [t("কীভাবে পণ্য অর্ডার করব?","How do I order a product?"),t("পছন্দের পণ্য কার্টে যোগ করুন। এরপর Checkout পেইজে নাম, মোবাইল নম্বর ও ডেলিভারি ঠিকানা দিয়ে অর্ডার সম্পন্ন করুন।","Add your chosen product to the cart, then complete checkout with your name, phone number and delivery address.")],
    [t("ঢাকার বাইরে কি ডেলিভারি হয়?","Do you deliver outside Dhaka?"),t("হ্যাঁ, ঢাকাসহ বাংলাদেশের বিভিন্ন স্থানে কুরিয়ারের মাধ্যমে পণ্য পাঠানোর ব্যবস্থা রয়েছে।","Yes, delivery is available to Dhaka and many other locations across Bangladesh through courier services.")],
    [t("ডেলিভারি চার্জ কত?","How much is the delivery charge?"),t("আপনার ডেলিভারি লোকেশন অনুযায়ী চার্জ নির্ধারিত হয়। অর্ডার সম্পন্ন করার আগে Checkout পেইজে প্রযোজ্য ডেলিভারি চার্জ দেখতে পারবেন।","Delivery charges depend on your location. The applicable charge is shown at checkout before you place the order.")],
    [t("কীভাবে অর্ডারের অবস্থা জানব?","How can I check my order status?"),t("অর্ডার সম্পন্ন হওয়ার পর পাওয়া Order ID ব্যবহার করে ওয়েবসাইটের Order Lookup অপশন থেকে অর্ডারের অবস্থা জানতে পারবেন।","After placing an order, use your Order ID in the website's Order Lookup section to check its status.")],
    [t("কোন পেমেন্ট পদ্ধতিতে পণ্য কিনতে পারব?","Which payment method can I use?"),t("বর্তমানে পণ্য অর্ডারের ক্ষেত্রে Cash on Delivery সুবিধা রয়েছে। অর্ডার দেওয়ার সময় Checkout পেইজে প্রদর্শিত নির্দেশনা অনুসরণ করুন।","Cash on Delivery is currently available for product orders. Follow the instructions shown at checkout.")],
    [t("সার্ভিস কীভাবে বুক করব?","How can I book a service?"),t("হোম পেইজ বা সার্ভিস পেইজ থেকে প্রয়োজনীয় সার্ভিস নির্বাচন করে “যোগাযোগ” বাটনে ক্লিক করুন। WhatsApp-এ আমাদের সঙ্গে কথা বলে সার্ভিস বুকিং ও পরবর্তী ধাপ জেনে নিন।","Choose a service from the Home or Services page and click “Contact”. Message us on WhatsApp to arrange the service and learn the next steps.")],
    [t("সার্ভিসের মূল্য ও সময় কীভাবে জানব?","How can I know a service's price and turnaround time?"),t("সার্ভিসভেদে মূল্য ও কাজ সম্পন্নের সময় আলাদা হতে পারে। নির্দিষ্ট সার্ভিসের কার্ডে দেওয়া তথ্য দেখুন অথবা WhatsApp-এ যোগাযোগ করে নিশ্চিত হন।","Price and turnaround time may vary by service. Check the service card or contact us on WhatsApp for confirmation.")],
    [t("সার্ভিস নিতে কী কী তথ্য বা ডকুমেন্ট লাগবে?","What information or documents are needed for a service?"),t("প্রয়োজনীয় তথ্য ও ডকুমেন্ট সার্ভিসের ধরন অনুযায়ী ভিন্ন হয়। কাজ শুরু করার আগে আমাদের সঙ্গে যোগাযোগ করলে কী কী লাগবে জানিয়ে দেওয়া হবে।","Required information and documents depend on the service. Contact us before starting and we will explain what is needed.")],
    [t("অর্ডার বা সার্ভিস সম্পর্কে কীভাবে যোগাযোগ করব?","How can I contact you about an order or service?"),t("ওয়েবসাইটের ফুটারে দেওয়া ফোন বা WhatsApp নম্বরে যোগাযোগ করুন।","Use the phone number or WhatsApp details listed in the website footer.")]
  ];
  const icons = [ShoppingBag, Truck, Truck, ClipboardCheck, CreditCard, Headphones, HelpCircle, ClipboardCheck, MessageCircle];
  const whatsapp = settings.socialLinks?.whatsapp || "https://wa.me/8801842409206";
  return <main className="container-shell max-w-5xl py-4 md:py-6">
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-800 px-5 py-7 text-white shadow-sm sm:px-7 sm:py-8">
      <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full border-[24px] border-white/5"/>
      <div className="relative max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wide text-teal-50"><HelpCircle size={14}/>{t("সহায়তা কেন্দ্র","HELP CENTER")}</span>
        <h1 className="mt-3 text-2xl font-black sm:text-3xl">{t("সাধারণ জিজ্ঞাসা","Frequently Asked Questions")}</h1>
        <p className="mt-2 text-sm leading-6 text-white/80">{t("Digital Point-এর পণ্য অর্ডার, ডেলিভারি ও অনলাইন সার্ভিস সম্পর্কে প্রয়োজনীয় উত্তরগুলো এক জায়গায়।","Helpful answers about Digital Point products, delivery and online services — all in one place.")}</p>
      </div>
    </section>
    <section className="mt-5 grid gap-3 sm:grid-cols-2">
      {faqs.map(([question, answer], index) => {
        const Icon = icons[index];
        return <article key={question} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><Icon size={19}/></span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold tracking-wider text-teal-700">{String(index + 1).padStart(2,"0")}</span>
              <h2 className="mt-0.5 text-sm font-extrabold leading-6 text-slate-900">{question}</h2>
              <p className="mt-2 text-xs leading-6 text-slate-600 sm:text-sm">{answer}</p>
            </div>
          </div>
        </article>;
      })}
    </section>
    <section className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl bg-slate-900 p-5 text-white sm:flex-row sm:items-center">
      <div><h2 className="text-base font-extrabold">{t("আপনার প্রশ্নের উত্তর পাননি?","Didn't find your answer?")}</h2><p className="mt-1 text-xs leading-5 text-slate-300">{t("আমাদের সঙ্গে সরাসরি যোগাযোগ করুন।","Get in touch with our team directly.")}</p></div>
      <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"><MessageCircle size={15}/>{t("WhatsApp-এ যোগাযোগ","Contact on WhatsApp")}<ArrowRight size={14}/></a>
    </section>
    <div className="mt-4"><Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 hover:text-teal-800">{t("হোম পেইজে ফিরে যান","Back to Home")}<ArrowRight size={14}/></Link></div>
  </main>;
}

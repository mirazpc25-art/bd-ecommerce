import { Link } from "react-router-dom";
import { ArrowRight, Package, Wrench, ShieldCheck, Truck } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function Home() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const features = [
    { icon: ShieldCheck, title: t("বিশ্বস্ত সেবা", "Trusted service"), desc: t("গ্রাহকের সন্তুষ্টিকে গুরুত্ব দিই", "Customer satisfaction comes first") },
    { icon: Truck, title: t("সহজ ডেলিভারি", "Easy delivery"), desc: t("ঢাকা ও ঢাকার বাইরে ডেলিভারি", "Delivery inside and outside Dhaka") },
    { icon: Package, title: t("বিভিন্ন পণ্য", "Product collection"), desc: t("প্রয়োজনীয় পণ্য এক জায়গায়", "Useful products in one place") }
  ];

  return (
    <div>
      {settings.homepageSections?.hero !== false && <section className="bg-gradient-to-br from-brand-700 via-brand-600 to-teal-500 text-white">
        <div className="container-shell grid min-h-[440px] items-center gap-10 py-16 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-semibold">{t("অনলাইন শপিং ও প্রয়োজনীয় সার্ভিস", "Online shopping & useful services")}</span>
            <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-tight md:text-5xl">{t("আপনার প্রয়োজনীয় সবকিছু, এখন অনলাইনেই", "Everything you need, now online")}</h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-teal-50">{t("পণ্য দেখুন, সার্ভিস বেছে নিন এবং সহজে অর্ডার করুন।", "Explore products, choose services, and place your order with ease.")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-brand-700 shadow-lg hover:bg-teal-50">{t("পণ্য দেখুন", "Explore products")} <ArrowRight size={17} /></Link>
              <Link to="/services" className="inline-flex items-center gap-2 rounded-xl border border-white/50 px-5 py-3 font-bold text-white hover:bg-white/10"><Wrench size={17} /> {t("সার্ভিস দেখুন", "Explore services")}</Link>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="mx-auto grid aspect-square max-w-[330px] place-items-center rounded-[2.5rem] border border-white/20 bg-white/10 shadow-2xl backdrop-blur">
              <div className="grid h-48 w-48 place-items-center rounded-full bg-white text-brand-700 shadow-xl"><Package size={92} strokeWidth={1.3} /></div>
            </div>
          </div>
        </div>
      </section>}

      {settings.homepageSections?.features !== false && <section className="container-shell py-14">
        <div className="mb-8 text-center">
          <p className="text-sm font-bold text-brand-600">{t("কেন আমাদের বেছে নেবেন", "WHY CHOOSE US")}</p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 md:text-3xl">{t("সহজ, নির্ভরযোগ্য ও সুবিধাজনক", "Simple, reliable and convenient")}</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon size={24} /></span>
              <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>}
    </div>
  );
}
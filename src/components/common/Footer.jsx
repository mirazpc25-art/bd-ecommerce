import { Link } from "react-router-dom";
import { ShoppingBag, MapPin, Phone, Mail, ArrowUpRight, Facebook } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import settings from "../../data/settings.json";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="mt-16 overflow-hidden bg-slate-950 text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-brand-700 via-brand-500 to-cyan-400" />
      <div className="container-shell grid gap-10 py-11 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_1fr] lg:gap-14 lg:py-14">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-500 text-white shadow-lg shadow-brand-500/20">
              <ShoppingBag size={22} />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">{settings.storeName.bn}</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
            {t("বিশ্বস্ত অনলাইন কেনাকাটা ও প্রয়োজনীয় সেবা—আপনার সুবিধার জন্য, এক জায়গায়।", "Trusted online shopping and helpful services, brought together for your convenience.")}
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1.5 text-xs font-semibold text-brand-300">
            <span className="h-2 w-2 rounded-full bg-brand-400" />
            {t("আপনার পাশে, অনলাইনে ও অফলাইনে", "Here for you, online and offline")}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white">{t("দ্রুত লিংক", "Quick links")}</h3>
          <div className="mt-4 grid gap-3">
            {[
              { to: "/", label: t("হোম", "Home") },
              { to: "/products", label: t("সকল পণ্য", "All products") },
              { to: "/services", label: t("সকল সার্ভিস", "All services") }
            ].map((item) => (
              <Link key={item.to} to={item.to} className="group inline-flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-brand-300">
                <ArrowUpRight size={14} className="text-brand-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white">{t("যোগাযোগ করুন", "Get in touch")}</h3>
          <div className="mt-4 grid gap-4 text-sm">
            {settings.contact.phone && (
              <a href={`tel:${settings.contact.phone}`} className="flex items-start gap-3 text-slate-400 transition hover:text-brand-300">
                <Phone size={17} className="mt-0.5 shrink-0 text-brand-400" />
                <span>{settings.contact.phone}</span>
              </a>
            )}
            {settings.contact.email && (
              <a href={`mailto:${settings.contact.email}`} className="flex items-start gap-3 break-all text-slate-400 transition hover:text-brand-300">
                <Mail size={17} className="mt-0.5 shrink-0 text-brand-400" />
                <span>{settings.contact.email}</span>
              </a>
            )}
            <div className="flex items-start gap-3 text-slate-400">
              <MapPin size={17} className="mt-0.5 shrink-0 text-brand-400" />
              <span>{t("বাংলাদেশজুড়ে ডেলিভারি", "Delivery across Bangladesh")}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/20">
        <div className="container-shell flex flex-col items-center justify-between gap-2 py-4 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} {settings.storeName.en}. {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}</p>
          <p className="font-medium text-slate-600">{t("ভালোবাসা দিয়ে তৈরি", "Made with care")}</p>
        </div>
      </div>
    </footer>
  );
}
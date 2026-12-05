import { Link } from "react-router-dom";
import { ShoppingBag, MapPin, Phone, Mail, ArrowUpRight, Facebook, Instagram, Youtube, MessageCircle, Users } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import settings from "../../data/settings.json";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="mt-16 overflow-hidden bg-slate-950 text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-brand-700 via-brand-500 to-cyan-400" />
      <div className="container-shell grid gap-10 py-11 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1fr_1.2fr] lg:gap-14 lg:py-14">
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
              { to: "/services", label: t("সকল সার্ভিস", "All services") },
              { to: "/about", label: t("আমাদের সম্পর্কে", "About Us") },
              { to: "/contact", label: t("যোগাযোগ", "Contact Us") }
            ].map((item) => (
              <Link key={item.to} to={item.to} className="group inline-flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-brand-300">
                <ArrowUpRight size={14} className="text-brand-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                {item.label}
              </Link>
            ))}
          </div>
        </div>


        <div>
          <h3 className="text-sm font-bold text-white">{t("নীতিমালা ও তথ্য", "Policies & Information")}</h3>
          <div className="mt-4 grid gap-3">
            {[
              { to: "/privacy-policy", label: t("গোপনীয়তা নীতিমালা", "Privacy Policy") },
              { to: "/terms-conditions", label: t("শর্তাবলি", "Terms & Conditions") },
              { to: "/return-policy", label: t("রিটার্ন নীতিমালা", "Return Policy") },
              { to: "/refund-policy", label: t("রিফান্ড নীতিমালা", "Refund Policy") },
              { to: "/cancellation-policy", label: t("অর্ডার বাতিল নীতিমালা", "Cancellation Policy") },
              { to: "/shipping-delivery-policy", label: t("শিপিং ও ডেলিভারি", "Shipping & Delivery") },
              { to: "/service-policy", label: t("সার্ভিস নীতিমালা", "Service Policy") },
              { to: "/warranty-policy", label: t("ওয়ারেন্টি নীতিমালা", "Warranty Policy") }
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
          <div className="mt-4 grid gap-3 text-sm">
            <a href={`tel:${settings.contact.phone}`} className="flex items-center gap-3 text-slate-400 transition hover:text-brand-300">
              <Phone size={17} className="shrink-0 text-brand-400" />
              <span>{settings.contact.phone}</span>
            </a>
            <a href={`mailto:${settings.contact.email}`} className="flex items-center gap-3 break-all text-slate-400 transition hover:text-brand-300">
              <Mail size={17} className="shrink-0 text-brand-400" />
              <span>{settings.contact.email}</span>
            </a>
            <div className="flex items-center gap-3 text-slate-400">
              <MapPin size={17} className="shrink-0 text-brand-400" />
              <span>{t("বাংলাদেশজুড়ে ডেলিভারি", "Delivery across Bangladesh")}</span>
            </div>
          </div>
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">{t("আমাদের সোশ্যাল মিডিয়া", "Connect with us")}</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: "Facebook Page", href: "https://www.facebook.com/share/1CgomDSThh/", Icon: Facebook },
                { label: "WhatsApp", href: "https://wa.me/8801842409206", Icon: MessageCircle },
                { label: "Instagram", href: "https://www.instagram.com/digitalpoint009", Icon: Instagram },
                { label: "Facebook Group", href: "https://www.facebook.com/share/g/1DnSeRmDhZ/", Icon: Users },
                { label: "YouTube", href: "https://www.youtube.com/@digitalpoint-f6e", Icon: Youtube }
              ].map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-brand-400/50 hover:bg-brand-500/15 hover:text-brand-300">
                  <Icon size={17} className="shrink-0" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{t("Facebook, WhatsApp, Instagram, Group ও YouTube-এ আমাদের সঙ্গে যুক্ত থাকুন।", "Follow Digital Point on Facebook, WhatsApp, Instagram, our Group and YouTube.")}</p>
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
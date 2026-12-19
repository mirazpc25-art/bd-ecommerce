import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Facebook, Instagram, Youtube, MessageCircle, Users, LockKeyhole } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

export default function Footer() {
  const { t, language } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  const whatsappDigits = (settings.contact?.whatsapp || settings.contact?.phone || "").replace(/\D/g, "");
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits.startsWith("0") ? `88${whatsappDigits}` : whatsappDigits}` : settings.socialLinks?.whatsapp;
  return (
    <footer className="mt-16 overflow-hidden bg-slate-950 text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-brand-700 via-brand-500 to-cyan-400" />
      <div className="container-shell grid gap-10 py-11 sm:grid-cols-2 lg:grid-cols-2 lg:gap-14 lg:py-14">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl bg-[#19c7a2] p-0.5 shadow-lg shadow-brand-500/20">
              <img
                src={settings.logo || "/digital-point-original.webp?v=2"}
                alt={`${storeName} logo`}
                className="h-full w-full rounded-xl object-contain"
              />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">{storeName}</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
            {settings.footer?.description?.[language] || settings.footer?.description?.bn || t("বিশ্বস্ত অনলাইন কেনাকাটা ও প্রয়োজনীয় সেবা—আপনার সুবিধার জন্য, এক জায়গায়।", "Trusted online shopping and helpful services, brought together for your convenience.")}
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1.5 text-xs font-semibold text-brand-300">
            <span className="h-2 w-2 rounded-full bg-brand-400" />
            {settings.footer?.tagline?.[language] || settings.footer?.tagline?.bn || t("আপনার পাশে, অনলাইনে ও অফলাইনে", "Here for you, online and offline")}
          </div>
          <nav aria-label="Information links" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Link to="/about" className="text-slate-400 transition hover:text-brand-300">{t("আমাদের সম্পর্কে", "About")}</Link>
            <Link to="/contact" className="text-slate-400 transition hover:text-brand-300">{t("যোগাযোগ", "Contact")}</Link>
            <Link to="/policies" className="text-slate-400 transition hover:text-brand-300">{t("নীতিমালা", "Policies")}</Link>
            <Link to="/blog" className="text-slate-400 transition hover:text-brand-300">{t("ব্লগ", "Blog")}</Link>
            <Link to="/government-services" className="text-slate-400 transition hover:text-brand-300">{t("সরকারি সেবা গাইড", "Government Service Guide")}</Link>
            <Link to="/download" className="text-slate-400 transition hover:text-brand-300">{t("অ্যাপ ডাউনলোড", "Download App")}</Link>
          </nav>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white">{t("যোগাযোগ করুন", "Get in touch")}</h3>
          <div className="mt-4 grid gap-3 text-sm">
            <a href={`tel:${(settings.contact?.phone || "").replace(/\D/g, "")}`} className="flex items-center gap-3 text-slate-400 transition hover:text-brand-300">
              <Phone size={17} className="shrink-0 text-brand-400" />
              <span>{settings.contact?.phone}</span>
            </a>
            <a href={`mailto:${settings.contact?.email || ""}`} className="flex items-center gap-3 break-all text-slate-400 transition hover:text-brand-300">
              <Mail size={17} className="shrink-0 text-brand-400" />
              <span>{settings.contact?.email}</span>
            </a>
            <div className="flex items-center gap-3 text-slate-400">
              <MapPin size={17} className="shrink-0 text-brand-400" />
              <span className="break-words">{settings.contact?.address || t("ঠিকানা শীঘ্রই যুক্ত করা হবে", "Address will be added soon")}</span>
            </div>
          </div>
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">{t("আমাদের সোশ্যাল মিডিয়া", "Connect with us")}</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: "Facebook Page", href: settings.socialLinks?.facebookPage, Icon: Facebook },
                { label: "WhatsApp", href: whatsappHref, Icon: MessageCircle },
                { label: "Instagram", href: settings.socialLinks?.instagram, Icon: Instagram },
                { label: "Facebook Group", href: settings.socialLinks?.facebookGroup, Icon: Users },
                { label: "YouTube", href: settings.socialLinks?.youtube, Icon: Youtube }
              ].filter(item => item.href).map(({ label, href, Icon }) => (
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
        <div className="container-shell flex flex-col items-center justify-between gap-3 py-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} {settings.storeName.en}. {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end">
            <p className="text-xs font-medium text-slate-500">{t("ভালোবাসা দিয়ে তৈরি", "Made with care")}</p>
            <Link
              to="/admin"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand-400/40 bg-brand-500/10 px-4 py-2 text-sm font-bold text-brand-300 transition hover:border-brand-300 hover:bg-brand-500/20 hover:text-white"
            >
              <LockKeyhole size={15} />
              <span>{t("অ্যাডমিন প্যানেল", "Admin Panel")}</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

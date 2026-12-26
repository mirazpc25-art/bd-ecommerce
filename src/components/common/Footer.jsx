import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Facebook, Instagram, Youtube, MessageCircle, Users } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

export default function Footer() {
  const { t, language } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  const whatsappDigits = (settings.contact?.whatsapp || settings.contact?.phone || "").replace(/\D/g, "");
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits.startsWith("0") ? `88${whatsappDigits}` : whatsappDigits}` : settings.socialLinks?.whatsapp;
  return (
    <footer className="mt-8 overflow-hidden bg-slate-950 text-slate-300 sm:mt-12">
      <div className="h-0.5 w-full bg-gradient-to-r from-brand-700 via-brand-500 to-cyan-400" />
      <div className="container-shell grid gap-4 py-5 sm:grid-cols-2 sm:gap-7 sm:py-8 lg:gap-10">
        <div>
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-[#19c7a2] p-0.5 sm:h-10 sm:w-10">
              <img
                src={settings.logo || "/digital-point-original.webp?v=2"}
                alt={`${storeName} logo`}
                className="h-full w-full rounded-lg object-contain"
              />
            </span>
            <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">{storeName}</span>
          </Link>
          <p className="mt-1 max-w-sm text-[11px] leading-4 text-slate-400 sm:mt-2 sm:text-xs sm:leading-5">
            {settings.footer?.description?.[language] || settings.footer?.description?.bn || t("বিশ্বস্ত অনলাইন কেনাকাটা ও প্রয়োজনীয় সেবা—আপনার সুবিধার জন্য, এক জায়গায়।", "Trusted online shopping and helpful services, brought together for your convenience.")}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-brand-500/20 bg-brand-500/10 px-2.5 py-1 text-[10px] font-semibold text-brand-300 sm:mt-3 sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            {settings.footer?.tagline?.[language] || settings.footer?.tagline?.bn || t("আপনার পাশে, অনলাইনে ও অফলাইনে", "Here for you, online and offline")}
          </div>
          <nav aria-label="Information links" className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] sm:mt-4 sm:flex sm:flex-wrap sm:gap-x-4 sm:gap-y-1.5 sm:text-xs">
            <Link to="/about" className="text-slate-400 transition hover:text-brand-300">{t("আমাদের সম্পর্কে", "About")}</Link>
            <Link to="/contact" className="text-slate-400 transition hover:text-brand-300">{t("যোগাযোগ", "Contact")}</Link>
            <Link to="/policies" className="text-slate-400 transition hover:text-brand-300">{t("নীতিমালা", "Policies")}</Link>
            <Link to="/blog" className="text-slate-400 transition hover:text-brand-300">{t("ব্লগ", "Blog")}</Link>
            <Link to="/government-services" className="text-slate-400 transition hover:text-brand-300">{t("সরকারি সেবা গাইড", "Government Service Guide")}</Link>
            <Link to="/download" className="text-slate-400 transition hover:text-brand-300">{t("অ্যাপ ডাউনলোড", "Download App")}</Link>
          </nav>
        </div>

        <div>
          <h3 className="text-xs font-bold text-white sm:text-sm">{t("যোগাযোগ করুন", "Get in touch")}</h3>
          <div className="mt-2 grid gap-1.5 text-[11px] sm:mt-3 sm:gap-2 sm:text-xs">
            <a href={`tel:${(settings.contact?.phone || "").replace(/\D/g, "")}`} className="flex items-center gap-2 text-slate-400 transition hover:text-brand-300">
              <Phone size={14} className="shrink-0 text-brand-400" />
              <span>{settings.contact?.phone}</span>
            </a>
            <a href={`mailto:${settings.contact?.email || ""}`} className="flex items-center gap-2 break-all text-slate-400 transition hover:text-brand-300">
              <Mail size={14} className="shrink-0 text-brand-400" />
              <span>{settings.contact?.email}</span>
            </a>
            <div className="flex items-center gap-2 text-slate-400">
              <MapPin size={14} className="shrink-0 text-brand-400" />
              <span className="break-words">{settings.contact?.address || t("ঠিকানা শীঘ্রই যুক্ত করা হবে", "Address will be added soon")}</span>
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:text-[11px]">{t("আমাদের সোশ্যাল মিডিয়া", "Connect with us")}</h4>
            <div className="mt-1.5 flex flex-wrap gap-1.5 sm:mt-2">
              {[
                { label: "Facebook Page", href: settings.socialLinks?.facebookPage, Icon: Facebook },
                { label: "WhatsApp", href: whatsappHref, Icon: MessageCircle },
                { label: "Instagram", href: settings.socialLinks?.instagram, Icon: Instagram },
                { label: "Facebook Group", href: settings.socialLinks?.facebookGroup, Icon: Users },
                { label: "YouTube", href: settings.socialLinks?.youtube, Icon: Youtube }
              ].filter(item => item.href).map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                  className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200 transition hover:border-brand-400/50 hover:bg-brand-500/15 hover:text-brand-300 sm:min-h-8 sm:gap-1.5 sm:text-[11px]">
                  <Icon size={13} className="shrink-0" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/20">
        <div className="container-shell flex items-center justify-center py-2 text-center sm:justify-between sm:py-3 sm:text-left">
          <p className="text-[10px] text-slate-500 sm:text-xs">© {new Date().getFullYear()} {settings.storeName.en}. {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}</p>
        </div>
      </div>
    </footer>
  );
}

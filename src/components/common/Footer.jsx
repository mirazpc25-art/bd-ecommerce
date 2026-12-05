import { useLanguage } from "../../context/LanguageContext";
import settings from "../../data/settings.json";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="mt-16 bg-slate-950 text-slate-300">
      <div className="container-shell grid gap-8 py-10 sm:grid-cols-2">
        <div>
          <h2 className="text-lg font-bold text-white">{settings.storeName.bn}</h2>
          <p className="mt-2 max-w-md text-sm leading-6">{t("বিশ্বস্ত অনলাইন কেনাকাটা ও প্রয়োজনীয় সেবা—এক জায়গায়।", "Trusted online shopping and helpful services in one place.")}</p>
        </div>
        <div className="text-sm sm:text-right">
          <p>{t("যোগাযোগ", "Contact")}</p>
          <p className="mt-2">{settings.contact.phone || t("ফোন নম্বর যোগ করুন", "Add phone number")}</p>
          <p>{settings.contact.email || " "}</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {settings.storeName.en}. {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}
      </div>
    </footer>
  );
}
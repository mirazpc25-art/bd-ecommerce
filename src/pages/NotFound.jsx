import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function NotFound() {
  const { t } = useLanguage();
  return <div className="container-shell py-24 text-center"><h1 className="text-5xl font-black text-brand-700">404</h1><p className="mt-3 text-slate-600">{t("পেজটি পাওয়া যায়নি।", "Page not found.")}</p><Link to="/" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-3 font-bold text-white">{t("হোমে ফিরে যান", "Back home")}</Link></div>;
}
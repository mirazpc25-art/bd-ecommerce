import { Link, NavLink } from "react-router-dom";
import { ShoppingBag, Menu } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const navClass = ({ isActive }) =>
  `text-sm font-semibold transition ${isActive ? "text-brand-700" : "text-slate-600 hover:text-brand-700"}`;

export default function Header() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><ShoppingBag size={21} /></span>
          <span className="font-bold text-slate-900">{t("আমাদের শপ", "Our Store")}</span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" className={navClass}>{t("হোম", "Home")}</NavLink>
          <NavLink to="/products" className={navClass}>{t("পণ্য", "Products")}</NavLink>
          <NavLink to="/services" className={navClass}>{t("সার্ভিস", "Services")}</NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLanguage(language === "bn" ? "en" : "bn")}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            aria-label="Change language"
          >
            {language === "bn" ? "EN" : "বাংলা"}
          </button>
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Menu">
            <Menu size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
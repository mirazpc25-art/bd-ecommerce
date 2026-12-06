import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ChevronRight, ShoppingCart, ClipboardList, UserRound, Heart, Search, GitCompareArrows } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

const navClass = ({ isActive }) =>
  `text-sm font-semibold transition-colors ${isActive ? "text-brand-700" : "text-slate-600 hover:text-brand-700"}`;

export default function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  const announcement = settings.announcement;
  const { productCart, serviceCart } = useCommerce();
  const [menuOpen, setMenuOpen] = useState(false);
  const productCount = productCart.reduce((sum, item) => sum + item.quantity, 0);
  const serviceCount = serviceCart.reduce((sum, item) => sum + item.quantity, 0);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
    {announcement?.enabled && (announcement.text?.[language] || announcement.text?.bn) && <div className="bg-emerald-700 px-4 py-2 text-center text-sm font-semibold text-white">{announcement.link ? <a href={announcement.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{announcement.text?.[language] || announcement.text?.bn}</a> : announcement.text?.[language] || announcement.text?.bn}</div>}
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl">
      <div className="container-shell flex h-[68px] items-center justify-between gap-3">
        <Link to="/" onClick={closeMenu} className="group flex min-w-0 items-center gap-2.5">
          <img src={settings.logo || "/digital-point-original.webp?v=2"} alt={`${storeName} logo`} className="h-12 w-12 shrink-0 rounded-xl object-contain transition-transform group-hover:scale-105" />
          <span className="truncate text-lg font-extrabold tracking-tight text-slate-900">{storeName}</span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navClass}>{t("হোম", "Home")}</NavLink>
          <NavLink to="/products" className={navClass}>{t("পণ্য", "Products")}</NavLink>
          <NavLink to="/services" className={navClass}>{t("সার্ভিস", "Services")}</NavLink>
          <NavLink to="/account" className={navClass}>{t("অ্যাকাউন্ট", "Account")}</NavLink>
          <NavLink to="/policies" className={navClass}>{t("নীতিমালা ও তথ্য", "Policies & Information")}</NavLink>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <Link to="/wishlist" aria-label={t("উইশলিস্ট", "Wishlist")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><Heart size={19}/></Link>
          <Link to="/compare" aria-label={t("পণ্য তুলনা", "Compare products")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><GitCompareArrows size={19}/></Link>\n          <Link to="/order-lookup" aria-label={t("অর্ডার খুঁজুন", "Order lookup")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><Search size={19}/></Link>
          <Link to="/account" aria-label={t("আমার অ্যাকাউন্ট", "My account")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><UserRound size={19} /></Link>
          <Link to="/cart/products" aria-label={t("পণ্যের কার্ট", "Product cart")} className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
            <ShoppingCart size={19} />
            {productCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{productCount}</span>}
          </Link>
          <Link to="/cart/services" aria-label={t("সার্ভিসের কার্ট", "Service cart")} className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
            <ClipboardList size={19} />
            {serviceCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{serviceCount}</span>}
          </Link>
          <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="rounded-xl border border-brand-100 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition hover:border-brand-300 hover:bg-brand-100" aria-label={t("ভাষা পরিবর্তন করুন", "Change language")}>{language === "bn" ? "EN" : "বাংলা"}</button>
          <button type="button" onClick={() => setMenuOpen((open) => !open)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-300 md:hidden" aria-label={menuOpen ? t("মেনু বন্ধ করুন", "Close menu") : t("মেনু খুলুন", "Open menu")} aria-expanded={menuOpen} aria-controls="mobile-navigation">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <div id="mobile-navigation" className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 shadow-lg shadow-slate-900/10 md:hidden">
          <nav className="container-shell flex flex-col" aria-label="Mobile navigation">
            {[
              { to: "/", label: t("হোম", "Home") },
              { to: "/products", label: t("পণ্য", "Products") },
              { to: "/services", label: t("সার্ভিস", "Services") },
              { to: "/account", label: t("আমার অ্যাকাউন্ট", "My account") },
              { to: "/wishlist", label: t("উইশলিস্ট", "Wishlist") },
              { to: "/compare", label: t("পণ্য তুলনা", "Compare products") },
              { to: "/order-lookup", label: t("অর্ডার খুঁজুন", "Order lookup") },
              { to: "/policies", label: t("নীতিমালা ও তথ্য", "Policies & Information") },
              { to: "/cart/products", label: t("পণ্যের কার্ট", "Product cart"), count: productCount },
              { to: "/cart/services", label: t("সার্ভিসের কার্ট", "Service cart"), count: serviceCount }
            ].map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === "/"} onClick={closeMenu} className={({ isActive }) => `flex items-center justify-between rounded-xl px-3 py-3.5 text-sm font-semibold transition ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-50"}`}>
                <span>{item.label}{item.count > 0 ? ` (${item.count})` : ""}</span><ChevronRight size={17} className="text-brand-500" />
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
    </>
  );
}

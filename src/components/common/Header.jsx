import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ChevronRight, ShoppingCart, UserRound, Heart, Search, GitCompareArrows, Home, Package, BriefcaseBusiness, FileText, Languages, BookOpen, MessageCircle, Download } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

const navClass = ({ isActive }) =>
  `relative py-3 text-[13px] font-bold transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-center after:scale-x-0 after:rounded-full after:bg-brand-600 after:transition-transform hover:text-brand-700 hover:after:scale-x-100 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600"}`;

export default function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  const announcement = settings.announcement;
  const { combinedCart } = useCommerce();
  const [menuOpen, setMenuOpen] = useState(false);
  const cartCount = combinedCart.reduce((sum, item) => sum + item.quantity, 0);
  const closeMenu = () => setMenuOpen(false);
  const mobileLinks = [
    { to: "/", label: t("হোম", "Home"), icon: Home },
    { to: "/products", label: t("পণ্য", "Products"), icon: Package },
    { to: "/services", label: t("সার্ভিস", "Services"), icon: BriefcaseBusiness },
    { to: "/blog", label: t("ব্লগ", "Blog"), icon: BookOpen },
    { to: "/download", label: t("অ্যাপ ডাউনলোড", "Download App"), icon: Download },
    { to: "/about", label: t("আমাদের সম্পর্কে", "About"), icon: UserRound },
    { to: "/contact", label: t("যোগাযোগ", "Contact Us"), icon: MessageCircle },
    { to: "/policies", label: t("নীতিমালা ও তথ্য", "Policies & Information"), icon: FileText },
  ];
  const quickLinks = [
    { to: "/account", label: t("অ্যাকাউন্ট", "Account"), icon: UserRound },
    { to: "/wishlist", label: t("উইশলিস্ট", "Wishlist"), icon: Heart },
    { to: "/compare", label: t("তুলনা", "Compare"), icon: GitCompareArrows },
    { to: "/order-lookup", label: t("অর্ডার খুঁজুন", "Track order"), icon: Search },
  ];

  return (
    <>
      {announcement?.enabled && (announcement.text?.[language] || announcement.text?.bn) && (
        <div className="bg-slate-950 px-4 py-2 text-center text-xs font-semibold tracking-wide text-white">
          {announcement.link ? <a href={announcement.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{announcement.text?.[language] || announcement.text?.bn}</a> : announcement.text?.[language] || announcement.text?.bn}
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="container-shell">
          <div className="flex min-h-[66px] items-center justify-between gap-3 md:min-h-[76px]">
            <Link to="/" onClick={closeMenu} className="group flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 ring-1 ring-brand-100 md:h-11 md:w-11">
                <img src={settings.logo || "/digital-point-original.webp?v=2"} alt={`${storeName} logo`} className="h-8 w-8 object-contain transition-transform duration-200 group-hover:scale-105 md:h-9 md:w-9" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-black leading-tight tracking-tight text-slate-950 md:text-[19px]">{storeName}</span>
                <span className="mt-0.5 hidden text-[10px] font-semibold tracking-[0.16em] text-slate-400 sm:block">SHOP · SERVICE · SOLUTIONS</span>
              </span>
            </Link>

            <div className="hidden items-center gap-1.5 md:flex">
              <Link to="/order-lookup" aria-label={t("অর্ডার খুঁজুন", "Track order")} title={t("অর্ডার খুঁজুন", "Track order")} className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><Search size={18}/></Link>
              <Link to="/wishlist" aria-label={t("উইশলিস্ট", "Wishlist")} title={t("উইশলিস্ট", "Wishlist")} className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><Heart size={18}/></Link>
              <Link to="/compare" aria-label={t("পণ্য তুলনা", "Compare products")} title={t("পণ্য তুলনা", "Compare products")} className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><GitCompareArrows size={18}/></Link>
              <Link to="/account" aria-label={t("আমার অ্যাকাউন্ট", "My account")} title={t("আমার অ্যাকাউন্ট", "My account")} className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><UserRound size={18}/></Link>
              <span className="mx-2 h-7 w-px bg-slate-200"/>
              <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="rounded-full border border-slate-200 px-3.5 py-2 text-xs font-extrabold text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700" aria-label={t("ভাষা পরিবর্তন করুন", "Change language")}>{language === "bn" ? "EN" : "বাংলা"}</button>
              <Link to="/cart" aria-label={t("শপিং কার্ট", "Shopping cart")} className="relative ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-brand-700">
                <ShoppingCart size={17}/><span>{t("কার্ট", "Cart")}</span>
                {cartCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-black text-white">{cartCount}</span>}
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-0.5 md:hidden">
              <Link to="/order-lookup" aria-label={t("অর্ডার খুঁজুন", "Track order")} className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-brand-50 hover:text-brand-700"><Search size={17}/></Link>
              <Link to="/wishlist" aria-label={t("উইশলিস্ট", "Wishlist")} className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-brand-50 hover:text-brand-700"><Heart size={17}/></Link>
              <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="rounded-full border border-slate-200 px-2 py-1.5 text-[10px] font-extrabold text-slate-600" aria-label={t("ভাষা পরিবর্তন করুন", "Change language")}>{language === "bn" ? "EN" : "বাংলা"}</button>
              <Link to="/cart" aria-label={t("শপিং কার্ট", "Shopping cart")} className="relative grid h-9 w-9 place-items-center rounded-full text-slate-700 hover:bg-brand-50"><ShoppingCart size={18}/>{cartCount > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{cartCount}</span>}</Link>
              <button type="button" onClick={() => setMenuOpen((open) => !open)} className="grid h-9 w-9 place-items-center rounded-full bg-slate-950 text-white transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-300" aria-label={menuOpen ? t("মেনু বন্ধ করুন", "Close menu") : t("মেনু খুলুন", "Open menu")} aria-expanded={menuOpen} aria-controls="mobile-navigation">
                {menuOpen ? <X size={19}/> : <Menu size={19}/>}
              </button>
            </div>
          </div>

          <div className="hidden items-center justify-between border-t border-slate-100 md:flex">
            <nav className="flex items-center gap-7" aria-label="Main navigation">
              <NavLink to="/" end className={navClass}>{t("হোম", "Home")}</NavLink>
              <NavLink to="/products" className={navClass}>{t("পণ্য", "Products")}</NavLink>
              <NavLink to="/services" className={navClass}>{t("সার্ভিস", "Services")}</NavLink>
              <NavLink to="/blog" className={navClass}>{t("ব্লগ", "Blog")}</NavLink>
              <NavLink to="/about" className={navClass}>{t("আমাদের সম্পর্কে", "About")}</NavLink>
              <NavLink to="/contact" className={navClass}>{t("যোগাযোগ", "Contact")}</NavLink>
              <NavLink to="/account" className={navClass}>{t("অ্যাকাউন্ট", "Account")}</NavLink>
              <NavLink to="/policies" className={navClass}>{t("নীতিমালা", "Policies")}</NavLink>
            </nav>
            <Link to="/download" className="mb-1 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-2 text-xs font-extrabold text-brand-800 transition hover:bg-brand-100"><Download size={15}/>{t("অ্যাপ ডাউনলোড", "Get the app")}<ChevronRight size={14}/></Link>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 py-0 md:hidden" aria-label="Main mobile navigation" style={{ scrollbarWidth: "none" }}>
            <NavLink to="/" end className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("হোম", "Home")}</NavLink>
            <NavLink to="/products" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("পণ্য", "Products")}</NavLink>
            <NavLink to="/services" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("সার্ভিস", "Services")}</NavLink>
            <NavLink to="/blog" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("ব্লগ", "Blog")}</NavLink>
            <NavLink to="/about" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("আমাদের সম্পর্কে", "About")}</NavLink>
            <NavLink to="/contact" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("যোগাযোগ", "Contact")}</NavLink>
            <NavLink to="/policies" className={({ isActive }) => `relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand-600 ${isActive ? "text-brand-700 after:scale-x-100" : "text-slate-600 after:scale-x-0"}`}>{t("নীতিমালা", "Policies")}</NavLink>
            <Link to="/download" className="mr-2 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-brand-50 px-3 py-2 text-[11px] font-extrabold text-brand-800"><Download size={13}/>{t("অ্যাপ", "App")}</Link>
          </nav>
        </div>

        {menuOpen && (
          <div id="mobile-navigation" className="border-t border-slate-200 bg-white px-4 pb-5 pt-4 shadow-xl shadow-slate-900/10 md:hidden">
            <div className="container-shell">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{t("আপনার প্রয়োজনীয় সেবা", "Explore Digital Point")}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t("পণ্য, সার্ভিস ও অর্ডার এক জায়গায়", "Products, services and orders in one place")}</p>
                </div>
                <span className="rounded-full bg-brand-50 px-3 py-1.5 text-[10px] font-bold tracking-wide text-brand-700">DIGITAL POINT</span>
              </div>
              <nav aria-label="Mobile navigation">
                <div className="grid grid-cols-2 gap-2">
                  {mobileLinks.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} end={to === "/"} onClick={closeMenu} className={({ isActive }) => `flex min-h-[52px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${isActive ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:text-brand-700"}`}>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><Icon size={17}/></span><span>{label}</span>
                    </NavLink>
                  ))}
                </div>
                <p className="mb-2 mt-5 px-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{t("দ্রুত অ্যাক্সেস", "Quick access")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {quickLinks.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} onClick={closeMenu} className={({ isActive }) => `flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? "bg-brand-100 text-brand-700" : "bg-slate-50 text-slate-600 hover:bg-brand-50 hover:text-brand-700"}`}>
                      <Icon size={17} className="shrink-0"/><span>{label}</span><ChevronRight size={15} className="ml-auto text-slate-300"/>
                    </NavLink>
                  ))}
                </div>
                <Link to="/download" onClick={closeMenu} className="mt-3 flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-3 text-left transition hover:bg-brand-100">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><Download size={19}/></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-slate-900">{t("Digital Point Android অ্যাপ ডাউনলোড", "Download Digital Point Android App")}</span><span className="mt-0.5 block text-xs text-slate-500">{t("APK ফাইল ডাউনলোড করে ইনস্টল করুন", "Download the APK file and install it")}</span></span>
                  <ChevronRight size={18} className="text-brand-600"/>
                </Link>
              </nav>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

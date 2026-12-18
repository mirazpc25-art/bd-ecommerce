import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ChevronRight, ShoppingCart, UserRound, Heart, Search, GitCompareArrows, Home, Package, BriefcaseBusiness, FileText, Languages, BookOpen, MessageCircle, Download, Smartphone } from "lucide-react";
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
  const { combinedCart } = useCommerce();
  const [menuOpen, setMenuOpen] = useState(false);\n  const [installPrompt, setInstallPrompt] = useState(null);\n  const [installHelp, setInstallHelp] = useState(false);\n  const [isInstalled, setIsInstalled] = useState(false);\n\n  useEffect(() => {\n    const handleBeforeInstall = (event) => {\n      event.preventDefault();\n      setInstallPrompt(event);\n    };\n    const handleInstalled = () => {\n      setIsInstalled(true);\n      setInstallPrompt(null);\n      setInstallHelp(false);\n    };\n    setIsInstalled(window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);\n    window.addEventListener("beforeinstallprompt", handleBeforeInstall);\n    window.addEventListener("appinstalled", handleInstalled);\n    return () => {\n      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);\n      window.removeEventListener("appinstalled", handleInstalled);\n    };\n  }, []);\n\n  const handleInstallApp = async () => {\n    if (!installPrompt) {\n      setInstallHelp((show) => !show);\n      return;\n    }\n    installPrompt.prompt();\n    await installPrompt.userChoice;\n    setInstallPrompt(null);\n  };
  const cartCount = combinedCart.reduce((sum, item) => sum + item.quantity, 0);
  const closeMenu = () => setMenuOpen(false);
  const mobileLinks = [
    { to: "/", label: t("হোম", "Home"), icon: Home },
    { to: "/products", label: t("পণ্য", "Products"), icon: Package },
    { to: "/services", label: t("সার্ভিস", "Services"), icon: BriefcaseBusiness },
    { to: "/blog", label: t("ব্লগ", "Blog"), icon: BookOpen },
    { to: "/about", label: t("আমাদের সম্পর্কে", "About Us"), icon: UserRound },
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
      {announcement?.enabled && (announcement.text?.[language] || announcement.text?.bn) && <div className="bg-emerald-700 px-4 py-2 text-center text-sm font-semibold text-white">{announcement.link ? <a href={announcement.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{announcement.text?.[language] || announcement.text?.bn}</a> : announcement.text?.[language] || announcement.text?.bn}</div>}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl">
        <div className="container-shell flex h-[62px] items-center justify-between gap-2 md:h-[68px] md:gap-3">
          <Link to="/" onClick={closeMenu} className="group flex min-w-0 items-center gap-2 md:gap-2.5">
            <img src={settings.logo || "/digital-point-original.webp?v=2"} alt={`${storeName} logo`} className="h-10 w-10 shrink-0 rounded-xl object-contain transition-transform group-hover:scale-105 md:h-12 md:w-12" />
            <span className="truncate text-base font-extrabold tracking-tight text-slate-900 md:text-lg">{storeName}</span>
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navClass}>{t("হোম", "Home")}</NavLink>
            <NavLink to="/products" className={navClass}>{t("পণ্য", "Products")}</NavLink>
            <NavLink to="/services" className={navClass}>{t("সার্ভিস", "Services")}</NavLink>
            <NavLink to="/blog" className={navClass}>{t("ব্লগ", "Blog")}</NavLink>
            <NavLink to="/about" className={navClass}>{t("আমাদের সম্পর্কে", "About Us")}</NavLink>
            <NavLink to="/contact" className={navClass}>{t("যোগাযোগ", "Contact")}</NavLink>
            <NavLink to="/account" className={navClass}>{t("অ্যাকাউন্ট", "Account")}</NavLink>
            <NavLink to="/policies" className={navClass}>{t("নীতিমালা ও তথ্য", "Policies & Information")}</NavLink>
          </nav>
          <div className="flex shrink-0 items-center gap-1 md:gap-1.5">
            <div className="hidden items-center gap-1 md:flex">
              <Link to="/wishlist" aria-label={t("উইশলিস্ট", "Wishlist")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><Heart size={19}/></Link>
              <Link to="/compare" aria-label={t("পণ্য তুলনা", "Compare products")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><GitCompareArrows size={19}/></Link>
              <Link to="/order-lookup" aria-label={t("অর্ডার খুঁজুন", "Order lookup")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><Search size={19}/></Link>
              <Link to="/account" aria-label={t("আমার অ্যাকাউন্ট", "My account")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"><UserRound size={19} /></Link>
            </div>
            {!isInstalled && <button type="button" onClick={handleInstallApp} className="hidden items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 md:inline-flex" aria-label={t("অ্যাপ ইনস্টল করুন", "Install app")}><Download size={15}/>{t("অ্যাপ ইনস্টল", "Install App")}</button>}\n            <Link to="/cart" aria-label={t("শপিং কার্ট", "Shopping cart")} className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
              <ShoppingCart size={20} />
              {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
            </Link>
            <Link to="/blog" onClick={closeMenu} aria-label={t("ব্লগ", "Blog")} title={t("ব্লগ", "Blog")} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700 md:hidden">
              <BookOpen size={20}/>
            </Link>
            <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="hidden rounded-xl border border-brand-100 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition hover:border-brand-300 hover:bg-brand-100 md:inline-flex" aria-label={t("ভাষা পরিবর্তন করুন", "Change language")}>{language === "bn" ? "EN" : "বাংলা"}</button>
            <button type="button" onClick={() => setMenuOpen((open) => !open)} className={`grid h-10 w-10 place-items-center rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-brand-300 md:hidden ${menuOpen ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"}`} aria-label={menuOpen ? t("মেনু বন্ধ করুন", "Close menu") : t("মেনু খুলুন", "Open menu")} aria-expanded={menuOpen} aria-controls="mobile-navigation">
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div id="mobile-navigation" className="border-t border-slate-100 bg-slate-50/95 px-4 pb-5 pt-4 shadow-lg shadow-slate-900/10 md:hidden">
            <div className="container-shell">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{t("আপনার প্রয়োজনীয় সেবা", "Explore Digital Point")}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t("পণ্য, সার্ভিস ও অর্ডার এক জায়গায়", "Products, services and orders in one place")}</p>
                </div>
                <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-white px-3 py-2 text-xs font-bold text-brand-700 shadow-sm"><Languages size={14}/>{language === "bn" ? "English" : "বাংলা"}</button>
              </div>
              <nav aria-label="Mobile navigation">
                <div className="grid grid-cols-2 gap-2">
                  {mobileLinks.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} end={to === "/"} onClick={closeMenu} className={({ isActive }) => `flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-bold transition ${isActive ? "border-brand-200 bg-brand-50 text-brand-700 shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:text-brand-700"}`}>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon size={17}/></span><span>{label}</span>
                    </NavLink>
                  ))}
                </div>
                <p className="mb-2 mt-5 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{t("দ্রুত অ্যাক্সেস", "Quick access")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {quickLinks.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} onClick={closeMenu} className={({ isActive }) => `flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${isActive ? "bg-brand-100 text-brand-700" : "bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-700"}`}>
                      <Icon size={17} className="shrink-0"/><span>{label}</span><ChevronRight size={15} className="ml-auto text-slate-300"/>
                    </NavLink>
                  ))}
                </div>
                {!isInstalled && <div className="mt-3 overflow-hidden rounded-xl border border-brand-200 bg-white shadow-sm">\n                  <button type="button" onClick={handleInstallApp} className="flex w-full items-center gap-3 bg-brand-50 px-4 py-3 text-left transition hover:bg-brand-100">\n                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><Download size={19}/></span>\n                    <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-slate-900">{t("Digital Point অ্যাপ ইনস্টল করুন", "Install Digital Point App")}</span><span className="mt-0.5 block text-xs text-slate-500">{t("মোবাইলের হোম স্ক্রিন থেকে সহজে ব্যবহার করুন", "Quick access from your home screen")}</span></span>\n                    <ChevronRight size={18} className="text-brand-600"/>\n                  </button>\n                  {installHelp && <p className="border-t border-brand-100 px-4 py-3 text-xs leading-5 text-slate-600">{t("Chrome: উপরের ⋮ মেনু থেকে Install app বা Add to Home screen নির্বাচন করুন। iPhone: Safari-এর Share বাটন থেকে Add to Home Screen চাপুন।", "Chrome: open the ⋮ menu and choose Install app or Add to Home screen. iPhone: in Safari, tap Share then Add to Home Screen.")}</p>}\n                </div>}\n                <Link to="/cart" onClick={closeMenu} className="mt-3 flex items-center justify-between rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-900/10">
                  <span className="flex items-center gap-2"><ShoppingCart size={18}/>{t("শপিং কার্ট", "Shopping cart")}</span>
                  <span className="flex items-center gap-2"><span className="rounded-full bg-white/20 px-2.5 py-1 text-xs">{cartCount} {t("টি পণ্য", "items")}</span><ChevronRight size={17}/></span>
                </Link>
              </nav>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Home, Package, BriefcaseBusiness, ShoppingCart, Menu, X, UserRound,
  Heart, GitCompareArrows, Search, BookOpen, FileText, MessageCircle,
  Download, ChevronRight, Sparkles, Landmark
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";

export default function AppBottomNav() {
  const { t } = useLanguage();
  const { combinedCart } = useCommerce();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const count = combinedCart.reduce((sum, item) => sum + item.quantity, 0);
  const mainPaths = ["/", "/products", "/services", "/cart"];
  const menuActive = !mainPaths.includes(location.pathname);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => { closeMenu(); }, [location.pathname]);

  const links = [
    { to: "/account", label: t("আমার অ্যাকাউন্ট", "My Account"), Icon: UserRound, desc: t("অ্যাকাউন্ট ও অর্ডারের তথ্য", "Account and order details") },
    { to: "/wishlist", label: t("উইশলিস্ট", "Wishlist"), Icon: Heart, desc: t("পছন্দের পণ্যগুলো", "Your saved products") },
    { to: "/compare", label: t("পণ্য তুলনা", "Compare Products"), Icon: GitCompareArrows, desc: t("পণ্যের বৈশিষ্ট্য তুলনা করুন", "Compare product features") },
    { to: "/order-lookup", label: t("অর্ডার খুঁজুন", "Track Order"), Icon: Search, desc: t("অর্ডারের অবস্থা দেখুন", "Check your order status") },
    { to: "/blog", label: t("ব্লগ", "Blog"), Icon: BookOpen, desc: t("নতুন তথ্য ও পরামর্শ", "News, tips and updates") },
    { to: "/government-services", label: t("সরকারি সেবা গাইড", "Government Service Guide"), Icon: Landmark, desc: t("সরকারি সেবার নিয়ম ও আবেদন প্রক্রিয়া", "Guides to public services") },
    { to: "/about", label: t("আমাদের সম্পর্কে", "About Us"), Icon: FileText, desc: t("Digital Point সম্পর্কে জানুন", "Learn about Digital Point") },
    { to: "/contact", label: t("যোগাযোগ", "Contact"), Icon: MessageCircle, desc: t("আমাদের সঙ্গে যোগাযোগ করুন", "Get in touch with us") },
    { to: "/download", label: t("অ্যাপ ডাউনলোড", "Download App"), Icon: Download, desc: t("Android অ্যাপ ইনস্টল করুন", "Install the Android app") },
  ];

  const items = [
    { to: "/", label: t("হোম", "Home"), Icon: Home, end: true },
    { to: "/products", label: t("পণ্য", "Shop"), Icon: Package },
    { to: "/services", label: t("সার্ভিস", "Services"), Icon: BriefcaseBusiness },
    { to: "/cart", label: t("কার্ট", "Cart"), Icon: ShoppingCart, count },
  ];

  return (
    <>
      <div className={`dp-nav-scrim ${menuOpen ? "dp-nav-scrim-open" : ""}`} onClick={closeMenu} aria-hidden="true" />
      <section role="dialog" aria-modal="true" aria-label={t("আরও মেনু", "More menu")} aria-hidden={!menuOpen} className={`dp-menu-sheet ${menuOpen ? "dp-menu-sheet-open" : ""}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Sparkles size={19}/></span>
            <div><p className="text-base font-extrabold text-slate-900">{t("আরও সেবা ও তথ্য", "Explore more")}</p><p className="mt-0.5 text-xs text-slate-500">{t("আপনার প্রয়োজনীয় সব লিংক এক জায়গায়", "Everything else in one place")}</p></div>
          </div>
          <button type="button" onClick={closeMenu} aria-label={t("বন্ধ করুন", "Close")} className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:rotate-90 hover:bg-slate-200"><X size={19}/></button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">
          {links.map(({to,label,Icon,desc}, index) => (
            <NavLink key={to} to={to} onClick={closeMenu} style={{"--menu-delay": `${index * 35}ms`}} className={({isActive}) => `dp-menu-link flex min-h-[94px] flex-col items-start rounded-2xl border p-3 ${isActive ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-100 bg-slate-50/80 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50"}`}>
              <span className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm"><Icon size={18}/></span>
              <span className="text-xs font-extrabold">{label}</span><span className="mt-0.5 text-[10px] leading-4 text-slate-500">{desc}</span>
            </NavLink>
          ))}
        </div>
        <div className="px-4 pb-4"><Link to="/policies" onClick={closeMenu} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800"><span>{t("নীতিমালা ও প্রয়োজনীয় তথ্য", "Policies & Information")}</span><ChevronRight size={16}/></Link></div>
      </section>

      <nav aria-label={t("প্রধান মেনু", "Main navigation")} className="dp-bottom-nav" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="dp-bottom-nav-inner">
          {items.map(({to,label,Icon,end,count:badgeCount}) => (
            <NavLink key={to} to={to} end={end} className={({isActive}) => `dp-nav-item ${isActive ? "dp-nav-item-active" : ""}`}>
              {({isActive}) => <><span className="dp-nav-icon-wrap"><Icon className="dp-nav-icon" size={21} strokeWidth={isActive ? 2.55 : 2}/>{badgeCount > 0 && <span className="dp-cart-badge">{badgeCount > 99 ? "99+" : badgeCount}</span>}</span><span className="dp-nav-label">{label}</span>{isActive && <span className="dp-nav-active-dot"/>}</>}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-haspopup="dialog" className={`dp-nav-item ${menuOpen || menuActive ? "dp-nav-item-active" : ""}`}>
            <span className="dp-nav-icon-wrap"><span className={`dp-menu-toggle-icon ${menuOpen ? "dp-menu-toggle-open" : ""}`}>{menuOpen ? <X size={21}/> : <Menu size={21} strokeWidth={menuActive ? 2.55 : 2}/>}</span></span>
            <span className="dp-nav-label">{t("মেনু", "Menu")}</span>{(menuOpen || menuActive) && <span className="dp-nav-active-dot"/>}
          </button>
        </div>
      </nav>
    </>
  );
}

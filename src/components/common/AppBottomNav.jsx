import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Home, Package, BriefcaseBusiness, ShoppingCart, Menu, X, UserRound,
  Heart, GitCompareArrows, Search, BookOpen, FileText, MessageCircle,
  Download, ChevronRight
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
  const links = [
    { to: "/account", label: t("আমার অ্যাকাউন্ট", "My Account"), Icon: UserRound, desc: t("অ্যাকাউন্ট ও অর্ডারের তথ্য", "Account and order details") },
    { to: "/wishlist", label: t("উইশলিস্ট", "Wishlist"), Icon: Heart, desc: t("পছন্দের পণ্যগুলো", "Your saved products") },
    { to: "/compare", label: t("পণ্য তুলনা", "Compare Products"), Icon: GitCompareArrows, desc: t("পণ্যের বৈশিষ্ট্য তুলনা করুন", "Compare product features") },
    { to: "/order-lookup", label: t("অর্ডার খুঁজুন", "Track Order"), Icon: Search, desc: t("অর্ডারের অবস্থা দেখুন", "Check your order status") },
    { to: "/blog", label: t("ব্লগ", "Blog"), Icon: BookOpen, desc: t("নতুন তথ্য ও পরামর্শ", "News, tips and updates") },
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
      {menuOpen && (
        <div className="fixed inset-0 z-[69] flex items-end justify-center bg-slate-950/40 px-3 pb-[calc(82px+env(safe-area-inset-bottom))] backdrop-blur-[2px]" onClick={closeMenu}>
          <section role="dialog" aria-modal="true" aria-label={t("আরও মেনু", "More menu")} onClick={(event) => event.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-[26px] border border-white/70 bg-white shadow-2xl shadow-slate-950/20 animate-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div><p className="text-base font-extrabold text-slate-900">{t("আরও সেবা ও তথ্য", "Explore more")}</p><p className="mt-0.5 text-xs text-slate-500">{t("আপনার প্রয়োজনীয় সব লিংক এক জায়গায়", "Everything else in one place")}</p></div>
              <button type="button" onClick={closeMenu} aria-label={t("বন্ধ করুন", "Close")} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"><X size={18}/></button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
              {links.map(({to,label,Icon,desc}) => (
                <NavLink key={to} to={to} onClick={closeMenu} className={({isActive}) => `flex min-h-[88px] flex-col items-start rounded-2xl border p-3 transition ${isActive ? "border-brand-200 bg-brand-50 text-brand-800" : "border-slate-100 bg-slate-50/80 text-slate-700 hover:border-brand-200 hover:bg-brand-50"}`}>
                  <span className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-700 shadow-sm"><Icon size={18}/></span>
                  <span className="text-xs font-extrabold">{label}</span><span className="mt-0.5 text-[10px] leading-4 text-slate-500">{desc}</span>
                </NavLink>
              ))}
            </div>
            <div className="px-4 pb-4"><Link to="/policies" onClick={closeMenu} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600"><span>{t("নীতিমালা ও প্রয়োজনীয় তথ্য", "Policies & Information")}</span><ChevronRight size={16}/></Link></div>
          </section>
        </div>
      )}

      <nav aria-label={t("প্রধান মেনু", "Main navigation")} className="fixed inset-x-0 bottom-0 z-[70] border-t border-slate-200/80 bg-white/95 shadow-[0_-10px_35px_rgba(15,23,42,0.10)] backdrop-blur-2xl md:inset-x-auto md:bottom-5 md:left-1/2 md:w-[min(560px,calc(100%-32px))] md:-translate-x-1/2 md:rounded-2xl md:border md:shadow-[0_12px_40px_rgba(15,23,42,0.16)]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto grid h-[68px] max-w-xl grid-cols-5 px-1 sm:px-3 md:h-[72px]">
          {items.map(({to,label,Icon,end,count:badgeCount}) => (
            <NavLink key={to} to={to} end={end} className={({isActive}) => `group relative flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all sm:text-[11px] ${isActive ? "text-brand-700" : "text-slate-500 hover:text-brand-700"}`}>
              {({isActive}) => <><span className={`relative grid h-8 min-w-12 place-items-center rounded-2xl transition-all ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-500 group-hover:bg-slate-50"}`}><Icon size={21} strokeWidth={isActive ? 2.5 : 2}/>{badgeCount > 0 && <span className="absolute -right-0.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white">{badgeCount}</span>}</span><span>{label}</span>{isActive && <span className="absolute bottom-0 h-0.5 w-5 rounded-full bg-brand-600"/>}</>}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-haspopup="dialog" className={`group relative flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all sm:text-[11px] ${menuOpen || menuActive ? "text-brand-700" : "text-slate-500 hover:text-brand-700"}`}>
            <span className={`grid h-8 min-w-12 place-items-center rounded-2xl transition-all ${menuOpen || menuActive ? "bg-brand-50 text-brand-700" : "text-slate-500 group-hover:bg-slate-50"}`}>{menuOpen ? <X size={21}/> : <Menu size={21} strokeWidth={menuActive ? 2.5 : 2}/>}</span>
            <span>{t("মেনু", "Menu")}</span>
            {(menuOpen || menuActive) && <span className="absolute bottom-0 h-0.5 w-5 rounded-full bg-brand-600"/>}
          </button>
        </div>
      </nav>
    </>
  );
}

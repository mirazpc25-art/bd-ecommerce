import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import SeoHead from "../components/SeoHead";
import Breadcrumbs from "../components/common/Breadcrumbs";
import BackToTop from "../components/common/BackToTop";
import AppBottomNav from "../components/common/AppBottomNav";
import { useCommerce } from "../context/CommerceContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { useLanguage } from "../context/LanguageContext";
export default function SiteLayout() {
 const {settings}=useSiteSettings(), {language}=useLanguage(), ops=settings.operations||{};
 const location=useLocation();
 const showFooter=location.pathname!=="/" || settings.homepageSections?.footer!==false;
 const isAppMode=new URLSearchParams(window.location.search).get("app")==="1";
 const {notice}=useCommerce();
 if(ops.maintenanceMode){const msg=ops.maintenanceMessage?.[language]||"ওয়েবসাইটে সাময়িক রক্ষণাবেক্ষণের কাজ চলছে।";return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12 text-center text-white"><section className="max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl"><h1 className="text-2xl font-extrabold">Digital Point</h1><p className="mt-3 leading-7 text-slate-300">{msg}</p></section></main>;}
 return <div className={`min-h-screen flex flex-col ${isAppMode ? "pb-16" : ""}`}><SeoHead/><Header/><Breadcrumbs/><main className="flex-1"><Outlet/></main>{showFooter&&!isAppMode&&<Footer/>}{isAppMode&&<AppBottomNav/>}<BackToTop/>{notice&&<div role="status" className="fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}</div>;
}
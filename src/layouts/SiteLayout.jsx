import { Outlet } from "react-router-dom";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import SeoHead from "../components/SeoHead";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { useLanguage } from "../context/LanguageContext";
export default function SiteLayout() {
 const {settings,loaded}=useSiteSettings(), {language}=useLanguage(), ops=settings.operations||{};
 if(!loaded)return <main className="min-h-screen bg-slate-50"/>;
 if(ops.maintenanceMode){const msg=ops.maintenanceMessage?.[language]||"ওয়েবসাইটে সাময়িক রক্ষণাবেক্ষণের কাজ চলছে।";return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12 text-center text-white"><section className="max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl"><h1 className="text-2xl font-extrabold">Digital Point</h1><p className="mt-3 leading-7 text-slate-300">{msg}</p></section></main>;}
 return <div className="min-h-screen flex flex-col"><SeoHead/><Header/><main className="flex-1"><Outlet/></main><Footer/></div>;
}
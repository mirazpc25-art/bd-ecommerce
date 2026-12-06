import { Outlet } from "react-router-dom";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { useLanguage } from "../context/LanguageContext";

export default function SiteLayout() {
  const { settings, loaded } = useSiteSettings();
  const { language } = useLanguage();
  const operations = settings.operations || {};
  if (!loaded) return <main className="min-h-screen bg-slate-50"/>;
  if (operations.maintenanceMode) {
    const message = operations.maintenanceMessage?.[language] || operations.maintenanceMessage?.bn || "ওয়েবসাইটে সাময়িক রক্ষণাবেক্ষণের কাজ চলছে।";
    return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12 text-center text-white"><section className="max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-400/15 text-3xl">🛠️</div><h1 className="mt-6 text-2xl font-extrabold">Digital Point</h1><p className="mt-3 leading-7 text-slate-300">{message}</p></section></main>;
  }
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

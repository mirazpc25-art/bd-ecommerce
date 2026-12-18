import { useEffect, useState } from "react";
import { WifiOff, RefreshCw, Download, X } from "lucide-react";

const RELEASE_API = "https://api.github.com/repos/mirazpc25-art/bd-ecommerce/releases/tags/android-apk";
const APK_URL = "https://github.com/mirazpc25-art/bd-ecommerce/releases/download/android-apk/digital-point.apk";

export default function AppExperience() {
  const [offline, setOffline] = useState(!navigator.onLine);
  const [updateBuild, setUpdateBuild] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  useEffect(() => {
    const isApp = new URLSearchParams(window.location.search).get("app") === "1";
    if (!isApp || !navigator.onLine) return;
    const currentBuild = Number(new URLSearchParams(window.location.search).get("appBuild") || 0);
    const controller = new AbortController();
    fetch(RELEASE_API, { headers: { Accept: "application/vnd.github+json" }, signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Release check unavailable");
        return response.json();
      })
      .then((release) => {
        const match = String(release.body || "").match(/Build:\s*(\d+)/i);
        const latestBuild = match ? Number(match[1]) : 0;
        if (latestBuild > currentBuild) setUpdateBuild(latestBuild);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (offline) {
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950 px-6 text-center text-white">
        <div className="max-w-sm">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-white/10 text-emerald-300"><WifiOff size={38}/></div>
          <h2 className="mt-6 text-2xl font-extrabold">ইন্টারনেট সংযোগ নেই</h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">Digital Point ব্যবহার করতে ইন্টারনেট সংযোগ চালু করুন। সংযোগ ফিরে এলে আবার চেষ্টা করুন।</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-bold text-white"><RefreshCw size={18}/> আবার চেষ্টা করুন</button>
        </div>
      </div>
    );
  }

  if (!updateBuild || dismissed) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-[90] mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-3 shadow-xl">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Download size={20}/></span>
      <div className="min-w-0 flex-1"><p className="text-sm font-extrabold text-slate-900">নতুন অ্যাপ আপডেট এসেছে</p><p className="text-xs text-slate-500">Digital Point-এর সর্বশেষ সংস্করণ ইনস্টল করুন।</p></div>
      <a href={APK_URL} className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">আপডেট</a>
      <button type="button" onClick={() => setDismissed(true)} aria-label="বন্ধ করুন" className="p-1 text-slate-400"><X size={17}/></button>
    </div>
  );
}

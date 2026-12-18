import { Download, Smartphone, Wifi, ShieldCheck, CheckCircle2, ArrowDownToLine } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const APK_URL = "https://github.com/mirazpc25-art/bd-ecommerce/releases/download/android-apk/digital-point.apk";

export default function DownloadApp() {
  const { t } = useLanguage();
  return (
    <div className="container-shell py-10 sm:py-14">
      <section className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-cyan-50 shadow-sm">
        <div className="px-5 py-10 text-center sm:px-10 sm:py-14">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-brand-600 text-white shadow-lg shadow-brand-600/20">
            <Smartphone size={38} />
          </div>
          <p className="mt-6 text-sm font-bold uppercase tracking-wider text-brand-700">Digital Point Android App</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{t("Digital Point অ্যাপ ডাউনলোড করুন", "Download the Digital Point App")}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{t("আপনার Android ফোন থেকেই Digital Point-এর পণ্য ও অনলাইন সার্ভিস সহজে ব্যবহার করুন।", "Access Digital Point products and online services conveniently from your Android phone.")}</p>
          <a href={APK_URL} className="mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-brand-600 px-7 py-4 text-base font-extrabold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-200">
            <Download size={21} />
            {t("APK ডাউনলোড করুন", "Download APK")}
          </a>
          <p className="mt-3 text-xs text-slate-500">{t("ফাইল: digital-point.apk · প্রায় ২.৫ MB", "File: digital-point.apk · approximately 2.5 MB")}</p>
        </div>
        <div className="grid gap-4 border-t border-brand-100 bg-white/80 p-5 sm:grid-cols-3 sm:p-7">
          <div className="flex items-start gap-3"><Wifi className="mt-1 shrink-0 text-brand-600" size={20}/><div><h2 className="text-sm font-bold text-slate-900">{t("ইন্টারনেট প্রয়োজন", "Internet required")}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{t("অ্যাপটি ওয়েবসাইটের কনটেন্ট দেখায়, তাই ইন্টারনেট সংযোগ চালু রাখুন।", "The app loads website content, so keep an internet connection on.")}</p></div></div>
          <div className="flex items-start gap-3"><Smartphone className="mt-1 shrink-0 text-brand-600" size={20}/><div><h2 className="text-sm font-bold text-slate-900">{t("Android ফোন", "Android phones")}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{t("Android ডিভাইসে APK ফাইল ইনস্টল করতে পারবেন।", "Install the APK file on a compatible Android device.")}</p></div></div>
          <div className="flex items-start gap-3"><ShieldCheck className="mt-1 shrink-0 text-brand-600" size={20}/><div><h2 className="text-sm font-bold text-slate-900">{t("নিরাপদ ইনস্টল", "Install carefully")}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{t("শুধু Digital Point-এর এই অফিসিয়াল ডাউনলোড লিংক ব্যবহার করুন।", "Use this official Digital Point download link.")}</p></div></div>
        </div>
      </section>
      <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="text-lg font-extrabold text-slate-900">{t("ইনস্টল করার নিয়ম", "How to install")}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            t("উপরের APK ডাউনলোড বাটনে চাপ দিন।", "Tap the Download APK button above."),
            t("ডাউনলোড শেষ হলে ফাইলটি খুলুন।", "Open the downloaded file when it finishes."),
            t("ফোন অনুমতি চাইলে আপনার ব্রাউজারের জন্য Install unknown apps অনুমতি দিন।", "If prompted, allow your browser to install unknown apps."),
            t("Install চাপ দিয়ে ইনস্টল সম্পন্ন করুন।", "Tap Install and wait for setup to finish.")
          ].map((step, index) => <li key={index} className="flex items-start gap-3 text-sm leading-6 text-slate-600"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-extrabold text-brand-700">{index+1}</span><span>{step}</span></li>)}
        </ol>
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800"><CheckCircle2 size={16} className="mt-0.5 shrink-0"/>{t("ইনস্টল অপশন না এলে Android Settings থেকে আপনার ব্রাউজারের জন্য সাময়িকভাবে APK ইনস্টল অনুমতি চালু করুন। ইনস্টল শেষে চাইলে অনুমতিটি বন্ধ করে দিন।", "If installation is blocked, temporarily enable APK installation permission for your browser in Android Settings. You can turn it off again after installation.")}</p>
        <a href={APK_URL} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800"><ArrowDownToLine size={17}/>{t("আবার APK ডাউনলোড করুন", "Download APK again")}</a>
      </section>
    </div>
  );
}

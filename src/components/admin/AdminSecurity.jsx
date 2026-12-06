import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, ShieldAlert, LogOut, LockKeyhole, Clock3 } from "lucide-react";

const dateText = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
};

export default function AdminSecurity() {
  const [data,setData]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState("");
  const load=async()=>{setBusy(true);setError("");try{const r=await fetch("/api/admin/security");const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"Security status লোড হয়নি");setData(d);}catch(e){setError(e.message);}finally{setBusy(false);}};
  useEffect(()=>{load();},[]);
  const logout=async()=>{try{const r=await fetch("/api/admin/login",{method:"DELETE"});if(!r.ok)throw Error("লগআউট সম্পন্ন হয়নি। আবার চেষ্টা করুন।");window.location.href="/admin";}catch(e){setError(e.message);}};
  const passed=(data?.checks||[]).filter(x=>x.configured).length;
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Admin Security</h2><p className="mt-1 text-sm text-slate-500">অ্যাডমিন প্যানেলের নিরাপত্তা কনফিগারেশন যাচাই করুন</p></div><button onClick={load} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold"><RefreshCw size={16} className={busy?"animate-spin":""}/> Refresh</button></div>
    {error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {busy?<p className="rounded-xl border bg-white p-8 text-center text-slate-500">নিরাপত্তা তথ্য যাচাই হচ্ছে...</p>:data&&<>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><ShieldCheck size={22}/></div><div><p className="font-extrabold text-slate-900">Configuration Status</p><p className="text-sm text-slate-500">{passed} / {data.checks.length} টি Secret ও সংযোগ কনফিগার করা আছে</p></div></div><div className="mt-5 space-y-3">{data.checks.map(x=><div key={x.id} className="flex items-start justify-between gap-3 border-t pt-3"><div><p className="font-bold text-slate-800">{x.label}</p><p className="mt-1 text-xs text-slate-500">{x.detail}</p></div><span className={x.configured?"rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700":"rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700"}>{x.configured?"Configured":"Missing"}</span></div>)}</div></div>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><LockKeyhole className="text-sky-600"/><div><h3 className="font-extrabold">Admin Session</h3><p className="text-sm text-slate-500">বর্তমান সেশন সক্রিয় · স্বয়ংক্রিয় মেয়াদ {data.session.durationHours} ঘণ্টা</p></div></div><div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-xs text-slate-500">সেশন শুরু</p><p className="mt-1 text-sm font-bold text-slate-800">{dateText(data.session.issuedAt)}</p></div><div><p className="text-xs text-slate-500">সেশন শেষ হবে</p><p className="mt-1 text-sm font-bold text-slate-800">{dateText(data.session.expiresAt)}</p></div><div className="sm:col-span-2 flex items-center gap-2 text-sm font-semibold text-sky-700"><Clock3 size={16}/> আনুমানিক বাকি {data.session.remainingMinutes} মিনিট</div></div><p className="mt-4 text-sm leading-6 text-slate-600">নিরাপত্তার কারণে Admin Password বা Secret এই পেজে দেখানো হয় না। পরিবর্তন করতে Cloudflare Dashboard → Workers & Pages → digital-point-shop → Settings → Variables and Secrets থেকে সংশ্লিষ্ট Secret আপডেট করুন। কোনো Secret কাউকে পাঠাবেন না।</p><button onClick={logout} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white"><LogOut size={16}/> এই ডিভাইস থেকে Logout</button></div>
      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800"><ShieldAlert className="mr-2 inline" size={17}/> এই পেজ কনফিগারেশন ও সেশন দেখায়; এটি সম্পূর্ণ security audit নয়। স্থায়ী login rate-limit এখনো যুক্ত নেই, কারণ প্রকল্পে নির্ভরযোগ্য shared storage binding পাওয়া যায়নি।</div>
    </>}
  </section>;
}

import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, ShieldAlert, LogOut, LockKeyhole, Clock3, KeyRound, CheckCircle2, AlertCircle } from "lucide-react";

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
  const features=[
    {name:"Admin Login",detail:"পাসওয়ার্ড যাচাই করে অ্যাডমিন লগইন",ok:true},
    {name:"Secure Authentication",detail:"Signed HttpOnly cookie ও constant-time password comparison",ok:true},
    {name:"Admin Logout",detail:"লগআউট করলে সেশন কুকি বাতিল",ok:true},
    {name:"Session Management",detail:"৮ ঘণ্টার মেয়াদ, শুরু/শেষ সময় ও remaining time",ok:true},
    {name:"Password Change",detail:"Cloudflare Secret আপডেট করে পরিবর্তন করতে হবে",ok:"manual"},
    {name:"Unauthorized Access Protection",detail:"Admin API-তে বৈধ সেশন ছাড়া প্রবেশ নিষিদ্ধ",ok:true},
    {name:"Admin Activity Log",detail:"সাম্প্রতিক অ্যাডমিন কার্যক্রমের রেকর্ড (Google Apps Script সংযোগ প্রয়োজন)",ok:Boolean(data?.checks?.find(x=>x.id==="googleScript")?.configured)}
  ];
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Admin Security</h2><p className="mt-1 text-sm text-slate-500">অ্যাডমিন প্যানেলের নিরাপত্তা ফিচার ও কনফিগারেশন</p></div><button onClick={load} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold"><RefreshCw size={16} className={busy?"animate-spin":""}/> Refresh</button></div>
    {error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {busy?<p className="rounded-xl border bg-white p-8 text-center text-slate-500">নিরাপত্তা তথ্য যাচাই হচ্ছে...</p>:data&&<>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><ShieldCheck size={22}/></div><div><p className="font-extrabold text-slate-900">Security Features</p><p className="text-sm text-slate-500">৭টি প্রয়োজনীয় ফিচারের অবস্থা</p></div></div><div className="mt-5 divide-y">{features.map(x=><div key={x.name} className="flex items-start justify-between gap-3 py-3"><div><p className="font-bold text-slate-800">{x.name}</p><p className="mt-1 text-xs text-slate-500">{x.detail}</p></div><span className={x.ok===true?"whitespace-nowrap rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700": "whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>{x.ok===true?"যুক্ত আছে":"Manual Update"}</span></div>)}</div></div>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><KeyRound className="text-amber-600"/><div><h3 className="font-extrabold">Password Change</h3><p className="text-sm text-slate-500">নিরাপদভাবে Admin Password পরিবর্তন করুন</p></div></div><ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700"><li><a className="font-bold text-sky-700 underline" href="https://dash.cloudflare.com/" target="_blank" rel="noreferrer">Cloudflare Dashboard</a> এ লগইন করুন।</li><li>Workers & Pages → <strong>digital-point-shop</strong> → Settings → Variables and Secrets খুলুন।</li><li><strong>ADMIN_PASSWORD</strong> Secret-এর Edit/Update অপশন থেকে নতুন শক্তিশালী পাসওয়ার্ড দিন।</li><li>Save করে প্রয়োজন হলে নতুন deployment/redeploy করুন, তারপর নতুন পাসওয়ার্ড দিয়ে Admin Login পরীক্ষা করুন।</li></ol><p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-800"><AlertCircle size={16} className="mr-1 inline"/> নিরাপত্তার কারণে ওয়েবসাইটে পাসওয়ার্ড সংরক্ষণ বা দেখানো হয় না। এই প্রজেক্টে Cloudflare Secret-ই মূল Admin Password; তাই এখান থেকে সরাসরি পরিবর্তনের বদলে Cloudflare-এ আপডেট করতে হবে। পুরোনো পাসওয়ার্ড কাউকে দেবেন না।</p></div>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><LockKeyhole className="text-sky-600"/><div><h3 className="font-extrabold">Admin Session</h3><p className="text-sm text-slate-500">বর্তমান সেশন সক্রিয় · স্বয়ংক্রিয় মেয়াদ {data.session.durationHours} ঘণ্টা</p></div></div><div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-xs text-slate-500">সেশন শুরু</p><p className="mt-1 text-sm font-bold text-slate-800">{dateText(data.session.issuedAt)}</p></div><div><p className="text-xs text-slate-500">সেশন শেষ হবে</p><p className="mt-1 text-sm font-bold text-slate-800">{dateText(data.session.expiresAt)}</p></div><div className="sm:col-span-2 flex items-center gap-2 text-sm font-semibold text-sky-700"><Clock3 size={16}/> আনুমানিক বাকি {data.session.remainingMinutes} মিনিট</div></div><button onClick={logout} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white"><LogOut size={16}/> এই ডিভাইস থেকে Logout</button></div>
      <div className="rounded-2xl border bg-white p-5"><div className="flex items-center gap-3"><ShieldCheck className="text-emerald-600"/><div><h3 className="font-extrabold">Secret Configuration</h3><p className="text-sm text-slate-500">{passed} / {data.checks.length} টি Secret ও সংযোগ কনফিগার করা আছে</p></div></div><div className="mt-4 space-y-3">{data.checks.map(x=><div key={x.id} className="flex items-start justify-between gap-3 border-t pt-3"><div><p className="font-bold text-slate-800">{x.label}</p><p className="mt-1 text-xs text-slate-500">{x.detail}</p></div><span className={x.configured?"rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700":"rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700"}>{x.configured?"Configured":"Missing"}</span></div>)}</div></div>
      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800"><ShieldAlert className="mr-2 inline" size={17}/> স্থায়ী login rate-limit এখনো যুক্ত নেই। Activity Log-এ রেকর্ড সংরক্ষণ Google Apps Script সংযোগের ওপর নির্ভরশীল।</div>
    </>}
  </section>;
}

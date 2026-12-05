import { useEffect, useState } from "react";
import { RefreshCw, Activity } from "lucide-react";

export default function ActivityLog() {
  const [rows,setRows]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState("");
  const load=async()=>{setBusy(true);setError("");try{const r=await fetch("/api/admin/activity");const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"Activity Log লোড হয়নি");setRows(d.activities||[]);}catch(e){setError(e.message);}finally{setBusy(false);}};
  useEffect(()=>{load();},[]);
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Activity Log</h2><p className="mt-1 text-sm text-slate-500">অ্যাডমিন প্যানেলে করা সাম্প্রতিক পরিবর্তনের রেকর্ড (সর্বশেষ ২০০টি)</p></div><button onClick={load} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold"><RefreshCw size={16} className={busy?"animate-spin":""}/> Refresh</button></div>
    {error&&<p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
    <div className="overflow-hidden rounded-2xl border bg-white">{busy?<p className="p-10 text-center text-slate-400">লোড হচ্ছে...</p>:rows.length?<div className="divide-y">{rows.map((x,i)=><div key={x.id||i} className="flex gap-3 p-4 sm:p-5"><div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><Activity size={17}/></div><div className="min-w-0 flex-1"><p className="font-bold text-slate-800">{x.action}</p><p className="mt-1 break-words text-sm text-slate-600">{x.details||"—"}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400"><span>{x.createdAt?new Date(x.createdAt).toLocaleString("bn-BD"):"—"}</span>{x.reference&&<span>Ref: {x.reference}</span>}</div></div></div>)}</div>:<p className="p-10 text-center text-sm text-slate-400">এখনো কোনো Activity Log নেই। নতুন পরিবর্তন হলে এখানে দেখা যাবে।</p>}</div>
  </section>;
}

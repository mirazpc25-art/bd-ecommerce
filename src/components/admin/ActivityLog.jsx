import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Activity, Search, Download } from "lucide-react";

export default function ActivityLog() {
  const [rows,setRows]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(""),[query,setQuery]=useState(""),[filter,setFilter]=useState("All");
  const load=async()=>{setBusy(true);setError("");try{const r=await fetch("/api/admin/activity");const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"Activity Log লোড হয়নি");setRows(d.activities||[]);}catch(e){setError(e.message);}finally{setBusy(false);}};
  useEffect(()=>{load();},[]);
  const actions=useMemo(()=>["All",...new Set(rows.map(x=>String(x.action||"অন্যান্য")))], [rows]);
  const filtered=useMemo(()=>rows.filter(x=>{
    const haystack=[x.action,x.details,x.reference,x.createdAt].join(" ").toLowerCase();
    return (filter==="All"||String(x.action||"অন্যান্য")===filter)&&haystack.includes(query.toLowerCase());
  }),[rows,filter,query]);
  const exportCsv=()=>{
    const lines=[["Date","Action","Details","Reference"],...filtered.map(x=>[x.createdAt,x.action,x.details,x.reference])];
    const csv="\uFEFF"+lines.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="digital-point-activity-log.csv";a.click();URL.revokeObjectURL(url);
  };
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold">Activity Log</h2><p className="mt-1 text-sm text-slate-500">অ্যাডমিন প্যানেলে করা সাম্প্রতিক পরিবর্তনের রেকর্ড (সর্বশেষ ২০০টি)</p></div><div className="flex gap-2"><button onClick={exportCsv} disabled={!filtered.length||busy} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold disabled:opacity-50"><Download size={16}/> CSV Export</button><button onClick={load} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold"><RefreshCw size={16} className={busy?"animate-spin":""}/> Refresh</button></div></div>
    {error&&<p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-white p-4"><p className="text-sm text-slate-500">মোট রেকর্ড</p><b className="mt-1 block text-2xl">{rows.length}</b></div><div className="rounded-2xl border bg-white p-4"><p className="text-sm text-slate-500">ফিল্টার অনুযায়ী</p><b className="mt-1 block text-2xl">{filtered.length}</b></div><div className="rounded-2xl border bg-white p-4"><p className="text-sm text-slate-500">Action-এর ধরন</p><b className="mt-1 block text-2xl">{Math.max(0,actions.length-1)}</b></div></div>
    <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4 sm:flex-row"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-3"><Search size={17} className="shrink-0 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Action, বিবরণ বা Reference দিয়ে খুঁজুন" className="w-full py-3 text-sm outline-none"/></label><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border bg-white px-3 py-3 text-sm font-semibold sm:min-w-52"><option value="All">সব ধরনের Action</option>{actions.slice(1).map(action=><option key={action} value={action}>{action}</option>)}</select></div>
    <div className="overflow-hidden rounded-2xl border bg-white">{busy?<p className="p-10 text-center text-slate-400">লোড হচ্ছে...</p>:filtered.length?<div className="divide-y">{filtered.map((x,i)=><div key={x.id||x.reference||i} className="flex gap-3 p-4 sm:p-5"><div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><Activity size={17}/></div><div className="min-w-0 flex-1"><p className="font-bold text-slate-800">{x.action||"অন্যান্য"}</p><p className="mt-1 break-words text-sm text-slate-600">{x.details||"—"}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400"><span>{x.createdAt?new Date(x.createdAt).toLocaleString("bn-BD"):"—"}</span>{x.reference&&<span>Ref: {x.reference}</span>}</div></div></div>)}</div>:<p className="p-10 text-center text-sm text-slate-400">{rows.length?"আপনার অনুসন্ধানে কোনো রেকর্ড পাওয়া যায়নি।":"এখনো কোনো Activity Log নেই। নতুন পরিবর্তন হলে এখানে দেখা যাবে।"}</p>}</div>
    <p className="text-xs leading-5 text-slate-500">নিরাপত্তার জন্য এখানে শুধু Apps Script থেকে পাওয়া সর্বশেষ ২০০টি Activity Log দেখানো হয়। CSV Export-এ বর্তমান ফিল্টারের ফলাফল থাকবে।</p>
  </section>;
}

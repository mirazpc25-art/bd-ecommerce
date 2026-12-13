import { useEffect, useState } from "react";
import { Star, Send, RefreshCw } from "lucide-react";
export default function ProductReviews({ productId }) {
  const [reviews,setReviews]=useState([]),[name,setName]=useState(""),[text,setText]=useState(""),[rating,setRating]=useState(5),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const load=()=>fetch("/api/reviews").then(r=>r.json()).then(d=>{if(d.success)setReviews((d.reviews||[]).filter(x=>String(x.productId)===String(productId)));}).catch(()=>{});
  useEffect(()=>{load();},[productId]);
  const submit=async e=>{e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/reviews",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({productId,name,text,rating})});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.message||"রিভিউ জমা হয়নি।");setName("");setText("");setRating(5);setMessage(d.message||"রিভিউ জমা হয়েছে।");}catch(err){setMessage(err.message);}finally{setBusy(false);}};
  const average=reviews.length?reviews.reduce((s,x)=>s+Number(x.rating||0),0)/reviews.length:0;
  return <section className="mt-10 border-t border-slate-200 pt-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold text-slate-900">Customer Reviews & Rating</h2><p className="mt-1 text-xs text-slate-500">গ্রাহকের মতামত জমা দিন; প্রকাশের আগে অ্যাডমিন অনুমোদন করবেন।</p></div>{reviews.length>0&&<div className="flex items-center gap-1 text-sm font-bold text-amber-500"><Star size={17} fill="currentColor"/>{average.toFixed(1)} <span className="font-normal text-slate-400">({reviews.length})</span></div>}</div>
    <form onSubmit={submit} className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-bold text-slate-700">আপনার রেটিং</p><div className="mt-1 flex gap-1">{[1,2,3,4,5].map(n=><button type="button" key={n} onClick={()=>setRating(n)} aria-label={n+" star"} className={n<=rating?"text-amber-500":"text-slate-300"}><Star size={23} fill={n<=rating?"currentColor":"none"}/></button>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><input required maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder="আপনার নাম" className="rounded-lg border px-3 py-2.5 text-sm"/><textarea required minLength={5} maxLength={800} rows={2} value={text} onChange={e=>setText(e.target.value)} placeholder="পণ্য সম্পর্কে আপনার মতামত লিখুন" className="rounded-lg border px-3 py-2.5 text-sm sm:col-span-2"/></div>
      {message&&<p role="status" className="mt-2 text-xs text-emerald-700">{message}</p>}<button disabled={busy} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busy?<RefreshCw size={15} className="animate-spin"/>:<Send size={15}/>} রিভিউ জমা দিন</button>
    </form>
    <div className="mt-4 space-y-3">{reviews.length?reviews.slice().reverse().map(r=><article key={r.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><strong className="text-sm text-slate-800">{r.name}</strong><span className="text-xs text-amber-500">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{r.text}</p></article>):<p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-400">এখনো কোনো অনুমোদিত রিভিউ নেই। আপনার মতামত প্রথমে জমা দিন।</p>}</div>
  </section>;
}

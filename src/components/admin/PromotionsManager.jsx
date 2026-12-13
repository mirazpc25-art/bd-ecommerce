import { useEffect, useState } from "react";
import { Tag, Package, Star, Plus, Trash2, Save, RefreshCw, Check, X } from "lucide-react";
import products from "../../data/products.json";

const money = v => "৳" + Number(v || 0).toLocaleString("en-BD");
const blankCoupon = () => ({ code: "", type: "percent", value: 10, minOrder: 0, maxDiscount: "", usageLimit: "", startsAt: "", endsAt: "", active: true, usedCount: 0 });
const blankBundle = () => ({ id: crypto.randomUUID(), name: "", description: "", productIds: [], price: 0, active: true });

export default function PromotionsManager() {
  const [tab, setTab] = useState("coupons");
  const [coupons, setCoupons] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true); setError("");
    try {
      const [p, r] = await Promise.all([fetch("/api/admin/promotions"), fetch("/api/admin/reviews")]);
      const pd = await p.json(), rd = await r.json();
      if (p.status === 401 || r.status === 401) throw new Error("Admin session শেষ হয়েছে। আবার লগইন করুন।");
      if (!p.ok || !pd.success) throw new Error(pd.message || "Promotion data লোড হয়নি।");
      if (!r.ok || !rd.success) throw new Error(rd.message || "Review data লোড হয়নি।");
      setCoupons(pd.coupons || []); setBundles(pd.bundles || []); setReviews(rd.reviews || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const save = async () => {
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/promotions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ coupons, bundles }) });
      const data = await response.json();
      if (response.status === 401) throw new Error("Admin session শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "সংরক্ষণ হয়নি।");
      setCoupons(data.coupons || []); setBundles(data.bundles || []); setMessage(data.message || "সংরক্ষণ হয়েছে।");
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };
  const moderate = async (id, status) => {
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const data = await response.json();
      if (response.status === 401) throw new Error("Admin session শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "রিভিউ আপডেট হয়নি।");
      setReviews(data.reviews || []); setMessage("রিভিউ স্ট্যাটাস আপডেট হয়েছে।");
    } catch (e) { setError(e.message); }
  };
  const updateCoupon = (i, key, value) => setCoupons(list => list.map((x, n) => n === i ? { ...x, [key]: value } : x));
  const updateBundle = (i, key, value) => setBundles(list => list.map((x, n) => n === i ? { ...x, [key]: value } : x));
  const pending = reviews.filter(x => x.status === "pending");
  if (loading) return <div className="rounded-2xl border bg-white p-10 text-center text-slate-500"><RefreshCw className="mx-auto mb-2 animate-spin"/>প্রমোশন ও রিভিউ লোড হচ্ছে...</div>;
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2 rounded-2xl border bg-white p-2">
      {[["coupons",Tag,"Coupon System"],["bundles",Package,"Product Bundle"],["reviews",Star,"Review & Rating"]].map(([id,Icon,label]) => <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${tab===id?"bg-emerald-600 text-white":"text-slate-600 hover:bg-slate-50"}`}><Icon size={16}/>{label}{id==="reviews"&&pending.length>0&&<span className="rounded-full bg-rose-100 px-2 text-xs text-rose-700">{pending.length}</span>}</button>)}
      <button onClick={load} className="ml-auto rounded-xl border px-3 py-2 text-sm font-semibold text-slate-600"><RefreshCw size={15}/></button>
    </div>
    {tab === "coupons" && <section className="rounded-2xl border bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-900">Coupon Codes</h2><p className="text-xs text-slate-500">চেকআউটে ছাড় দিতে কুপন তৈরি করুন।</p></div><button onClick={() => setCoupons(x => [...x, blankCoupon()])} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><Plus size={14}/> নতুন কুপন</button></div>
      <div className="space-y-3">{coupons.map((x,i)=><div key={x.code+i} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-6">
        <label className="text-xs font-bold text-slate-600 sm:col-span-2">কুপন কোড<input value={x.code} onChange={e=>updateCoupon(i,"code",e.target.value.toUpperCase())} placeholder="DP10" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">ছাড়ের ধরন<select value={x.type} onChange={e=>updateCoupon(i,"type",e.target.value)} className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"><option value="percent">শতকরা %</option><option value="fixed">নির্দিষ্ট ৳</option></select></label>
        <label className="text-xs font-bold text-slate-600">ছাড়ের পরিমাণ<input type="number" min="1" value={x.value} onChange={e=>updateCoupon(i,"value",e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">ন্যূনতম অর্ডার<input type="number" min="0" value={x.minOrder} onChange={e=>updateCoupon(i,"minOrder",e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <div className="flex items-end justify-between gap-2"><label className="flex items-center gap-2 pb-2 text-xs font-bold"><input type="checkbox" checked={x.active!==false} onChange={e=>updateCoupon(i,"active",e.target.checked)}/> চালু</label><button onClick={()=>setCoupons(list=>list.filter((_,n)=>n!==i))} className="mb-1 rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16}/></button></div>
        <label className="text-xs font-bold text-slate-600">সর্বোচ্চ ছাড়<input type="number" min="0" value={x.maxDiscount??""} onChange={e=>updateCoupon(i,"maxDiscount",e.target.value)} placeholder="ঐচ্ছিক" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <label className="text-xs font-bold text-slate-600">ব্যবহার সীমা<input type="number" min="1" value={x.usageLimit??""} onChange={e=>updateCoupon(i,"usageLimit",e.target.value)} placeholder="সীমাহীন" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <label className="text-xs font-bold text-slate-600 sm:col-span-2">শুরুর সময়<input type="datetime-local" value={x.startsAt?new Date(x.startsAt).toISOString().slice(0,16):""} onChange={e=>updateCoupon(i,"startsAt",e.target.value?new Date(e.target.value).toISOString():"")} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <label className="text-xs font-bold text-slate-600 sm:col-span-2">শেষ সময়<input type="datetime-local" value={x.endsAt?new Date(x.endsAt).toISOString().slice(0,16):""} onChange={e=>updateCoupon(i,"endsAt",e.target.value?new Date(e.target.value).toISOString():"")} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label>
        <p className="text-xs text-slate-400 sm:col-span-6">ব্যবহার হয়েছে: {x.usedCount||0} বার</p>
      </div>)}</div>
      <p className="mt-3 text-xs text-slate-400">কুপনের ছাড় শুধু পণ্যের সাবটোটালে প্রযোজ্য হবে; সার্ভিস ও ডেলিভারি চার্জে নয়।</p>
    </section>}
    {tab === "bundles" && <section className="rounded-2xl border bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-900">Product Bundles</h2><p className="text-xs text-slate-500">কমপক্ষে ২টি পণ্য নিয়ে কম্বো মূল্য তৈরি করুন।</p></div><button onClick={() => setBundles(x => [...x, blankBundle()])} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><Plus size={14}/> নতুন Bundle</button></div>
      <div className="space-y-3">{bundles.map((x,i)=><div key={x.id} className="space-y-3 rounded-xl border border-slate-200 p-3">
        <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-bold text-slate-600">Bundle নাম<input value={x.name} onChange={e=>updateBundle(i,"name",e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label><label className="text-xs font-bold text-slate-600">Bundle মূল্য (৳)<input type="number" min="1" value={x.price} onChange={e=>updateBundle(i,"price",e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label><label className="text-xs font-bold text-slate-600">বর্ণনা<input value={x.description} onChange={e=>updateBundle(i,"description",e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/></label></div>
        <div className="grid gap-2 sm:grid-cols-3">{products.filter(p=>p.active!==false).map(p=><label key={p.id} className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs"><input type="checkbox" checked={x.productIds.includes(String(p.id))} onChange={e=>updateBundle(i,"productIds",e.target.checked?[...x.productIds,String(p.id)]:x.productIds.filter(id=>id!==String(p.id)))}/><span className="min-w-0 flex-1 truncate">{typeof p.name==="object"?p.name.bn||p.name.en:p.name}</span><span className="font-bold">{money(p.price)}</span></label>)}</div>
        <div className="flex items-center justify-between"><label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={x.active!==false} onChange={e=>updateBundle(i,"active",e.target.checked)}/> Bundle চালু</label><span className="text-xs text-slate-500">{x.productIds.length} পণ্য নির্বাচিত</span><button onClick={()=>setBundles(list=>list.filter((_,n)=>n!==i))} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16}/></button></div>
      </div>)}</div>
      <p className="mt-3 text-xs text-slate-400">Bundle-এ নির্বাচিত পণ্যগুলোর স্টক অর্ডারের সময় সার্ভার যাচাই করবে।</p>
    </section>}
    {tab === "reviews" && <section className="rounded-2xl border bg-white p-4 sm:p-5"><h2 className="mb-3 font-extrabold text-slate-900">Customer Reviews · {reviews.length}</h2>{!reviews.length?<p className="py-8 text-center text-sm text-slate-400">এখনো কোনো রিভিউ জমা হয়নি।</p>:<div className="space-y-3">{reviews.slice().reverse().map(r=><article key={r.id} className="rounded-xl border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold text-slate-800">{r.name} <span className="ml-2 text-xs font-normal text-slate-400">Product: {r.productId}</span></p><p className="text-amber-500">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</p></div><span className={`rounded-full px-2 py-1 text-xs font-bold ${r.status==="approved"?"bg-emerald-50 text-emerald-700":r.status==="rejected"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-700"}`}>{r.status}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{r.text}</p><div className="mt-3 flex gap-2">{r.status!=="approved"&&<button onClick={()=>moderate(r.id,"approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><Check size={14}/> অনুমোদন</button>}{r.status!=="rejected"&&<button onClick={()=>moderate(r.id,"rejected")} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold text-rose-600"><X size={14}/> বাতিল</button>}</div></article>)}</div>}</section>}
    {error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    {tab!=="reviews"&&<button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{saving?<RefreshCw size={16} className="animate-spin"/>:<Save size={16}/>} পরিবর্তন সংরক্ষণ করুন</button>}
  </div>;
}

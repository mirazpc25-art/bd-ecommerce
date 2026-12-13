import { useEffect, useState } from "react";
import { Package, ShoppingCart } from "lucide-react";
import { useCommerce } from "../context/CommerceContext";
import products from "../data/products.json";
const money = value => "৳" + Number(value || 0).toLocaleString("en-BD");
const nameOf = item => typeof item?.name === "object" ? item.name.bn || item.name.en : item?.name || "";
export default function BundlesSection() {
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addBundle } = useCommerce();
  useEffect(() => {
    let active = true;
    fetch("/api/promotions").then(r => r.json()).then(data => { if (active && data.success) setBundles((data.bundles || []).filter(b => b.active !== false)); }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const available = bundles.map(bundle => {
    const entries = bundle.productIds.map(id => products.find(p => String(p.id) === String(id) || String(p.slug) === String(id))).filter(Boolean);
    return { ...bundle, entries, regular: entries.reduce((sum, p) => sum + Number(p.price || 0), 0) };
  }).filter(bundle => bundle.entries.length >= 2 && bundle.entries.length === bundle.productIds.length && Number(bundle.price) > 0 && Number(bundle.price) < bundle.regular && bundle.entries.every(p => p.active !== false && Number(p.stock || 0) > 0));
  if (loading || !available.length) return null;
  return <section className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 sm:p-4">
    <div className="mb-3 flex items-center gap-2"><Package className="text-emerald-700" size={19}/><div><h2 className="font-extrabold text-slate-900">কম্বো অফার</h2><p className="text-xs text-slate-500">একসঙ্গে কিনলে বিশেষ মূল্য</p></div></div>
    <div className="grid gap-3 sm:grid-cols-2">{available.map(bundle => <article key={bundle.id} className="rounded-xl border border-emerald-100 bg-white p-3">
      <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-bold text-slate-900">{bundle.name}</h3>{bundle.description&&<p className="mt-0.5 text-xs text-slate-500">{bundle.description}</p>}</div><span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-extrabold text-emerald-800">BUNDLE</span></div>
      <div className="mt-2 flex flex-wrap gap-1.5">{bundle.entries.map(p=><span key={p.id} className="rounded-md bg-slate-50 px-2 py-1 text-[11px] text-slate-600">{nameOf(p)}</span>)}</div>
      <div className="mt-3 flex items-center justify-between gap-2"><div><strong className="text-lg font-extrabold text-emerald-700">{money(bundle.price)}</strong>{bundle.regular>bundle.price&&<span className="ml-2 text-xs text-slate-400 line-through">{money(bundle.regular)}</span>}</div><button type="button" onClick={()=>addBundle(bundle,bundle.entries)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"><ShoppingCart size={14}/> Bundle নিন</button></div>
    </article>)}</div>
  </section>;
}

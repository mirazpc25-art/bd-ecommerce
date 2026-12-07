import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Save, X, RefreshCw, Search } from "lucide-react";

const SERVICE_ICONS = [{value:"auto",label:"নামের ভিত্তিতে স্বয়ংক্রিয়"},{value:"file-text",label:"CV / ডকুমেন্ট"},{value:"printer",label:"প্রিন্ট"},{value:"scan-line",label:"স্ক্যান"},{value:"id-card",label:"আইডি কার্ড"},{value:"camera",label:"ছবি / ফটো"},{value:"file-signature",label:"বায়োডাটা / আবেদন"},{value:"globe",label:"অনলাইন সার্ভিস"},{value:"keyboard",label:"টাইপিং"},{value:"monitor-cog",label:"কম্পিউটার / সফটওয়্যার"},{value:"smartphone",label:"মোবাইল সার্ভিস"},{value:"shield-check",label:"যাচাই / নিরাপত্তা"},{value:"clipboard-list",label:"ফর্ম / তথ্য"},{value:"image",label:"ডিজাইন"}];
const suggestServiceIcon = (name, category) => { const s = `${name || ""} ${category || ""}`.toLowerCase(); if (/cv|resume|চাকরি/.test(s)) return "file-text"; if (/print|প্রিন্ট|লেমিনেট|laminat|ফটোকপি/.test(s)) return "printer"; if (/scan|স্ক্যান/.test(s)) return "scan-line"; if (/nid|আইডি|id card|কার্ড/.test(s)) return "id-card"; if (/photo|ছবি|পাসপোর্ট সাইজ/.test(s)) return "camera"; if (/typing|টাইপিং/.test(s)) return "keyboard"; if (/online|অনলাইন|application|আবেদন|passport|পাসপোর্ট|birth|জন্ম/.test(s)) return "globe"; if (/design|ডিজাইন|গ্রাফিক/.test(s)) return "image"; if (/software|কম্পিউটার|computer|মোবাইল|mobile/.test(s)) return "monitor-cog"; if (/bio.?data|বায়োডাটা|to-let|ভাড়া|চুক্তি/.test(s)) return "file-signature"; return "clipboard-list"; };

const EMPTY = { name: "", slug: "", category: "", icon: "auto", brand: "", price: "", priceType: "fixed", oldPrice: "", stock: "0", shortDescription: "", description: "", image: "", images: "", imageWebp: "", imageAvif: "", active: true, featured: false, newArrival: false, bestSeller: false, popular: false, available: true, serviceMode: "online", features: "", requiredDocuments: "", process: "", sku: "", purchasePrice: "", specifications: "", seoTitle: { bn: "", en: "" }, seoDescription: { bn: "", en: "" } };
const label = value => typeof value === "object" && value ? value.bn || value.en || "" : value || "";
const slugify = value => String(value || "").toLowerCase().trim().replace(/[^a-z0-9\u0980-\u09FF\s-]/g, "").replace(/\s+/g, "-");

export default function CatalogManager({ kind = "products" }) {
  const isProduct = kind === "products";
  const collection = isProduct ? "products" : "services";
  const title = isProduct ? "পণ্য ব্যবস্থাপনা" : "সার্ভিস ব্যবস্থাপনা";
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = async () => {
    setLoading(true); setMessage("");
    try {
      const response = await fetch("/api/admin/catalog");
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "তথ্য লোড করা যায়নি।");
      setItems(data.catalog?.[collection] || []);
      setCategories(data.catalog?.[isProduct ? "productCategories" : "serviceCategories"] || []);
    } catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [collection]);

  const filtered = useMemo(() => items.filter(item => [label(item.name), label(item.category), item.sku].join(" ").toLowerCase().includes(query.toLowerCase())), [items, query]);
  const startNew = () => { setEditing(""); setForm(EMPTY); setShowForm(true); };
  const startEdit = item => {
    setEditing(String(item.id)); setForm({ ...EMPTY, ...item, name: label(item.name), category: label(item.category), brand: label(item.brand), images: (Array.isArray(item.images) ? item.images : []).join("\n"), features: Array.isArray(item.features) ? item.features.join("\n") : item.features || "", price: item.price ?? "", oldPrice: item.oldPrice ?? "", stock: item.stock ?? "0", purchasePrice: item.purchasePrice ?? "" }); setShowForm(true);
  };
  const save = async event => {
    event.preventDefault(); setBusy(true); setMessage("");
    const item = { ...form, icon: isProduct ? form.icon : (form.icon === "auto" ? suggestServiceIcon(form.name, form.category) : form.icon), id: editing || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), createdAt: editing ? (items.find(row => String(row.id) === editing)?.createdAt || new Date().toISOString()) : new Date().toISOString(), slug: form.slug || slugify(form.name), name: form.name.trim(), images: String(form.images || "").split(/\r?\n|,/).map(x => x.trim()).filter(Boolean), features: isProduct ? String(form.features || "").split(/\\n|,/).map(x => x.trim()).filter(Boolean) : form.features, brand: form.brand.trim(), price: form.priceType === "custom" ? 0 : (form.price === "" ? 0 : Number(form.price)), stock: isProduct ? Math.max(0, Number(form.stock) || 0) : undefined, active: Boolean(form.active), featured: Boolean(form.featured) };
    const next = editing ? items.map(row => String(row.id) === editing ? item : row) : [item, ...items];
    try {
      const response = await fetch("/api/admin/catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collection, items: next }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "সংরক্ষণ হয়নি।");
      setItems(next); setShowForm(false); setForm(EMPTY); setEditing(""); setMessage(data.message);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };
  const uploadImage = async event => {
    const files = Array.from(event.target.files || []); if (!files.length) return;
    const invalid = files.find(file => file.size > 5 * 1024 * 1024 || !["image/jpeg","image/png","image/webp","image/avif"].includes(file.type));
    if (invalid) { setMessage("প্রতিটি ছবি JPG, PNG, WebP বা AVIF হতে হবে এবং সর্বোচ্চ 5MB হতে পারবে।"); event.target.value=""; return; }
    setBusy(true); setMessage("");
    try {
      const uploaded = [];
      for (const file of files) {
        const dataUrl = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
        const response = await fetch("/api/admin/upload-image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mime:file.type,data:dataUrl})});
        const data = await response.json(); if(!response.ok||!data.success) throw new Error(data.message||"ছবি আপলোড হয়নি।");
        uploaded.push(data.path);
      }
      setForm(v=>{const existing=[v.image,...String(v.images||"").split(/\\r?\\n|,/).map(x=>x.trim()).filter(Boolean)].filter(Boolean);const all=[...existing,...uploaded];return {...v,image:all[0]||"",images:all.slice(1).join("\\n")};});
      setMessage(`${uploaded.length}টি ছবি GitHub-এ আপলোড হয়েছে। Catalog সংরক্ষণ করলে পণ্যে যুক্ত হবে।`);
    } catch(error) { setMessage(error.message); } finally { setBusy(false); event.target.value=""; }
  };

  const remove = async item => {
    if (!window.confirm("এই তথ্যটি মুছে ফেলতে চান?")) return;
    setBusy(true); setMessage("");
    const next = items.filter(row => String(row.id) !== String(item.id));
    try {
      const response = await fetch("/api/admin/catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collection, items: next }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "মুছে ফেলা যায়নি।");
      setItems(next); setMessage(data.message);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  };

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">মোট {items.length}টি · GitHub JSON Catalog</p></div><button onClick={startNew} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white"><Plus size={17}/> নতুন {isProduct ? "পণ্য" : "সার্ভিস"}</button></div>
    {message && <div role="status" className="rounded-xl bg-sky-50 p-3 text-sm text-sky-800">{message}</div>}
    <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-3"><Search size={18} className="mt-2 text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="নাম, ক্যাটাগরি বা SKU দিয়ে খুঁজুন" className="min-w-0 flex-1 outline-none"/></div>
    {loading ? <div className="rounded-2xl bg-white p-10 text-center text-slate-500"><RefreshCw className="mx-auto mb-2 animate-spin"/>লোড হচ্ছে...</div> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3">নাম</th><th className="px-4 py-3">ক্যাটাগরি</th><th className="px-4 py-3">মূল্য</th>{isProduct && <th className="px-4 py-3">স্টক</th>}<th className="px-4 py-3">অবস্থা</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(item => <tr key={item.id}><td className="px-4 py-3"><b>{label(item.name)}</b><p className="text-xs text-slate-400">{item.sku || item.slug || item.id}</p></td><td className="px-4 py-3">{label(item.category) || "—"}</td><td className="px-4 py-3">৳{Number(item.price || 0).toLocaleString("en-BD")}</td>{isProduct && <td className="px-4 py-3">{Number(item.stock || 0)}</td>}<td className="px-4 py-3">{item.active === false ? "Unpublished" : "Published"}</td><td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => startEdit(item)} className="rounded-lg border p-2 text-slate-600" aria-label="Edit"><Pencil size={15}/></button><button disabled={busy} onClick={() => remove(item)} className="rounded-lg border p-2 text-rose-600" aria-label="Delete"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>{filtered.length === 0 && <p className="p-10 text-center text-sm text-slate-400">কোনো তথ্য পাওয়া যায়নি।</p>}</div>}
    {showForm && <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-8"><form onSubmit={save} className="my-auto w-full max-w-3xl space-y-4 rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-center justify-between"><h3 className="text-xl font-extrabold">{editing ? "তথ্য সম্পাদনা" : "নতুন তথ্য যোগ করুন"}</h3><button type="button" onClick={() => setShowForm(false)}><X/></button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">নাম *<input required value={form.name} onChange={e => setForm(v => ({...v,name:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label>
        
        <label className="text-sm font-bold">ক্যাটাগরি<select value={form.category} onChange={e => setForm(v => ({...v,category:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"><option value="">নির্বাচন করুন</option>{categories.map((c,i)=><option key={i} value={label(c.name || c)}>{label(c.name || c)}</option>)}</select></label>
        {isProduct && <label className="text-sm font-bold">ব্র্যান্ড<input value={form.brand || ""} onChange={e => setForm(v => ({...v,brand:e.target.value}))} placeholder="যেমন: HP, Canon, Logitech" className="mt-1 w-full rounded-lg border p-3"/></label>}<label className="text-sm font-bold">মূল্য নির্ধারণ<select value={form.priceType || "fixed"} onChange={e=>setForm(v=>({...v,priceType:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"><option value="fixed">নির্দিষ্ট মূল্য</option>{!isProduct&&<option value="custom">কাস্টম মূল্য / যোগাযোগ করুন</option>}</select></label><label className="text-sm font-bold">বিক্রয় মূল্য (৳) {form.priceType!=="custom"?"*":"(ঐচ্ছিক)"}<input required={form.priceType!=="custom"} type="number" min="0" value={form.price} onChange={e => setForm(v => ({...v,price:e.target.value}))} disabled={form.priceType==="custom"} placeholder={form.priceType==="custom"?"গ্রাহকের সাথে কথা বলে মূল্য নির্ধারণ হবে":""} className="mt-1 w-full rounded-lg border p-3 disabled:bg-slate-100"/></label>
        <label className="text-sm font-bold">আগের মূল্য (৳)<input type="number" min="0" value={form.oldPrice} onChange={e => setForm(v => ({...v,oldPrice:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label>
        {isProduct && <><label className="text-sm font-bold">ক্রয় মূল্য (৳)<input type="number" min="0" value={form.purchasePrice} onChange={e => setForm(v => ({...v,purchasePrice:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold">স্টক<input type="number" min="0" value={form.stock} onChange={e => setForm(v => ({...v,stock:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold">SKU<input value={form.sku} onChange={e => setForm(v => ({...v,sku:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label></>}
        {isProduct && <><label className="text-sm font-bold sm:col-span-2">পণ্যের ছবি (একাধিক ছবি নির্বাচন করতে পারবেন · প্রতিটি সর্বোচ্চ 5MB)<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadImage} className="mt-1 w-full rounded-lg border p-3"/><span className="mt-1 block text-xs font-normal text-slate-500">প্রথম ছবিটি পণ্যের প্রধান ছবি হবে; বাকিগুলো বিস্তারিত পেজের গ্যালারিতে দেখাবে।</span></label>{(form.image||form.images) && <div className="sm:col-span-2 rounded-lg border p-3"><div className="grid grid-cols-3 gap-3 sm:grid-cols-5">{[form.image,...String(form.images||"").split(/\\r?\\n|,/).map(x=>x.trim()).filter(Boolean)].filter(Boolean).map((src,index)=><div key={src} className="relative"><img src={src} alt={`পণ্যের ছবি ${index+1}`} className="h-20 w-full rounded-lg object-cover"/><span className="mt-1 block text-[10px] text-slate-500">{index===0?"প্রধান ছবি":`ছবি ${index+1}`}</span><button type="button" onClick={()=>setForm(v=>{const all=[v.image,...String(v.images||"").split(/\\r?\\n|,/).map(x=>x.trim()).filter(Boolean)].filter(Boolean).filter((x,i)=>i!==index);return {...v,image:all[0]||"",images:all.slice(1).join("\\n")};})} className="absolute right-1 top-1 rounded-full bg-white px-2 py-1 text-xs text-rose-600 shadow">×</button></div>)}</div></div>}</>}
        <label className="text-sm font-bold sm:col-span-2">সংক্ষিপ্ত বিবরণ<textarea value={form.shortDescription} onChange={e => setForm(v => ({...v,shortDescription:e.target.value}))} rows="2" className="mt-1 w-full rounded-lg border p-3"/></label>
        <label className="text-sm font-bold sm:col-span-2">বিস্তারিত বিবরণ<textarea value={form.description} onChange={e => setForm(v => ({...v,description:e.target.value}))} rows="3" className="mt-1 w-full rounded-lg border p-3"/></label>
        {isProduct && <><label className="text-sm font-bold sm:col-span-2">Product Features (প্রতি লাইনে একটি)<textarea value={form.features || ""} onChange={e=>setForm(v=>({...v,features:e.target.value}))} rows="3" className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold sm:col-span-2">Specifications<textarea value={form.specifications} onChange={e => setForm(v => ({...v,specifications:e.target.value}))} rows="3" className="mt-1 w-full rounded-lg border p-3"/></label></>}
        {!isProduct && <><label className="text-sm font-bold">সার্ভিস ধরন<select value={form.serviceMode || "online"} onChange={e=>setForm(v=>({...v,serviceMode:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"><option value="online">Online Service</option><option value="offline">Offline Service</option><option value="both">Online ও Offline</option></select></label><label className="text-sm font-bold">সার্ভিস আইকন<select value={form.icon || "auto"} onChange={e=>setForm(v=>({...v,icon:e.target.value}))} className="mt-1 w-full rounded-lg border p-3">{SERVICE_ICONS.map(icon=><option key={icon.value} value={icon.value}>{icon.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-500">স্বয়ংক্রিয় রাখলে সার্ভিসের নাম অনুযায়ী আইকন বেছে নেওয়া হবে।</span></label><label className="text-sm font-bold">ডেলিভারি / সম্পন্নের সময়<input value={form.deliveryTime || ""} onChange={e => setForm(v => ({...v,deliveryTime:e.target.value}))} placeholder="যেমন: ১–২ কর্মদিবস" className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold">প্রয়োজনীয় তথ্য / Requirements<input value={form.requirements || ""} onChange={e => setForm(v => ({...v,requirements:e.target.value}))} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold sm:col-span-2">Service Features<textarea value={form.features || ""} onChange={e=>setForm(v=>({...v,features:e.target.value}))} rows="2" placeholder="প্রতি লাইনে একটি সুবিধা" className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold sm:col-span-2">Required Documents<textarea value={form.requiredDocuments || ""} onChange={e=>setForm(v=>({...v,requiredDocuments:e.target.value}))} rows="2" placeholder="প্রতি লাইনে একটি ডকুমেন্ট" className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-sm font-bold sm:col-span-2">Service Process<textarea value={form.process || ""} onChange={e=>setForm(v=>({...v,process:e.target.value}))} rows="2" placeholder="সার্ভিস প্রদানের ধাপ" className="mt-1 w-full rounded-lg border p-3"/></label></>}
      </div><details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer font-bold text-slate-700">অ্যাডভান্সড SEO সেটিংস (ঐচ্ছিক)</summary><section className="mt-3 rounded-xl bg-sky-50/50 p-3"><h4 className="font-extrabold text-slate-800">SEO Settings — {isProduct ? "Product" : "Service"}</h4><p className="mt-1 text-xs text-slate-500">Google Search-এ এই {isProduct ? "পণ্য" : "সার্ভিস"}-এর জন্য আলাদা Title ও Meta Description দিন। ফাঁকা রাখলে নাম ও বিবরণ ব্যবহার হবে।</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold">SEO Title (বাংলা)<input value={form.seoTitle?.bn || ""} onChange={e=>setForm(v=>({...v,seoTitle:{...(v.seoTitle||{}),bn:e.target.value}}))} maxLength={70} className="mt-1 w-full rounded-lg border p-3 font-normal"/></label><label className="text-sm font-bold">SEO Title (English)<input value={form.seoTitle?.en || ""} onChange={e=>setForm(v=>({...v,seoTitle:{...(v.seoTitle||{}),en:e.target.value}}))} maxLength={70} className="mt-1 w-full rounded-lg border p-3 font-normal"/></label><label className="text-sm font-bold sm:col-span-2">Meta Description (বাংলা)<textarea value={form.seoDescription?.bn || ""} onChange={e=>setForm(v=>({...v,seoDescription:{...(v.seoDescription||{}),bn:e.target.value}}))} maxLength={170} rows="2" className="mt-1 w-full rounded-lg border p-3 font-normal"/></label><label className="text-sm font-bold sm:col-span-2">Meta Description (English)<textarea value={form.seoDescription?.en || ""} onChange={e=>setForm(v=>({...v,seoDescription:{...(v.seoDescription||{}),en:e.target.value}}))} maxLength={170} rows="2" className="mt-1 w-full rounded-lg border p-3 font-normal"/></label></div></section></details><div className="flex flex-wrap gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={e => setForm(v => ({...v,active:e.target.checked}))}/> প্রকাশিত</label><label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={e => setForm(v => ({...v,featured:e.target.checked}))}/> Featured</label>{isProduct && <><label className="flex items-center gap-2"><input type="checkbox" checked={form.newArrival || false} onChange={e=>setForm(v=>({...v,newArrival:e.target.checked}))}/> New Arrival</label><label className="flex items-center gap-2"><input type="checkbox" checked={form.bestSeller || false} onChange={e=>setForm(v=>({...v,bestSeller:e.target.checked}))}/> Best Seller</label></>}{!isProduct && <><label className="flex items-center gap-2"><input type="checkbox" checked={form.popular || false} onChange={e=>setForm(v=>({...v,popular:e.target.checked}))}/> Popular</label><label className="flex items-center gap-2"><input type="checkbox" checked={form.available !== false} onChange={e=>setForm(v=>({...v,available:e.target.checked}))}/> সার্ভিস চালু আছে</label></>}</div>
      <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2">বাতিল</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 font-bold text-white"><Save size={16}/>{busy ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ"}</button></div>
    </form></div>}
  </section>;
}

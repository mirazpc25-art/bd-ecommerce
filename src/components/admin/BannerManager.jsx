import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, RefreshCw, Save, Trash2, Upload } from "lucide-react";

const blankSlide = () => ({ id: "banner-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), active: true, imageUrl: "", link: "/products" });
const normalizeConfig = value => ({
  enabled: value?.enabled !== false,
  autoplay: value?.autoplay !== false,
  intervalSeconds: Math.max(3, Math.min(15, Number(value?.intervalSeconds || 5))),
  slides: Array.isArray(value?.slides) ? value.slides.slice(0, 10).map(slide => ({ ...blankSlide(), ...slide, link: slide.link || slide.buttonLink || "/products" })) : []
});

export default function BannerManager() {
  const [config, setConfig] = useState({ enabled: true, autoplay: true, intervalSeconds: 5, slides: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(-1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "ব্যানার সেটিংস লোড করা যায়নি।");
      setConfig(normalizeConfig(data.homepageBanners));
    } catch (err) { setError(err.message || "ব্যানার সেটিংস লোড করা যায়নি।"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const updateSlide = (index, patch) => setConfig(current => ({ ...current, slides: current.slides.map((slide, i) => i === index ? { ...slide, ...patch } : slide) }));
  const moveSlide = (index, direction) => setConfig(current => {
    const slides = [...current.slides]; const target = index + direction;
    if (target < 0 || target >= slides.length) return current;
    [slides[index], slides[target]] = [slides[target], slides[index]];
    return { ...current, slides };
  });
  const uploadImage = async (index, file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) { setError("JPG, PNG, WebP বা AVIF ছবি নির্বাচন করুন।"); return; }
    if (file.size > 5 * 1024 * 1024) { setError("ছবির সাইজ ৫ MB-এর কম হতে হবে।"); return; }
    setUploading(index); setError(""); setMessage("");
    try {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।")); reader.readAsDataURL(file); });
      const response = await fetch("/api/admin/upload-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mime: file.type, data: dataUrl }) });
      const data = await response.json();
      if (response.status === 401) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "ছবি আপলোড করা যায়নি।");
      updateSlide(index, { imageUrl: data.path });
    } catch (err) { setError(err.message || "ছবি আপলোড করা যায়নি।"); }
    finally { setUploading(-1); }
  };
  const save = async () => {
    setSaving(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ homepageBanners: config }) });
      const data = await response.json();
      if (response.status === 401) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "ব্যানার সংরক্ষণ করা যায়নি।");
      setConfig(normalizeConfig(data.homepageBanners));
      setMessage("ব্যানার সফলভাবে সংরক্ষণ হয়েছে।");
    } catch (err) { setError(err.message || "ব্যানার সংরক্ষণ করা যায়নি।"); }
    finally { setSaving(false); }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ImagePlus size={21}/></div><div><h3 className="text-lg font-extrabold text-slate-900">Homepage Image Slider</h3><p className="mt-1 text-sm text-slate-500">প্রতিটি স্লাইডে শুধু একটি ছবি এবং একটি লিংক দিন। ছবির সব লেখা ছবির মধ্যেই থাকবে।</p></div></div>
      <button type="button" onClick={load} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/> Refresh</button>
    </div>
    <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={config.enabled} onChange={event => setConfig(current => ({ ...current, enabled: event.target.checked }))} className="h-4 w-4 accent-emerald-600"/> স্লাইডার চালু রাখুন</label>
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={config.autoplay} onChange={event => setConfig(current => ({ ...current, autoplay: event.target.checked }))} className="h-4 w-4 accent-emerald-600"/> স্বয়ংক্রিয় স্লাইড পরিবর্তন</label>
      <label className="text-sm font-bold text-slate-700">প্রতি স্লাইডের সময় (সেকেন্ড)<input type="number" min="3" max="15" value={config.intervalSeconds} onChange={event => setConfig(current => ({ ...current, intervalSeconds: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"/></label>
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-extrabold text-slate-800">ব্যানার ছবি ({config.slides.length}/10)</h4><p className="mt-1 text-xs text-slate-500">সর্বোচ্চ ১০টি ছবি। প্রতিটি ছবির সাথে একটি মাত্র লিংক থাকবে।</p></div><button type="button" onClick={() => setConfig(current => current.slides.length >= 10 ? current : ({ ...current, slides: [...current.slides, blankSlide()] }))} disabled={config.slides.length >= 10} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><Plus size={15}/> ছবি যোগ করুন</button></div>
    {loading ? <div className="py-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin"/>ব্যানার সেটিংস লোড হচ্ছে...</div> : config.slides.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">এখনো কোনো ব্যানার ছবি নেই। ছবি যোগ করুন।</div> :
      <div className="mt-4 space-y-4">{config.slides.map((slide, index) => <article key={slide.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-sm font-extrabold text-emerald-700">{index + 1}</span><div><h5 className="text-sm font-extrabold text-slate-800">Banner Image {index + 1}</h5><p className="text-[11px] text-slate-400">{slide.active ? "সক্রিয়" : "বন্ধ"}</p></div></div><div className="flex items-center gap-1"><button type="button" onClick={() => moveSlide(index, -1)} disabled={index === 0} aria-label="Move up" className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"><ArrowUp size={15}/></button><button type="button" onClick={() => moveSlide(index, 1)} disabled={index === config.slides.length - 1} aria-label="Move down" className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"><ArrowDown size={15}/></button><label className="ml-2 flex items-center gap-1.5 text-xs font-bold text-slate-600"><input type="checkbox" checked={slide.active !== false} onChange={event => updateSlide(index, { active: event.target.checked })} className="accent-emerald-600"/> Active</label><button type="button" onClick={() => { if (window.confirm("এই ব্যানারটি মুছে ফেলবেন?")) setConfig(current => ({ ...current, slides: current.slides.filter((_, i) => i !== index) })); }} aria-label="Delete banner" className="ml-1 rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={15}/></button></div></div>
        {slide.imageUrl && <div className="mb-3 overflow-hidden rounded-xl border bg-slate-50"><img src={slide.imageUrl} alt={"Banner " + (index + 1)} className="h-auto max-h-48 w-full object-contain"/></div>}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"><label className="block text-xs font-bold text-slate-600">ব্যানার ছবি (JPG, PNG, WebP, AVIF · সর্বোচ্চ ৫ MB)<span className="mt-1 flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-600"><Upload size={16}/><span>{uploading === index ? "আপলোড হচ্ছে..." : "ছবি নির্বাচন করুন"}</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading !== -1} onChange={event => { uploadImage(index, event.target.files?.[0]); event.target.value = ""; }} className="sr-only"/></span></label><label className="block text-xs font-bold text-slate-600">Shop Now বাটনের লিংক<input value={slide.link || ""} onChange={event => updateSlide(index, { link: event.target.value })} placeholder="/products/your-product-id" className="mt-1 w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm sm:w-72"/></label></div>
      </article>)}</div>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={save} disabled={loading || saving || uploading !== -1} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">{saving ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>} {saving ? "সংরক্ষণ হচ্ছে..." : "ব্যানার সংরক্ষণ করুন"}</button><span className="text-xs text-slate-400">সর্বোচ্চ ১০টি ছবি · প্রতি ছবিতে ১টি লিংক</span></div>
  </section>;
}

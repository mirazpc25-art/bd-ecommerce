import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ImagePlus, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { useSiteSettings } from "../../context/SiteSettingsContext";

const blankSlide = () => ({
  id: "banner-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
  active: true,
  title: { bn: "", en: "" },
  description: { bn: "", en: "" },
  imageUrl: "",
  buttonText: { bn: "বিস্তারিত দেখুন", en: "Learn more" },
  buttonLink: "/products",
  secondaryButtonText: { bn: "", en: "" },
  secondaryButtonLink: ""
});

const normalizeConfig = value => ({
  enabled: value?.enabled !== false,
  autoplay: value?.autoplay !== false,
  intervalSeconds: Math.max(3, Math.min(15, Number(value?.intervalSeconds || 5))),
  slides: Array.isArray(value?.slides) ? value.slides.map(slide => ({
    ...blankSlide(),
    ...slide,
    title: { bn: slide.title?.bn || "", en: slide.title?.en || "" },
    description: { bn: slide.description?.bn || "", en: slide.description?.en || "" },
    buttonText: { bn: slide.buttonText?.bn || "", en: slide.buttonText?.en || "" },
    secondaryButtonText: { bn: slide.secondaryButtonText?.bn || "", en: slide.secondaryButtonText?.en || "" }
  })) : []
});

export default function BannerManager() {
  const { refresh } = useSiteSettings();
  const [config, setConfig] = useState({ enabled: true, autoplay: true, intervalSeconds: 5, slides: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "ব্যানার সেটিংস লোড করা যায়নি।");
      setConfig(normalizeConfig(data.homepageBanners));
    } catch (err) {
      setError(err.message || "ব্যানার সেটিংস লোড করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateSlide = (index, patch) => setConfig(current => ({
    ...current,
    slides: current.slides.map((slide, i) => i === index ? { ...slide, ...patch } : slide)
  }));

  const updateText = (index, field, language, value) => setConfig(current => ({
    ...current,
    slides: current.slides.map((slide, i) => i === index ? {
      ...slide,
      [field]: { ...(slide[field] || {}), [language]: value }
    } : slide)
  }));

  const moveSlide = (index, direction) => setConfig(current => {
    const slides = [...current.slides];
    const target = index + direction;
    if (target < 0 || target >= slides.length) return current;
    [slides[index], slides[target]] = [slides[target], slides[index]];
    return { ...current, slides };
  });

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homepageBanners: config })
      });
      const data = await response.json();
      if (response.status === 401) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "ব্যানার সংরক্ষণ করা যায়নি।");
      setConfig(normalizeConfig(data.homepageBanners));
      await refresh();
      setMessage("ব্যানার সফলভাবে সংরক্ষণ হয়েছে। ওয়েবসাইট ও অ্যাপের হোমপেজে পরিবর্তন কার্যকর হবে।");
    } catch (err) {
      setError(err.message || "ব্যানার সংরক্ষণ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><ImagePlus size={21}/></div>
        <div><h3 className="text-lg font-extrabold text-slate-900">Homepage Slider / Banner</h3><p className="mt-1 text-sm text-slate-500">হোমপেজের স্লাইডিং ব্যানার তৈরি ও নিয়ন্ত্রণ করুন। এখানে Save করলে ওয়েবসাইট ও অ্যাপ—দুই জায়গাতেই আপডেট হবে।</p></div>
      </div>
      <button type="button" onClick={load} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/> Refresh</button>
    </div>

    <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={config.enabled} onChange={event => setConfig(current => ({ ...current, enabled: event.target.checked }))} className="h-4 w-4 accent-emerald-600"/> ব্যানার চালু রাখুন</label>
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={config.autoplay} onChange={event => setConfig(current => ({ ...current, autoplay: event.target.checked }))} className="h-4 w-4 accent-emerald-600"/> স্বয়ংক্রিয় স্লাইড পরিবর্তন</label>
      <label className="text-sm font-bold text-slate-700">প্রতি স্লাইডের সময় (সেকেন্ড)
        <input type="number" min="3" max="15" value={config.intervalSeconds} onChange={event => setConfig(current => ({ ...current, intervalSeconds: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2"/>
      </label>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <div><h4 className="font-extrabold text-slate-800">ব্যানার স্লাইডসমূহ ({config.slides.length}/8)</h4><p className="mt-1 text-xs text-slate-500">ছবির জন্য সরাসরি HTTPS image URL দিন; ছবি না দিলেও সুন্দর গ্রেডিয়েন্ট ব্যানার দেখাবে।</p></div>
      <button type="button" onClick={() => setConfig(current => current.slides.length >= 8 ? current : ({ ...current, slides: [...current.slides, blankSlide()] }))} disabled={config.slides.length >= 8} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><Plus size={15}/> নতুন ব্যানার</button>
    </div>

    {loading ? <div className="py-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin"/>ব্যানার সেটিংস লোড হচ্ছে...</div> :
      config.slides.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">এখনো কোনো ব্যানার নেই। নতুন ব্যানার যোগ করুন।</div> :
      <div className="mt-4 space-y-4">{config.slides.map((slide, index) => <article key={slide.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-sm font-extrabold text-violet-700">{index + 1}</span><div><h5 className="text-sm font-extrabold text-slate-800">Banner {index + 1}</h5><p className="text-[11px] text-slate-400">{slide.active ? "গ্রাহকের কাছে দৃশ্যমান" : "সাময়িকভাবে বন্ধ"}</p></div></div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => moveSlide(index, -1)} disabled={index === 0} aria-label="Move up" className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"><ArrowUp size={15}/></button>
            <button type="button" onClick={() => moveSlide(index, 1)} disabled={index === config.slides.length - 1} aria-label="Move down" className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"><ArrowDown size={15}/></button>
            <label className="ml-2 flex items-center gap-1.5 text-xs font-bold text-slate-600"><input type="checkbox" checked={slide.active !== false} onChange={event => updateSlide(index, { active: event.target.checked })} className="accent-emerald-600"/> Active</label>
            <button type="button" onClick={() => { if (window.confirm("এই ব্যানারটি মুছে ফেলবেন?")) setConfig(current => ({ ...current, slides: current.slides.filter((_, i) => i !== index) })); }} aria-label="Delete banner" className="ml-1 rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={15}/></button>
          </div>
        </div>
        {slide.imageUrl && <div className="mb-4 h-28 overflow-hidden rounded-xl bg-slate-100"><img src={slide.imageUrl} alt="" className="h-full w-full object-cover"/></div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-600">শিরোনাম (বাংলা)
            <input value={slide.title.bn} onChange={event => updateText(index, "title", "bn", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600">Title (English)
            <input value={slide.title.en} onChange={event => updateText(index, "title", "en", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">বিবরণ (বাংলা)
            <textarea rows="2" value={slide.description.bn} onChange={event => updateText(index, "description", "bn", event.target.value)} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">Description (English)
            <textarea rows="2" value={slide.description.en} onChange={event => updateText(index, "description", "en", event.target.value)} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">Banner Image URL (ঐচ্ছিক)
            <input value={slide.imageUrl} onChange={event => updateSlide(index, { imageUrl: event.target.value })} placeholder="https://example.com/banner.webp" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600">বাটনের লেখা (বাংলা)
            <input value={slide.buttonText.bn} onChange={event => updateText(index, "buttonText", "bn", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600">Button text (English)
            <input value={slide.buttonText.en} onChange={event => updateText(index, "buttonText", "en", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">বাটনের লিংক
            <input value={slide.buttonLink} onChange={event => updateSlide(index, { buttonLink: event.target.value })} placeholder="/products অথবা https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600">দ্বিতীয় বাটনের লেখা (বাংলা)
            <input value={slide.secondaryButtonText.bn} onChange={event => updateText(index, "secondaryButtonText", "bn", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600">Secondary button (English)
            <input value={slide.secondaryButtonText.en} onChange={event => updateText(index, "secondaryButtonText", "en", event.target.value)} maxLength={120} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">দ্বিতীয় বাটনের লিংক
            <input value={slide.secondaryButtonLink} onChange={event => updateSlide(index, { secondaryButtonLink: event.target.value })} placeholder="/services অথবা https://..." className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/>
          </label>
        </div>
      </article>)}</div>
    }

    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
      <button type="button" onClick={save} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
        {saving ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>} {saving ? "সংরক্ষণ হচ্ছে..." : "ব্যানার সংরক্ষণ করুন"}
      </button>
      <span className="text-xs text-slate-400">একসঙ্গে সর্বোচ্চ ৮টি স্লাইড। সময় ৩–১৫ সেকেন্ড।</span>
    </div>
  </section>;
}

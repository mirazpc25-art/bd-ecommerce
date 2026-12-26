import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import ItemCard from "../components/common/ItemCard";
import services from "../data/services.json";

const textOf = (value, language) => typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";

export default function Services() {
  const { language, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const categories = useMemo(() => ["all", ...new Set(services.map((item) => textOf(item.category, language)).filter(Boolean))], [language]);
  const activeServices = services.filter(item => item.active !== false && item.available !== false);
  const featured = activeServices.filter(item => item.featured);
  const popular = activeServices.filter(item => item.popular);
  const filtered = activeServices.filter((item) => {
    const name = textOf(item.name, language).toLowerCase();
    const description = textOf(item.shortDescription || item.description, language).toLowerCase();
    return `${name} ${description}`.includes(query.toLowerCase()) && (category === "all" || textOf(item.category, language) === category) && item.active !== false;
  });

  return (
    <section className="container-shell pt-1 pb-4 md:pt-3 md:pb-5">
      <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"><div className="flex min-w-0 items-center gap-1.5">
        <h1 className="shrink-0 whitespace-nowrap px-0.5 text-xs font-extrabold text-slate-900 sm:text-sm">{t("সার্ভিস","Services")}</h1>
        <label className="min-w-0 flex-1"><span className="sr-only">{t("ক্যাটাগরি","Category")}</span><select value={category} onChange={e=>setCategory(e.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-1.5 py-2 text-[10px] font-semibold text-slate-700 outline-none focus:border-brand-500"><option value="all">{t("সব ক্যাটাগরি","Categories")}</option>{categories.filter(item=>item!=="all").map(item=><option key={item} value={item}>{item}</option>)}</select></label>
        <label className="relative min-w-0 flex-[1.4]"><Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("সার্ভিস খুঁজুন","Search")} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white py-2 pl-7 pr-1.5 text-[10px] outline-none focus:border-brand-400"/></label>
        <span className="shrink-0 rounded-full bg-brand-50 px-1.5 py-1.5 text-[9px] font-bold text-brand-700">{filtered.length}</span>
      </div></div>
      {query === "" && category === "all" && featured.length > 0 && <section className="mt-4 md:mt-6"><h2 className="mb-3 text-lg font-extrabold md:text-xl">{t("বিশেষ সার্ভিস","Featured services")}</h2><div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{featured.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
      {query === "" && category === "all" && popular.length > 0 && <section className="mt-6"><h2 className="mb-4 text-xl font-extrabold">{t("জনপ্রিয় সার্ভিস","Popular services")}</h2><div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{popular.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
      {activeServices.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-slate-300 p-7 text-center text-slate-500">{t("শিগগিরই সার্ভিস যোগ করা হবে।", "Services will be added soon.")}</div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-slate-50 p-7 text-center text-slate-500">{t("কোনো সার্ভিস পাওয়া যায়নি। অন্যভাবে খুঁজুন।", "No services found. Try another search.")}</div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{filtered.map((item) => <ItemCard key={item.id} item={item} kind="service" />)}</div>
      )}
    </section>
  );
}
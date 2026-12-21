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
    <section className="container-shell py-2 md:py-5">
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <h1 className="shrink-0 whitespace-nowrap px-1 text-sm font-extrabold text-slate-900">{t("সার্ভিস","Services")}</h1>
        <label className="relative w-36 shrink-0 sm:w-56">
          <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("সার্ভিস খুঁজুন...","Search services...")} className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-2 text-xs outline-none focus:border-brand-400" />
        </label>
        <label className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2 text-xs text-slate-500">
          <SlidersHorizontal size={14} className="text-brand-600" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="max-w-32 bg-transparent py-2 font-semibold text-slate-700 outline-none">
            <option value="all">{t("সব ক্যাটাগরি","All categories")}</option>
            {categories.filter((item) => item !== "all").map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-2 text-[10px] font-bold text-brand-700">{filtered.length} {t("টি","")}</span>
      </div>
      {query === "" && category === "all" && featured.length > 0 && <section className="mt-4 md:mt-6"><h2 className="mb-3 text-lg font-extrabold md:text-xl">{t("বিশেষ সার্ভিস","Featured services")}</h2><div className="grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{featured.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
      {query === "" && category === "all" && popular.length > 0 && <section className="mt-6"><h2 className="mb-4 text-xl font-extrabold">{t("জনপ্রিয় সার্ভিস","Popular services")}</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{popular.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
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
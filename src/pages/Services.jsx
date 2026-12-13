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
    <section className="container-shell py-5 md:py-7">
      <p className="text-sm font-bold text-brand-600">{t("আমাদের সেবাসমূহ", "WHAT WE OFFER")}</p>
      <h1 className="mt-1 text-2xl font-extrabold text-slate-900 md:text-3xl">{t("সকল সার্ভিস", "All Services")}</h1>
      <p className="mt-1 text-xs text-slate-500 md:text-sm">{t("আপনার প্রয়োজনীয় সার্ভিস বেছে নিন।", "Choose the service you need.")}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row md:mt-5">
        <label className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("সার্ভিস খুঁজুন...", "Search services...")} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-500">
          <SlidersHorizontal size={16} className="text-brand-600" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="min-w-28 bg-transparent py-2.5 font-semibold text-slate-700 outline-none">
            <option value="all">{t("সব ক্যাটাগরি", "All categories")}</option>
            {categories.filter((item) => item !== "all").map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {query === "" && category === "all" && featured.length > 0 && <section className="mt-5 md:mt-6"><h2 className="mb-3 text-lg font-extrabold md:text-xl">{t("বিশেষ সার্ভিস","Featured services")}</h2><div className="grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{featured.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
      {query === "" && category === "all" && popular.length > 0 && <section className="mt-9"><h2 className="mb-4 text-xl font-extrabold">{t("জনপ্রিয় সার্ভিস","Popular services")}</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{popular.map(item=><ItemCard key={item.id} item={item} kind="service"/>)}</div></section>}
      {activeServices.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-7 text-center text-slate-500">{t("শিগগিরই সার্ভিস যোগ করা হবে।", "Services will be added soon.")}</div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-slate-50 p-7 text-center text-slate-500">{t("কোনো সার্ভিস পাওয়া যায়নি। অন্যভাবে খুঁজুন।", "No services found. Try another search.")}</div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 lg:grid-cols-3">{filtered.map((item) => <ItemCard key={item.id} item={item} kind="service" />)}</div>
      )}
    </section>
  );
}
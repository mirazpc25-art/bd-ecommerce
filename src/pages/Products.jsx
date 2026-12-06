import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import ItemCard from "../components/common/ItemCard";
import products from "../data/products.json";
import { useCommerce } from "../context/CommerceContext";

const textOf = (value, language) => typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";

export default function Products() {
  const { language, t } = useLanguage();
  const { recentlyViewed } = useCommerce();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = useMemo(() => ["all", ...new Set(products.map((item) => textOf(item.category, language)).filter(Boolean))], [language]);
  const filtered = products.filter((item) => {
    const name = textOf(item.name, language).toLowerCase();
    const description = textOf(item.shortDescription || item.description, language).toLowerCase();
    const matchesQuery = `${name} ${description}`.includes(query.toLowerCase());
    const matchesCategory = category === "all" || textOf(item.category, language) === category;
    return matchesQuery && matchesCategory && item.active !== false;
  });

  return (
    <section className="container-shell py-10">
      <p className="text-sm font-bold text-brand-600">{t("আমাদের কালেকশন", "OUR COLLECTION")}</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{t("সকল পণ্য", "All Products")}</h1>
      <p className="mt-2 text-sm text-slate-500">{t("আপনার প্রয়োজনীয় পণ্য খুঁজে নিন।", "Find the products you need.")}</p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("পণ্য খুঁজুন...", "Search products...")} className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-500">
          <SlidersHorizontal size={16} className="text-brand-600" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="min-w-28 bg-transparent py-3 font-semibold text-slate-700 outline-none">
            <option value="all">{t("সব ক্যাটাগরি", "All categories")}</option>
            {categories.filter((item) => item !== "all").map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">{t("শিগগিরই পণ্য যোগ করা হবে।", "Products will be added soon.")}</div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-slate-50 p-10 text-center text-slate-500">{t("কোনো পণ্য পাওয়া যায়নি। অন্যভাবে খুঁজুন।", "No products found. Try another search.")}</div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filtered.map((item) => <ItemCard key={item.id} item={item} kind="product" />)}</div>
      )}
      {recentlyViewed.length > 0 && <section className="mt-12 border-t border-slate-100 pt-8"><h2 className="text-xl font-extrabold text-slate-900">{t("সম্প্রতি দেখা পণ্য","Recently viewed")}</h2><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{recentlyViewed.map(item => <ItemCard key={item.id} item={item} kind="product" />)}</div></section>}
    </section>
  );
}
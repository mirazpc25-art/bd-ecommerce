import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, ChevronDown, RotateCcw, PackageSearch } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import ItemCard from "../components/common/ItemCard";
import BundlesSection from "../components/BundlesSection";
import products from "../data/products.json";
import { useCommerce } from "../context/CommerceContext";

const textOf = (value, language) => typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";
const activeProducts = products.filter(item => item.active !== false);
const ProductGrid = ({items}) => <div className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{items.map(item => <ItemCard key={item.id} item={item} kind="product" />)}</div>;

export default function Products() {
  const { language, t } = useLanguage();
  const { recentlyViewed } = useCommerce();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [brand, setBrand] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [discountOnly, setDiscountOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

  const categories = useMemo(() => ["all", ...new Set(activeProducts.map(item => textOf(item.category, language)).filter(Boolean))], [language]);
  const brands = useMemo(() => ["all", ...new Set(activeProducts.map(item => textOf(item.brand, language)).filter(Boolean))], [language]);
  const hasFilters = Boolean(query || category !== "all" || brand !== "all" || availability !== "all" || discountOnly || minPrice || maxPrice || sort !== "newest");

  const filtered = useMemo(() => {
    const result = activeProducts.filter(item => {
      const name = textOf(item.name, language).toLowerCase();
      const description = textOf(item.shortDescription || item.description, language).toLowerCase();
      const sku = String(item.sku || "").toLowerCase();
      const matchesQuery = `${name} ${description} ${sku}`.includes(query.toLowerCase().trim());
      const matchesCategory = category === "all" || textOf(item.category, language) === category;
      const matchesBrand = brand === "all" || textOf(item.brand, language) === brand;
      const price = Number(item.price || 0), oldPrice = Number(item.oldPrice || 0);
      const matchesAvailability = availability === "all" || (availability === "in" ? Number(item.stock) > 0 : Number(item.stock) <= 0);
      const matchesDiscount = !discountOnly || (oldPrice > price && price > 0);
      return matchesQuery && matchesCategory && matchesBrand && matchesAvailability && matchesDiscount && (minPrice === "" || price >= Number(minPrice)) && (maxPrice === "" || price <= Number(maxPrice));
    });
    return result.sort((a,b) => sort === "price-low" ? Number(a.price)-Number(b.price) : sort === "price-high" ? Number(b.price)-Number(a.price) : sort === "popular" ? (Number(b.soldCount || 0)-Number(a.soldCount || 0)) || (Number(Boolean(b.bestSeller))-Number(Boolean(a.bestSeller))) : new Date(b.createdAt || 0)-new Date(a.createdAt || 0));
  }, [query, category, brand, availability, discountOnly, minPrice, maxPrice, sort, language]);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setBrand("all");
    setAvailability("all");
    setDiscountOnly(false);
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
  };

  return <main className="container-shell pt-1 pb-4 md:pt-3 md:pb-6">
    <BundlesSection />

    <div className="mb-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="flex shrink-0 items-center gap-1"><h1 className="whitespace-nowrap text-xs font-extrabold text-slate-900 sm:text-sm">{t("পণ্য","Products")}</h1><span className="rounded-full bg-brand-50 px-1.5 py-1 text-[9px] font-bold text-brand-700">{activeProducts.length}</span></div>
        <label className="min-w-0 flex-1"><span className="sr-only">{t("ক্যাটাগরি","Category")}</span><select value={category} onChange={e=>setCategory(e.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-1.5 py-2 text-[10px] font-semibold text-slate-700 outline-none focus:border-brand-500"><option value="all">{t("সব ক্যাটাগরি","Categories")}</option>{categories.filter(x=>x!=="all").map(value=><option key={value} value={value}>{value}</option>)}</select></label>
        <label className="relative min-w-0 flex-[1.35]"><Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("খুঁজুন","Search")} className="w-full min-w-0 rounded-lg border border-slate-200 py-2 pl-7 pr-1.5 text-[10px] outline-none focus:border-brand-500"/></label>
        <label className="w-[76px] shrink-0 sm:w-32"><span className="sr-only">{t("সাজান","Sort products")}</span><select value={sort} onChange={e=>setSort(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-1 py-2 text-[10px] font-semibold text-slate-700 outline-none focus:border-brand-500"><option value="newest">{t("নতুন","Newest")}</option><option value="price-low">{t("কম দাম","Price ↑")}</option><option value="price-high">{t("বেশি দাম","Price ↓")}</option><option value="popular">{t("জনপ্রিয়","Popular")}</option></select></label>
        <button type="button" onClick={()=>setFiltersOpen(v=>!v)} aria-label={t("ফিল্টার","Filters")} aria-expanded={filtersOpen} className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg border ${filtersOpen?"border-brand-500 bg-brand-50 text-brand-700":"border-slate-200 text-slate-600"}`}><SlidersHorizontal size={14}/></button>
        {hasFilters && <button type="button" onClick={resetFilters} aria-label={t("রিসেট","Reset")} className="grid h-[34px] w-[28px] shrink-0 place-items-center rounded-lg text-rose-600 hover:bg-rose-50"><RotateCcw size={13}/></button>}
      </div>
      {filtersOpen && <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 sm:grid-cols-4">
        <label className="min-w-0 rounded-lg border border-slate-200 px-2 text-xs"><span className="sr-only">{t("ব্র্যান্ড","Brand")}</span><select value={brand} onChange={e=>setBrand(e.target.value)} className="w-full bg-transparent py-2 outline-none"><option value="all">{t("সব ব্র্যান্ড","All brands")}</option>{brands.filter(x=>x!=="all").map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="min-w-0 rounded-lg border border-slate-200 px-2 text-xs"><span className="sr-only">{t("স্টক অবস্থা","Availability")}</span><select value={availability} onChange={e=>setAvailability(e.target.value)} className="w-full bg-transparent py-2 outline-none"><option value="all">{t("সব স্টক","All stock")}</option><option value="in">{t("স্টকে আছে","In stock")}</option><option value="out">{t("স্টক শেষ","Out of stock")}</option></select></label>
        <div className="flex min-w-0 gap-1.5"><input type="number" min="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)} placeholder={t("সর্বনিম্ন","Min")} className="min-w-0 w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs"/><input type="number" min="0" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} placeholder={t("সর্বোচ্চ","Max")} className="min-w-0 w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs"/></div>
        <label className="flex items-center gap-2 px-1 text-[11px] font-semibold"><input type="checkbox" checked={discountOnly} onChange={e=>setDiscountOnly(e.target.checked)} className="accent-emerald-600"/>{t("শুধু ছাড়ের পণ্য","Discounted only")}</label>
      </div>}
    </div>

    <section className="mt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">{category === "all" ? t("পণ্যসমূহ", "Products") : category}</h2>
        <span className="text-xs font-semibold text-slate-500">{filtered.length} {t("টি পাওয়া গেছে","found")}</span>
      </div>
      {activeProducts.length===0 ? <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-slate-500"><PackageSearch size={30} className="mx-auto mb-2 text-slate-300"/>{t("শিগগিরই পণ্য যোগ করা হবে।","Products will be added soon.")}</div> : filtered.length===0 ? <div className="rounded-xl bg-slate-50 p-8 text-center"><PackageSearch size={30} className="mx-auto mb-2 text-slate-300"/><p className="text-sm font-semibold text-slate-600">{t("কোনো পণ্য পাওয়া যায়নি।","No products found.")}</p><p className="mt-1 text-xs text-slate-400">{t("সার্চ বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।","Try changing your search or filters.")}</p><button type="button" onClick={resetFilters} className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white">{t("সব পণ্য দেখুন","Show all products")}</button></div> : <ProductGrid items={filtered}/>}
    </section>

    {recentlyViewed.length>0 && <section className="mt-8 border-t border-slate-100 pt-5"><h2 className="mb-3 text-base font-extrabold text-slate-900 sm:text-lg">{t("সম্প্রতি দেখা পণ্য","Recently viewed")}</h2><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{recentlyViewed.slice(0,4).map(item=><ItemCard key={item.id} item={item} kind="product"/>)}</div></section>}
  </main>;
}

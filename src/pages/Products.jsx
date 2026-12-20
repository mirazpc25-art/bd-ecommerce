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
const ProductGrid = ({items}) => <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{items.map(item => <ItemCard key={item.id} item={item} kind="product" />)}</div>;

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

  return <main className="container-shell py-4 md:py-6">
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-600">{t("আমাদের কালেকশন", "OUR COLLECTION")}</p>
        <h1 className="mt-0.5 text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">{t("সকল পণ্য", "All Products")}</h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t("আপনার প্রয়োজনীয় পণ্য সহজেই খুঁজে নিন।", "Find the products you need.")}</p>
      </div>
      <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">{activeProducts.length} {t("টি পণ্য", "products")}</span>
    </div>

    <BundlesSection />

    {categories.length > 1 && <nav aria-label={t("পণ্যের ক্যাটাগরি", "Product categories")} className="mb-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {categories.map(value => <button key={value} type="button" onClick={() => setCategory(value)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${category === value ? "border-brand-600 bg-brand-600 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"}`}>{value === "all" ? t("সব পণ্য", "All") : value}</button>)}
    </nav>}

    <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm sm:p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[180px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("পণ্যের নাম বা SKU দিয়ে খুঁজুন","Search products or SKU")} className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"/>
        </label>
        <label className="min-w-[125px] flex-1 sm:max-w-[190px]">
          <span className="sr-only">{t("সাজান", "Sort products")}</span>
          <select value={sort} onChange={e=>setSort(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500">
            <option value="newest">{t("নতুন আগে","Newest first")}</option><option value="price-low">{t("দাম: কম থেকে বেশি","Price: low to high")}</option><option value="price-high">{t("দাম: বেশি থেকে কম","Price: high to low")}</option><option value="popular">{t("জনপ্রিয়তা","Popularity")}</option>
          </select>
        </label>
        <button type="button" onClick={()=>setFiltersOpen(v=>!v)} aria-expanded={filtersOpen} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-brand-500 hover:text-brand-700">
          <SlidersHorizontal size={15}/><span>{t("ফিল্টার","Filters")}</span><ChevronDown size={14} className={filtersOpen?"rotate-180 transition-transform":"transition-transform"}/>
        </button>
        {hasFilters && <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><RotateCcw size={13}/>{t("রিসেট","Reset")}</button>}
      </div>
      {filtersOpen && <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3 lg:grid-cols-4">
        <label className="min-w-0 rounded-lg border border-slate-200 px-2.5 text-xs"><span className="sr-only">{t("ব্র্যান্ড","Brand")}</span><select value={brand} onChange={e=>setBrand(e.target.value)} className="w-full bg-transparent py-2.5 outline-none"><option value="all">{t("সব ব্র্যান্ড","All brands")}</option>{brands.filter(x=>x!=="all").map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="min-w-0 rounded-lg border border-slate-200 px-2.5 text-xs"><span className="sr-only">{t("স্টক অবস্থা","Availability")}</span><select value={availability} onChange={e=>setAvailability(e.target.value)} className="w-full bg-transparent py-2.5 outline-none"><option value="all">{t("সব স্টক অবস্থা","All availability")}</option><option value="in">{t("স্টকে আছে","In stock")}</option><option value="out">{t("স্টক শেষ","Out of stock")}</option></select></label>
        <div className="col-span-2 flex min-w-0 gap-2 sm:col-span-1"><input type="number" min="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)} placeholder={t("সর্বনিম্ন দাম","Min price")} className="min-w-0 w-1/2 rounded-lg border border-slate-200 px-2.5 py-2.5 text-xs"/><input type="number" min="0" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} placeholder={t("সর্বোচ্চ দাম","Max price")} className="min-w-0 w-1/2 rounded-lg border border-slate-200 px-2.5 py-2.5 text-xs"/></div>
        <label className="col-span-2 flex items-center gap-2 px-1 text-xs font-semibold sm:col-span-1"><input type="checkbox" checked={discountOnly} onChange={e=>setDiscountOnly(e.target.checked)} className="accent-emerald-600"/>{t("শুধু ছাড়ের পণ্য","Discounted products only")}</label>
      </div>}
    </div>

    <section className="mt-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{category === "all" ? t("সকল পণ্য", "All Products") : category}</h2>
        <span className="text-xs font-semibold text-slate-500">{filtered.length} {t("টি পাওয়া গেছে","found")}</span>
      </div>
      {activeProducts.length===0 ? <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-slate-500"><PackageSearch size={30} className="mx-auto mb-2 text-slate-300"/>{t("শিগগিরই পণ্য যোগ করা হবে।","Products will be added soon.")}</div> : filtered.length===0 ? <div className="rounded-xl bg-slate-50 p-8 text-center"><PackageSearch size={30} className="mx-auto mb-2 text-slate-300"/><p className="text-sm font-semibold text-slate-600">{t("কোনো পণ্য পাওয়া যায়নি।","No products found.")}</p><p className="mt-1 text-xs text-slate-400">{t("সার্চ বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।","Try changing your search or filters.")}</p><button type="button" onClick={resetFilters} className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white">{t("সব পণ্য দেখুন","Show all products")}</button></div> : <ProductGrid items={filtered}/>}
    </section>

    {recentlyViewed.length>0 && <section className="mt-8 border-t border-slate-100 pt-5"><h2 className="mb-3 text-base font-extrabold text-slate-900 sm:text-lg">{t("সম্প্রতি দেখা পণ্য","Recently viewed")}</h2><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{recentlyViewed.slice(0,4).map(item=><ItemCard key={item.id} item={item} kind="product"/>)}</div></section>}
  </main>;
}

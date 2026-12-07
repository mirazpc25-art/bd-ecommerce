import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import ItemCard from "../components/common/ItemCard";
import products from "../data/products.json";
import { useCommerce } from "../context/CommerceContext";

const textOf = (value, language) => typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";
const activeProducts = products.filter(item => item.active !== false);
const ProductGrid = ({items}) => <div className="grid grid-cols-2 gap-3 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map(item => <ItemCard key={item.id} item={item} kind="product" />)}</div>;

export default function Products() {
  const { language, t } = useLanguage();
  const { recentlyViewed } = useCommerce();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [brand, setBrand] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [discountOnly, setDiscountOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const categories = useMemo(() => ["all", ...new Set(activeProducts.map(item => textOf(item.category, language)).filter(Boolean))], [language]);
  const brands = useMemo(() => ["all", ...new Set(activeProducts.map(item => textOf(item.brand, language)).filter(Boolean))], [language]);
  const featured = activeProducts.filter(item => item.featured);
  const newArrivals = activeProducts.filter(item => item.newArrival || (item.createdAt && Date.now() - new Date(item.createdAt).getTime() <= 30 * 86400000));
  const discounted = activeProducts.filter(item => Number(item.oldPrice) > Number(item.price) && Number(item.price) > 0);
  const bestSelling = activeProducts.filter(item => item.bestSeller || Number(item.soldCount) > 0).sort((a,b) => (Number(b.soldCount || 0) - Number(a.soldCount || 0)) || (Number(Boolean(b.bestSeller)) - Number(Boolean(a.bestSeller))));
  const filtered = useMemo(() => {
    const result = activeProducts.filter(item => {
      const name = textOf(item.name, language).toLowerCase();
      const description = textOf(item.shortDescription || item.description, language).toLowerCase();
      const sku = String(item.sku || "").toLowerCase();
      const matchesQuery = `${name} ${description} ${sku}`.includes(query.toLowerCase());
      const matchesCategory = category === "all" || textOf(item.category, language) === category;
      const matchesBrand = brand === "all" || textOf(item.brand, language) === brand;
      const price = Number(item.price || 0), oldPrice = Number(item.oldPrice || 0);
      const matchesAvailability = availability === "all" || (availability === "in" ? Number(item.stock) > 0 : Number(item.stock) <= 0);
      const matchesDiscount = !discountOnly || (oldPrice > price && price > 0);
      return matchesQuery && matchesCategory && matchesBrand && matchesAvailability && matchesDiscount && (minPrice === "" || price >= Number(minPrice)) && (maxPrice === "" || price <= Number(maxPrice));
    });
    return result.sort((a,b) => sort === "price-low" ? Number(a.price)-Number(b.price) : sort === "price-high" ? Number(b.price)-Number(a.price) : sort === "popular" ? (Number(b.soldCount || 0)-Number(a.soldCount || 0)) || (Number(Boolean(b.bestSeller))-Number(Boolean(a.bestSeller))) : new Date(b.createdAt || 0)-new Date(a.createdAt || 0));
  }, [query, category, brand, availability, discountOnly, minPrice, maxPrice, sort, language]);

  return <section className="container-shell py-10">
    <p className="text-sm font-bold text-brand-600">{t("আমাদের কালেকশন", "OUR COLLECTION")}</p>
    <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{t("সকল পণ্য", "All Products")}</h1>
    <p className="mt-2 text-sm text-slate-500">{t("আপনার প্রয়োজনীয় পণ্য খুঁজে নিন।", "Find the products you need.")}</p>
    <div className="mt-7 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-2 lg:grid-cols-4">
      <label className="relative lg:col-span-2"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("নাম, বিবরণ বা SKU দিয়ে খুঁজুন","Search name, description or SKU")} className="w-full rounded-xl border py-3 pl-10 pr-3 text-sm"/></label>
      <label className="flex items-center gap-2 rounded-xl border px-3 text-sm"><SlidersHorizontal size={16}/><select value={category} onChange={e=>setCategory(e.target.value)} className="w-full bg-transparent py-3"><option value="all">{t("সব ক্যাটাগরি","All categories")}</option>{categories.filter(x=>x!=="all").map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="rounded-xl border px-3 text-sm"><select value={brand} onChange={e=>setBrand(e.target.value)} className="w-full bg-transparent py-3"><option value="all">{t("সব ব্র্যান্ড","All brands")}</option>{brands.filter(x=>x!=="all").map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="rounded-xl border px-3 text-sm"><select value={availability} onChange={e=>setAvailability(e.target.value)} className="w-full bg-transparent py-3"><option value="all">{t("সব স্টক অবস্থা","All availability")}</option><option value="in">{t("স্টকে আছে","In stock")}</option><option value="out">{t("স্টক শেষ","Out of stock")}</option></select></label>
      <label className="rounded-xl border px-3 text-sm"><select value={sort} onChange={e=>setSort(e.target.value)} className="w-full bg-transparent py-3"><option value="newest">{t("নতুন আগে","Newest first")}</option><option value="price-low">{t("দাম: কম থেকে বেশি","Price: low to high")}</option><option value="price-high">{t("দাম: বেশি থেকে কম","Price: high to low")}</option><option value="popular">{t("জনপ্রিয়তা","Popularity")}</option></select></label>
      <div className="flex gap-2"><input type="number" min="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)} placeholder={t("সর্বনিম্ন দাম","Min price")} className="min-w-0 w-1/2 rounded-xl border px-3 py-3 text-sm"/><input type="number" min="0" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} placeholder={t("সর্বোচ্চ দাম","Max price")} className="min-w-0 w-1/2 rounded-xl border px-3 py-3 text-sm"/></div>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={discountOnly} onChange={e=>setDiscountOnly(e.target.checked)}/>{t("শুধু ছাড়ের পণ্য","Discounted products only")}</label>
    </div>
    {!query && category==="all" && brand==="all" && availability==="all" && !discountOnly && !minPrice && !maxPrice && sort==="newest" && <>
      {featured.length>0&&<section className="mt-10"><h2 className="mb-4 text-xl font-extrabold">{t("বিশেষ পণ্য","Featured Products")}</h2><ProductGrid items={featured}/></section>}
      {newArrivals.length>0&&<section className="mt-10"><h2 className="mb-4 text-xl font-extrabold">{t("নতুন পণ্য","New Arrivals")}</h2><ProductGrid items={newArrivals}/></section>}
      {discounted.length>0&&<section className="mt-10"><h2 className="mb-4 text-xl font-extrabold">{t("ছাড়ের পণ্য","Discounted Products")}</h2><ProductGrid items={discounted}/></section>}
      {bestSelling.length>0&&<section className="mt-10"><h2 className="mb-4 text-xl font-extrabold">{t("সেরা বিক্রিত পণ্য","Best Selling Products")}</h2><ProductGrid items={bestSelling}/></section>}
    </>}
    <section className="mt-10"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t("সকল পণ্য","All Products")}</h2><span className="text-sm text-slate-500">{filtered.length} {t("টি পণ্য","products")}</span></div>
      {activeProducts.length===0?<div className="rounded-2xl border border-dashed p-12 text-center text-slate-500">{t("শিগগিরই পণ্য যোগ করা হবে।","Products will be added soon.")}</div>:filtered.length===0?<div className="rounded-2xl bg-slate-50 p-10 text-center text-slate-500">{t("কোনো পণ্য পাওয়া যায়নি। ফিল্টার পরিবর্তন করুন।","No products found. Adjust your filters.")}</div>:<ProductGrid items={filtered}/>}
    </section>
    {recentlyViewed.length>0&&<section className="mt-12 border-t border-slate-100 pt-8"><h2 className="text-xl font-extrabold text-slate-900">{t("সম্প্রতি দেখা পণ্য","Recently viewed")}</h2><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{recentlyViewed.map(item=><ItemCard key={item.id} item={item} kind="product"/>)}</div></section>}
  </section>;
}

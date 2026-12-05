import { useLanguage } from "../context/LanguageContext";
import products from "../data/products.json";

export default function Products() {
  const { t } = useLanguage();
  return (
    <section className="container-shell py-12">
      <p className="text-sm font-bold text-brand-600">{t("আমাদের কালেকশন", "OUR COLLECTION")}</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{t("সকল পণ্য", "All Products")}</h1>
      <p className="mt-3 text-slate-500">{t("পণ্যের ক্যাটালগ প্রস্তুত করা হচ্ছে।", "The product catalog is being prepared.")}</p>
      {products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">{t("শিগগিরই পণ্য যোগ করা হবে।", "Products will be added soon.")}</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{products.map((p) => <article key={p.id} className="rounded-2xl border p-4"><h2 className="font-bold">{p.name?.bn || p.name?.en}</h2><p className="mt-2">৳{p.price}</p></article>)}</div>
      )}
    </section>
  );
}
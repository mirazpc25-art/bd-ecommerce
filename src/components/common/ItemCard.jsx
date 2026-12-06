import { Link } from "react-router-dom";
import { ShoppingCart, ArrowUpRight, Package, Wrench } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";

const localized = (value, language) => typeof value === "object" && value !== null
  ? value[language] || value.bn || value.en || ""
  : value || "";

export default function ItemCard({ item, kind }) {
  const { language, t } = useLanguage();
  const { addItem } = useCommerce();
  const name = localized(item.name, language);
  const description = localized(item.shortDescription || item.description, language);
  const detailPath = `/${kind === "product" ? "products" : "services"}/${encodeURIComponent(item.slug || item.id)}`;
  const Icon = kind === "product" ? Package : Wrench;
  const price = Number(item.price || 0);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg">
      <Link to={detailPath} className="grid aspect-[16/10] place-items-center bg-gradient-to-br from-brand-50 to-slate-50 text-brand-500">
        {item.image ? ((item.imageAvif || item.imageWebp) ? <picture>{item.imageAvif && <source srcSet={item.imageAvif} type="image/avif"/>}{item.imageWebp && <source srcSet={item.imageWebp} type="image/webp"/>}<img src={item.image} alt={name} className="h-full w-full object-cover" loading="lazy" decoding="async" /></picture> : <img src={item.image} alt={name} className="h-full w-full object-cover" loading="lazy" decoding="async" />) : <Icon size={54} strokeWidth={1.35} />}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to={detailPath} className="font-bold text-slate-900 transition hover:text-brand-700">{name || t("নাম যোগ করা হয়নি", "Unnamed item")}</Link>
        <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-slate-500">{description || t("বিস্তারিত জানতে দেখুন।", "View details for more information.")}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <strong className="text-lg font-extrabold text-brand-700">{price > 0 ? `৳${price.toLocaleString("en-BD")}` : t("মূল্য জানতে", "Ask for price")}</strong>
          <button type="button" onClick={() => addItem(kind, { ...item, name: item.name, price })} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-600">
            <ShoppingCart size={15} /> {t("কার্টে যোগ", "Add")}
          </button>
        </div>
        <Link to={detailPath} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-700">{t("বিস্তারিত দেখুন", "View details")} <ArrowUpRight size={14} /></Link>
      </div>
    </article>
  );
}
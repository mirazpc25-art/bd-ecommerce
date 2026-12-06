import { Link, useParams } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft, ShoppingCart, Package, Wrench } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useCommerce } from "../context/CommerceContext";
import products from "../data/products.json";
import services from "../data/services.json";

const localized = (value, language) => typeof value === "object" && value !== null
  ? value[language] || value.bn || value.en || ""
  : value || "";

export default function ItemDetails({ kind }) {
  const { id } = useParams();
  const { language, t } = useLanguage();
  const { addItem, recordView, toggleWishlist, toggleComparison, wishlist, comparison } = useCommerce();
  const items = kind === "product" ? products : services;
  const item = items.find((entry) => String(entry.id) === id || String(entry.slug) === id);
  const Icon = kind === "product" ? Package : Wrench;

  useEffect(() => { if (kind === "product" && item) recordView(item); }, [kind, item?.id]);

  if (!item) return (
    <section className="container-shell py-16 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">{t("আইটেমটি পাওয়া যায়নি", "Item not found")}</h1>
      <Link to={kind === "product" ? "/products" : "/services"} className="mt-5 inline-flex rounded-xl bg-brand-500 px-5 py-3 font-bold text-white">{t("ফিরে যান", "Go back")}</Link>
    </section>
  );


  const name = localized(item.name, language);
  const shortDescription = localized(item.shortDescription, language);
  const description = localized(item.description || item.shortDescription, language);
  const serviceUnavailable = kind === "service" && item.available === false;
  const customPrice = kind === "service" && item.priceType === "custom";
  const listLines = value => (Array.isArray(value) ? value : String(value || "").split(/\\n|,/)).map(x=>String(x).trim()).filter(Boolean);
  const specs = item.specifications;
  return (
    <section className="container-shell py-10">
      <Link to={kind === "product" ? "/products" : "/services"} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> {t("ফিরে যান", "Back")}</Link>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="grid min-h-[280px] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 to-slate-100 text-brand-500">
          {item.image ? ((item.imageAvif || item.imageWebp) ? <picture>{item.imageAvif && <source srcSet={item.imageAvif} type="image/avif"/>}{item.imageWebp && <source srcSet={item.imageWebp} type="image/webp"/>}<img src={item.image} alt={name} className="h-full max-h-[480px] w-full object-contain" loading="eager" decoding="async" /></picture> : <img src={item.image} alt={name} className="h-full max-h-[480px] w-full object-contain" loading="eager" decoding="async" />) : <Icon size={100} strokeWidth={1.2} />}
        </div>
        <div className="py-2">
          {kind === "product" && <div className="mb-3 flex flex-wrap gap-2"><button onClick={()=>toggleWishlist(item)} className="rounded-lg border px-3 py-2 text-xs font-bold">{wishlist.some(x=>String(x.id)===String(item.id))?t("উইশলিস্ট থেকে সরান","Remove wishlist"):t("উইশলিস্টে রাখুন","Add to wishlist")}</button><button onClick={()=>toggleComparison(item)} className="rounded-lg border px-3 py-2 text-xs font-bold">{comparison.some(x=>String(x.id)===String(item.id))?t("তুলনা থেকে সরান","Remove comparison"):t("তুলনায় যোগ করুন","Add to compare")}</button></div>}
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{kind === "product" ? t("পণ্য", "Product") : t("সার্ভিস", "Service")}</span>
          <h1 className="mt-4 text-3xl font-extrabold text-slate-900">{name}</h1>
          {kind === "service" && shortDescription && <p className="mt-3 text-sm font-semibold leading-6 text-slate-700">{shortDescription}</p>}
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{description || t("বিস্তারিত তথ্য শিগগিরই যুক্ত করা হবে।", "More information will be added soon.")}</p>
          {kind === "service" && <div className="mt-5 space-y-4"><div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-sky-50 px-3 py-1 text-sky-700">{item.serviceMode === "offline" ? t("অফলাইন সার্ভিস","Offline service") : item.serviceMode === "both" ? t("অনলাইন ও অফলাইন","Online & offline") : t("অনলাইন সার্ভিস","Online service")}</span><span className={`rounded-full px-3 py-1 ${serviceUnavailable?"bg-rose-50 text-rose-700":"bg-emerald-50 text-emerald-700"}`}>{serviceUnavailable?t("সাময়িক বন্ধ","Unavailable"):t("সার্ভিস চালু","Available")}</span></div>{item.features && <div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("সার্ভিসের সুবিধা","Service features")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{listLines(localized(item.features,language)).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{item.requirements && <div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("গ্রাহকের প্রয়োজনীয় তথ্য","Customer requirements")}</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{localized(item.requirements,language)}</p></div>}{item.requiredDocuments && <div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("প্রয়োজনীয় ডকুমেন্ট","Required documents")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{listLines(localized(item.requiredDocuments,language)).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{item.deliveryTime && <p className="text-sm text-slate-600"><b>{t("সম্পন্নের সময়","Delivery time")}:</b> {localized(item.deliveryTime,language)}</p>}{item.process && <div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("সার্ভিস প্রদানের প্রক্রিয়া","Service process")}</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{localized(item.process,language)}</p></div>}</div>}
          {specs && <div className="mt-5 rounded-2xl bg-slate-50 p-4"><h2 className="font-bold text-slate-900">{t("স্পেসিফিকেশন", "Specifications")}</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{localized(specs, language)}</p></div>}
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <strong className="text-2xl font-extrabold text-brand-700">{Number(item.price) > 0 ? `৳${Number(item.price).toLocaleString("en-BD")}` : t("মূল্য জানতে যোগাযোগ করুন", "Contact for price")}</strong>
            {customPrice ? <a href={`https://wa.me/8801842409206?text=${encodeURIComponent(name + " - " + t("সার্ভিসের মূল্য জানতে চাই","I want to know the service price"))}`} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white"><Wrench size={18}/>{t("মূল্য জানতে যোগাযোগ করুন","Contact for price")}</a> : <button type="button" disabled={serviceUnavailable} onClick={() => addItem(kind, { ...item, price: Number(item.price || 0) })} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 font-bold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"><ShoppingCart size={18} /> {t("সার্ভিস অর্ডার করুন", "Book / Order service")}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
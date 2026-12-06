import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, ShoppingCart, Package, Wrench, Zap } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useCommerce } from "../context/CommerceContext";
import products from "../data/products.json";
import services from "../data/services.json";

const localized = (value, language) => Array.isArray(value) ? value : typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";
const listLines = value => (Array.isArray(value) ? value : String(value || "").split(/\n|,/)).map(x=>String(x).trim()).filter(Boolean);

export default function ItemDetails({ kind }) {
  const { id } = useParams(), navigate=useNavigate();
  const { language, t } = useLanguage();
  const { addItem, recordView, toggleWishlist, toggleComparison, wishlist, comparison } = useCommerce();
  const items = kind === "product" ? products : services;
  const item = items.find(entry => String(entry.id) === id || String(entry.slug) === id);
  const [quantity,setQuantity]=useState(1),[activeImage,setActiveImage]=useState(0);
  const Icon = kind === "product" ? Package : Wrench;
  useEffect(() => { if (kind === "product" && item) recordView(item); }, [kind, item?.id]);
  if (!item) return <section className="container-shell py-16 text-center"><h1 className="text-2xl font-extrabold text-slate-900">{t("আইটেমটি পাওয়া যায়নি", "Item not found")}</h1><Link to={kind === "product" ? "/products" : "/services"} className="mt-5 inline-flex rounded-xl bg-brand-500 px-5 py-3 font-bold text-white">{t("ফিরে যান", "Go back")}</Link></section>;

  const name=localized(item.name,language),shortDescription=localized(item.shortDescription,language),description=localized(item.description||item.shortDescription,language);
  const serviceUnavailable=kind==="service"&&item.available===false,customPrice=kind==="service"&&item.priceType==="custom";
  const stock=Number(item.stock||0),outOfStock=kind==="product"&&stock<=0;
  const gallery=[item.image,...(Array.isArray(item.images)?item.images:[])].filter((src,index,array)=>src&&array.indexOf(src)===index);
  const price=Number(item.price||0),oldPrice=Number(item.oldPrice||0),discount=oldPrice>price&&price>0?Math.round((oldPrice-price)/oldPrice*100):0;
  const related=kind==="product"?items.filter(x=>String(x.id)!==String(item.id)&&x.active!==false&&(x.category===item.category||x.brand===item.brand)).slice(0,4):[];
  const addToCart=()=>{for(let i=0;i<quantity;i++)addItem(kind,{...item,price});};
  return <section className="container-shell py-10">
    <Link to={kind==="product"?"/products":"/services"} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16}/>{t("ফিরে যান","Back")}</Link>
    <div className="mt-6 grid gap-8 md:grid-cols-2">
      <div><div className="grid min-h-[300px] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 to-slate-100 text-brand-500">{gallery.length?<img src={gallery[activeImage]} alt={name} className="h-full max-h-[520px] w-full object-contain" loading="eager" decoding="async"/>:<Icon size={100} strokeWidth={1.2}/>}</div>{gallery.length>1&&<div className="mt-3 grid grid-cols-5 gap-2">{gallery.map((src,i)=><button key={src} onClick={()=>setActiveImage(i)} className={`overflow-hidden rounded-xl border-2 p-1 ${activeImage===i?"border-brand-500":"border-slate-200"}`}><img src={src} alt={`${name} ${i+1}`} className="h-16 w-full object-contain"/></button>)}</div>}</div>
      <div className="py-2">
        {kind==="product"&&<div className="mb-3 flex flex-wrap gap-2"><button onClick={()=>toggleWishlist(item)} className="rounded-lg border px-3 py-2 text-xs font-bold">{wishlist.some(x=>String(x.id)===String(item.id))?t("উইশলিস্ট থেকে সরান","Remove wishlist"):t("উইশলিস্টে রাখুন","Add to wishlist")}</button><button onClick={()=>toggleComparison(item)} className="rounded-lg border px-3 py-2 text-xs font-bold">{comparison.some(x=>String(x.id)===String(item.id))?t("তুলনা থেকে সরান","Remove comparison"):t("তুলনায় যোগ করুন","Add to compare")}</button></div>}
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{kind==="product"?t("পণ্য","Product"):t("সার্ভিস","Service")}</span>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900">{name}</h1>
        {kind==="product"&&<div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span>{item.sku?`SKU: ${item.sku}`:`Product ID: ${item.id}`}</span>{item.brand&&<span>{t("ব্র্যান্ড","Brand")}: {localized(item.brand,language)}</span>}</div>}
        {kind==="service"&&shortDescription&&<p className="mt-3 text-sm font-semibold leading-6 text-slate-700">{shortDescription}</p>}
        {kind==="service"&&<p className="mt-4 text-2xl font-extrabold text-brand-700">{customPrice?t("মূল্য জানতে যোগাযোগ করুন","Contact for price"):`৳${price.toLocaleString("en-BD")}`}</p>}{kind==="product"&&<div className="mt-4 flex flex-wrap items-baseline gap-3"><strong className="text-3xl font-extrabold text-brand-700">৳{price.toLocaleString("en-BD")}</strong>{discount>0&&<><span className="text-lg text-slate-400 line-through">৳{oldPrice.toLocaleString("en-BD")}</span><span className="rounded-full bg-rose-50 px-3 py-1 text-sm font-bold text-rose-700">{discount}% {t("ছাড়","OFF")}</span></>}</div>}
        {kind==="product"&&<p className={`mt-3 text-sm font-semibold ${outOfStock?"text-rose-600":"text-emerald-700"}`}>{outOfStock?t("স্টক শেষ","Out of stock"):`${t("স্টকে আছে","In stock")} · ${stock} ${t("টি","units")}`}</p>}
        {kind==="product"&&shortDescription&&<p className="mt-4 text-sm font-semibold leading-6 text-slate-700">{shortDescription}</p>}
        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{description||t("বিস্তারিত তথ্য শিগগিরই যুক্ত করা হবে।","More information will be added soon.")}</p>
        {kind==="product"&&item.features&&<div className="mt-5 rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("পণ্যের বৈশিষ্ট্য","Product Features")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{listLines(localized(item.features,language)).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
        {kind==="service"&&<div className="mt-5 space-y-4"><div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-sky-50 px-3 py-1 text-sky-700">{item.serviceMode==="offline"?t("অফলাইন সার্ভিস","Offline service"):item.serviceMode==="both"?t("অনলাইন ও অফলাইন","Online & offline"):t("অনলাইন সার্ভিস","Online service")}</span><span className={`rounded-full px-3 py-1 ${serviceUnavailable?"bg-rose-50 text-rose-700":"bg-emerald-50 text-emerald-700"}`}>{serviceUnavailable?t("সাময়িক বন্ধ","Unavailable"):t("সার্ভিস চালু","Available")}</span></div>{item.features&&<div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("সার্ভিসের সুবিধা","Service features")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{listLines(localized(item.features,language)).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{item.requirements&&<div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("গ্রাহকের প্রয়োজনীয় তথ্য","Customer requirements")}</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{localized(item.requirements,language)}</p></div>}{item.requiredDocuments&&<div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("প্রয়োজনীয় ডকুমেন্ট","Required documents")}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{listLines(localized(item.requiredDocuments,language)).map((x,i)=><li key={i}>{x}</li>)}</ul></div>}{item.deliveryTime&&<p className="text-sm text-slate-600"><b>{t("সম্পন্নের সময়","Delivery time")}:</b> {localized(item.deliveryTime,language)}</p>}{item.process&&<div className="rounded-2xl bg-slate-50 p-4"><h2 className="font-bold">{t("সার্ভিস প্রদানের প্রক্রিয়া","Service process")}</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{localized(item.process,language)}</p></div>}</div>}
        {kind==="product"&&item.specifications&&<div className="mt-5 rounded-2xl bg-slate-50 p-4"><h2 className="font-bold text-slate-900">{t("স্পেসিফিকেশন","Specifications")}</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{localized(item.specifications,language)}</p></div>}
        <div className="mt-7 flex flex-wrap items-center gap-3">{kind==="product"&&<div className="flex items-center rounded-xl border"><button disabled={quantity<=1} onClick={()=>setQuantity(q=>Math.max(1,q-1))} className="px-3 py-2 disabled:opacity-30">−</button><span className="min-w-9 text-center font-bold">{quantity}</span><button disabled={outOfStock||quantity>=stock} onClick={()=>setQuantity(q=>Math.min(stock,q+1))} className="px-3 py-2 disabled:opacity-30">+</button></div>}
          {customPrice?<a href={`https://wa.me/8801842409206?text=${encodeURIComponent(name+" - "+t("সার্ভিসের মূল্য জানতে চাই","I want to know the service price"))}`} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white"><Wrench size={18}/>{t("মূল্য জানতে যোগাযোগ করুন","Contact for price")}</a>:<><button type="button" disabled={serviceUnavailable||outOfStock} onClick={addToCart} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 font-bold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"><ShoppingCart size={18}/>{kind==="product"?t("কার্টে যোগ করুন","Add to cart"):t("সার্ভিস অর্ডার করুন","Book service")}</button>{kind==="product"&&<button type="button" disabled={outOfStock} onClick={()=>{addToCart();navigate("/checkout");}} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white disabled:opacity-50"><Zap size={18}/>{t("এখনই কিনুন","Buy Now")}</button>}</>}
        </div>
      </div>
    </div>
    {related.length>0&&<section className="mt-14 border-t pt-8"><h2 className="mb-5 text-2xl font-extrabold">{t("সম্পর্কিত পণ্য","Related Products")}</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map(product=><Link key={product.id} to={`/products/${encodeURIComponent(product.slug||product.id)}`} className="rounded-xl border p-3 hover:border-brand-300"><img src={product.image||""} alt={localized(product.name,language)} className="h-32 w-full object-contain"/><p className="mt-2 font-bold">{localized(product.name,language)}</p><p className="mt-1 text-sm font-bold text-brand-700">৳{Number(product.price||0).toLocaleString("en-BD")}</p></Link>)}</div></section>}
  </section>;
}

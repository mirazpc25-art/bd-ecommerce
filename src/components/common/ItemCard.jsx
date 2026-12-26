import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Package, FileText, Printer, ScanLine, IdCard, Camera, FileSignature, Globe, Keyboard, MonitorCog, Smartphone, ShieldCheck, ClipboardList, Image as ImageIcon, Heart, GitCompareArrows, Eye, Zap } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";

const localized=(value,language)=>typeof value==="object"&&value!==null?value[language]||value.bn||value.en||"":value||"";
const SERVICE_ICON_MAP={"file-text":FileText,printer:Printer,"scan-line":ScanLine,"id-card":IdCard,camera:Camera,"file-signature":FileSignature,globe:Globe,keyboard:Keyboard,"monitor-cog":MonitorCog,smartphone:Smartphone,"shield-check":ShieldCheck,"clipboard-list":ClipboardList,image:ImageIcon};
const serviceIconFor=item=>{if(SERVICE_ICON_MAP[item.icon])return SERVICE_ICON_MAP[item.icon];const s=`${localized(item.name,"bn")} ${localized(item.category,"bn")}`.toLowerCase();if(/cv|resume/.test(s))return FileText;if(/print|প্রিন্ট|লেমিনেট|ফটোকপি/.test(s))return Printer;if(/scan|স্ক্যান/.test(s))return ScanLine;if(/nid|আইডি|কার্ড/.test(s))return IdCard;if(/photo|ছবি|পাসপোর্ট সাইজ/.test(s))return Camera;if(/typing|টাইপিং/.test(s))return Keyboard;if(/online|অনলাইন|application|আবেদন|passport|পাসপোর্ট/.test(s))return Globe;if(/design|ডিজাইন/.test(s))return ImageIcon;return ClipboardList;};

export default function ItemCard({item,kind}){
 const {language,t}=useLanguage();
 const {addItem,wishlist,comparison,toggleWishlist,toggleComparison,recordView}=useCommerce();
 const navigate=useNavigate();
 const name=localized(item.name,language);
 const imageUrl=item.image?(`${item.image}${item.image.includes("?")?"&":"?"}v=${encodeURIComponent(item.updatedAt||item.createdAt||"catalog")}`):"";
 const [imageFailed,setImageFailed]=useState(false);
 const detailPath=`/${kind==="product"?"products":"services"}/${encodeURIComponent(item.slug||item.id)}`;
 const Icon=kind==="product"?Package:serviceIconFor(item),price=Number(item.price||0),oldPrice=Number(item.oldPrice||0),discount=oldPrice>price&&price>0?Math.round((oldPrice-price)/oldPrice*100):0;
 const stock=Number(item.stock||0),outOfStock=kind==="product"&&stock<=0;
 const wished=wishlist.some(x=>String(x.id)===String(item.id));
 const compared=comparison.some(x=>String(x.id)===String(item.id));
 const add=()=>{if(!outOfStock)addItem(kind,{...item,price});};
 const buyNow=event=>{event.stopPropagation();if(outOfStock)return;addItem("product",{...item,price});navigate("/checkout");};
 const view=event=>{event.stopPropagation();recordView(item);navigate(detailPath);};
 const action=(label,onClick,active=false,IconComponent=Eye)=><button type="button" aria-label={label} title={label} onClick={event=>{event.stopPropagation();onClick(item);}} className={`grid h-7 w-7 place-items-center rounded-full border border-white/80 bg-white/95 text-slate-600 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:text-brand-700 sm:h-8 sm:w-8 ${active?"!text-rose-600":""}`}><IconComponent size={14} strokeWidth={2}/></button>;
 return <article onClick={kind==="product"?()=>{recordView(item);navigate(detailPath);}:undefined} className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg sm:rounded-2xl ${kind==="product"?"cursor-pointer":""}`}>
  <div className={`relative overflow-hidden ${kind==="product"?"aspect-square bg-gradient-to-br from-slate-50 to-white":"h-20 bg-gradient-to-br from-brand-50 via-white to-teal-50 sm:h-28"}`}>
   <Link to={detailPath} aria-label={name} className="grid h-full w-full place-items-center">
    {kind==="product"&&imageUrl&&!imageFailed?<img src={imageUrl} alt={name} onError={()=>setImageFailed(true)} className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-[1.04] sm:p-3" loading="lazy" decoding="async"/>:<Icon size={kind==="service"?34:36} className="text-brand-600" strokeWidth={1.5}/>}
   </Link>
   {kind==="product"&&<><div className="absolute left-1.5 top-1.5 flex flex-col gap-1 sm:left-2 sm:top-2">{discount>0&&<span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[8px] font-extrabold text-white shadow-sm sm:px-2 sm:text-[10px]">{discount}% OFF</span>}{item.newArrival&&<span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[8px] font-extrabold text-white shadow-sm sm:px-2 sm:text-[10px]">{t("নতুন","NEW")}</span>}</div><div className="absolute right-1.5 top-1.5 flex items-center gap-1 sm:right-2 sm:top-2">{action(t("পছন্দের তালিকায় রাখুন","Add to wishlist"),toggleWishlist,wished,Heart)}{action(t("তুলনা করুন","Compare"),toggleComparison,compared,GitCompareArrows)}{action(t("দেখুন","View details"),()=>{recordView(item);navigate(detailPath);},false,Eye)}</div></>}
  </div>
  <div className="flex min-h-0 flex-1 flex-col p-2 sm:p-3">
   <Link to={detailPath} className="line-clamp-2 min-h-[2.4em] text-[11px] font-extrabold leading-snug text-slate-800 hover:text-brand-700 sm:text-sm">{name||t("নাম যোগ করা হয়নি","Unnamed item")}</Link>
   <div className="mt-1.5 flex items-center justify-between gap-1"><strong className="truncate text-xs font-extrabold text-brand-700 sm:text-base">{kind==="service"&&item.priceType==="custom"?t("যোগাযোগ করুন","Contact us"):price>0?`৳${price.toLocaleString("en-BD")}`:t("দাম জানতে","Ask price")}</strong>{kind==="product"&&discount>0&&<span className="shrink-0 text-[9px] text-slate-400 line-through sm:text-xs">৳{oldPrice.toLocaleString("en-BD")}</span>}</div>
   {kind==="product"?<button type="button" aria-label={t("এখনই কিনুন","Buy now")} disabled={outOfStock} onClick={buyNow} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-teal-500 px-2 py-2 text-[10px] font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10 sm:rounded-xl sm:text-xs"><Zap size={14}/><span>{outOfStock?t("স্টক শেষ","Out of stock"):t("এখনই কিনুন","Buy now")}</span></button>:<a href={`https://wa.me/8801842409206?text=${encodeURIComponent(name+" - "+t("এই সার্ভিসটি সম্পর্কে জানতে চাই","I would like to know about this service"))}`} target="_blank" rel="noreferrer" onClick={event=>event.stopPropagation()} className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white transition hover:bg-emerald-700 sm:min-h-10 sm:rounded-xl sm:text-xs">{t("যোগাযোগ","Contact")}</a>}
  </div>
 </article>;
}

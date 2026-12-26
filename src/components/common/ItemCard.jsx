import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Package, FileText, Printer, ScanLine, IdCard, Camera, FileSignature, Globe, Keyboard, MonitorCog, Smartphone, ShieldCheck, ClipboardList, Image as ImageIcon } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";

const localized=(value,language)=>typeof value==="object"&&value!==null?value[language]||value.bn||value.en||"":value||"";
const SERVICE_ICON_MAP={"file-text":FileText,printer:Printer,"scan-line":ScanLine,"id-card":IdCard,camera:Camera,"file-signature":FileSignature,globe:Globe,keyboard:Keyboard,"monitor-cog":MonitorCog,smartphone:Smartphone,"shield-check":ShieldCheck,"clipboard-list":ClipboardList,image:ImageIcon};
const serviceIconFor=item=>{if(SERVICE_ICON_MAP[item.icon])return SERVICE_ICON_MAP[item.icon];const s=`${localized(item.name,"bn")} ${localized(item.category,"bn")}`.toLowerCase();if(/cv|resume/.test(s))return FileText;if(/print|প্রিন্ট|লেমিনেট|ফটোকপি/.test(s))return Printer;if(/scan|স্ক্যান/.test(s))return ScanLine;if(/nid|আইডি|কার্ড/.test(s))return IdCard;if(/photo|ছবি|পাসপোর্ট সাইজ/.test(s))return Camera;if(/typing|টাইপিং/.test(s))return Keyboard;if(/online|অনলাইন|application|আবেদন|passport|পাসপোর্ট/.test(s))return Globe;if(/design|ডিজাইন/.test(s))return ImageIcon;return ClipboardList;};

export default function ItemCard({item,kind}){
 const {language,t}=useLanguage();const {addItem}=useCommerce();const navigate=useNavigate();
 const name=localized(item.name,language);
 const imageUrl=item.image?(`${item.image}${item.image.includes("?")?"&":"?"}v=${encodeURIComponent(item.updatedAt||item.createdAt||"catalog")}`):"";
 const [imageFailed,setImageFailed]=useState(false);
 const detailPath=`/${kind==="product"?"products":"services"}/${encodeURIComponent(item.slug||item.id)}`;
 const Icon=kind==="product"?Package:serviceIconFor(item),price=Number(item.price||0),stock=Number(item.stock||0),outOfStock=kind==="product"&&stock<=0;
 const add=()=>{if(!outOfStock)addItem(kind,{...item,price});};
 return <article onClick={kind==="product"?()=>navigate(detailPath):undefined} className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md sm:rounded-2xl ${kind==="product"?"cursor-pointer":""}`}>
  <Link to={detailPath} aria-label={name} className={`relative grid w-full place-items-center overflow-hidden ${kind==="product"?"aspect-square bg-slate-50":"h-20 bg-gradient-to-br from-brand-50 via-white to-teal-50 sm:h-28"}`}>
   {kind==="product"&&imageUrl&&!imageFailed?<img src={imageUrl} alt={name} onError={()=>setImageFailed(true)} className="h-full w-full object-contain p-1.5 sm:p-2" loading="lazy" decoding="async"/>:<Icon size={kind==="service"?34:36} className="text-brand-600" strokeWidth={1.5}/>}
  </Link>
  <div className="flex min-h-0 flex-1 flex-col p-2 sm:p-3">
   <Link to={detailPath} className={`line-clamp-2 min-h-[2.35em] font-bold leading-snug text-slate-800 hover:text-brand-700 ${kind==="product"?"text-[11px] sm:text-sm":"text-[11px] sm:text-sm"}`}>{name||t("নাম যোগ করা হয়নি","Unnamed item")}</Link>
   <div className="mt-1.5 flex items-center justify-between gap-1">
    <strong className="truncate text-xs font-extrabold text-brand-700 sm:text-base">{kind==="service"&&item.priceType==="custom"?t("যোগাযোগ করুন","Contact us"):price>0?`৳${price.toLocaleString("en-BD")}`:t("দাম জানতে","Ask price")}</strong>
   </div>
   {kind==="product"?<button type="button" aria-label={t("কার্টে যোগ করুন","Add to cart")} disabled={outOfStock} onClick={event=>{event.stopPropagation();add();}} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-500 to-teal-500 px-2 py-2 text-[10px] font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-[.98] disabled:opacity-50 sm:min-h-10 sm:rounded-xl sm:text-xs"><ShoppingCart size={14}/><span>{outOfStock?t("স্টক শেষ","Out of stock"):t("কার্টে যোগ করুন","Add to cart")}</span></button>:<a href={`https://wa.me/8801842409206?text=${encodeURIComponent(name+" - "+t("এই সার্ভিসটি সম্পর্কে জানতে চাই","I would like to know about this service"))}`} target="_blank" rel="noreferrer" onClick={event=>event.stopPropagation()} className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white transition hover:bg-emerald-700 sm:min-h-10 sm:rounded-xl sm:text-xs">{t("যোগাযোগ","Contact")}</a>}
  </div>
 </article>;
}

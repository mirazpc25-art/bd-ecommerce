import { useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import products from "../data/products.json";
import services from "../data/services.json";
const ORIGIN = "https://digital-point-shop.pages.dev";
const tx = (v,l) => typeof v === "object" && v ? v[l] || v.bn || v.en || "" : v || "";
const abs = v => { try { return v ? new URL(v, ORIGIN).href : ""; } catch { return ""; } };
export default function SeoHead() {
 const loc=useLocation(), params=useParams(), {language}=useLanguage(), {settings}=useSiteSettings();
 useEffect(()=>{
  const path=loc.pathname, prod=path.startsWith("/products/"), serv=path.startsWith("/services/");
  const list=prod?products:services, item=(prod||serv)?list.find(x=>String(x.id)===params.id||String(x.slug)===params.id):null;
  const name=item?tx(item.name,language):"";
  const title=item?(tx(item.seoTitle,language)||name+" | Digital Point"):(path==="/products"?(language==="bn"?"সকল পণ্য | ডিজিটাল পয়েন্ট":"All Products | Digital Point"):path==="/services"?(language==="bn"?"সকল সার্ভিস | ডিজিটাল পয়েন্ট":"All Services | Digital Point"):path==="/about"?(language==="bn"?"আমাদের সম্পর্কে | ডিজিটাল পয়েন্ট":"About Digital Point"):path==="/contact"?(language==="bn"?"যোগাযোগ | ডিজিটাল পয়েন্ট":"Contact Digital Point"):path==="/policies"?(language==="bn"?"নীতিমালা | ডিজিটাল পয়েন্ট":"Policies | Digital Point"):path==="/privacy-policy"?(language==="bn"?"গোপনীয়তা নীতি | ডিজিটাল পয়েন্ট":"Privacy Policy | Digital Point"):path==="/terms-conditions"?(language==="bn"?"শর্তাবলি | ডিজিটাল পয়েন্ট":"Terms & Conditions | Digital Point"):path==="/return-policy"?(language==="bn"?"রিটার্ন নীতি | ডিজিটাল পয়েন্ট":"Return Policy | Digital Point"):path==="/refund-policy"?(language==="bn"?"রিফান্ড নীতি | ডিজিটাল পয়েন্ট":"Refund Policy | Digital Point"):path==="/cancellation-policy"?(language==="bn"?"বাতিল নীতি | ডিজিটাল পয়েন্ট":"Cancellation Policy | Digital Point"):path==="/shipping-delivery-policy"?(language==="bn"?"ডেলিভারি নীতি | ডিজিটাল পয়েন্ট":"Shipping Policy | Digital Point"):path==="/service-policy"?(language==="bn"?"সার্ভিস নীতি | ডিজিটাল পয়েন্ট":"Service Policy | Digital Point"):path==="/warranty-policy"?(language==="bn"?"ওয়ারেন্টি নীতি | ডিজিটাল পয়েন্ট":"Warranty Policy | Digital Point"):path==="/"?(tx(settings.seo?.title,language)||"Digital Point"):(tx(settings.storeName,language)||"Digital Point"));
  const desc=item?(tx(item.seoDescription,language)||tx(item.shortDescription||item.description,language)||name):(path==="/products"?(language==="bn"?"কম্পিউটার, ল্যাপটপ, প্রিন্টার ও প্রয়োজনীয় এক্সেসরিজ কিনুন ডিজিটাল পয়েন্ট থেকে।":"Shop computers, laptops, printers and accessories at Digital Point."):path==="/services"?(language==="bn"?"প্রিন্ট, ফটোকপি, স্ক্যান, টাইপিং ও অনলাইন ডিজিটাল সেবা নিন।":"Explore printing, photocopy, scanning, typing and digital services."):path==="/about"?(language==="bn"?"ডিজিটাল পয়েন্টের পরিচিতি, আমাদের কাজ ও গ্রাহকসেবার লক্ষ্য সম্পর্কে জানুন।":"Learn about Digital Point, our work and customer service."):path==="/contact"?(language==="bn"?"পণ্য, অর্ডার ও ডিজিটাল সেবা সম্পর্কে জানতে ডিজিটাল পয়েন্টের সঙ্গে যোগাযোগ করুন।":"Contact Digital Point for products, orders and digital services."):path==="/privacy-policy"?"ডিজিটাল পয়েন্টের ওয়েবসাইটে গ্রাহকের তথ্য কীভাবে ব্যবহৃত ও সুরক্ষিত হয় তা জানুন।":path==="/shipping-delivery-policy"?"ডিজিটাল পয়েন্টের ডেলিভারি এলাকা, সময় ও চার্জ সংক্রান্ত নীতিমালা পড়ুন।":path==="/return-policy"?"পণ্য ফেরত ও পরিবর্তনের নিয়ম জানতে ডিজিটাল পয়েন্টের রিটার্ন নীতি পড়ুন।":path==="/refund-policy"?"অর্থ ফেরত সংক্রান্ত শর্ত ও প্রক্রিয়া জানতে ডিজিটাল পয়েন্টের রিফান্ড নীতি পড়ুন।":path==="/warranty-policy"?"পণ্যের ওয়ারেন্টি ও গ্যারান্টি সংক্রান্ত শর্তাবলি পড়ুন।":path==="/service-policy"?"ডিজিটাল পয়েন্টের ডিজিটাল ও প্রিন্টিং সার্ভিসের শর্তাবলি জানুন।":tx(settings.seo?.description,language)||"Digital Point — Computer Products & Digital Services");
  const canonical=ORIGIN+path, image=abs(item?.image||settings.seo?.socialImage||settings.logo||"/digital-point-original.webp");
  document.title=title; document.documentElement.lang=language==="bn"?"bn":"en";
  const put=(selector,key,value,attr)=>{let n=document.head.querySelector(selector);if(!n){n=document.createElement("meta");n.setAttribute(attr,key);document.head.appendChild(n);}n.setAttribute("content",value);};
  let d=document.querySelector('meta[name="description"]');if(!d){d=document.createElement("meta");d.name="description";document.head.appendChild(d);}d.content=desc;
  [["og:title",title],["og:description",desc],["og:url",canonical],["og:image",image],["og:type",item&&prod?"product":"website"]].forEach(([k,v])=>put('meta[property="'+k+'"]',k,v,"property"));
  [["twitter:title",title],["twitter:description",desc],["twitter:image",image]].forEach(([k,v])=>put('meta[name="'+k+'"]',k,v,"name"));
  let c=document.querySelector('link[rel="canonical"]');if(!c){c=document.createElement("link");c.rel="canonical";document.head.appendChild(c);}c.href=canonical;
  const crumbs=[{"@type":"ListItem",position:1,name:tx(settings.storeName,language)||"Digital Point",item:ORIGIN+"/"}];
  if(prod||serv)crumbs.push({"@type":"ListItem",position:2,name:prod?"Products":"Services",item:ORIGIN+(prod?"/products":"/services")});
  if(item)crumbs.push({"@type":"ListItem",position:crumbs.length+1,name:name,item:canonical});
  const graph=[{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:crumbs}];
  if(item&&prod)graph.push({"@context":"https://schema.org","@type":"Product",name,description:desc,image:item.image?[abs(item.image)]:undefined,sku:item.sku||undefined,offers:{"@type":"Offer",price:Number(item.price||0),priceCurrency:"BDT",availability:Number(item.stock||0)>0?"https://schema.org/InStock":"https://schema.org/OutOfStock",url:canonical}});
  if(item&&serv)graph.push({"@context":"https://schema.org","@type":"Service",name,description:desc,provider:{"@type":"Organization",name:"Digital Point",url:ORIGIN},url:canonical});
  let sc=document.getElementById("dp-seo-jsonld");if(!sc){sc=document.createElement("script");sc.id="dp-seo-jsonld";sc.type="application/ld+json";document.head.appendChild(sc);}sc.textContent=JSON.stringify(graph);
 },[loc.pathname,params.id,language,settings]);
 return null;
}
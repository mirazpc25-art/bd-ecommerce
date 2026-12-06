import { useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import products from "../data/products.json";
import services from "../data/services.json";
const ORIGIN = "https://digital-point-shop.pages.dev";
const tx = (v,l) => typeof v === "object" && v ? v[l] || v.bn || v.en || "" : v || "";
const abs = v => v ? new URL(v, ORIGIN).href : "";
export default function SeoHead() {
 const loc=useLocation(), params=useParams(), {language}=useLanguage(), {settings}=useSiteSettings();
 useEffect(()=>{
  const path=loc.pathname, prod=path.startsWith("/products/"), serv=path.startsWith("/services/");
  const list=prod?products:services, item=(prod||serv)?list.find(x=>String(x.id)===params.id||String(x.slug)===params.id):null;
  const name=item?tx(item.name,language):"";
  const title=item?(tx(item.seoTitle,language)||name+" | Digital Point"):(path==="/products"?"All Products | Digital Point":path==="/services"?"All Services | Digital Point":path==="/"?tx(settings.seo?.title,language)||"Digital Point":tx(settings.storeName,language)||"Digital Point");
  const desc=item?(tx(item.seoDescription,language)||tx(item.shortDescription||item.description,language)||name):(path==="/products"?"কম্পিউটার পণ্য ও এক্সেসরিজ দেখুন।":path==="/services"?"প্রিন্টিং ও ডিজিটাল সেবাসমূহ দেখুন।":tx(settings.seo?.description,language)||"Digital Point — Computer Products & Digital Services");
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
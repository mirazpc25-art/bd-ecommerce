import { createContext, useContext, useEffect, useMemo, useState } from "react";
const CommerceContext = createContext(null);
const read = (key, fallback=[]) => { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } };
export function CommerceProvider({ children }) {
 const [productCart,setProductCart]=useState(()=>read("dp-product-cart"));
 const [serviceCart,setServiceCart]=useState(()=>read("dp-service-cart"));
 const [wishlist,setWishlist]=useState(()=>read("dp-wishlist"));
 const [comparison,setComparison]=useState(()=>read("dp-comparison"));
 const [recentlyViewed,setRecentlyViewed]=useState(()=>read("dp-recently-viewed"));
 const [notice,setNotice]=useState("");
 useEffect(()=>{localStorage.setItem("dp-product-cart",JSON.stringify(productCart));},[productCart]);
 useEffect(()=>{localStorage.setItem("dp-service-cart",JSON.stringify(serviceCart));},[serviceCart]);
 useEffect(()=>{localStorage.setItem("dp-wishlist",JSON.stringify(wishlist));},[wishlist]);
 useEffect(()=>{localStorage.setItem("dp-comparison",JSON.stringify(comparison));},[comparison]);
 useEffect(()=>{localStorage.setItem("dp-recently-viewed",JSON.stringify(recentlyViewed));},[recentlyViewed]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(""),2600);return()=>clearTimeout(timer);},[notice]);
 const addItem=(kind,item)=>{const setter=kind==="product"?setProductCart:setServiceCart;setter(current=>{const id=String(item.id);const found=current.find(x=>String(x.id)===id);return found?current.map(x=>String(x.id)===id?{...x,quantity:x.quantity+1}:x):[...current,{...item,quantity:1}];});setNotice("কার্টে যোগ হয়েছে");};
 const updateQuantity=(kind,id,quantity)=>{const setter=kind==="product"?setProductCart:setServiceCart;setter(current=>quantity<=0?current.filter(x=>String(x.id)!==String(id)):current.map(x=>String(x.id)===String(id)?{...x,quantity}:x));};
 const removeItem=(kind,id)=>updateQuantity(kind,id,0);
 const clearCart=kind=>(kind==="product"?setProductCart:setServiceCart)([]);
 const toggleWishlist=item=>setWishlist(current=>current.some(x=>String(x.id)===String(item.id))?current.filter(x=>String(x.id)!==String(item.id)):[item,...current]);
 const toggleComparison=item=>setComparison(current=>current.some(x=>String(x.id)===String(item.id))?current.filter(x=>String(x.id)!==String(item.id)):current.length>=4?current:[...current,item]);
 const recordView=item=>setRecentlyViewed(current=>[item,...current.filter(x=>String(x.id)!==String(item.id))].slice(0,8));
 const value=useMemo(()=>({productCart,serviceCart,wishlist,comparison,recentlyViewed,notice,setNotice,addItem,updateQuantity,removeItem,clearCart,toggleWishlist,toggleComparison,recordView}),[productCart,serviceCart,wishlist,comparison,recentlyViewed,notice]);
 return <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>;
}
export function useCommerce(){const context=useContext(CommerceContext);if(!context)throw new Error("useCommerce must be used inside CommerceProvider");return context;}

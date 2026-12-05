import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useCommerce } from "../context/CommerceContext";

export default function Cart({ kind }) {
  const { language, t } = useLanguage();
  const { productCart, serviceCart, updateQuantity, removeItem } = useCommerce();
  const items = kind === "product" ? productCart : serviceCart;
  const title = kind === "product" ? t("পণ্যের কার্ট", "Product cart") : t("সার্ভিসের কার্ট", "Service cart");
  const base = kind === "product" ? "/products" : "/services";
  const checkout = kind === "product" ? "/checkout/products" : "/checkout/services";
  const total = items.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0);
  const nameOf = (item) => typeof item.name === "object" ? item.name[language] || item.name.bn || item.name.en : item.name;

  return (
    <section className="container-shell py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{t("আপনার নির্বাচিত আইটেমগুলো এখানে দেখুন।", "Review the items you selected.")}</p>
      {!items.length ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 px-6 py-14 text-center">
          <ShoppingBag className="mx-auto text-brand-500" size={42} />
          <h2 className="mt-4 font-bold text-slate-800">{t("কার্ট এখনো খালি", "Your cart is empty")}</h2>
          <p className="mt-2 text-sm text-slate-500">{t("পছন্দের আইটেম যোগ করে এখানে ফিরে আসুন।", "Add items and come back here.")}</p>
          <Link to={base} className="mt-5 inline-flex rounded-xl bg-brand-500 px-5 py-3 font-bold text-white">{t("দেখুন", "Browse now")}</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="grid content-start gap-3">
            {items.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 p-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-50 text-brand-600">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <ShoppingBag size={25} />}
                </div>
                <div className="min-w-0 flex-1"><h2 className="font-bold text-slate-900">{nameOf(item)}</h2><p className="mt-1 text-sm text-brand-700">৳{Number(item.price || 0).toLocaleString("en-BD")}</p></div>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-1">
                  <button type="button" aria-label="Decrease quantity" onClick={() => updateQuantity(kind, item.id, item.quantity - 1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"><Minus size={15} /></button>
                  <span className="min-w-5 text-center text-sm font-bold">{item.quantity}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => updateQuantity(kind, item.id, item.quantity + 1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"><Plus size={15} /></button>
                </div>
                <button type="button" aria-label="Remove item" onClick={() => removeItem(kind, item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
              </article>
            ))}
          </div>
          <aside className="h-fit rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900">{t("অর্ডার সারাংশ", "Order summary")}</h2>
            <div className="mt-4 flex justify-between text-sm text-slate-500"><span>{t("আইটেম", "Items")}</span><span>{items.reduce((n, item) => n + item.quantity, 0)}</span></div>
            <div className="mt-3 flex justify-between border-t border-slate-100 pt-4 font-extrabold text-slate-900"><span>{t("সাবটোটাল", "Subtotal")}</span><span className="text-brand-700">৳{total.toLocaleString("en-BD")}</span></div>
            <p className="mt-3 text-xs leading-5 text-slate-400">{t("ডেলিভারি চার্জ ঠিকানা অনুযায়ী চেকআউটে জানানো হবে।", "Delivery fee is shown at checkout based on your address.")}</p>
            <Link to={checkout} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-600">{t("চেকআউট করুন", "Proceed to checkout")} <ArrowRight size={16} /></Link>
          </aside>
        </div>
      )}
    </section>
  );
}

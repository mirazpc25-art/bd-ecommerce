import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import bangladeshLocations from "../data/bangladesh-locations.json";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, LoaderCircle, MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useCommerce } from "../context/CommerceContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import InvoiceDownloads from "../components/InvoiceDownloads";
import { trackEvent, toAnalyticsItem } from "../utils/analytics";

const money = (value) => `৳${Number(value || 0).toLocaleString("en-BD")}`;
const localized = (value, language) => typeof value === "object" && value !== null
  ? value[language] || value.bn || value.en || ""
  : value || "";

export default function Checkout({ kind }) {
  const { language, t } = useLanguage();
  const { productCart, serviceCart, combinedCart, clearCart } = useCommerce();
  const { settings, refresh } = useSiteSettings();
  useEffect(() => { refresh(); }, [refresh]);
  const operations = settings.operations || {};
  const paymentMethods = operations.paymentMethods || { cod: true };
  const customerAccess = operations.customerAccess || { guestCheckout: true };
  const items = kind === "combined" ? combinedCart : kind === "product" ? productCart : serviceCart;
  const hasProducts = items.some(item => (item.itemType || kind) === "product");
  const productItems = items.filter(item => (item.itemType || kind) === "product");
  const serviceItems = items.filter(item => (item.itemType || kind) === "service");
  const [form, setForm] = useState({
    name: "", phone: "", alternativePhone: "", email: "", deliveryArea: "insideDhaka",
    district: "ঢাকা", area: "", address: "", note: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [paymentReference, setPaymentReference] = useState("");
  const checkoutTracked = useRef(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const dhakaDistrict = bangladeshLocations.districts.find((district) => district.bnName === "ঢাকা");
  const outsideDistricts = bangladeshLocations.districts.filter((district) => district.bnName !== "ঢাকা");
  const selectedDistrict = form.deliveryArea === "insideDhaka"
    ? dhakaDistrict
    : outsideDistricts.find((district) => district.bnName === form.district);
  const availableAreas = selectedDistrict?.upazilas || [];

  const [customerLoggedIn, setCustomerLoggedIn] = useState(false);
  const requestStorageKey = "dp-pending-checkout-request:" + kind + ":" + items.map(item => `${item.itemType || kind}:${item.id}:${item.quantity}`).sort().join("|");
  const [requestId, setRequestId] = useState(() => {
    try { let value = sessionStorage.getItem(requestStorageKey); if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(requestStorageKey, value); } return value; }
    catch { return crypto.randomUUID(); }
  });

  useLayoutEffect(() => {
    if (success) window.scrollTo(0, 0);
  }, [success]);

  useEffect(() => {
    const available = [
      ...(paymentMethods.cod !== false ? ["COD"] : []),
      ...(paymentMethods.bkash ? ["BKASH"] : []),
      ...(paymentMethods.nagad ? ["NAGAD"] : [])
    ];
    if (available.length && !available.includes(paymentMethod)) setPaymentMethod(available[0]);
  }, [paymentMethods.cod, paymentMethods.bkash, paymentMethods.nagad, paymentMethod]);


  useEffect(() => {
    let active = true;
    fetch("/api/customer/me")
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!active || !data?.customer) return;
        const customer = data.customer;
        setCustomerLoggedIn(true);
        const savedDistrict = bangladeshLocations.districts.find((district) =>
          district.bnName === customer.district ||
          district.name.toLowerCase() === String(customer.district || "").toLowerCase()
        );
        const savedArea = savedDistrict?.upazilas.find((area) =>
          area.bnName === customer.area ||
          area.name.toLowerCase() === String(customer.area || "").toLowerCase()
        );
        setForm(current => ({
          ...current,
          name: customer.name || current.name,
          phone: customer.phone || current.phone,
          email: customer.email || current.email,
          deliveryArea: savedDistrict?.bnName === "ঢাকা" ? "insideDhaka" : savedDistrict ? "outsideDhaka" : current.deliveryArea,
          district: savedDistrict?.bnName || current.district,
          area: savedArea?.bnName || "",
          address: customer.address || current.address
        }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (items.length && !checkoutTracked.current) {
      checkoutTracked.current = true;
      const checkoutValue = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
      trackEvent("begin_checkout", { currency: "BDT", value: checkoutValue, items: items.map(item => toAnalyticsItem(item, item.itemType || kind)) });
    }
  }, [items.length]);

\n  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [items]
  );
  const productSubtotal = productItems.reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||0),0);
  const serviceSubtotal = serviceItems.reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||0),0);
  const productDiscount = productItems.reduce((sum,item)=>sum+Math.max(0,Number(item.oldPrice||0)-Number(item.price||0))*Number(item.quantity||0),0);
  const serviceDiscount = serviceItems.reduce((sum,item)=>sum+Math.max(0,Number(item.oldPrice||0)-Number(item.price||0))*Number(item.quantity||0),0);
  const discountTotal = productDiscount + serviceDiscount;
  const deliverySettings = settings.delivery || {};
  const configuredFee = form.deliveryArea === "insideDhaka" ? deliverySettings.insideDhaka : deliverySettings.outsideDhaka;
  const shippingSettings = operations.shipping || {};
  const baseDeliveryFee = configuredFee !== null && configuredFee !== undefined && configuredFee !== "" && Number.isFinite(Number(configuredFee)) ? Number(configuredFee) : null;
  const freeShippingThreshold = Number(shippingSettings.freeShippingThreshold || 0);
  const bundleDiscount = items.filter(item=>item.bundleId).reduce((sum,item)=>{const group=items.filter(x=>x.bundleId===item.bundleId);if(group[0]!==item)return sum;const bundlePrice=Number(settings.bundles?.find(x=>String(x.id)===String(item.bundleId))?.price||0);return sum+Math.max(0,group.reduce((n,x)=>n+Number(x.price||0)*Number(x.quantity||0),0)-bundlePrice);},0);
  const couponDiscount = appliedCoupon ? Math.min(Math.max(0,productSubtotal-bundleDiscount), appliedCoupon.discount || 0) : 0;
  const deliveryFee = !hasProducts ? 0 : shippingSettings.enabled === false ? null
    : baseDeliveryFee === null ? null
    : freeShippingThreshold > 0 && productSubtotal - bundleDiscount - couponDiscount >= freeShippingThreshold ? 0 : baseDeliveryFee;
  const total = subtotal - bundleDiscount - couponDiscount + (deliveryFee ?? 0);
  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) { setAppliedCoupon(null); setCouponMessage("কুপন কোড লিখুন।"); return; }
    setCouponBusy(true); setCouponMessage("");
    try {
      const response = await fetch("/api/promotions"); const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "কুপন যাচাই করা যায়নি।");
      const coupon = (data.coupons || []).find(x => String(x.code).toUpperCase() === code);
      if (!coupon) throw new Error("কুপন কোডটি সঠিক নয় অথবা বর্তমানে চালু নেই।");
      if (productSubtotal - bundleDiscount < Number(coupon.minOrder || 0)) throw new Error("এই কুপনে ন্যূনতম পণ্যের মূল্য " + money(coupon.minOrder) + " হতে হবে।");
      let discount = coupon.type === "percent" ? Math.floor((productSubtotal - bundleDiscount) * Number(coupon.value || 0) / 100) : Number(coupon.value || 0);
      if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) discount = Math.min(discount, Number(coupon.maxDiscount) || 0);
      discount = Math.max(0, Math.min(productSubtotal - bundleDiscount, discount));
      if (!discount) throw new Error("এই অর্ডারে কুপনের ছাড় প্রযোজ্য নয়।");
      setAppliedCoupon({ code, discount }); setCouponMessage("কুপন প্রয়োগ হয়েছে। ছাড় " + money(discount));
    } catch (e) { setAppliedCoupon(null); setCouponMessage(e.message); }
    finally { setCouponBusy(false); }
  };
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  useEffect(() => {
    if (form.area && !availableAreas.some((area) => area.bnName === form.area)) {
      setForm((current) => ({ ...current, area: "" }));
    }
  }, [form.area, form.deliveryArea, form.district]);


  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    if (deliveryFee === null) return setError(t("Website Settings থেকে ডেলিভারি চার্জ নির্ধারণ করা হয়নি। Admin Panel > Website Settings-এ চার্জ সেট করুন।", "Delivery charges are not configured in Website Settings."));
    if (!items.length) return setError(t("আপনার কার্ট খালি।", "Your cart is empty."));
    if (customerAccess.guestCheckout === false && !customerLoggedIn) return setError(t("অর্ডার করতে আগে Customer Account-এ লগইন করুন।", "Please log in to your customer account before ordering."));
    if (paymentMethod === "BKASH" && !paymentMethods.bkash || paymentMethod === "NAGAD" && !paymentMethods.nagad || paymentMethod === "COD" && paymentMethods.cod === false) return setError(t("নির্বাচিত পেমেন্ট পদ্ধতি বর্তমানে চালু নেই।", "The selected payment method is unavailable."));
    if (paymentMethod !== "COD" && !paymentReference.trim()) return setError(t("Transaction ID / Payment Reference লিখুন।", "Enter your transaction ID / payment reference."));
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      return setError(t("সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন।", "Enter a valid 11-digit Bangladesh mobile number."));
    }
    if (!form.name.trim() || !form.address.trim() || !form.area.trim()) {
      return setError(t("নাম, এলাকা ও পূর্ণ ঠিকানা পূরণ করুন।", "Please complete your name, area and full address."));
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartType: kind === "combined" ? (hasProducts && serviceItems.length ? "mixed" : hasProducts ? "product" : "service") : kind,
          customer: {
            name: form.name.trim(), phone: form.phone.trim(), alternativePhone: form.alternativePhone.trim(), email: form.email.trim(),
            district: form.district.trim(), area: form.area.trim(), address: form.address.trim()
          },
          deliveryArea: form.deliveryArea,
          note: form.note.trim(),
          paymentMethod,
          paymentReference: paymentReference.trim(),
          couponCode: appliedCoupon?.code || "",
          clientRequestId: requestId,
          items: items.map(({ id, quantity, itemType, price, bundleId }) => ({ id: String(id), quantity: Number(quantity), itemType: itemType || kind, expectedPrice: Number(price), ...(bundleId ? { bundleId } : {}) }))
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        if (response.status === 409 && data.code === "REQUEST_CONFLICT") {
          const nextRequestId = crypto.randomUUID();
          try { sessionStorage.setItem(requestStorageKey, nextRequestId); } catch {}
          setRequestId(nextRequestId);
        }
        throw new Error(data.message || t("অর্ডার পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।", "Could not submit the order. Please try again."));
      }
      const confirmedOrder = data.order || {};
      trackEvent("purchase", {
        transaction_id: String(confirmedOrder.orderId || confirmedOrder.id || data.orderId || data.id || requestId),
        currency: "BDT",
        value: Number(confirmedOrder.total ?? total),
        shipping: Number(confirmedOrder.deliveryFee ?? deliveryFee ?? 0),
        coupon: confirmedOrder.couponCode || appliedCoupon?.code || undefined,
        items: items.map(item => toAnalyticsItem(item, item.itemType || kind))
      });
      setSuccess({ ...data, customer: { ...form }, orderedItems: confirmedOrder.items || items.map(item => ({ ...item })), subtotal: confirmedOrder.subtotal ?? subtotal, discountTotal: confirmedOrder.discountTotal ?? discountTotal, couponDiscount: confirmedOrder.couponDiscount ?? couponDiscount, bundleDiscount: confirmedOrder.bundleDiscount ?? bundleDiscount, couponCode: confirmedOrder.couponCode || appliedCoupon?.code || "", deliveryFee: confirmedOrder.deliveryFee ?? deliveryFee, total: confirmedOrder.total ?? total, paymentMethod, invoiceDate: new Date().toISOString(), estimatedDelivery: confirmedOrder.deliveryEstimate || [hasProducts ? (form.deliveryArea === "insideDhaka" ? shippingSettings.estimatedDaysInsideDhaka : shippingSettings.estimatedDaysOutsideDhaka) : "", ...serviceItems.map(item => localized(item.deliveryTime, language)).filter(Boolean)].filter(Boolean).join(" · ") });
      try { sessionStorage.removeItem(requestStorageKey); } catch {}
      setRequestId(crypto.randomUUID());
      clearCart(kind === "combined" ? "combined" : kind);
    } catch (err) {
      setError(err.message || t("সার্ভারের সাথে সংযোগ করা যায়নি।", "Could not connect to the server."));
    } finally {
      setSubmitting(false);
    }
  };

  if (customerAccess.guestCheckout === false && !customerLoggedIn && !success) return <section className="container-shell py-16 text-center"><div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-extrabold text-slate-900">{t("অর্ডার করতে লগইন প্রয়োজন","Login required to order")}</h1><p className="mt-3 text-sm text-slate-500">{t("Guest Checkout বন্ধ রয়েছে। অর্ডার করতে আপনার Customer Account-এ লগইন করুন।","Guest checkout is disabled. Please log in to your customer account.")}</p><Link to="/account" className="mt-5 inline-flex rounded-xl bg-brand-600 px-5 py-3 font-bold text-white">{t("লগইন করুন","Log in")}</Link></div></section>;

  if (success) return (
    <section className="container-shell py-14">
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-xl shadow-emerald-900/5">
        <CheckCircle2 className="mx-auto text-emerald-500" size={58} />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{t("অর্ডার সফলভাবে গ্রহণ করা হয়েছে!", "Your order has been received!")}</h1>
        <p className="mt-2 text-sm text-slate-500">{t("আপনার অর্ডার নম্বর:", "Your order number:")} <strong className="text-slate-900">{success.orderId}</strong></p>
        <p className="mt-3 text-sm leading-6 text-slate-600">{t("অর্ডার নিশ্চিত করতে আমাদের টিম আপনার সাথে যোগাযোগ করবে।", "Our team will contact you to confirm the order.")}</p>
        <div className="mt-6 rounded-2xl border border-slate-200 p-4 text-left text-sm">
          <div className="flex justify-between gap-3"><span className="text-slate-500">{t("অর্ডার স্ট্যাটাস","Order status")}</span><strong>{success.status || "Pending"}</strong></div>
          <div className="mt-2 flex justify-between gap-3"><span className="text-slate-500">{t("গ্রাহক","Customer")}</span><strong>{success.customer?.name}</strong></div>
          <div className="mt-2 flex justify-between gap-3"><span className="text-slate-500">{t("মোবাইল","Mobile")}</span><strong>{success.customer?.phone}</strong></div>
          {success.customer?.alternativePhone && <div className="mt-2 flex justify-between gap-3"><span className="text-slate-500">{t("বিকল্প নম্বর","Alternative phone")}</span><strong>{success.customer.alternativePhone}</strong></div>}
          <p className="mt-3 border-t pt-3 font-bold">{t("অর্ডার করা আইটেম","Ordered items")}</p>
          {(success.orderedItems || []).map(item => <div key={(item.itemType||kind)+item.id} className="mt-2 flex justify-between gap-3"><span>{(item.itemType||kind)==="service"?t("সার্ভিস","Service"):t("পণ্য","Product")} · {localized(item.name, language)} × {item.quantity}</span><strong>{money(Number(item.price || 0) * item.quantity)}</strong></div>)}
          <div className="mt-3 space-y-2 border-t pt-3">
            <div className="flex justify-between"><span>{t("সাবটোটাল","Subtotal")}</span><span>{money(success.subtotal)}</span></div>
            {success.bundleDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>Bundle ছাড়</span><span>−{money(success.bundleDiscount)}</span></div>}
            {success.couponDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>Coupon ({success.couponCode})</span><span>−{money(success.couponDiscount)}</span></div>}
            {success.discountTotal > 0 && <div className="flex justify-between text-emerald-700"><span>{t("মূল্য ছাড়","Price discount")}</span><span>{money(Math.max(0,success.discountTotal-(success.bundleDiscount||0)-(success.couponDiscount||0)))}</span></div>}
            <div className="flex justify-between"><span>{t("ডেলিভারি চার্জ","Delivery charge")}</span><span>{money(success.deliveryFee)}</span></div>
            <div className="flex justify-between font-extrabold"><span>{t("সর্বমোট","Total payable")}</span><span>{money(success.total)}</span></div>
          </div>
          <p className="mt-3 border-t pt-3">{t("পেমেন্ট","Payment")}: <strong>{success.paymentMethod}</strong></p>
          <p className="mt-1">{t("ডেলিভারি ঠিকানা","Delivery address")}: {[success.customer?.area, success.customer?.district, success.customer?.address].filter(Boolean).join(", ")}</p>
          {success.estimatedDelivery && <p className="mt-1">{t("সম্ভাব্য ডেলিভারি সময়","Estimated delivery")}: <strong>{success.estimatedDelivery}</strong></p>}
        </div>
        <InvoiceDownloads order={success} language={language} kind={kind} t={t} />
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to={kind === "service" ? "/services" : "/products"} className="inline-flex rounded-xl bg-brand-500 px-6 py-3 font-bold text-white">{t("কেনাকাটা চালিয়ে যান", "Continue shopping")}</Link>{kind==="combined" && <Link to="/services" className="inline-flex rounded-xl border border-slate-200 px-6 py-3 font-bold text-slate-700">{t("সার্ভিস দেখুন","Browse services")}</Link>}<Link to="/" className="inline-flex rounded-xl border border-slate-200 px-6 py-3 font-bold text-slate-700">{t("হোমে ফিরে যান", "Back to home")}</Link></div>
      </div>
    </section>
  );

  if (!items.length) return (
    <section className="container-shell py-16 text-center">
      <PackageCheck className="mx-auto text-brand-500" size={46} />
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{t("কার্ট খালি", "Your cart is empty")}</h1>
      <Link to={kind === "product" ? "/products" : "/services"} className="mt-5 inline-flex rounded-xl bg-brand-500 px-5 py-3 font-bold text-white">{t("আইটেম দেখুন", "Browse items")}</Link>
    </section>
  );

  return (
    <section className="container-shell py-4 sm:py-6">
      <Link to={kind === "combined" ? "/cart" : kind === "product" ? "/cart/products" : "/cart/services"} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> {t("কার্টে ফিরে যান", "Back to cart")}</Link>
      <div className="mt-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{t("Checkout", "Checkout")}</h1>
        <p className="mt-1 text-sm text-slate-500">{t("আপনার তথ্য দিয়ে অর্ডার সম্পন্ন করুন।", "Enter your details to place the order.")}</p>
      </div>

      <form onSubmit={submitOrder} className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-4">
            <h2 className="text-lg font-extrabold text-slate-900">{t("গ্রাহকের তথ্য", "Customer information")}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">{t("আপনার নাম *", "Full name *")}<input required name="name" value={form.name} onChange={update} autoComplete="name" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder={t("সম্পূর্ণ নাম", "Your full name")} /></label>
              <label className="text-sm font-semibold text-slate-700">{t("মোবাইল নম্বর *", "Mobile number *")}<input required name="phone" value={form.phone} onChange={update} inputMode="numeric" autoComplete="tel" maxLength={11} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="01XXXXXXXXX" /></label>
              <label className="text-sm font-semibold text-slate-700">{t("বিকল্প মোবাইল নম্বর (ঐচ্ছিক)", "Alternative mobile (optional)")}<input name="alternativePhone" value={form.alternativePhone} onChange={update} inputMode="numeric" maxLength={11} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500" placeholder="01XXXXXXXXX" /></label>
              <label className="text-sm font-semibold text-slate-700">{t("ইমেইল (ঐচ্ছিক)", "Email (optional)")}<input type="email" name="email" value={form.email} onChange={update} autoComplete="email" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="name@example.com" /></label>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><MapPin size={19} className="text-brand-600" /> {t("ডেলিভারি ঠিকানা", "Delivery address")}</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className={`cursor-pointer rounded-xl border p-3 ${form.deliveryArea === "insideDhaka" ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
                <input type="radio" name="deliveryArea" value="insideDhaka" checked={form.deliveryArea === "insideDhaka"} onChange={() => setForm(current => ({ ...current, deliveryArea: "insideDhaka", district: "ঢাকা", area: "" }))} className="mr-2 accent-brand-600" />
                <span className="text-sm font-bold text-slate-800">{t("ঢাকার ভিতরে", "Inside Dhaka")}</span>
              </label>
              <label className={`cursor-pointer rounded-xl border p-3 ${form.deliveryArea === "outsideDhaka" ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
                <input type="radio" name="deliveryArea" value="outsideDhaka" checked={form.deliveryArea === "outsideDhaka"} onChange={() => setForm(current => ({ ...current, deliveryArea: "outsideDhaka", district: "", area: "" }))} className="mr-2 accent-brand-600" />
                <span className="text-sm font-bold text-slate-800">{t("ঢাকার বাইরে", "Outside Dhaka")}</span>
              </label>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                {t("জেলা *", "District *")}
                <select
                  required
                  name="district"
                  value={form.deliveryArea === "insideDhaka" ? "ঢাকা" : form.district}
                  disabled={form.deliveryArea === "insideDhaka"}
                  onChange={(event) => setForm(current => ({ ...current, district: event.target.value, area: "" }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-brand-500 disabled:bg-slate-100 disabled:text-slate-600"
                >
                  {form.deliveryArea === "insideDhaka" ? (
                    <option value="ঢাকা">{t("ঢাকা", "Dhaka")}</option>
                  ) : (
                    <>
                      <option value="">{t("জেলা নির্বাচন করুন", "Select district")}</option>
                      {outsideDistricts.map((district) => (
                        <option key={district.name} value={district.bnName}>{district.bnName}</option>
                      ))}
                    </>
                  )}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                {t("এলাকা/থানা *", "Area / Thana *")}
                <select
                  required
                  name="area"
                  value={form.area}
                  disabled={!selectedDistrict || !availableAreas.length}
                  onChange={update}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-brand-500 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="">{t("এলাকা/থানা নির্বাচন করুন", "Select area / thana")}</option>
                  {availableAreas.map((area) => (
                    <option key={area.name} value={area.bnName}>{area.bnName}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">{t("সম্পূর্ণ ঠিকানা *", "Full address *")}<textarea required name="address" value={form.address} onChange={update} rows={2} autoComplete="street-address" className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500" placeholder={t("বাসা/রোড/ব্লক/ল্যান্ডমার্কসহ লিখুন", "House, road, block and nearby landmark")} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">{t("অতিরিক্ত নির্দেশনা (ঐচ্ছিক)", "Order note (optional)")}<textarea name="note" value={form.note} onChange={update} rows={1} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-brand-500" placeholder={t("ডেলিভারি সংক্রান্ত কোনো নির্দেশনা থাকলে লিখুন", "Any delivery instructions")} /></label>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">{t("অর্ডার সারাংশ", "Order summary")}</h2>
          <div className="mt-3 max-h-44 space-y-2 overflow-auto">
            {items.map((item) => <div key={(item.itemType||kind)+item.id} className="flex justify-between gap-3 text-sm"><span className="min-w-0 flex-1 text-slate-600"><span className="mr-1 text-[10px] font-bold">{(item.itemType||kind)==="service"?t("সার্ভিস","Service"):t("পণ্য","Product")}</span>{localized(item.name, language)} <span className="text-slate-400">× {item.quantity}</span></span><strong className="shrink-0 text-slate-800">{money(Number(item.price || 0) * item.quantity)}</strong></div>)}
          </div>
          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm">{kind==="combined"&&<><div className="flex justify-between"><span>{t("পণ্যের সাবটোটাল","Product subtotal")}</span><span>{money(productSubtotal)}</span></div><div className="flex justify-between"><span>{t("সার্ভিস সাবটোটাল","Service subtotal")}</span><span>{money(serviceSubtotal)}</span></div></>}
            <div className="flex justify-between text-slate-500"><span>{t("সাবটোটাল", "Subtotal")}</span><span>{money(subtotal)}</span></div>
            {discountTotal > 0 && <><div className="flex justify-between font-semibold text-emerald-700"><span>{t("পণ্যে ছাড়","Product discount")}</span><span>−{money(productDiscount)}</span></div><div className="flex justify-between font-semibold text-emerald-700"><span>{t("সার্ভিসে ছাড়","Service discount")}</span><span>−{money(serviceDiscount)}</span></div></>}
            {bundleDiscount > 0 && <div className="flex justify-between font-semibold text-emerald-700"><span>Bundle ছাড়</span><span>−{money(bundleDiscount)}</span></div>}
            {couponDiscount > 0 && <div className="flex justify-between font-semibold text-emerald-700"><span>Coupon ({appliedCoupon?.code})</span><span>−{money(couponDiscount)}</span></div>}
            <div className="flex justify-between text-slate-500"><span>{t("ডেলিভারি চার্জ", "Delivery charge")}</span><span>{!hasProducts ? money(0) : deliveryFee === null ? t("নির্ধারণ করা হয়নি", "Not set") : money(deliveryFee)}</span></div>
            {hasProducts && shippingSettings.enabled !== false && <p className="text-xs leading-5 text-slate-500">{(form.deliveryArea === "insideDhaka" ? shippingSettings.estimatedDaysInsideDhaka : shippingSettings.estimatedDaysOutsideDhaka) || ""} {localized(shippingSettings.note,language)}</p>}
            {hasProducts && shippingSettings.enabled === false && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{t("ডেলিভারি সাময়িকভাবে বন্ধ রয়েছে।","Delivery is temporarily unavailable.")}</p>}
            {deliveryFee === 0 && freeShippingThreshold > 0 && <p className="text-xs font-semibold text-emerald-700">{t("আপনার অর্ডারে Free Delivery প্রযোজ্য হয়েছে।","Free delivery applied to your order.")}</p>}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900"><span>{t("সর্বমোট পরিশোধযোগ্য", "Total payable")}</span><span className="text-brand-700">{money(total)}</span></div>
          </div>
          {(hasProducts && deliveryFee === null) && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{t("ডেলিভারি চার্জ লোড করা যাচ্ছে না। চার্জ নিশ্চিত না হওয়া পর্যন্ত অর্ডার নেওয়া হবে না।", "Delivery fee is unavailable. Orders cannot be submitted until it is loaded.")}</p>}
          {hasProducts && <section className="mt-3 rounded-xl border border-slate-200 p-3">
            <h3 className="text-sm font-extrabold text-slate-800">কুপন কোড</h3>
            <div className="mt-2 flex gap-2"><input value={couponCode} onChange={e=>{setCouponCode(e.target.value.toUpperCase());setAppliedCoupon(null);setCouponMessage("");}} placeholder="কুপন কোড লিখুন" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm uppercase"/><button type="button" onClick={applyCoupon} disabled={couponBusy} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{couponBusy?"যাচাই...":"Apply"}</button></div>
            {couponMessage && <p className={`mt-2 text-xs ${appliedCoupon?"text-emerald-700":"text-rose-600"}`}>{couponMessage}</p>}
            {appliedCoupon && <button type="button" onClick={()=>{setAppliedCoupon(null);setCouponCode("");setCouponMessage("কুপন সরানো হয়েছে।");}} className="mt-1 text-xs font-semibold text-rose-600">কুপন সরান</button>}
          </section>}
          <section className="mt-3 rounded-xl border border-slate-200 p-3">
            <h3 className="text-sm font-extrabold text-slate-800">{t("পেমেন্ট পদ্ধতি","Payment method")}</h3>
            <div className="mt-2 space-y-1.5">
              {paymentMethods.cod !== false && <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="radio" name="paymentMethod" checked={paymentMethod==="COD"} onChange={()=>setPaymentMethod("COD")}/>Cash on Delivery</label>}
              {paymentMethods.bkash && <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="radio" name="paymentMethod" checked={paymentMethod==="BKASH"} onChange={()=>setPaymentMethod("BKASH")}/>bKash (Manual)</label>}
              {paymentMethods.nagad && <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="radio" name="paymentMethod" checked={paymentMethod==="NAGAD"} onChange={()=>setPaymentMethod("NAGAD")}/>Nagad (Manual)</label>}
              {paymentMethods.bkash && paymentMethod==="BKASH" && <p className="rounded-lg bg-pink-50 p-3 text-xs leading-5 text-slate-700">bKash নম্বর: <strong>{operations.paymentAccounts?.bkash || "দোকানের সাথে যোগাযোগ করুন"}</strong><br/>পেমেন্ট সম্পন্ন করে নিচে Transaction ID দিন।</p>}
              {paymentMethods.nagad && paymentMethod==="NAGAD" && <p className="rounded-lg bg-orange-50 p-3 text-xs leading-5 text-slate-700">Nagad নম্বর: <strong>{operations.paymentAccounts?.nagad || "দোকানের সাথে যোগাযোগ করুন"}</strong><br/>পেমেন্ট সম্পন্ন করে নিচে Transaction ID দিন।</p>}
              {paymentMethod!=="COD" && <label className="block text-xs font-semibold text-slate-600">Transaction ID / Payment Reference *<input required value={paymentReference} onChange={e=>setPaymentReference(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" placeholder="যেমন: TXN123456"/></label>}
              {!paymentMethods.cod && !paymentMethods.bkash && !paymentMethods.nagad && <p className="text-xs text-rose-600">কোনো পেমেন্ট পদ্ধতি চালু নেই। দোকানের সাথে যোগাযোগ করুন।</p>}
            </div>
          </section>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={submitting || (hasProducts && deliveryFee === null) || (paymentMethods.cod === false && !paymentMethods.bkash && !paymentMethods.nagad)} type="submit" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 font-bold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? <><LoaderCircle size={18} className="animate-spin" />{t("অর্ডার পাঠানো হচ্ছে...", "Submitting...")}</> : t("অর্ডার জমা দিন", "Submit order")}
          </button>
          <p className="mt-2 text-center text-[11px] leading-4 text-slate-400">{t("অর্ডার জমা দেওয়ার পর ফোনে নিশ্চিত করা হতে পারে।", "We may call to confirm your order.")}</p>
        </aside>
      </form>
    </section>
  );
}

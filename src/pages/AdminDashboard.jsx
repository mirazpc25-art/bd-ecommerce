import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import CatalogManager from "../components/admin/CatalogManager";
import ActivityLog from "../components/admin/ActivityLog";
import AdminSecurity from "../components/admin/AdminSecurity";
import WebsiteSettings from "../components/admin/WebsiteSettings";
import BannerManager from "../components/admin/BannerManager";
import PromotionsManager from "../components/admin/PromotionsManager";
import BlogManager from "../components/admin/BlogManager";
import InvoiceDownloads from "../components/InvoiceDownloads";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { CategoryManager, InventoryManager, ReportsManager, CustomersManager } from "../components/admin/AdminExtraSections";
import {
  Activity, ArrowDownToLine, ArrowUpRight, Bell, Box, CheckCircle2, Clock3, LayoutDashboard, Tag,
  AlertTriangle, BadgeCheck, BriefcaseBusiness, CircleX, Layers, LogOut, Menu, Package, PackageX, RefreshCw, Search, Settings, ShieldCheck, ShoppingBag, Truck, X, BookOpen, ImagePlus
} from "lucide-react";

const STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
const statusText = {
  Pending: "অপেক্ষমাণ", Confirmed: "নিশ্চিত", Processing: "প্রসেসিং",
  Shipped: "পাঠানো হয়েছে", Delivered: "ডেলিভারি সম্পন্ন", Cancelled: "বাতিল"
};
const money = value => "৳" + Number(value || 0).toLocaleString("en-BD");
const dateText = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
};

function StatusPill({ status }) {
  const colors = {
    Pending: "bg-amber-50 text-amber-700", Confirmed: "bg-sky-50 text-sky-700",
    Processing: "bg-violet-50 text-violet-700", Shipped: "bg-indigo-50 text-indigo-700",
    Delivered: "bg-emerald-50 text-emerald-700", Cancelled: "bg-rose-50 text-rose-700"
  };
  return <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${colors[status] || "bg-slate-100 text-slate-600"}`}>{statusText[status] || status}</span>;
}

function Login({ onLogin }) {
  const { language, setLanguage, t } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  const [password, setPassword] = useState("");
  const [passwordEntryEnabled, setPasswordEntryEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "লগইন করা যায়নি।");
      setPassword("");
      onLogin();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
    <form onSubmit={submit} autoComplete="off" className="w-full max-w-md rounded-xl border border-white/10 bg-white p-7 shadow-2xl sm:p-9">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 p-2"><img src={settings.logo || "/digital-point-original.webp?v=2"} alt={`${storeName} logo`} className="h-full w-full object-contain"/></div>
      <div className="mt-6 flex items-center justify-between gap-3"><p className="text-xs font-extrabold uppercase tracking-[.2em] text-emerald-600">{storeName}</p><button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600">{language === "bn" ? "EN" : "বাংলা"}</button></div>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
      <p className="mt-2 text-sm text-slate-500">অ্যাডমিন প্যানেলে প্রবেশ করতে পাসওয়ার্ড দিন।</p>
      <label className="mt-7 block text-sm font-bold text-slate-700">Admin Password
        <input type="password" name="admin-login-password" autoComplete="new-password" readOnly={!passwordEntryEnabled} onFocus={() => setPasswordEntryEnabled(true)} autoCapitalize="none" spellCheck={false} required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50" placeholder="আপনার অ্যাডমিন পাসওয়ার্ড"/>
      </label>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <button disabled={busy} className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-3.5 font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60">{busy ? "যাচাই হচ্ছে..." : "নিরাপদে প্রবেশ করুন"}</button>
      <Link to="/" className="mt-5 block text-center text-sm font-semibold text-slate-500 hover:text-emerald-600">← ওয়েবসাইটে ফিরে যান</Link>
    </form>
  </div>;
}

export default function AdminDashboard() {
  const { language, setLanguage, t } = useLanguage();
  const { settings } = useSiteSettings();
  const storeName = settings.storeName?.[language] || settings.storeName?.bn || "Digital Point";
  useEffect(() => { document.title = t("ডিজিটাল পয়েন্ট", "Digital Point"); }, [language, t]);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const activePage = pathname.endsWith("/orders") ? "orders" : pathname.endsWith("/settings") ? "settings" : pathname.endsWith("/banners") ? "banners" : pathname.endsWith("/products") ? "products" : pathname.endsWith("/services") ? "services" : pathname.endsWith("/categories") ? "categories" : pathname.endsWith("/inventory") ? "inventory" : pathname.endsWith("/customers") ? "customers" : pathname.endsWith("/reports") ? "reports" : pathname.endsWith("/activity") ? "activity" : pathname.endsWith("/security") ? "security" : pathname.endsWith("/promotions") ? "promotions" : pathname.endsWith("/blog") ? "blog" : "overview";
  const pageTitle = ({orders:"Orders",settings:"Website Settings",banners:"Homepage Banners",products:"Products",services:"Services",categories:"Categories",inventory:"Inventory",customers:"Customers",reports:"Sales & Reports",activity:"Activity Log",security:"Admin Security",promotions:"Promotions",blog:"Blog Management"})[activePage] || "Dashboard Overview";
  const [authenticated, setAuthenticated] = useState(null);
  const [orders, setOrders] = useState([]);
  const [catalogCounts, setCatalogCounts] = useState({ products: 0, services: 0, categories: 0, lowStock: 0, outOfStock: 0 });
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState("");
  const [orderUpdateError, setOrderUpdateError] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const ordersSectionRef = useRef(null);
  const settingsSectionRef = useRef(null);
  const knownOrderIdsRef = useRef(null);
  const [notificationPermission, setNotificationPermission] = useState(() => typeof window !== "undefined" && "Notification" in window ? window.Notification.permission : "unsupported");
  const [deliverySettings, setDeliverySettings] = useState({ insideDhaka: 0, outsideDhaka: 0 });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");

  const checkAuth = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/login");
      const data = await response.json();
      setAuthenticated(Boolean(data.authenticated));
    } catch { setAuthenticated(false); }
  }, []);

  const loadDeliverySettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsMessage("");
    try {
      const response = await fetch("/api/admin/settings");
      const data = await response.json();
      if (response.status === 401) { setAuthenticated(false); return; }
      if (!response.ok || !data.success) throw new Error(data.message || "সেটিংস লোড করা যায়নি।");
      setDeliverySettings({
        insideDhaka: Number(data.settings?.insideDhaka ?? 0),
        outsideDhaka: Number(data.settings?.outsideDhaka ?? 0)
      });
    } catch (err) {
      setSettingsMessage(err.message);
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  const saveDeliverySettings = async (event) => {
    event.preventDefault();
    setSettingsSaving(true);
    setSettingsMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: deliverySettings })
      });
      const data = await response.json();
      if (response.status === 401) { setAuthenticated(false); return; }
      if (!response.ok || !data.success) throw new Error(data.message || "সেটিংস সংরক্ষণ করা যায়নি।");
      setDeliverySettings(data.settings);
      setSettingsMessage("ডেলিভারি চার্জ সফলভাবে সংরক্ষণ হয়েছে। এখন থেকে নতুন অর্ডার ফর্মে এই চার্জ দেখাবে।");
    } catch (err) {
      setSettingsMessage(err.message);
    } finally {
      setSettingsSaving(false);
    }
  };

  const loadCatalogCounts = useCallback(async () => { try { const response = await fetch("/api/admin/catalog"); const data = await response.json(); if (!response.ok || !data.success) return; const products = data.catalog?.products || []; const services = data.catalog?.services || []; const productCategories = data.catalog?.productCategories || []; const serviceCategories = data.catalog?.serviceCategories || []; setCatalogCounts({ products: products.length, services: services.length, categories: productCategories.length + serviceCategories.length, lowStock: products.filter(p => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= 5).length, outOfStock: products.filter(p => Number(p.stock || 0) <= 0).length }); } catch {} }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/orders");
      const data = await response.json();
      if (response.status === 401) { setAuthenticated(false); return; }
      if (!response.ok || !data.success) throw new Error(data.message || "অর্ডার লোড করা যায়নি।");
      setOrders(data.orders || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);
  useEffect(() => { if (authenticated) { loadOrders(); loadDeliverySettings(); loadCatalogCounts(); } }, [authenticated, loadOrders, loadDeliverySettings, loadCatalogCounts]);

  useEffect(() => {
    if (!authenticated || settings.operations?.notificationsEnabled === false || !("Notification" in window)) return;
    let active = true;
    const checkNewOrders = async (notify) => {
      try {
        const response = await fetch("/api/admin/orders");
        const data = await response.json();
        if (!active || !response.ok || !data.success) return;
        const current = data.orders || [];
        const ids = new Set(current.map(order => String(order.orderId)));
        if (knownOrderIdsRef.current && notify && window.Notification.permission === "granted") {
          const added = current.filter(order => !knownOrderIdsRef.current.has(String(order.orderId)));
          added.forEach(order => {
            const notification = new window.Notification("Digital Point: নতুন অর্ডার", {
              body: (order.customer?.name || "নতুন গ্রাহক") + " · " + order.orderId + " · " + money(order.total),
              tag: String(order.orderId)
            });
            notification.onclick = () => { window.focus(); navigate("/admin/orders"); notification.close(); };
          });
        }
        knownOrderIdsRef.current = ids;
      } catch { /* Keep admin usable if notification polling fails. */ }
    };
    checkNewOrders(false);
    const timer = window.setInterval(() => checkNewOrders(true), 45000);
    return () => { active = false; window.clearInterval(timer); };
  }, [authenticated, settings.operations?.notificationsEnabled, navigate]);

  const enableNotifications = async () => {
    if (!("Notification" in window)) { setNotificationPermission("unsupported"); return; }
    const permission = await window.Notification.requestPermission();
    setNotificationPermission(permission);
  };

  const filtered = useMemo(() => orders.filter(order => {
    const text = [order.orderId, order.customer?.name, order.customer?.phone, order.customer?.area].join(" ").toLowerCase();
    const created = new Date(order.createdAt);
    const fromOk = !dateFrom || (Number.isFinite(created.getTime()) && created >= new Date(dateFrom + "T00:00:00"));
    const toOk = !dateTo || (Number.isFinite(created.getTime()) && created <= new Date(dateTo + "T23:59:59"));
    return (filter === "All" || order.status === filter) && text.includes(query.toLowerCase()) && fromOk && toOk;
  }), [orders, filter, query, dateFrom, dateTo]);

  const stats = useMemo(() => ({
    total: orders.length,
    pending: orders.filter(o => o.status === "Pending").length,
    confirmed: orders.filter(o => o.status === "Confirmed").length,
    cancelled: orders.filter(o => o.status === "Cancelled").length,
    processing: orders.filter(o => ["Confirmed", "Processing", "Shipped"].includes(o.status)).length,
    delivered: orders.filter(o => o.status === "Delivered").length,
    revenue: orders.filter(o => o.status !== "Cancelled").reduce((sum, o) => sum + Number(o.total || 0), 0)
  }), [orders]);

  const updateOrderMeta = async (order, fields) => { setUpdating(order.orderId); try { const response = await fetch("/api/admin/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.orderId, ...fields }) }); const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.message || "অর্ডার আপডেট হয়নি।"); const updated = { ...order, ...fields }; setOrders(current => current.map(item => item.orderId === order.orderId ? updated : item)); setSelected(current => current?.orderId === order.orderId ? updated : current); setError(""); } catch (err) { setError(err.message); } finally { setUpdating(""); } };

  const exportOrdersCsv = () => { const rows = [["Order ID","Date","Customer","Phone","Type","Status","Payment Status","Payment Method","Subtotal","Delivery Fee","Total","Admin Note"], ...filtered.map(o => [o.orderId,o.createdAt,o.customer?.name,o.customer?.phone,o.cartType,o.status,o.paymentStatus||"Unpaid",o.paymentMethod,o.subtotal,o.deliveryFee,o.total,o.adminNote||""])]; const csv="\uFEFF"+rows.map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n"); const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); const a=document.createElement("a"); a.href=url; a.download="digital-point-orders.csv"; a.click(); URL.revokeObjectURL(url); };

  const updateStatus = async (order, status) => {
    setUpdating(order.orderId);
    setOrderUpdateError("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.orderId, status })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Status পরিবর্তন হয়নি।");
      const updated = { ...order, ...(data.order || {}), status };
      setOrders(current => current.map(item => item.orderId === order.orderId ? updated : item));
      setSelected(current => current?.orderId === order.orderId ? updated : current);
      setOrderUpdateError(data.warning || "");
    } catch (err) {
      setOrderUpdateError(err.message || "অর্ডারের Status পরিবর্তন করা যায়নি।");
    } finally { setUpdating(""); }
  };

  const logout = async () => {
    setLogoutBusy(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/login", { method: "DELETE" });
      if (!response.ok) throw new Error("লগআউট সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
      setOrders([]);
      setSelected(null);
      setAuthenticated(false);
      navigate("/admin", { replace: true });
    } catch (err) {
      setLogoutError(err.message || "লগআউট করার সময় সমস্যা হয়েছে।");
    } finally {
      setLogoutBusy(false);
    }
  };

  if (authenticated === null) return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white"><RefreshCw className="animate-spin" size={25}/><span className="ml-3">লোড হচ্ছে...</span></div>;
  if (!authenticated) return <Login onLogin={() => setAuthenticated(true)}/>;

  const nav = <div className="flex h-full flex-col">
    <div className="flex items-center gap-3 border-b border-white/10 px-5 py-6">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#19c7a2] p-1.5"><img src={settings.logo || "/digital-point-original.webp?v=2"} alt={`${storeName} logo`} className="h-full w-full object-contain"/></div>
      <div><p className="font-extrabold text-white">{storeName}</p><p className="text-xs text-slate-400">Admin Panel</p></div>
      <button onClick={() => setMobileNav(false)} className="ml-auto text-slate-400 lg:hidden"><X/></button>
    </div>
    <div className="px-4 pt-6 text-[10px] font-extrabold uppercase tracking-[.2em] text-slate-500">Management</div>
    <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-4">
      <button onClick={() => { setMobileNav(false); navigate("/admin"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "overview" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><LayoutDashboard size={18}/> Overview</button>
      <button onClick={() => { setFilter("All"); setMobileNav(false); navigate("/admin/orders"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "orders" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Package size={18}/> Orders <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs">{orders.length}</span></button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/products"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "products" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Package size={18}/> Products</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/services"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "services" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><ShoppingBag size={18}/> Services</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/categories"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "categories" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Box size={18}/> Categories</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/inventory"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "inventory" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Truck size={18}/> Inventory</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/customers"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "customers" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Activity size={18}/> Customers</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/activity"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "activity" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Activity size={18}/> Activity Log</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/reports"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "reports" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><ArrowUpRight size={18}/> Reports</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/security"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "security" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><ShieldCheck size={18}/> Security</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/promotions"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "promotions" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Tag size={18}/> Promotions</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/banners"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "banners" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><ImagePlus size={18}/> Homepage Banners</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/blog"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "blog" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><BookOpen size={18}/> Blog</button>
      <button onClick={() => { setMobileNav(false); navigate("/admin/settings"); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activePage === "settings" ? "bg-emerald-400/10 font-bold text-emerald-300" : "font-semibold text-slate-300 hover:bg-white/5"}`}><Settings size={18}/> Website Settings</button>
    </div>    <div className="mt-auto border-t border-white/10 p-4">
      <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><ShieldCheck size={18}/></div><div><p className="text-sm font-bold text-white">Administrator</p><p className="text-xs text-slate-400">নিরাপদ সেশন</p></div></div>
      <button onClick={() => { if (window.confirm("আপনি কি অ্যাডমিন প্যানেল থেকে লগআউট করতে চান? নিশ্চিত করলে আপনাকে লগইন পেজে নিয়ে যাওয়া হবে।")) logout(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-rose-400/10 hover:text-rose-300"><LogOut size={17}/> Logout</button>
    </div>
  </div>;

  return <div className="min-h-screen bg-slate-50 lg:flex">
    <aside className="hidden w-64 shrink-0 bg-slate-950 lg:fixed lg:inset-y-0 lg:block">{nav}</aside>
    {mobileNav && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close menu" onClick={() => setMobileNav(false)} className="absolute inset-0 bg-slate-950/60"/><aside className="relative h-full w-[min(82vw,300px)] bg-slate-950">{nav}</aside></div>}
    <main className="min-w-0 flex-1 lg:ml-64">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:px-7">
        <div className="flex items-center gap-3"><button onClick={() => setMobileNav(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={21}/></button><div><h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">{pageTitle}</h1><p className="hidden text-xs text-slate-500 sm:block">{activePage === "orders" ? "সব অর্ডার দেখুন ও Status পরিবর্তন করুন" : activePage === "settings" ? "ওয়েবসাইটের নাম, লোগো, যোগাযোগ, SEO ও ডেলিভারি সেটিংস পরিচালনা করুন" : "আপনার অনলাইন শপের সার্বিক চিত্র"}</p></div></div>
        <button type="button" onClick={() => setLanguage(language === "bn" ? "en" : "bn")} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">{language === "bn" ? "EN" : "বাংলা"}</button>
        {settings.operations?.notificationsEnabled !== false && <button type="button" onClick={enableNotifications} title="নতুন অর্ডারের Browser Notification চালু করুন" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Bell size={16}/><span className="hidden sm:inline">{notificationPermission === "granted" ? "Notification On" : "Enable Alerts"}</span></button>}
        <button onClick={activePage === "settings" ? loadDeliverySettings : activePage === "overview" || activePage === "orders" ? loadOrders : () => window.location.reload()} disabled={activePage === "settings" ? settingsLoading : loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={(activePage === "settings" ? settingsLoading : loading) ? "animate-spin" : ""}/><span className="hidden sm:inline">Refresh</span></button>
      </header>
      <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-7">
        {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700"><span>{error}</span><button onClick={() => setError("")}><X size={17}/></button></div>}
        {activePage === "overview" && <>
<div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-emerald-600">স্বাগতম</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">আপনার ব্যবসার সারাংশ</h2><p className="mt-1 text-sm text-slate-500">অর্ডার ও বিক্রির সর্বশেষ তথ্য এক জায়গায়</p></div><span className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-sm"><Activity size={14} className="mr-1 inline"/> Live data from Google Sheets</span></div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {label:"মোট পণ্য",value:catalogCounts.products,icon:Package,tint:"bg-sky-50 text-sky-600"},
            {label:"মোট সার্ভিস",value:catalogCounts.services,icon:BriefcaseBusiness,tint:"bg-violet-50 text-violet-600"},
            {label:"মোট ক্যাটাগরি",value:catalogCounts.categories,icon:Layers,tint:"bg-indigo-50 text-indigo-600"},
            {label:"Confirmed",value:stats.confirmed,icon:BadgeCheck,tint:"bg-blue-50 text-blue-600"},
            {label:"Delivered",value:stats.delivered,icon:CheckCircle2,tint:"bg-emerald-50 text-emerald-600"},
            {label:"Cancelled",value:stats.cancelled,icon:CircleX,tint:"bg-rose-50 text-rose-600"},
            {label:"Low Stock",value:catalogCounts.lowStock,icon:AlertTriangle,tint:"bg-amber-50 text-amber-600"},
            {label:"Out of Stock",value:catalogCounts.outOfStock,icon:PackageX,tint:"bg-orange-50 text-orange-600"}
          ].map(card=><div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold text-slate-500">{card.label}</span><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tint}`}><card.icon size={20}/></span></div><p className="mt-4 text-2xl font-extrabold text-slate-900">{card.value}</p></div>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "মোট অর্ডার", value: stats.total, icon: ShoppingBag, tint: "bg-sky-50 text-sky-600", hint: "সব অর্ডার" },
            { label: "নতুন Pending", value: stats.pending, icon: Clock3, tint: "bg-amber-50 text-amber-600", hint: "অপেক্ষমাণ অর্ডার" },
            { label: "প্রসেসিং", value: stats.processing, icon: Truck, tint: "bg-violet-50 text-violet-600", hint: "চলমান অর্ডার" },
            { label: "মোট বিক্রয়", value: money(stats.revenue), icon: ArrowUpRight, tint: "bg-emerald-50 text-emerald-600", hint: "বাতিল বাদে অর্ডার মূল্য" }
          ].map(card => <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">{card.label}</span><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.tint}`}><card.icon size={20}/></span></div><p className="mt-4 text-2xl font-extrabold text-slate-900">{card.value}</p><p className="mt-1 text-xs text-slate-400">{card.hint}</p></div>)}
        </div>

        </>}
{activePage === "orders" && <>
<section ref={ordersSectionRef} id="admin-orders" className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div><h3 className="text-lg font-extrabold text-slate-900">সাম্প্রতিক অর্ডার</h3><p className="mt-1 text-xs text-slate-500">অর্ডার দেখুন এবং Status আপডেট করুন</p></div>
            <div className="flex flex-wrap gap-2">
              <input type="date" aria-label="শুরুর তারিখ" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} className="rounded-xl border px-3 py-2 text-xs"/>
              <input type="date" aria-label="শেষ তারিখ" value={dateTo} onChange={e=>setDateTo(e.target.value)} className="rounded-xl border px-3 py-2 text-xs"/>
              <button onClick={exportOrdersCsv} className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"><ArrowDownToLine size={14} className="mr-1 inline"/> CSV</button>
              <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="নাম / ফোন / Order ID" className="w-48 rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 sm:w-60"/></div>
              <select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500"><option value="All">সব Status</option>{STATUSES.map(s => <option key={s} value={s}>{statusText[s]}</option>)}</select>
            </div>
          </div>
          {loading ? <div className="p-12 text-center text-sm text-slate-500"><RefreshCw size={20} className="mx-auto mb-2 animate-spin"/>অর্ডার লোড হচ্ছে...</div> :
            filtered.length === 0 ? <div className="p-12 text-center"><Box size={34} className="mx-auto text-slate-300"/><p className="mt-3 font-bold text-slate-700">কোনো অর্ডার পাওয়া যায়নি</p><p className="mt-1 text-xs text-slate-400">নতুন অর্ডার এলে এখানে দেখা যাবে।</p></div> :
            <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs font-bold text-slate-500"><tr><th className="px-5 py-3">অর্ডার</th><th className="px-5 py-3">গ্রাহক</th><th className="px-5 py-3">তারিখ</th><th className="px-5 py-3">পরিমাণ</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(order => <tr key={order.orderId} className="hover:bg-slate-50/70"><td className="px-5 py-4"><button onClick={() => setSelected(order)} className="font-extrabold text-emerald-700 hover:underline">{order.orderId}</button><p className="mt-1 text-[11px] text-slate-400">{order.cartType === "mixed" ? "Product + Service" : order.cartType === "product" ? "Product" : "Service"}</p></td><td className="px-5 py-4"><p className="font-bold text-slate-800">{order.customer?.name}</p><p className="mt-1 text-xs text-slate-500">{order.customer?.phone}</p></td><td className="px-5 py-4 text-xs text-slate-500">{dateText(order.createdAt)}</td><td className="px-5 py-4 font-extrabold text-slate-800">{money(order.total)}</td><td className="px-5 py-4"><StatusPill status={order.status}/></td><td className="px-5 py-4"><button onClick={() => setSelected(order)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-emerald-300 hover:text-emerald-700">বিস্তারিত</button></td></tr>)}</tbody></table></div>
          }
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">দেখানো হচ্ছে {filtered.length} টি / মোট {orders.length} টি অর্ডার</div>
        </section>
        </>}
{activePage === "products" && <CatalogManager kind="products"/>}
{activePage === "services" && <CatalogManager kind="services"/>}
{activePage === "categories" && <CategoryManager/>}
{activePage === "inventory" && <InventoryManager/>}
{activePage === "customers" && <CustomersManager/>}
{activePage === "reports" && <ReportsManager orders={orders}/> }
{activePage === "activity" && <ActivityLog/>}
{activePage === "security" && <AdminSecurity/>}
{activePage === "promotions" && <PromotionsManager/>}
{activePage === "blog" && <BlogManager/>}
{activePage === "banners" && <BannerManager/>}
{activePage === "settings" && <>
<WebsiteSettings />
<section ref={settingsSectionRef} id="admin-settings" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Settings size={21}/></div>
            <div><h3 className="text-lg font-extrabold text-slate-900">Delivery Charge Settings</h3><p className="mt-1 text-sm text-slate-500">ঢাকার ভিতরে ও বাইরে ডেলিভারি চার্জ নির্ধারণ করুন। Save করলে নতুন Checkout-এ কার্যকর হবে।</p></div>
          </div>
          <form onSubmit={saveDeliverySettings} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-700">ঢাকার ভিতরে ডেলিভারি চার্জ (৳)
              <input type="number" min="0" max="100000" step="1" required disabled={settingsLoading || settingsSaving}
                value={deliverySettings.insideDhaka}
                onChange={e => setDeliverySettings(current => ({ ...current, insideDhaka: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50"/>
            </label>
            <label className="text-sm font-bold text-slate-700">ঢাকার বাইরে ডেলিভারি চার্জ (৳)
              <input type="number" min="0" max="100000" step="1" required disabled={settingsLoading || settingsSaving}
                value={deliverySettings.outsideDhaka}
                onChange={e => setDeliverySettings(current => ({ ...current, outsideDhaka: e.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50"/>
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button type="submit" disabled={settingsLoading || settingsSaving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60">
                {settingsSaving ? <RefreshCw size={16} className="animate-spin"/> : <CheckCircle2 size={16}/>}
                {settingsSaving ? "সংরক্ষণ হচ্ছে..." : "Save Settings"}
              </button>
              {settingsLoading && <span className="text-xs text-slate-400">সেটিংস লোড হচ্ছে...</span>}
            </div>
          </form>
          {settingsMessage && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${settingsMessage.includes("সফলভাবে") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{settingsMessage}</p>}
          <p className="mt-4 text-xs leading-5 text-slate-400">চার্জ ০ থেকে ১,০০,০০০ টাকার মধ্যে পূর্ণসংখ্যা হিসেবে দিন। নতুন অর্ডারে সংরক্ষিত চার্জ সার্ভার থেকে যাচাই করা হবে।</p>
        </section>
</>}
        <p className="pb-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} Digital Point · Admin Dashboard</p>
      </div>
    </main>

    {selected && <div className="fixed inset-0 z-[60] flex justify-end bg-slate-950/50" onClick={() => setSelected(null)}>
      <section id="admin-order-invoice" onClick={e => e.stopPropagation()} className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white p-5"><div><p className="text-xs font-bold text-emerald-600">ORDER DETAILS</p><h3 className="mt-1 text-lg font-extrabold text-slate-900">{selected.orderId}</h3></div><button onClick={() => setSelected(null)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X/></button></div>
        <div className="space-y-6 p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3"><StatusPill status={selected.status}/><span className="text-xs text-slate-400">{dateText(selected.createdAt)}</span></div>
          <div className="rounded-2xl border border-slate-100 p-4"><h4 className="font-extrabold text-slate-800">পেমেন্ট তথ্য</h4><p className="mt-2 text-sm text-slate-600">পদ্ধতি: <strong>{selected.paymentMethod || "COD"}</strong></p><p className="mt-1 text-sm text-slate-600">Payment Status: <strong>{selected.paymentStatus || "Unpaid"}</strong></p><label className="mt-3 block text-sm font-semibold">পেমেন্ট স্ট্যাটাস<select value={selected.paymentStatus || "Unpaid"} onChange={e=>updateOrderMeta(selected,{paymentStatus:e.target.value})} className="mt-1 w-full rounded-lg border p-2"><option>Unpaid</option><option>Pending Verification</option><option>Paid</option><option>Refunded</option></select></label>{selected.paymentReference && <p className="mt-1 break-all text-sm text-slate-600">Transaction ID: <strong>{selected.paymentReference}</strong></p>}</div>
          <div className="rounded-2xl bg-slate-50 p-4"><h4 className="font-extrabold text-slate-800">গ্রাহকের তথ্য</h4><p className="mt-3 font-bold text-slate-800">{selected.customer?.name}</p><p className="mt-1 text-sm text-slate-600">{selected.customer?.phone}</p><p className="mt-1 text-sm text-slate-600">{selected.customer?.email}</p><p className="mt-3 text-sm leading-6 text-slate-600">{selected.customer?.address}, {selected.customer?.area}, {selected.customer?.district}</p></div>
          <div><h4 className="mb-3 font-extrabold text-slate-800">অর্ডার আইটেম</h4><div className="space-y-3">{(selected.items || []).map((item, index) => <div key={item.id || index} className="flex justify-between gap-3 border-b border-slate-100 pb-3 text-sm"><div><p className="font-semibold text-slate-800">{typeof item.name === "object" ? (item.name.bn || item.name.en) : item.name}</p><p className="mt-1 text-xs text-slate-400">{item.itemType==="service"?"Service":"Product"} · {money(item.price)} × {item.quantity}</p></div><strong className="text-slate-800">{money(item.lineTotal)}</strong></div>)}</div></div>
          <div className="space-y-2 rounded-2xl border border-slate-100 p-4 text-sm"><div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{money(selected.subtotal)}</span></div>{selected.bundleDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>Bundle discount</span><span>−{money(selected.bundleDiscount)}</span></div>}{selected.couponDiscount > 0 && <div className="flex justify-between text-emerald-700"><span>Coupon ({selected.couponCode})</span><span>−{money(selected.couponDiscount)}</span></div>}<div className="flex justify-between text-slate-500"><span>Delivery fee</span><span>{selected.deliveryFee === "" || selected.deliveryFee == null ? "নিশ্চিত করতে হবে" : money(selected.deliveryFee)}</span></div><div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900"><span>Total</span><span>{money(selected.total)}</span></div></div>
          {selected.note && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800"><strong>কাস্টমারের নোট:</strong> {selected.note}</div>}
          <label className="block text-sm font-extrabold text-slate-800">Admin Note<textarea value={selected.adminNote || ""} onChange={e=>setSelected(current=>({...current,adminNote:e.target.value}))} rows="3" className="mt-2 w-full rounded-xl border p-3 text-sm font-normal" placeholder="শুধু অ্যাডমিনের জন্য নোট লিখুন"/><button type="button" onClick={()=>updateOrderMeta(selected,{adminNote:selected.adminNote||""})} className="mt-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">নোট সংরক্ষণ</button></label>
          <InvoiceDownloads order={{...selected, orderedItems:(selected.items || []).map(item=>({...item, price:item.price, lineTotal:item.lineTotal ?? Number(item.price || 0) * Number(item.quantity || 0)})), invoiceDate:selected.createdAt, deliveryFee:selected.deliveryFee, total:selected.total, subtotal:selected.subtotal, paymentMethod:selected.paymentMethod, status:selected.status}} language={language} kind={selected.cartType === "mixed" ? "combined" : selected.cartType || "product"} t={(bn,en)=>language === "bn" ? bn : en} />
          <div><label className="mb-2 block text-sm font-extrabold text-slate-800">অর্ডারের Status পরিবর্তন</label><select disabled={updating === selected.orderId} value={selected.status} onChange={e => updateStatus(selected, e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500">{STATUSES.map(status => <option key={status} value={status}>{statusText[status]}</option>)}</select>{updating === selected.orderId && <p className="mt-2 text-xs text-slate-500">আপডেট হচ্ছে...</p>}{orderUpdateError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{orderUpdateError}</p>}</div>
          <button onClick={() => setSelected(null)} className="w-full rounded-xl bg-slate-900 py-3 font-bold text-white">বন্ধ করুন</button>
        </div>
      </section>
    </div>}
    <style>{`@media print { body * { visibility: hidden !important; } #admin-order-invoice, #admin-order-invoice * { visibility: visible !important; } #admin-order-invoice { position: absolute; left: 0; top: 0; width: 100%; max-width: none; height: auto; overflow: visible; box-shadow: none; } #admin-order-invoice button, #admin-order-invoice select, #admin-order-invoice textarea { display: none !important; } }`}</style>
  </div>;
}

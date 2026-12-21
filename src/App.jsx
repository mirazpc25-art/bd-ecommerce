import { lazy, Suspense, useLayoutEffect } from "react";
import { useLanguage } from "./context/LanguageContext";
import { Routes, Route, useLocation } from "react-router-dom";
import AnalyticsTracker from "./components/AnalyticsTracker";
import AppExperience from "./components/AppExperience";
const SiteLayout = lazy(() => import("./layouts/SiteLayout"));
const Home = lazy(() => import("./pages/Home"));
const Products = lazy(() => import("./pages/Products"));
const Services = lazy(() => import("./pages/Services"));
const ItemDetails = lazy(() => import("./pages/ItemDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Compare = lazy(() => import("./pages/Compare"));
const OrderLookup = lazy(() => import("./pages/OrderLookup"));
const Account = lazy(() => import("./pages/Account"));
const InformationPages = lazy(() => import("./pages/InformationPages"));
const Blog = lazy(() => import("./pages/Blog"));
const DownloadApp = lazy(() => import("./pages/DownloadApp"));
const Faq = lazy(() => import("./pages/Faq"));
const GovernmentServices = lazy(() => import("./pages/GovernmentServices"));
const Tools = lazy(() => import("./pages/Tools"));
const ToolConverter = lazy(() => import("./pages/ToolConverter"));

function ScrollToTop() {
 const { pathname } = useLocation();
 useLayoutEffect(() => {
  window.scrollTo(0, 0);
 }, [pathname]);
 return null;
}
export default function App() {
 const { t } = useLanguage();
 return <><AnalyticsTracker/>{new URLSearchParams(window.location.search).get("app") === "1" && <AppExperience/>}<ScrollToTop/><Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-50"><div className="flex items-center gap-3 text-sm font-semibold text-slate-500"><span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600"/><span>{t("লোড হচ্ছে...", "Loading...")}</span></div></main>}>
  <Routes>
   <Route path="/admin" element={<AdminDashboard/>}/><Route path="/admin/orders" element={<AdminDashboard/>}/><Route path="/admin/settings" element={<AdminDashboard/>}/><Route path="/admin/banners" element={<AdminDashboard/>}/><Route path="/admin/products" element={<AdminDashboard/>}/><Route path="/admin/services" element={<AdminDashboard/>}/><Route path="/admin/categories" element={<AdminDashboard/>}/><Route path="/admin/inventory" element={<AdminDashboard/>}/><Route path="/admin/customers" element={<AdminDashboard/>}/><Route path="/admin/reports" element={<AdminDashboard/>}/><Route path="/admin/activity" element={<AdminDashboard/>}/><Route path="/admin/security" element={<AdminDashboard/>}/><Route path="/admin/promotions" element={<AdminDashboard/>}/><Route path="/admin/blog" element={<AdminDashboard/>}/>
   <Route element={<SiteLayout/>}>
    <Route path="/" element={<Home/>}/><Route path="/account" element={<Account/>}/><Route path="/download" element={<DownloadApp/>}/><Route path="/blog" element={<Blog/>}/><Route path="/blog/:slug" element={<Blog/>}/><Route path="/tools" element={<Tools/>}/><Route path="/tools/:tool" element={<ToolConverter/>}/><Route path="/government-services" element={<GovernmentServices/>}/><Route path="/government-services/:slug" element={<GovernmentServices/>}/>
    <Route path="/about" element={<InformationPages slug="about"/>}/><Route path="/contact" element={<InformationPages slug="contact"/>}/><Route path="/policies" element={<InformationPages slug="policies"/>}/><Route path="/faq" element={<Faq/>}/>
    <Route path="/privacy-policy" element={<InformationPages slug="privacy-policy"/>}/><Route path="/terms-conditions" element={<InformationPages slug="terms-conditions"/>}/><Route path="/return-policy" element={<InformationPages slug="return-policy"/>}/><Route path="/refund-policy" element={<InformationPages slug="refund-policy"/>}/><Route path="/cancellation-policy" element={<InformationPages slug="cancellation-policy"/>}/><Route path="/shipping-delivery-policy" element={<InformationPages slug="shipping-delivery-policy"/>}/><Route path="/service-policy" element={<InformationPages slug="service-policy"/>}/><Route path="/warranty-policy" element={<InformationPages slug="warranty-policy"/>}/>
    <Route path="/products" element={<Products/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/compare" element={<Compare/>}/><Route path="/order-lookup" element={<OrderLookup/>}/><Route path="/products/:id" element={<ItemDetails kind="product"/>}/><Route path="/services" element={<Services/>}/><Route path="/services/:id" element={<ItemDetails kind="service"/>}/>
    <Route path="/cart" element={<Cart kind="combined"/>}/><Route path="/checkout" element={<Checkout kind="combined"/>}/><Route path="/cart/products" element={<Cart kind="product"/>}/><Route path="/cart/services" element={<Cart kind="service"/>}/><Route path="/checkout/products" element={<Checkout kind="product"/>}/><Route path="/checkout/services" element={<Checkout kind="service"/>}/>
    <Route path="*" element={<NotFound/>}/>
   </Route>
  </Routes>
 </Suspense></>;
}
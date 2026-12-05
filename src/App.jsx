import { Routes, Route } from "react-router-dom";
import SiteLayout from "./layouts/SiteLayout";
import Home from "./pages/Home";
import Products from "./pages/Products";
import Services from "./pages/Services";
import ItemDetails from "./pages/ItemDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";
import Account from "./pages/Account";

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/orders" element={<AdminDashboard />} />
      <Route path="/admin/settings" element={<AdminDashboard />} />
      <Route path="/admin/products" element={<AdminDashboard />} />
      <Route path="/admin/services" element={<AdminDashboard />} />
      <Route path="/admin/categories" element={<AdminDashboard />} />
      <Route path="/admin/inventory" element={<AdminDashboard />} />
      <Route path="/admin/customers" element={<AdminDashboard />} />
      <Route path="/admin/reports" element={<AdminDashboard />} />
      <Route path="/admin/activity" element={<AdminDashboard />} />
      <Route path="/admin/security" element={<AdminDashboard />} />
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/account" element={<Account />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ItemDetails kind="product" />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ItemDetails kind="service" />} />
        <Route path="/cart/products" element={<Cart kind="product" />} />
        <Route path="/cart/services" element={<Cart kind="service" />} />
        <Route path="/checkout/products" element={<Checkout kind="product" />} />
        <Route path="/checkout/services" element={<Checkout kind="service" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

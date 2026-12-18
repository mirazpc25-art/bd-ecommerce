import { NavLink } from "react-router-dom";
import { Home, Package, BriefcaseBusiness, ShoppingCart } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useCommerce } from "../../context/CommerceContext";

export default function AppBottomNav() {
  const { t } = useLanguage();
  const { combinedCart } = useCommerce();
  const count = combinedCart.reduce((sum, item) => sum + item.quantity, 0);
  const items = [
    { to: "/", label: t("হোম", "Home"), Icon: Home, end: true },
    { to: "/products", label: t("পণ্য", "Products"), Icon: Package },
    { to: "/services", label: t("সার্ভিস", "Services"), Icon: BriefcaseBusiness },
    { to: "/cart", label: t("কার্ট", "Cart"), Icon: ShoppingCart, count },
  ];
  return (
    <nav aria-label="App navigation" className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto grid h-16 max-w-xl grid-cols-4">
        {items.map(({ to, label, Icon, end, count: badgeCount }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `relative flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors ${isActive ? "text-brand-700" : "text-slate-500 hover:text-brand-700"}`}>
            <span className="relative"><Icon size={21}/>{badgeCount > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[9px] text-white">{badgeCount}</span>}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

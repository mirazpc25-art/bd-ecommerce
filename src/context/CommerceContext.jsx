import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CommerceContext = createContext(null);
const readCart = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
};

export function CommerceProvider({ children }) {
  const [productCart, setProductCart] = useState(() => readCart("dp-product-cart"));
  const [serviceCart, setServiceCart] = useState(() => readCart("dp-service-cart"));

  useEffect(() => { localStorage.setItem("dp-product-cart", JSON.stringify(productCart)); }, [productCart]);
  useEffect(() => { localStorage.setItem("dp-service-cart", JSON.stringify(serviceCart)); }, [serviceCart]);

  const addItem = (kind, item) => {
    const setter = kind === "product" ? setProductCart : setServiceCart;
    setter((current) => {
      const id = String(item.id);
      const found = current.find((entry) => String(entry.id) === id);
      return found
        ? current.map((entry) => String(entry.id) === id ? { ...entry, quantity: entry.quantity + 1 } : entry)
        : [...current, { ...item, quantity: 1 }];
    });
  };
  const updateQuantity = (kind, id, quantity) => {
    const setter = kind === "product" ? setProductCart : setServiceCart;
    setter((current) => quantity <= 0
      ? current.filter((entry) => String(entry.id) !== String(id))
      : current.map((entry) => String(entry.id) === String(id) ? { ...entry, quantity } : entry));
  };
  const removeItem = (kind, id) => updateQuantity(kind, id, 0);
  const clearCart = (kind) => (kind === "product" ? setProductCart : setServiceCart)([]);
  const value = useMemo(() => ({ productCart, serviceCart, addItem, updateQuantity, removeItem, clearCart }), [productCart, serviceCart]);
  return <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>;
}

export function useCommerce() {
  const context = useContext(CommerceContext);
  if (!context) throw new Error("useCommerce must be used inside CommerceProvider");
  return context;
}
const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID || "";

let initialized = false;

export function initAnalytics() {
  if (typeof window === "undefined" || !/^G-[A-Z0-9]+$/.test(measurementId)) return false;
  if (initialized) return true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { send_page_view: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
  initialized = true;
  return true;
}

export function trackPageView(path) {
  if (!initAnalytics()) return;
  window.gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title
  });
}

export function trackEvent(eventName, params = {}) {
  if (!initAnalytics()) return;
  window.gtag("event", eventName, params);
}

export function toAnalyticsItem(item, itemType = "product") {
  return {
    item_id: String(item.id ?? item.sku ?? ""),
    item_name: typeof item.name === "string" ? item.name : item.name?.en || item.name?.bn || "Item",
    item_category: typeof item.category === "string" ? item.category : item.category?.en || item.category?.bn || itemType,
    item_brand: typeof item.brand === "string" ? item.brand : item.brand?.en || item.brand?.bn || undefined,
    price: Number(item.price || 0),
    quantity: Number(item.quantity || 1)
  };
}

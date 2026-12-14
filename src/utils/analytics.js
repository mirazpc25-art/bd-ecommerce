const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID || "";
const metaPixelId = "1910855853433826";

let analyticsInitialized = false;
let pixelInitialized = false;

export function initAnalytics() {
  if (typeof window === "undefined" || !/^G-[A-Z0-9]+$/.test(measurementId)) return false;
  if (analyticsInitialized) return true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { send_page_view: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
  analyticsInitialized = true;
  return true;
}

export function initMetaPixel() {
  if (typeof window === "undefined" || !metaPixelId) return false;
  if (pixelInitialized) return true;
  if (!window.fbq) {
    const fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  window.fbq("init", metaPixelId);
  pixelInitialized = true;
  return true;
}

export function trackPageView(path) {
  if (initAnalytics()) {
    window.gtag("event", "page_view", {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title
    });
  }
  if (initMetaPixel()) window.fbq("track", "PageView");
}

export function trackEvent(eventName, params = {}) {
  if (initAnalytics()) window.gtag("event", eventName, params);
  if (!initMetaPixel()) return;

  const items = Array.isArray(params.items) ? params.items : [];
  const contents = items.map(item => ({
    id: String(item.item_id || ""),
    quantity: Number(item.quantity || 1),
    item_price: Number(item.price || 0)
  }));
  const contentIds = contents.map(item => item.id).filter(Boolean);
  const value = Number(params.value || 0);
  const pixelParams = {
    content_type: "product",
    content_ids: contentIds,
    contents,
    currency: params.currency || "BDT",
    value
  };

  const pixelEvents = {
    view_item: "ViewContent",
    add_to_cart: "AddToCart",
    begin_checkout: "InitiateCheckout",
    purchase: "Purchase"
  };
  const pixelEvent = pixelEvents[eventName];
  if (pixelEvent) window.fbq("track", pixelEvent, pixelParams);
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

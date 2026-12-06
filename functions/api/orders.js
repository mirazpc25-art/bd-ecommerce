import { getCustomerSession, normalizeBangladeshPhone } from "../_utils/customer.js";
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export async function onRequestPost({ request, env }) {
  try {
    if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) {
      return json({ success: false, message: "অর্ডার সিস্টেমের নিরাপত্তা সেটআপ সম্পন্ন হয়নি।" }, 503);
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 100000) return json({ success: false, message: "অনুরোধটি অনেক বড়।" }, 413);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, message: "সঠিক অর্ডার তথ্য পাঠান।" }, 400);
    }

    const { cartType, customer, deliveryArea, note, paymentMethod, items } = body || {};
    if (!["product", "service"].includes(cartType)) return json({ success: false, message: "Invalid cart type." }, 400);
    if (!customer || !/^01[3-9]\d{8}$/.test(normalizeBangladeshPhone(customer.phone))) {
      return json({ success: false, message: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন।" }, 400);
    }
    if (!String(customer.name || "").trim() || !String(customer.address || "").trim() || !String(customer.area || "").trim()) {
      return json({ success: false, message: "গ্রাহকের প্রয়োজনীয় তথ্য পূরণ করুন।" }, 400);
    }
    if (!Array.isArray(items) || items.length < 1 || items.length > 50) return json({ success: false, message: "কার্টে সঠিক আইটেম নেই।" }, 400);

    const file = cartType === "product" ? "products.json" : "services.json";
    const catalogUrl = `https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/${file}`;
    const catalogResponse = await fetch(catalogUrl, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!catalogResponse.ok) return json({ success: false, message: "পণ্যের তালিকা যাচাই করা যাচ্ছে না।" }, 502);
    const catalog = await catalogResponse.json();
    const normalized = [];

    for (const requested of items) {
      const product = catalog.find((entry) => String(entry.id) === String(requested.id) || String(entry.slug) === String(requested.id));
      const quantity = Number(requested.quantity);
      if (!product || product.active === false || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return json({ success: false, message: "কার্টের একটি আইটেম বা পরিমাণ সঠিক নয়।" }, 400);
      }
      if (cartType === "service" && product.available === false) return json({ success: false, message: "এই সার্ভিসটি বর্তমানে পাওয়া যাচ্ছে না।" }, 409);
      if (cartType === "service" && product.priceType === "custom") return json({ success: false, message: "এই সার্ভিসের মূল্য জানতে আগে আমাদের সাথে যোগাযোগ করুন।" }, 400);
      const price = Number(product.price);
      if (!Number.isFinite(price) || price < 0) return json({ success: false, message: "এই আইটেমের মূল্য এখনো নির্ধারণ করা হয়নি।" }, 400);
      if (cartType === "product") {
        const availableStock = Number(product.stock ?? 0);
        if (!Number.isInteger(availableStock) || availableStock < quantity) {
          return json({ success: false, message: `\u201c${String(product.name?.bn || product.name?.en || product.name || "পণ্য")}\u201d পর্যাপ্ত স্টকে নেই। বর্তমান স্টক: ${Math.max(0, Number.isFinite(availableStock) ? availableStock : 0)}টি।` }, 409);
        }
      }
      const oldPrice = Number(product.oldPrice || 0);
      const discountPerUnit = Number.isFinite(oldPrice) && oldPrice > price ? oldPrice - price : 0;
      const purchasePrice = cartType === "product" && product.purchasePrice !== "" && product.purchasePrice !== null && product.purchasePrice !== undefined
        ? Number(product.purchasePrice) : null;
      if (cartType === "product" && purchasePrice !== null && (!Number.isFinite(purchasePrice) || purchasePrice < 0)) {
        return json({ success: false, message: "পণ্যের ক্রয়মূল্য সঠিক নয়। Admin Panel থেকে ক্রয়মূল্য যাচাই করুন।" }, 400);
      }
      normalized.push({
        id: String(product.id ?? product.slug),
        name: product.name,
        price,
        discountPerUnit,
        ...(cartType === "service" ? { deliveryTime: String(product.deliveryTime || "") } : {}),
        ...(cartType === "product" ? { purchasePrice } : {}),
        quantity,
        lineTotal: price * quantity
      });
    }

    const subtotal = normalized.reduce((sum, item) => sum + item.lineTotal, 0);
    const discountTotal = normalized.reduce((sum, item) => sum + item.discountPerUnit * item.quantity, 0);
    const settingsResponse = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getDeliverySettings", apiKey: env.ORDER_API_SECRET })
    });
    const settingsResult = await settingsResponse.json().catch(() => null);
    if (!settingsResponse.ok || !settingsResult?.success) {
      return json({ success: false, message: "ডেলিভারি চার্জ যাচাই করা যায়নি। পরে আবার চেষ্টা করুন।" }, 502);
    }
    const deliverySettings = settingsResult.settings || {};
    const selectedArea = deliveryArea === "outsideDhaka" ? "outsideDhaka" : "insideDhaka";
    let deliveryFee = Number(deliverySettings[selectedArea]);
    if (!Number.isInteger(deliveryFee) || deliveryFee < 0) {
      return json({ success: false, message: "ডেলিভারি চার্জ সঠিকভাবে সেট করা নেই।" }, 503);
    }
    const settingsResponsePublic = await fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/settings.json", { headers: { "Cache-Control": "no-cache" } });
    if (!settingsResponsePublic.ok) return json({ success: false, message: "দোকানের অর্ডার সেটিংস যাচাই করা যায়নি।" }, 502);
    const siteSettings = await settingsResponsePublic.json();
    const operations = siteSettings.operations || {};
    if (operations.maintenanceMode) return json({ success: false, message: "ওয়েবসাইটে সাময়িক রক্ষণাবেক্ষণ চলছে। এখন নতুন অর্ডার নেওয়া হচ্ছে না।" }, 503);
    const shippingSettings = operations.shipping || {};
    if (shippingSettings.enabled === false) return json({ success: false, message: "ডেলিভারি সাময়িকভাবে বন্ধ রয়েছে।" }, 503);
    const freeShippingThreshold = Number(shippingSettings.freeShippingThreshold || 0);
    if (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold) deliveryFee = 0;

    const customerSession = await getCustomerSession(request, env);
    const validCustomerSession = customerSession && customerSession.phone === normalizeBangladeshPhone(customer.phone);
    if (operations.customerAccess?.guestCheckout === false && !validCustomerSession) {
      return json({ success: false, message: "অর্ডার করতে Customer Account-এ লগইন করুন।" }, 403);
    }
    const selectedPayment = String(paymentMethod || "COD").toUpperCase();
    const enabledPayments = operations.paymentMethods || { cod: true };
    const paymentAllowed = selectedPayment === "COD" ? enabledPayments.cod !== false
      : selectedPayment === "BKASH" ? Boolean(enabledPayments.bkash)
      : selectedPayment === "NAGAD" ? Boolean(enabledPayments.nagad) : false;
    if (!paymentAllowed) return json({ success: false, message: "নির্বাচিত পেমেন্ট পদ্ধতি চালু নেই।" }, 400);
    const paymentReference = String(body.paymentReference || "").trim().slice(0, 100);
    if (selectedPayment !== "COD" && !paymentReference) return json({ success: false, message: "Transaction ID / Payment Reference প্রয়োজন।" }, 400);
    const order = {
      customerId: validCustomerSession ? customerSession.customerId : "",
      orderId: `DP-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      cartType,
      customer: {
        name: String(customer.name).trim().slice(0, 120),
        phone: normalizeBangladeshPhone(customer.phone).slice(0, 20),
        alternativePhone: normalizeBangladeshPhone(customer.alternativePhone || "").slice(0, 20),
        email: String(customer.email || "").trim().slice(0, 160),
        district: String(customer.district || "").trim().slice(0, 100),
        area: String(customer.area).trim().slice(0, 120),
        address: String(customer.address).trim().slice(0, 500)
      },
      deliveryArea: selectedArea,
      deliveryMethod: cartType === "product" ? "Courier" : "Service fulfillment",
      deliveryEstimate: cartType === "product" ? String(selectedArea === "insideDhaka" ? shippingSettings.estimatedDaysInsideDhaka || "" : shippingSettings.estimatedDaysOutsideDhaka || "") : normalized.map(item => item.deliveryTime).filter(Boolean).join(", "),
      note: String(note || "").trim().slice(0, 500),
      paymentMethod: selectedPayment,
      paymentReference,
      items: normalized,
      subtotal,
      discountTotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      status: "Pending"
    };

    const upstream = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "createOrder", apiKey: env.ORDER_API_SECRET, order })
    });
    const result = await upstream.json().catch(() => null);
    if (!upstream.ok || !result || result.success !== true) {
      return json({ success: false, message: "অর্ডার সংরক্ষণ করা যায়নি। পরে আবার চেষ্টা করুন।" }, 502);
    }
    return json({ success: true, orderId: order.orderId, message: "Order received." }, 201);
  } catch {
    return json({ success: false, message: "অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।" }, 500);
  }
}

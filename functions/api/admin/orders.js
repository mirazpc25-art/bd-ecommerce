import { isAdmin, json } from "../../_utils/admin.js";

const STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
const STOCK_STATUSES = ["Confirmed", "Processing", "Shipped", "Delivered"];
const CATALOG_PATH = "src/data/products.json";
const GITHUB_URL = "https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/" + CATALOG_PATH;

async function writeActivity(env, action, details, reference = "") {
  try {
    const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logAdminActivity", apiKey: env.ORDER_API_SECRET,
        entry: { action, details, reference, createdAt: new Date().toISOString() } })
    });
    return response.ok;
  } catch { return false; }
}

function githubHeaders(env) {
  return { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0",
    Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json" };
}

async function readProducts(env) {
  if (!env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is required for automatic stock movement");
  const response = await fetch(GITHUB_URL, { headers: githubHeaders(env), cache: "no-store" });
  const file = await response.json().catch(() => null);
  if (!response.ok || !file?.content) {
    throw new Error("GitHub থেকে পণ্যের স্টক পড়া যায়নি (HTTP " + response.status + "): " + String(file?.message || "Catalog unavailable").slice(0, 160));
  }
  const binary = atob(file.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  return { file, products: JSON.parse(new TextDecoder().decode(bytes)) };
}

async function saveProducts(env, file, products, message) {
  const content = JSON.stringify(products, null, 2);
  const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(content)));
  const saved = await fetch(GITHUB_URL, { method: "PUT", headers: githubHeaders(env), body: JSON.stringify({
    message, content: encoded, sha: file.sha, branch: "main"
  }) });
  if (!saved.ok) {
    const error = await saved.json().catch(() => null);
    throw new Error(error?.message || "GitHub stock update failed; refresh and retry");
  }
}

async function updateProductStock(env, order, direction) {
  if (!Array.isArray(order.items) || !order.items.length) return [];
  const productItems = order.items.filter(item => item.itemType === "product" || (!item.itemType && (order.cartType === "product" || order.cartType === "mixed")));
  if (!productItems.length) return [];
  const { file, products } = await readProducts(env);
  const quantities = new Map();
  for (const item of productItems) {
    const id = String(item.id ?? item.productId ?? "");
    const quantity = Number(item.quantity);
    if (!id || !Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid product stock item");
    quantities.set(id, (quantities.get(id) || 0) + quantity);
  }
  const changes = [];
  for (const [id, quantity] of quantities) {
    const product = products.find(p => String(p.id) === id || String(p.slug) === id);
    if (!product) throw new Error("পণ্যের তথ্য পাওয়া যায়নি: " + id);
    const previous = Number(product.stock ?? 0);
    if (!Number.isInteger(previous) || previous < 0) throw new Error("পণ্যের স্টক তথ্য সঠিক নয়: " + id);
    const next = previous + direction * quantity;
    if (next < 0) throw new Error("পর্যাপ্ত স্টক নেই: " + (typeof product.name === "string" ? product.name : product.name?.bn || product.name?.en || id));
    changes.push({ productId: String(product.id ?? product.slug), productName: typeof product.name === "string" ? product.name : product.name?.bn || product.name?.en || id, quantity, previousStock: previous, newStock: next, direction });
    product.stock = next;
  }
  await saveProducts(env, file, products, "Update product stock for order " + order.orderId);
  return changes;
}

// If the Sheets status write fails after GitHub stock has changed, restore only
// when the catalog still contains the exact value written by this request.
async function rollbackProductStock(env, order, changes) {
  if (!changes.length) return;
  const { file, products } = await readProducts(env);
  for (const change of changes) {
    const product = products.find(p => String(p.id) === change.productId || String(p.slug) === change.productId);
    if (!product || Number(product.stock ?? 0) !== change.newStock) {
      throw new Error("স্টক স্বয়ংক্রিয়ভাবে ফিরিয়ে আনা যায়নি। Inventory থেকে হাতে মিলিয়ে নিন।");
    }
    product.stock = change.previousStock;
  }
  await saveProducts(env, file, products, "Rollback stock after failed order status update " + order.orderId);
}

async function logStockChanges(env, order, changes, status) {
  for (const change of changes) {
    const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logInventoryMovement", apiKey: env.ORDER_API_SECRET,
        entry: { productId: change.productId, productName: change.productName,
          type: change.direction < 0 ? "Order Deduction" : "Order Restore",
          quantity: change.quantity, previousStock: change.previousStock, newStock: change.newStock,
          reference: order.orderId + ":" + status + ":" + change.productId,
          note: "অর্ডার " + order.orderId + " এর Status " + status + " হওয়ার কারণে স্টক পরিবর্তন",
          createdAt: new Date().toISOString() } }) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) throw new Error("স্টক পরিবর্তনের ইতিহাস সংরক্ষণ হয়নি। Inventory Log যাচাই করুন।");
  }
}

async function sheetsRequest(env, action, extra = {}) {
  const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, apiKey: env.ORDER_API_SECRET, ...extra })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.message || "Google Sheets request failed");
  return data;
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "অর্ডার সিস্টেম সেটআপ করা হয়নি।" }, 503);
  try {
    const data = await sheetsRequest(env, "listOrders");
    return json({ success: true, orders: data.orders || [] });
  } catch {
    return json({ success: false, message: "Google Sheets থেকে অর্ডার আনা যায়নি। Apps Script আপডেট হয়েছে কি না দেখুন।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "অর্ডার সিস্টেম সেটআপ করা হয়নি।" }, 503);
  let order = null;
  let stockChanges = [];
  let targetStatus = "";
  try {
    const body = await request.json();
    targetStatus = body?.status;
    if (!body?.orderId) return json({ success: false, message: "সঠিক Order ID দিন।" }, 400);
    if (body.paymentStatus !== undefined || body.adminNote !== undefined) {
      if (body.paymentStatus !== undefined && !["Unpaid", "Pending Verification", "Paid", "Refunded"].includes(body.paymentStatus)) return json({ success: false, message: "Payment Status সঠিক নয়।" }, 400);
      const meta = await sheetsRequest(env, "updateOrderMeta", { orderId: String(body.orderId), ...(body.paymentStatus !== undefined ? { paymentStatus: body.paymentStatus } : {}), ...(body.adminNote !== undefined ? { adminNote: String(body.adminNote).slice(0, 2000) } : {}) });
      await writeActivity(env, "Order details updated", "Order " + body.orderId + " payment/admin note updated", String(body.orderId));
      return json({ success: true, order: meta.order || { orderId: String(body.orderId), ...body } });
    }
    if (!STATUSES.includes(targetStatus)) return json({ success: false, message: "সঠিক Order Status দিন।" }, 400);
    const list = await sheetsRequest(env, "listOrders");
    order = (list.orders || []).find(item => String(item.orderId) === String(body.orderId));
    if (!order) return json({ success: false, message: "অর্ডার পাওয়া যায়নি।" }, 404);
    if (order.status === targetStatus) return json({ success: true, order, stockChanged: false, unchanged: true });
    const wasApplied = order.stockReserved === true || STOCK_STATUSES.includes(order.status);
    const shouldApply = targetStatus !== "Cancelled" && STOCK_STATUSES.includes(targetStatus);
    if ((Array.isArray(order.items) ? order.items : []).some(item => item.itemType === "product" || (!item.itemType && (order.cartType === "product" || order.cartType === "mixed")) ) && wasApplied !== shouldApply) {
      stockChanges = await updateProductStock(env, order, shouldApply ? -1 : 1);
    }
    let data;
    try {
      data = await sheetsRequest(env, "updateOrderStatus", { orderId: String(body.orderId), status: targetStatus });
    } catch (statusError) {
      if (stockChanges.length) {
        try { await rollbackProductStock(env, order, stockChanges); }
        catch (rollbackError) {
          return json({ success: false, message: "অর্ডারের Status সংরক্ষণ হয়নি এবং স্টক স্বয়ংক্রিয়ভাবে ফেরানো যায়নি। জরুরি ভিত্তিতে Inventory মিলিয়ে নিন। " + rollbackError.message }, 502);
        }
      }
      throw statusError;
    }
    if (stockChanges.length) {
      try { await logStockChanges(env, order, stockChanges, targetStatus); }
      catch (logError) {
        await writeActivity(env, "Inventory log warning", "Order " + order.orderId + ": " + logError.message, String(order.orderId));
        return json({ success: true, order: data.order || { ...order, status: targetStatus }, stockChanged: true, warning: logError.message });
      }
      await writeActivity(env, "Inventory stock changed", "Order " + order.orderId + ": " + (shouldApply ? "stock deducted" : "stock restored"), String(order.orderId));
    }
    await writeActivity(env, "Order status updated", "Order " + order.orderId + " → " + targetStatus, String(order.orderId));
    return json({ success: true, order: data.order || { ...order, status: targetStatus }, stockChanged: stockChanges.length > 0 });
  } catch (error) {
    return json({ success: false, message: error?.message || "অর্ডারের Status পরিবর্তন করা যায়নি।" }, 502);
  }
}

import { isAdmin, json } from "../../_utils/admin.js";

const STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];

async function writeActivity(env, action, details, reference = "") {
  try {
    await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logAdminActivity", apiKey: env.ORDER_API_SECRET,
        entry: { action, details, reference, createdAt: new Date().toISOString() } })
    });
  } catch { /* Audit logging must not interrupt the main admin operation. */ }
}

async function updateProductStock(env, order, direction) {
  if (order.cartType !== "product" || !Array.isArray(order.items) || !order.items.length) return [];
  if (!env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is required for automatic stock movement");
  const path = "src/data/products.json";
  const url = "https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/" + path;
  const headers = { Authorization: "Bearer " + env.GITHUB_TOKEN, Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
  const response = await fetch(url, { headers });
  const file = await response.json().catch(() => null);
  if (!response.ok || !file?.content) throw new Error("Could not load product catalog");
  const binary = atob(file.content.replace(/\\n/g, ""));
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  const products = JSON.parse(new TextDecoder().decode(bytes));
  const changes = [];
  for (const item of order.items) {
    const product = products.find(p => String(p.id) === String(item.id) || String(p.slug) === String(item.id));
    const quantity = Number(item.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid product stock item");
    const previous = Number(product.stock || 0);
    const next = previous + (direction * quantity);
    if (next < 0) throw new Error("পর্যাপ্ত স্টক নেই: " + (typeof product.name === "string" ? product.name : product.name?.bn || product.name?.en || item.id));
    changes.push({ productId: String(product.id ?? product.slug), productName: typeof product.name === "string" ? product.name : product.name?.bn || product.name?.en || String(item.id), quantity, previousStock: previous, newStock: next, direction });
    product.stock = next;
  }
  const content = JSON.stringify(products, null, 2);
  const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(content)));
  const saved = await fetch(url, { method: "PUT", headers, body: JSON.stringify({
    message: "Update product stock for order " + order.orderId, content: encoded, sha: file.sha, branch: "main"
  }) });
  if (!saved.ok) throw new Error("GitHub stock update failed");
  return changes;
}

async function logStockChanges(env, order, changes, status) {
  for (const change of changes) {
    await fetch(env.GOOGLE_APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logInventoryMovement", apiKey: env.ORDER_API_SECRET,
        entry: { productId: change.productId, productName: change.productName,
          type: change.direction < 0 ? "Order Deduction" : "Order Restore",
          quantity: change.quantity, previousStock: change.previousStock, newStock: change.newStock,
          reference: order.orderId + ":" + status + ":" + change.productId,
          note: "অর্ডার " + order.orderId + " এর Status " + status + " হওয়ার কারণে স্টক পরিবর্তন",
          createdAt: new Date().toISOString() } }) });
  }
}

async function sheetsRequest(env, action, extra = {}) {
  const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, apiKey: env.ORDER_API_SECRET, ...extra })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error("Google Sheets request failed");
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
  try {
    const body = await request.json();
    if (!body?.orderId || !STATUSES.includes(body.status)) return json({ success: false, message: "সঠিক Order ID ও Status দিন।" }, 400);
    const list = await sheetsRequest(env, "listOrders");
    const order = (list.orders || []).find(item => String(item.orderId) === String(body.orderId));
    if (!order) return json({ success: false, message: "অর্ডার পাওয়া যায়নি।" }, 404);
    const stockStatuses = ["Confirmed", "Processing", "Shipped", "Delivered"];
    const wasStockApplied = stockStatuses.includes(order.status);
    const shouldStockApply = stockStatuses.includes(body.status);
    let changes = [];
    if (order.cartType === "product" && wasStockApplied !== shouldStockApply) {
      changes = await updateProductStock(env, order, shouldStockApply ? -1 : 1);
    }
    const data = await sheetsRequest(env, "updateOrderStatus", { orderId: String(body.orderId), status: body.status });
    if (changes.length) {
      await logStockChanges(env, order, changes, body.status);
      await writeActivity(env, "Inventory stock changed", `Order ${String(body.orderId)}: ${shouldStockApply ? "stock deducted" : "stock restored"}`, String(body.orderId));
    }
    await writeActivity(env, "Order status updated", `Order ${String(body.orderId)} → ${body.status}`, String(body.orderId));
    return json({ success: true, order: data.order || null, stockChanged: changes.length > 0 });
  } catch (error) {
    return json({ success: false, message: error?.message || "অর্ডারের Status পরিবর্তন করা যায়নি।" }, 502);
  }
}

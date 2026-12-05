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
    const data = await sheetsRequest(env, "updateOrderStatus", { orderId: String(body.orderId), status: body.status });
    await writeActivity(env, "Order status updated", `Order ${String(body.orderId)} → ${body.status}`, String(body.orderId));
    return json({ success: true, order: data.order || null });
  } catch {
    return json({ success: false, message: "অর্ডারের Status পরিবর্তন করা যায়নি।" }, 502);
  }
}

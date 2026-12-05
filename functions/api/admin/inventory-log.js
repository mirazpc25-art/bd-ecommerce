import { isAdmin, json } from "../../_utils/admin.js";

async function sheets(env, action, extra = {}) {
  const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, apiKey: env.ORDER_API_SECRET, ...extra }) });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error("Inventory log request failed");
  return data;
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "Google Sheets সেটআপ পাওয়া যায়নি।" }, 503);
  try {
    const data = await sheets(env, "listInventoryMovements");
    return json({ success: true, movements: data.movements || [] });
  } catch {
    return json({ success: false, message: "Inventory Log লোড করা যায়নি। Apps Script নতুন Version-এ Deploy করুন।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "Google Sheets সেটআপ পাওয়া যায়নি।" }, 503);
  try {
    const entry = await request.json();
    if (!entry?.productId || !["Stock In", "Stock Out", "Adjustment"].includes(entry.type) ||
        !Number.isInteger(Number(entry.quantity)) || Number(entry.quantity) < 1) {
      return json({ success: false, message: "স্টক পরিবর্তনের তথ্য সঠিক নয়।" }, 400);
    }
    const data = await sheets(env, "logInventoryMovement", { entry: { ...entry, quantity: Number(entry.quantity), createdAt: new Date().toISOString() } });
    return json({ success: true, duplicate: Boolean(data.duplicate) });
  } catch {
    return json({ success: false, message: "Inventory Log সংরক্ষণ করা যায়নি।" }, 502);
  }
}

import { isAdmin, json } from "../../_utils/admin.js";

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
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "সেটিংস সিস্টেম সেটআপ করা হয়নি।" }, 503);
  try {
    const data = await sheetsRequest(env, "getDeliverySettings");
    return json({ success: true, settings: data.settings });
  } catch {
    return json({ success: false, message: "ডেলিভারি সেটিংস লোড করা যায়নি। Apps Script আপডেট করুন।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "সেটিংস সিস্টেম সেটআপ করা হয়নি।" }, 503);
  try {
    const body = await request.json();
    const settings = body?.settings;
    const inside = Number(settings?.insideDhaka);
    const outside = Number(settings?.outsideDhaka);
    if (!Number.isInteger(inside) || !Number.isInteger(outside) || inside < 0 || outside < 0 || inside > 100000 || outside > 100000) {
      return json({ success: false, message: "দুটি চার্জই ০ থেকে ১,০০,০০০ টাকার মধ্যে পূর্ণসংখ্যা হতে হবে।" }, 400);
    }
    const data = await sheetsRequest(env, "updateDeliverySettings", { settings: { insideDhaka: inside, outsideDhaka: outside } });
    await writeActivity(env, "Delivery settings updated", `Inside Dhaka: ${inside} BDT; Outside Dhaka: ${outside} BDT`);
    return json({ success: true, settings: data.settings, message: "ডেলিভারি চার্জ সংরক্ষণ হয়েছে।" });
  } catch {
    return json({ success: false, message: "ডেলিভারি চার্জ সংরক্ষণ করা যায়নি।" }, 502);
  }
}

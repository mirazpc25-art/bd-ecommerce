import { isAdmin, json } from "../../_utils/admin.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "Google Sheets সেটআপ পাওয়া যায়নি।" }, 503);
  try {
    const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "listCustomers", apiKey: env.ORDER_API_SECRET }) });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error("Customer lookup failed");
    return json({ success: true, customers: data.customers || [] });
  } catch { return json({ success: false, message: "Google Sheets থেকে কাস্টমার তালিকা আনা যায়নি। Apps Script নতুন Version-এ Deploy করুন।" }, 502); }
}

import { isAdmin, json } from "../../_utils/admin.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return json({ success: false, message: "Google Sheets সেটআপ পাওয়া যায়নি।" }, 503);
  try {
    const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "listAdminActivity", apiKey: env.ORDER_API_SECRET })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error("Activity lookup failed");
    return json({ success: true, activities: data.activities || [] });
  } catch {
    return json({ success: false, message: "Activity Log আনতে পারেনি। Google Apps Script নতুন Version-এ Deploy করুন।" }, 502);
  }
}

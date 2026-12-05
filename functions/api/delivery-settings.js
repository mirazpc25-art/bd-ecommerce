import { json } from "../_utils/admin.js";

export async function onRequestGet({ env }) {
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) {
    return json({ success: false, message: "Delivery settings are not configured." }, 503);
  }
  try {
    const response = await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getDeliverySettings", apiKey: env.ORDER_API_SECRET })
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) throw new Error("Settings unavailable");
    return json({ success: true, settings: data.settings });
  } catch {
    return json({ success: false, message: "ডেলিভারি চার্জ লোড করা যায়নি।" }, 502);
  }
}

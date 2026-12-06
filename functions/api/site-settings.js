import { json } from "../_utils/admin.js";

export async function onRequestGet() {
  try {
    const response = await fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/settings.json", {
      headers: { "Cache-Control": "no-cache" }
    });
    if (!response.ok) throw new Error("Settings unavailable");
    const settings = await response.json();
    return json({ success: true, settings }, 200, { "Cache-Control": "no-store" });
  } catch {
    return json({ success: false, message: "Website settings unavailable." }, 502);
  }
}

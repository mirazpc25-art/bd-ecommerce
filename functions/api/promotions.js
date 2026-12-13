const REPO = "mirazpc25-art/bd-ecommerce";
const URL = "https://raw.githubusercontent.com/" + REPO + "/main/src/data/settings.json";
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
export async function onRequestGet() {
  try {
    const response = await fetch(URL, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!response.ok) throw new Error("Promotion settings unavailable");
    const settings = await response.json();
    const now = Date.now();
    const coupons = (Array.isArray(settings.coupons) ? settings.coupons : []).filter(x => x.active !== false && (!x.startsAt || Date.parse(x.startsAt) <= now) && (!x.endsAt || Date.parse(x.endsAt) >= now));
    const bundles = (Array.isArray(settings.bundles) ? settings.bundles : []).filter(x => x.active !== false && Array.isArray(x.productIds) && x.productIds.length >= 2);
    return json({ success: true, coupons, bundles });
  } catch { return json({ success: false, message: "অফার লোড করা যায়নি।" }, 502); }
}

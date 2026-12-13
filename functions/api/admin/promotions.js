import { isAdmin, json } from "../../_utils/admin.js";
const REPO = "mirazpc25-art/bd-ecommerce";
const PATH = "src/data/settings.json";
async function read(env) {
  const response = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + PATH + "?ref=main", { headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Cache-Control": "no-cache" }, cache: "no-store" });
  const file = await response.json().catch(() => null);
  if (!response.ok || !file?.content) throw new Error("GitHub থেকে Promotion Settings পড়া যায়নি।");
  const binary = atob(file.content.replace(/\\s/g, ""));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return { file, settings: JSON.parse(new TextDecoder().decode(bytes)) };
}
function clean(input) {
  const coupons = (Array.isArray(input.coupons) ? input.coupons : []).slice(0, 100).map(x => ({
    code: String(x.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24),
    type: x.type === "percent" ? "percent" : "fixed",
    value: Math.max(0, Math.min(1000000, Number(x.value) || 0)),
    minOrder: Math.max(0, Math.min(10000000, Number(x.minOrder) || 0)),
    maxDiscount: x.maxDiscount === "" || x.maxDiscount == null ? null : Math.max(0, Math.min(10000000, Number(x.maxDiscount) || 0)),
    usageLimit: x.usageLimit === "" || x.usageLimit == null ? null : Math.max(1, Math.floor(Number(x.usageLimit) || 1)),
    usedCount: Math.max(0, Math.floor(Number(x.usedCount) || 0)),
    startsAt: x.startsAt ? new Date(x.startsAt).toISOString() : "",
    endsAt: x.endsAt ? new Date(x.endsAt).toISOString() : "",
    active: x.active !== false
  })).filter(x => x.code && x.value > 0 && (x.type !== "percent" || x.value <= 100));
  if (new Set(coupons.map(x => x.code)).size !== coupons.length) throw new Error("একই Coupon Code একাধিকবার দেওয়া যাবে না।");
  const bundles = (Array.isArray(input.bundles) ? input.bundles : []).slice(0, 100).map(x => ({
    id: String(x.id || crypto.randomUUID()).slice(0, 80),
    name: String(x.name || "").trim().slice(0, 100),
    description: String(x.description || "").trim().slice(0, 240),
    productIds: [...new Set((Array.isArray(x.productIds) ? x.productIds : []).map(v => String(v).trim()).filter(Boolean))].slice(0, 20),
    price: Math.max(0, Math.min(10000000, Number(x.price) || 0)),
    active: x.active !== false
  })).filter(x => x.name && x.productIds.length >= 2 && x.price > 0);
  return { coupons, bundles };
}
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "GITHUB_TOKEN প্রয়োজন।" }, 503);
  try { const { settings } = await read(env); return json({ success: true, coupons: settings.coupons || [], bundles: settings.bundles || [] }); }
  catch (e) { return json({ success: false, message: e.message }, 502); }
}
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "GITHUB_TOKEN প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const promotions = clean(body || {});
    const { file, settings } = await read(env);
    settings.coupons = promotions.coupons;
    settings.bundles = promotions.bundles;
    const content = JSON.stringify(settings, null, 2);
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(content)));
    const saved = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + PATH, {
      method: "PUT",
      headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Manage coupons and product bundles", content: encoded, sha: file.sha, branch: "main" })
    });
    const result = await saved.json().catch(() => null);
    if (!saved.ok) throw new Error(result?.message || "Promotion Settings সংরক্ষণ হয়নি।");
    return json({ success: true, ...promotions, message: "Coupon ও Bundle Settings সংরক্ষণ হয়েছে।" });
  } catch (e) { return json({ success: false, message: e.message || "সংরক্ষণ করা যায়নি।" }, 502); }
}

import { isAdmin, json } from "../../_utils/admin.js";
const REPO = "mirazpc25-art/bd-ecommerce";
const PATH = "src/data/reviews.json";
async function load(env) {
  const endpoint = "https://api.github.com/repos/" + REPO + "/contents/" + PATH;
  const response = await fetch(endpoint + "?ref=main", { headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json" }, cache: "no-store" });
  const file = await response.json().catch(() => null);
  if (!response.ok || !file?.content) throw new Error("Review data লোড হয়নি।");
  const binary = atob(file.content.replace(/\\s/g, ""));
  return { endpoint, file, data: JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0)))) };
}
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "GITHUB_TOKEN প্রয়োজন।" }, 503);
  try { const { data } = await load(env); return json({ success: true, reviews: data.reviews || [] }); }
  catch (e) { return json({ success: false, message: e.message }, 502); }
}
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "GITHUB_TOKEN প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const { endpoint, file, data } = await load(env);
    const id = String(body.id || "");
    const status = body.status === "approved" ? "approved" : body.status === "rejected" ? "rejected" : "";
    if (!id || !status || !(data.reviews || []).some(x => x.id === id)) return json({ success: false, message: "রিভিউ পাওয়া যায়নি।" }, 404);
    data.reviews = data.reviews.map(x => x.id === id ? { ...x, status, moderatedAt: new Date().toISOString() } : x);
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data, null, 2))));
    const saved = await fetch(endpoint, { method: "PUT", headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" }, body: JSON.stringify({ message: "Moderate customer product review", content: encoded, sha: file.sha, branch: "main" }) });
    const result = await saved.json().catch(() => null);
    if (!saved.ok) throw new Error(result?.message || "Review update failed.");
    return json({ success: true, reviews: data.reviews });
  } catch (e) { return json({ success: false, message: e.message || "রিভিউ আপডেট হয়নি।" }, 502); }
}

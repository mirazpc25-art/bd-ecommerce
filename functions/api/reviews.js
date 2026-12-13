const REPO = "mirazpc25-art/bd-ecommerce";
const PATH = "src/data/reviews.json";
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
export async function onRequestGet() {
  try {
    const response = await fetch("https://raw.githubusercontent.com/" + REPO + "/main/" + PATH, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!response.ok) return json({ success: true, reviews: [] });
    const data = await response.json();
    return json({ success: true, reviews: (data.reviews || []).filter(x => x.status === "approved").slice(0, 100) });
  } catch { return json({ success: false, reviews: [] }, 502); }
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.GITHUB_TOKEN) return json({ success: false, message: "Review service unavailable." }, 503);
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0, 60);
    const text = String(body.text || "").trim().slice(0, 800);
    const productId = String(body.productId || "").trim().slice(0, 100);
    const rating = Number(body.rating);
    if (!name || text.length < 5 || !Number.isInteger(rating) || rating < 1 || rating > 5 || !productId) return json({ success: false, message: "নাম, পণ্য, ১–৫ স্টার ও মতামত সঠিকভাবে দিন।" }, 400);
    const endpoint = "https://api.github.com/repos/" + REPO + "/contents/" + PATH;
    for (let attempt = 0; attempt < 3; attempt++) {
      const read = await fetch(endpoint + "?ref=main", { headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json" }, cache: "no-store" });
      const file = await read.json().catch(() => null);
      if (!read.ok || !file?.content) throw new Error("Review storage unavailable");
      const binary = atob(file.content.replace(/\\s/g, ""));
      const current = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0))));
      const review = { id: crypto.randomUUID(), productId, name, text, rating, status: "pending", createdAt: new Date().toISOString() };
      current.reviews = [...(current.reviews || []), review].slice(-2000);
      const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(current, null, 2))));
      const saved = await fetch(endpoint, { method: "PUT", headers: { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "Digital-Point-Shop/1.0", Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" }, body: JSON.stringify({ message: "Add customer product review", content: encoded, sha: file.sha, branch: "main" }) });
      if (saved.ok) return json({ success: true, message: "রিভিউ জমা হয়েছে। অনুমোদনের পর প্রকাশিত হবে।" }, 201);
      if (saved.status !== 409 || attempt === 2) throw new Error("Review save failed. Please retry.");
    }
    throw new Error("Review save failed.");
  } catch (e) { return json({ success: false, message: e.message || "রিভিউ জমা হয়নি।" }, 502); }
}

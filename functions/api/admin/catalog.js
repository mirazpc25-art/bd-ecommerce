import { isAdmin, json } from "../../_utils/admin.js";

const FILES = {
  products: "src/data/products.json",
  services: "src/data/services.json",
  productCategories: "src/data/product-categories.json",
  serviceCategories: "src/data/service-categories.json"
};

async function writeActivity(env, action, details, reference = "") {
  try {
    await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logAdminActivity", apiKey: env.ORDER_API_SECRET,
        entry: { action, details, reference, createdAt: new Date().toISOString() } })
    });
  } catch { /* Audit logging must not interrupt the main admin operation. */ }
}

async function githubRequest(env, path, options = {}) {
  const response = await fetch("https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/" + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      "User-Agent": "Digital-Point-Shop/1.0",
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { /* Keep a short response preview for diagnosis. */ }
  if (!response.ok) {
    const detail = data?.message || raw?.replace(/\\s+/g, " ").slice(0, 140) || "কোনো বিস্তারিত বার্তা পাওয়া যায়নি";
    throw new Error(`GitHub API HTTP ${response.status}: ${detail}`);
  }
  if (!data) throw new Error(`GitHub API HTTP ${response.status}: JSON response পাওয়া যায়নি`);
  return data;
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Catalog management চালু করতে Cloudflare-এ GITHUB_TOKEN Secret যোগ করতে হবে।" }, 503);
  try {
    const entries = await Promise.all(Object.entries(FILES).map(async ([key, path]) => {
      const file = await githubRequest(env, path);
      const content = atob(file.content.replace(/\\n/g, ""));
      const bytes = Uint8Array.from(content, c => c.charCodeAt(0));
      return [key, JSON.parse(new TextDecoder().decode(bytes))];
    }));
    return json({ success: true, catalog: Object.fromEntries(entries) });
  } catch (error) {
    return json({ success: false, message: `GitHub থেকে Catalog লোড করা যায়নি: ${String(error?.message || "অজানা সমস্যা").slice(0, 180)}` }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Catalog management চালু করতে Cloudflare-এ GITHUB_TOKEN Secret যোগ করতে হবে।" }, 503);
  try {
    const body = await request.json();
    const path = FILES[body?.collection];
    if (!path || !Array.isArray(body.items) || body.items.length > 2000) return json({ success: false, message: "Catalog তথ্য সঠিক নয়।" }, 400);
    const content = JSON.stringify(body.items, null, 2);
    const current = await githubRequest(env, path);
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(content)));
    const saved = await githubRequest(env, path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update " + body.collection + " from Admin Dashboard", content: encoded, sha: current.sha, branch: "main" })
    });
    await writeActivity(env, "Catalog updated", `${body.collection}: ${body.items.length} entries`);
    return json({ success: true, commit: saved.commit?.sha || "", message: "GitHub-এ সংরক্ষণ হয়েছে। Cloudflare deployment শেষ হলে সাইটে পরিবর্তন দেখা যাবে।" });
  } catch (error) {
    return json({ success: false, message: `Catalog সংরক্ষণ করা যায়নি: ${String(error?.message || "অজানা সমস্যা").slice(0, 180)}` }, 502);
  }
}

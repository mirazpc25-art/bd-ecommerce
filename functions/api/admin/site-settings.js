import { isAdmin, json } from "../../_utils/admin.js";

const FILE_PATH = "src/data/settings.json";
const REPO = "mirazpc25-art/bd-ecommerce";

async function github(env, method = "GET", body) {
  const response = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE_PATH}`, {
    method,
    headers: {
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || "GitHub request failed");
  return data;
}

function normalize(input) {
  const value = input && typeof input === "object" ? input : {};
  const text = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
  const url = (v, max = 1000) => {
    const raw = text(v, max);
    if (!raw) return "";
    if (raw.startsWith("/")) return raw;
    try { const parsed = new URL(raw); return ["https:", "http:"].includes(parsed.protocol) ? raw : ""; }
    catch { return ""; }
  };
  const bilingual = (v, max = 500) => ({
    bn: text(typeof v === "object" ? v.bn : v, max),
    en: text(typeof v === "object" ? v.en : v, max)
  });
  const socials = value.socialLinks || {};
  const contact = value.contact || {};
  const sections = value.homepageSections || {};
  const footer = value.footer || {};
  const seo = value.seo || {};
  const announcement = value.announcement || {};
  const currency = value.currency || "BDT";
  if (currency !== "BDT") throw new Error("এই ওয়েবসাইটে বর্তমানে BDT (৳) মুদ্রাই সমর্থিত।");
  return {
    ...value,
    storeName: bilingual(value.storeName, 80),
    logo: url(value.logo, 1000),
    favicon: url(value.favicon, 1000),
    currency: "BDT",
    currencyCode: "BDT",
    contact: {
      phone: text(contact.phone, 30),
      whatsapp: text(contact.whatsapp, 30),
      email: text(contact.email, 160),
      address: text(contact.address, 300)
    },
    socialLinks: {
      facebookPage: url(socials.facebookPage),
      instagram: url(socials.instagram),
      facebookGroup: url(socials.facebookGroup),
      youtube: url(socials.youtube),
      whatsapp: url(socials.whatsapp)
    },
    homepageSections: { hero: sections.hero !== false, features: sections.features !== false },
    footer: {
      description: bilingual(footer.description, 500),
      tagline: bilingual(footer.tagline, 160)
    },
    seo: {
      title: bilingual(seo.title, 160),
      description: bilingual(seo.description, 320),
      keywords: text(seo.keywords, 500)
    },
    announcement: {
      enabled: Boolean(announcement.enabled),
      text: bilingual(announcement.text, 300),
      link: url(announcement.link)
    },
    branding: value.branding || { primary: "#19c7a2", accent: "#19c7a2" }
  };
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const file = await github(env);
    const decoded = atob(file.content.replace(/\\n/g, ""));
    const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0));
    const settings = JSON.parse(new TextDecoder().decode(bytes));
    return json({ success: true, settings, sha: file.sha });
  } catch {
    return json({ success: false, message: "Website Settings লোড করা যায়নি। GitHub Token permission যাচাই করুন।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const settings = normalize(body?.settings);
    const current = await github(env);
    const content = JSON.stringify(settings, null, 2);
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(content)));
    const saved = await github(env, "PUT", {
      message: "Update website settings from Admin Dashboard",
      content: encoded,
      sha: current.sha,
      branch: "main"
    });
    return json({
      success: true,
      settings,
      commit: saved.commit?.sha || "",
      message: "Website Settings GitHub-এ সংরক্ষণ হয়েছে। Cloudflare deployment শেষ হলে পরিবর্তনগুলো সাইটে কার্যকর হবে।"
    });
  } catch (error) {
    return json({ success: false, message: error.message || "Website Settings সংরক্ষণ করা যায়নি।" }, 502);
  }
}

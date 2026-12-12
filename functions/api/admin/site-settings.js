import { isAdmin, json } from "../../_utils/admin.js";

const FILE_PATH = "src/data/settings.json";
const REPO = "mirazpc25-art/bd-ecommerce";

async function github(env, method = "GET", body, path = FILE_PATH) {
  const response = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    method,
    headers: {
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      "User-Agent": "Digital-Point-Shop/1.0",
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { /* GitHub/proxy returned non-JSON */ }
  if (!response.ok) {
    const detail = data?.message || raw.slice(0, 180) || response.statusText || "No response details";
    throw new Error("HTTP " + response.status + ": " + detail);
  }
  if (!data) throw new Error("GitHub returned an empty or invalid response (HTTP " + response.status + ").");
  return data;
}


async function uploadImage(env, asset, kind) {
  if (!asset || typeof asset.dataUrl !== "string") return "";
  const comma = asset.dataUrl.indexOf(",");
  const header = comma > 0 ? asset.dataUrl.slice(0, comma) : "";
  const mime = header.startsWith("data:") ? header.slice(5).split(";")[0] : "";
  const allowed = ["image/png", "image/jpeg", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"];
  if (!allowed.includes(mime) || !header.endsWith(";base64")) {
    throw new Error(kind + " image format is not supported. Use PNG, JPG, WEBP or ICO.");
  }
  const base64 = asset.dataUrl.slice(comma + 1);
  if (!base64 || !/^[A-Za-z0-9+/=]+$/.test(base64) || base64.length > 2800000) {
    throw new Error(kind + " image must be a valid file of 2 MB or smaller.");
  }
  const extension = mime === "image/jpeg" ? "jpg" : mime === "image/x-icon" || mime === "image/vnd.microsoft.icon" ? "ico" : mime.split("/")[1];
  const path = "public/digital-point-" + kind + "." + extension;
  let current = null;
  try { current = await github(env, "GET", undefined, path); } catch { /* New asset */ }
  await github(env, "PUT", {
    message: "Upload website " + kind,
    content: base64,
    ...(current?.sha ? { sha: current.sha } : {}),
    branch: "main"
  }, path);
  return "/" + path.slice("public/".length);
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
  const operations = value.operations || {};
  const paymentMethods = operations.paymentMethods || {};
  const paymentAccounts = operations.paymentAccounts || {};
  const customerAccess = operations.customerAccess || {};
  const shipping = operations.shipping || {};
  const delivery = value.delivery || {};
  const currency = value.currency || "BDT";
  if (currency !== "BDT") throw new Error("এই ওয়েবসাইটে বর্তমানে BDT (৳) মুদ্রাই সমর্থিত।");
  return {
    ...value,
    storeName: bilingual(value.storeName, 80),
    logo: url(value.logo, 1000),
    favicon: url(value.favicon, 1000),
    currency: "BDT",
    currencyCode: "BDT",
    delivery: {
      insideDhaka: delivery.insideDhaka === null || delivery.insideDhaka === undefined || delivery.insideDhaka === "" ? null : Math.max(0, Math.min(100000, Math.floor(Number(delivery.insideDhaka) || 0))),
      outsideDhaka: delivery.outsideDhaka === null || delivery.outsideDhaka === undefined || delivery.outsideDhaka === "" ? null : Math.max(0, Math.min(100000, Math.floor(Number(delivery.outsideDhaka) || 0)))
    },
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
    homepageSections: Object.fromEntries(["hero","promo","productCategories","featuredProducts","latestProducts","bestSelling","specialOffers","serviceCategories","featuredServices","whyChooseUs","reviews","faq","newsletter","footer"].map(key => [key, key === "newsletter" ? Boolean(sections[key]) : sections[key] !== false])),
    footer: {
      description: bilingual(footer.description, 500),
      tagline: bilingual(footer.tagline, 160)
    },
    seo: {
      title: bilingual(seo.title, 160),
      description: bilingual(seo.description, 320),
      keywords: text(seo.keywords, 500),
      socialImage: url(seo.socialImage, 1000)
    },
    announcement: {
      enabled: Boolean(announcement.enabled),
      text: bilingual(announcement.text, 300),
      link: url(announcement.link)
    },
    operations: {
      maintenanceMode: Boolean(operations.maintenanceMode),
      maintenanceMessage: bilingual(operations.maintenanceMessage, 500),
      notificationsEnabled: operations.notificationsEnabled !== false,
      paymentMethods: {
        cod: paymentMethods.cod !== false,
        bkash: Boolean(paymentMethods.bkash),
        nagad: Boolean(paymentMethods.nagad)
      },
      paymentAccounts: {
        bkash: text(paymentAccounts.bkash, 40),
        nagad: text(paymentAccounts.nagad, 40)
      },
      customerAccess: {
        guestCheckout: customerAccess.guestCheckout !== false,
        customerAccounts: customerAccess.customerAccounts !== false
      },
      shipping: {
        enabled: shipping.enabled !== false,
        freeShippingThreshold: Math.max(0, Math.min(10000000, Number(shipping.freeShippingThreshold) || 0)),
        estimatedDaysInsideDhaka: text(shipping.estimatedDaysInsideDhaka || "1–3 দিন", 60),
        estimatedDaysOutsideDhaka: text(shipping.estimatedDaysOutsideDhaka || "2–5 দিন", 60),
        note: bilingual(shipping.note, 300)
      }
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
  } catch (error) {
    const detail = String(error?.message || "Unknown GitHub API error").slice(0, 240);
    return json({ success: false, message: "Website Settings লোড করা যায়নি। GitHub API: " + detail }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const input = { ...(body?.settings || {}) };
    if (body?.assets?.logo) input.logo = await uploadImage(env, body.assets.logo, "logo");
    if (body?.assets?.favicon) input.favicon = await uploadImage(env, body.assets.favicon, "favicon");
    const settings = normalize(input);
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
      message: "Website Settings GitHub-এ সংরক্ষণ হয়েছে। সাধারণ সেটিংস সাইটে API থেকে আপডেট হবে; নতুন Logo/Favicon ফাইল প্রকাশ করতে Cloudflare deployment প্রয়োজন।"
    });
  } catch (error) {
    return json({ success: false, message: error.message || "Website Settings সংরক্ষণ করা যায়নি।" }, 502);
  }
}

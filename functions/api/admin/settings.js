import { isAdmin, json } from "../../_utils/admin.js";

const REPO = "mirazpc25-art/bd-ecommerce";
const SETTINGS_PATH = "src/data/settings.json";
const SETTINGS_URL = `https://api.github.com/repos/${REPO}/contents/${SETTINGS_PATH}`;

function githubHeaders(env) {
  return {
    Authorization: "Bearer " + env.GITHUB_TOKEN,
    "User-Agent": "Digital-Point-Shop/1.0",
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json"
  };
}

async function readSettings(env) {
  const response = await fetch(SETTINGS_URL, { headers: githubHeaders(env) });
  const file = await response.json().catch(() => null);
  if (!response.ok || !file?.content || !file?.sha) {
    throw new Error(file?.message || "GitHub থেকে Website Settings পড়া যায়নি।");
  }
  const decoded = atob(file.content.replace(/\\s/g, ""));
  const bytes = Uint8Array.from(decoded, ch => ch.charCodeAt(0));
  return { file, settings: JSON.parse(new TextDecoder().decode(bytes)) };
}

function validateHomepageBanners(value) {
  if (!value || typeof value !== "object" || !Array.isArray(value.slides)) {
    throw new Error("ব্যানার সেটিংস সঠিক নয়।");
  }
  if (value.slides.length > 8) throw new Error("সর্বোচ্চ ৮টি ব্যানার রাখা যাবে।");
  const slides = value.slides.map((slide, index) => {
    const cleanText = (input, max) => String(input ?? "").trim().slice(0, max);
    const safeLink = cleanText(slide.buttonLink || "/", 500);
    const safeSecondaryLink = cleanText(slide.secondaryButtonLink || "", 500);
    const safeImage = cleanText(slide.imageUrl || "", 1500);
    const validLink = link => !link || link.startsWith("/") || /^https:\/\//i.test(link);
    if (!validLink(safeLink) || !validLink(safeSecondaryLink)) {
      throw new Error("ব্যানার বাটনের লিংক / অথবা https:// দিয়ে শুরু হতে হবে।");
    }
    if (safeImage && !(safeImage.startsWith("/") || /^https:\/\//i.test(safeImage))) {
      throw new Error("ছবির লিংক / অথবা https:// দিয়ে শুরু হতে হবে।");
    }
    const bilingual = key => ({
      bn: cleanText(slide[key]?.bn, key === "description" ? 500 : 120),
      en: cleanText(slide[key]?.en, key === "description" ? 500 : 120)
    });
    return {
      id: cleanText(slide.id, 60) || ("slide-" + (index + 1)),
      active: slide.active !== false,
      title: bilingual("title"),
      description: bilingual("description"),
      imageUrl: safeImage,
      buttonText: bilingual("buttonText"),
      buttonLink: safeLink || "/products",
      secondaryButtonText: bilingual("secondaryButtonText"),
      secondaryButtonLink: safeSecondaryLink
    };
  });
  const intervalSeconds = Math.max(3, Math.min(15, Math.round(Number(value.intervalSeconds) || 5)));
  return { enabled: value.enabled !== false, autoplay: value.autoplay !== false, intervalSeconds, slides };
}

async function writeActivity(env, action, details) {
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return;
  try {
    await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "logAdminActivity",
        apiKey: env.ORDER_API_SECRET,
        entry: { action, details, reference: "", createdAt: new Date().toISOString() }
      })
    });
  } catch { /* Activity logging must not block settings updates. */ }
}

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const { settings } = await readSettings(env);
    return json({
      success: true,
      settings: {
        insideDhaka: Number(settings.delivery?.insideDhaka ?? 0),
        outsideDhaka: Number(settings.delivery?.outsideDhaka ?? 0)
      },
      homepageBanners: settings.homepageBanners || { enabled: false, autoplay: true, intervalSeconds: 5, slides: [] }
    });
  } catch (error) {
    return json({ success: false, message: error.message || "সেটিংস লোড করা যায়নি।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const hasDelivery = Object.prototype.hasOwnProperty.call(body || {}, "settings");
    const hasBanners = Object.prototype.hasOwnProperty.call(body || {}, "homepageBanners");
    if (!hasDelivery && !hasBanners) return json({ success: false, message: "সংরক্ষণের মতো কোনো সেটিংস পাওয়া যায়নি।" }, 400);

    const { file, settings } = await readSettings(env);
    const updatedSettings = { ...settings };
    let inside = Number(settings.delivery?.insideDhaka ?? 0);
    let outside = Number(settings.delivery?.outsideDhaka ?? 0);

    if (hasDelivery) {
      inside = Number(body.settings?.insideDhaka);
      outside = Number(body.settings?.outsideDhaka);
      if (!Number.isInteger(inside) || !Number.isInteger(outside) || inside < 0 || outside < 0 || inside > 100000 || outside > 100000) {
        return json({ success: false, message: "দুটি চার্জই ০ থেকে ১,০০,০০০ টাকার মধ্যে পূর্ণসংখ্যা হতে হবে।" }, 400);
      }
      updatedSettings.delivery = { ...(settings.delivery || {}), insideDhaka: inside, outsideDhaka: outside };
    }

    if (hasBanners) updatedSettings.homepageBanners = validateHomepageBanners(body.homepageBanners);

    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(updatedSettings, null, 2))));
    const response = await fetch(SETTINGS_URL, {
      method: "PUT",
      headers: githubHeaders(env),
      body: JSON.stringify({
        message: hasBanners ? "Update homepage banners from Admin Dashboard" : "Update delivery charges from Admin Dashboard",
        content: encoded,
        sha: file.sha,
        branch: "main"
      })
    });
    const saved = await response.json().catch(() => null);
    if (!response.ok) throw new Error(saved?.message || "GitHub-এ Website Settings সংরক্ষণ করা যায়নি।");

    if (hasDelivery) await writeActivity(env, "Delivery settings updated", "Inside Dhaka: " + inside + " BDT; Outside Dhaka: " + outside + " BDT");
    if (hasBanners) await writeActivity(env, "Homepage banners updated", updatedSettings.homepageBanners.slides.length + " banner slide(s)");
    return json({
      success: true,
      settings: { insideDhaka: inside, outsideDhaka: outside },
      homepageBanners: updatedSettings.homepageBanners || null,
      message: hasBanners ? "হোমপেজ ব্যানার সফলভাবে সংরক্ষণ হয়েছে।" : "ডেলিভারি চার্জ ওয়েবসাইটে সংরক্ষণ হয়েছে।"
    });
  } catch (error) {
    return json({ success: false, message: error.message || "সেটিংস সংরক্ষণ করা যায়নি।" }, 502);
  }
}

import { isAdmin, json } from "../../_utils/admin.js";

const REPO = "mirazpc25-art/bd-ecommerce";
const SETTINGS_PATH = "src/data/settings.json";
const SETTINGS_URL = \`https://api.github.com/repos/\${REPO}/contents/\${SETTINGS_PATH}\`;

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
  const decoded = atob(file.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(decoded, ch => ch.charCodeAt(0));
  return { file, settings: JSON.parse(new TextDecoder().decode(bytes)) };
}

async function writeActivity(env, inside, outside) {
  if (!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) return;
  try {
    await fetch(env.GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "logAdminActivity",
        apiKey: env.ORDER_API_SECRET,
        entry: {
          action: "Delivery settings updated",
          details: \`Inside Dhaka: \${inside} BDT; Outside Dhaka: \${outside} BDT\`,
          reference: "",
          createdAt: new Date().toISOString()
        }
      })
    });
  } catch { /* Activity logging must not block delivery settings. */ }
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
      }
    });
  } catch (error) {
    return json({ success: false, message: error.message || "ডেলিভারি চার্জ লোড করা যায়নি।" }, 502);
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  if (!env.GITHUB_TOKEN) return json({ success: false, message: "Cloudflare-এ GITHUB_TOKEN Secret প্রয়োজন।" }, 503);
  try {
    const body = await request.json();
    const inside = Number(body?.settings?.insideDhaka);
    const outside = Number(body?.settings?.outsideDhaka);
    if (!Number.isInteger(inside) || !Number.isInteger(outside) || inside < 0 || outside < 0 || inside > 100000 || outside > 100000) {
      return json({ success: false, message: "দুটি চার্জই ০ থেকে ১,০০,০০০ টাকার মধ্যে পূর্ণসংখ্যা হতে হবে।" }, 400);
    }

    const { file, settings } = await readSettings(env);
    const updatedSettings = {
      ...settings,
      delivery: { ...(settings.delivery || {}), insideDhaka: inside, outsideDhaka: outside }
    };
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(updatedSettings, null, 2))));
    const response = await fetch(SETTINGS_URL, {
      method: "PUT",
      headers: githubHeaders(env),
      body: JSON.stringify({
        message: "Update delivery charges from Admin Dashboard",
        content: encoded,
        sha: file.sha,
        branch: "main"
      })
    });
    const saved = await response.json().catch(() => null);
    if (!response.ok) throw new Error(saved?.message || "GitHub-এ ডেলিভারি চার্জ সংরক্ষণ করা যায়নি।");

    await writeActivity(env, inside, outside);
    return json({
      success: true,
      settings: { insideDhaka: inside, outsideDhaka: outside },
      message: "ডেলিভারি চার্জ ওয়েবসাইটে সংরক্ষণ হয়েছে। নতুন Checkout-এ কার্যকর হবে।"
    });
  } catch (error) {
    return json({ success: false, message: error.message || "ডেলিভারি চার্জ সংরক্ষণ করা যায়নি।" }, 502);
  }
}

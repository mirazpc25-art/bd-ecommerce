import { json } from "../_utils/admin.js";

const REPO = "mirazpc25-art/bd-ecommerce";
const SETTINGS_PATH = "src/data/settings.json";

export async function onRequestGet({ env }) {
  try {
    if (!env.GITHUB_TOKEN) throw new Error("Website settings service is not configured.");
    const response = await fetch(`https://api.github.com/repos/${REPO}/contents/${SETTINGS_PATH}?ref=main`, {
      headers: {
        Authorization: "Bearer " + env.GITHUB_TOKEN,
        "User-Agent": "Digital-Point-Shop/1.0",
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Cache-Control": "no-cache"
      },
      cache: "no-store"
    });
    const file = await response.json().catch(() => null);
    if (!response.ok || !file?.content) {
      throw new Error(file?.message || "GitHub settings could not be read.");
    }
    const decoded = atob(file.content.replace(/\\s/g, ""));
    const bytes = Uint8Array.from(decoded, character => character.charCodeAt(0));
    const settings = JSON.parse(new TextDecoder().decode(bytes));
    return json({ success: true, settings }, 200, { "Cache-Control": "no-store, max-age=0" });
  } catch (error) {
    return json({ success: false, message: error.message || "Website settings unavailable." }, 502, { "Cache-Control": "no-store, max-age=0" });
  }
}

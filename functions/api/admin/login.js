import { createSession, json } from "../../_utils/admin.js";

export async function onRequestPost({ request, env }) {
  try {
    if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
      return json({ success: false, message: "Admin security secrets are not configured." }, 503);
    }
    const body = await request.json();
    const password = String(body?.password || "");
    if (password.length > 200 || password !== env.ADMIN_PASSWORD) {
      return json({ success: false, message: "পাসওয়ার্ড সঠিক নয়।" }, 401);
    }
    const token = await createSession(env);
    return json({ success: true }, 200, {
      "Set-Cookie": `dp_admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=28800`
    });
  } catch {
    return json({ success: false, message: "লগইন সম্পন্ন করা যায়নি।" }, 400);
  }
}

export async function onRequestGet({ request, env }) {
  const { isAdmin } = await import("../../_utils/admin.js");
  return json({ authenticated: await isAdmin(request, env) });
}

export async function onRequestDelete() {
  return json({ success: true }, 200, {
    "Set-Cookie": "dp_admin_session=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0"
  });
}

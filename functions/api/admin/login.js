import { createSession, isAdmin, json } from "../../_utils/admin.js";

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return Boolean(origin) && origin === new URL(request.url).origin;
}

function constantTimeEqual(a, b) {
  const left = String(a);
  const right = String(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  try {
    if (!sameOrigin(request)) return json({ success: false, message: "নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি।" }, 403);
    if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
      return json({ success: false, message: "Admin security secrets are not configured." }, 503);
    }
    if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) {
      return json({ success: false, message: "সঠিক অনুরোধ পাঠান।" }, 415);
    }
    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 4096) return json({ success: false, message: "অনুরোধের আকার বেশি।" }, 413);
    const body = await request.json();
    if (typeof body?.password !== "string" || !body.password || body.password.length > 200 ||
        !constantTimeEqual(body.password, env.ADMIN_PASSWORD)) {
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
  return json({ authenticated: await isAdmin(request, env) });
}

export async function onRequestDelete({ request }) {
  if (!sameOrigin(request)) return json({ success: false, message: "নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি।" }, 403);
  return json({ success: true }, 200, {
    "Set-Cookie": "dp_admin_session=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0"
  });
}

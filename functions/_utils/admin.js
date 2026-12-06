const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});

const encoder = new TextEncoder();
const toBase64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

export async function createSession(env) {
  const now = Date.now();
  const payload = toBase64Url(encoder.encode(JSON.stringify({
    iat: now,
    exp: now + 8 * 60 * 60 * 1000,
    role: "admin"
  })));
  const signature = toBase64Url(await hmac(env.ADMIN_SESSION_SECRET, payload));
  return payload + "." + signature;
}

export async function getAdminSession(request, env) {
  try {
    if (!env.ADMIN_SESSION_SECRET) return null;
    const cookie = request.headers.get("Cookie") || "";
    const token = cookie.split(";").map(v => v.trim()).find(v => v.startsWith("dp_admin_session="))?.slice("dp_admin_session=".length);
    if (!token || token.length > 2048) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, signature] = parts;
    if (!/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(signature)) return null;
    const expected = toBase64Url(await hmac(env.ADMIN_SESSION_SECRET, payload));
    if (expected.length !== signature.length) return null;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (diff !== 0) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
    const now = Date.now();
    if (data.role !== "admin" || !Number.isSafeInteger(data.iat) || !Number.isSafeInteger(data.exp)) return null;
    if (data.iat > now + 60_000 || data.exp <= now || data.exp <= data.iat || data.exp - data.iat > 8 * 60 * 60 * 1000) return null;
    return { issuedAt: data.iat, expiresAt: data.exp, remainingMinutes: Math.max(0, Math.ceil((data.exp - now) / 60000)) };
  } catch {
    return null;
  }
}

export async function isAdmin(request, env) {
  return Boolean(await getAdminSession(request, env));
}

export { json };

const encoder = new TextEncoder();
export function normalizeBangladeshPhone(value) {
  return String(value || "").replace(/[০-৯]/g, digit => String("০১২৩৪৫৬৭৮৯".indexOf(digit))).replace(/[\\s-]/g, "");
}
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64url = (value) => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)), c=>c.charCodeAt(0));
async function sign(secret, value) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}
export async function createCustomerSession(env, customer) {
  const payload = b64url(encoder.encode(JSON.stringify({role:"customer",customerId:customer.customerId,phone:customer.phone,exp:Date.now()+30*24*60*60*1000})));
  return payload+"."+await sign(env.ADMIN_SESSION_SECRET,payload);
}
export async function getCustomerSession(request, env) {
  try {
    if (!env.ADMIN_SESSION_SECRET) return null;
    const cookie = request.headers.get("Cookie") || "";
    const token = cookie.split(";").map(v=>v.trim()).find(v=>v.startsWith("dp_customer_session="))?.slice("dp_customer_session=".length);
    if (!token) return null;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const expected = await sign(env.ADMIN_SESSION_SECRET,payload);
    if (expected.length !== signature.length) return null;
    let diff=0; for(let i=0;i<expected.length;i++) diff |= expected.charCodeAt(i)^signature.charCodeAt(i);
    if(diff) return null;
    const data=JSON.parse(new TextDecoder().decode(unb64url(payload)));
    return data.role==="customer" && data.customerId && Number(data.exp)>Date.now() ? data : null;
  } catch { return null; }
}
export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:unb64url(salt),iterations:120000,hash:"SHA-256"},key,256);
  return b64url(bits);
}
export async function sheetsRequest(env, action, extra={}) {
  if(!env.GOOGLE_APPS_SCRIPT_URL || !env.ORDER_API_SECRET) throw new Error("Sheets not configured");
  const response=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,apiKey:env.ORDER_API_SECRET,...extra})});
  const data=await response.json().catch(()=>null);
  if(!response.ok || !data?.success) throw new Error(data?.message || "Sheets request failed");
  return data;
}
export const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
export const sessionCookie=(token)=>"dp_customer_session="+token+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000";
export const clearCustomerCookie="dp_customer_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

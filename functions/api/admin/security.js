import { isAdmin, json } from "../../_utils/admin.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ success: false, message: "অনুমতি নেই।" }, 401);
  return json({
    success: true,
    checks: [
      { id: "adminPassword", label: "Admin Password", configured: Boolean(env.ADMIN_PASSWORD), detail: "Cloudflare Secret হিসেবে সংরক্ষিত" },
      { id: "sessionSecret", label: "Admin Session Secret", configured: Boolean(env.ADMIN_SESSION_SECRET), detail: "সেশন সিগনেচার যাচাইয়ের জন্য ব্যবহৃত" },
      { id: "orderSecret", label: "Order API Secret", configured: Boolean(env.ORDER_API_SECRET), detail: "Google Apps Script অনুরোধ যাচাইয়ের জন্য ব্যবহৃত" },
      { id: "googleScript", label: "Google Apps Script URL", configured: Boolean(env.GOOGLE_APPS_SCRIPT_URL), detail: "অর্ডার ও Activity Log সংযোগ" },
      { id: "githubToken", label: "GitHub Token", configured: Boolean(env.GITHUB_TOKEN), detail: "Catalog পরিবর্তন GitHub-এ সংরক্ষণ" }
    ],
    session: { active: true, durationHours: 8 }
  });
}

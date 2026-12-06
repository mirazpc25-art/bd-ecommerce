import { createCustomerSession, passwordHash, sheetsRequest, json, sessionCookie, normalizeBangladeshPhone } from "../../_utils/customer.js";
export async function onRequestPost({request,env}) {
  try {
    const settingsResponse = await fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/settings.json", { headers: { "Cache-Control": "no-cache" } });
    if (settingsResponse.ok) {
      const siteSettings = await settingsResponse.json();
      if (siteSettings.operations?.customerAccess?.customerAccounts === false) return json({success:false,message:"Customer Account সুবিধা বর্তমানে বন্ধ রয়েছে।"},403);
    }
    if(!env.ADMIN_SESSION_SECRET) return json({success:false,message:"অ্যাকাউন্ট সিস্টেমের নিরাপত্তা সেটআপ নেই।"},503);
    const body=await request.json(), phone=normalizeBangladeshPhone(body?.phone), password=String(body?.password||"");
    if(!/^01[3-9]\d{8}$/.test(phone) || !password || password.length>128) return json({success:false,message:"মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।"},400);
    const data=await sheetsRequest(env,"getCustomerByPhone",{phone}), customer=data.customer;
    if(!customer || await passwordHash(password,customer.salt)!==customer.passwordHash) return json({success:false,message:"মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়।"},401);
    const token=await createCustomerSession(env,customer);
    const {salt,passwordHash:ignored,...safe}=customer;
    return json({success:true,customer:safe},200,{"Set-Cookie":sessionCookie(token)});
  } catch { return json({success:false,message:"লগইন করা যায়নি। পরে আবার চেষ্টা করুন।"},500); }
}

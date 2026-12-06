import { createCustomerSession, passwordHash, sheetsRequest, json, sessionCookie, normalizeBangladeshPhone } from "../../_utils/customer.js";
export async function onRequestPost({request,env}) {
  try {
    const settingsResponse = await fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/settings.json", { headers: { "Cache-Control": "no-cache" } });
    if (settingsResponse.ok) {
      const siteSettings = await settingsResponse.json();
      if (siteSettings.operations?.customerAccess?.customerAccounts === false) return json({success:false,message:"Customer Account সুবিধা বর্তমানে বন্ধ রয়েছে।"},403);
    }
    if(!env.ADMIN_SESSION_SECRET) return json({success:false,message:"অ্যাকাউন্ট সিস্টেমের নিরাপত্তা সেটআপ নেই।"},503);
    const body=await request.json();
    const name=String(body?.name||"").trim(), phone=normalizeBangladeshPhone(body?.phone), password=String(body?.password||"");
    if(name.length<2 || name.length>120 || !/^01[3-9]\d{8}$/.test(phone) || password.length<8 || password.length>128)
      return json({success:false,message:"নাম, সঠিক মোবাইল নম্বর ও কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।"},400);
    const salt=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    const hash=await passwordHash(password,salt);
    const data=await sheetsRequest(env,"createCustomer",{customer:{name,phone,email:String(body.email||"").trim(),salt,passwordHash:hash}});
    if(!data.customer) return json({success:false,message:"এই মোবাইল নম্বর দিয়ে আগে অ্যাকাউন্ট খোলা হয়েছে।"},409);
    const token=await createCustomerSession(env,data.customer);
    return json({success:true,customer:data.customer},201,{"Set-Cookie":sessionCookie(token)});
  } catch { return json({success:false,message:"নিবন্ধন সম্পন্ন করা যায়নি। পরে আবার চেষ্টা করুন।"},500); }
}

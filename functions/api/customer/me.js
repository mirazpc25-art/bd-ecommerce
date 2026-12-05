import { getCustomerSession, sheetsRequest, json, clearCustomerCookie } from "../../_utils/customer.js";
export async function onRequestGet({request,env}) {
  const session=await getCustomerSession(request,env); if(!session) return json({success:false,message:"লগইন করুন।"},401);
  try { const data=await sheetsRequest(env,"getCustomerByPhone",{phone:session.phone}); const c=data.customer;
    if(!c || c.customerId!==session.customerId) return json({success:false,message:"অ্যাকাউন্ট পাওয়া যায়নি।"},404);
    const {salt,passwordHash,...customer}=c; return json({success:true,customer});
  } catch { return json({success:false,message:"প্রোফাইল লোড করা যায়নি।"},502); }
}
export async function onRequestPatch({request,env}) {
  const session=await getCustomerSession(request,env); if(!session) return json({success:false,message:"লগইন করুন।"},401);
  try { const profile=await request.json(); if(!String(profile?.name||"").trim()) return json({success:false,message:"নাম লিখুন।"},400);
    const data=await sheetsRequest(env,"updateCustomer",{customerId:session.customerId,profile});
    return json({success:true,customer:data.customer});
  } catch { return json({success:false,message:"প্রোফাইল আপডেট করা যায়নি।"},502); }
}
export async function onRequestDelete() { return json({success:true},200,{"Set-Cookie":clearCustomerCookie}); }

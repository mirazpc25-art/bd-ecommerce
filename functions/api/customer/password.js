import { getCustomerSession, passwordHash, sheetsRequest, json } from "../../_utils/customer.js";

export async function onRequestPost({request,env}) {
  const session=await getCustomerSession(request,env);
  if(!session) return json({success:false,message:"লগইন করুন।"},401);
  try {
    const body=await request.json();
    const currentPassword=String(body?.currentPassword||"");
    const newPassword=String(body?.newPassword||"");
    if(currentPassword.length<1 || currentPassword.length>128 || newPassword.length<8 || newPassword.length>128)
      return json({success:false,message:"বর্তমান পাসওয়ার্ড দিন এবং নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের করুন।"},400);
    const found=await sheetsRequest(env,"getCustomerByPhone",{phone:session.phone});
    const customer=found.customer;
    if(!customer || customer.customerId!==session.customerId) return json({success:false,message:"অ্যাকাউন্ট পাওয়া যায়নি।"},404);
    const currentHash=await passwordHash(currentPassword,customer.salt);
    if(currentHash!==customer.passwordHash) return json({success:false,message:"বর্তমান পাসওয়ার্ড সঠিক নয়।"},401);
    const salt=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    const hash=await passwordHash(newPassword,salt);
    await sheetsRequest(env,"updateCustomerPassword",{customerId:session.customerId,salt,passwordHash:hash});
    return json({success:true,message:"পাসওয়ার্ড পরিবর্তন হয়েছে।"});
  } catch {
    return json({success:false,message:"পাসওয়ার্ড পরিবর্তন করা যায়নি। পরে আবার চেষ্টা করুন।"},502);
  }
}

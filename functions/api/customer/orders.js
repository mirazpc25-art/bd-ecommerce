import { getCustomerSession, sheetsRequest, json } from "../../_utils/customer.js";
export async function onRequestGet({request,env}) {
  const session=await getCustomerSession(request,env); if(!session) return json({success:false,message:"লগইন করুন।"},401);
  try { const data=await sheetsRequest(env,"listCustomerOrders",{customerId:session.customerId}); return json({success:true,orders:data.orders||[]}); }
  catch { return json({success:false,message:"অর্ডারের তথ্য আনা যায়নি।"},502); }
}

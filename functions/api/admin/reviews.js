import { isAdmin, json } from "../../_utils/admin.js";
async function call(env,action,extra={}) {
  if(!env.GOOGLE_APPS_SCRIPT_URL||!env.ORDER_API_SECRET)throw new Error("Review service is not configured.");
  const response=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,apiKey:env.ORDER_API_SECRET,...extra})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data?.success)throw new Error(data?.message||"Google Sheets review service failed.");
  return data;
}
export async function onRequestGet({request,env}) {
  if(!(await isAdmin(request,env)))return json({success:false,message:"অনুমতি নেই।"},401);
  try { const data=await call(env,"listReviews"); return json(data); }
  catch(e) { return json({success:false,message:e.message||"রিভিউ লোড করা যায়নি।"},502); }
}
export async function onRequestPost({request,env}) {
  if(!(await isAdmin(request,env)))return json({success:false,message:"অনুমতি নেই।"},401);
  try {
    const body=await request.json(),id=String(body.id||""),status=body.status==="approved"?"approved":body.status==="rejected"?"rejected":"";
    if(!id||!status)return json({success:false,message:"রিভিউ স্ট্যাটাস সঠিক নয়।"},400);
    const data=await call(env,"moderateReview",{reviewId:id,status});
    return json(data);
  } catch(e) { return json({success:false,message:e.message||"রিভিউ আপডেট হয়নি।"},502); }
}

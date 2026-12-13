const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
async function call(env,action,extra={}) {
  if(!env.GOOGLE_APPS_SCRIPT_URL||!env.ORDER_API_SECRET)throw new Error("Review service is not configured.");
  const response=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,apiKey:env.ORDER_API_SECRET,...extra})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data?.success)throw new Error(data?.message||"Google Sheets review service failed.");
  return data;
}
export async function onRequestGet({env}) {
  try { const data=await call(env,"listApprovedReviews"); return json({success:true,reviews:data.reviews||[]}); }
  catch(e) { return json({success:false,reviews:[],message:e.message||"রিভিউ লোড করা যায়নি।"},502); }
}
export async function onRequestPost({request,env}) {
  try {
    const body=await request.json();
    const name=String(body.name||"").trim().slice(0,60),text=String(body.text||"").trim().slice(0,800),productId=String(body.productId||"").trim().slice(0,100),rating=Number(body.rating);
    if(!name||text.length<5||!Number.isInteger(rating)||rating<1||rating>5||!productId)return json({success:false,message:"নাম, পণ্য, ১–৫ স্টার ও মতামত সঠিকভাবে দিন।"},400);
    const data=await call(env,"createReview",{review:{name,text,productId,rating}});
    return json(data,201);
  } catch(e) { return json({success:false,message:e.message||"রিভিউ জমা হয়নি।"},502); }
}

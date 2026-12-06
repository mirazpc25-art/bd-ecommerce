import { normalizeBangladeshPhone } from "../_utils/customer.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.GOOGLE_APPS_SCRIPT_URL||!env.ORDER_API_SECRET)return json({success:false,message:"অর্ডার খোঁজার সেবা সাময়িকভাবে বন্ধ আছে।"},503);
 try{
  const body=await request.json();const orderId=String(body.orderId||"").trim().slice(0,80);let phone=normalizeBangladeshPhone(body.phone).replace(/\\D/g,"");if(phone.indexOf("880")===0)phone="0"+phone.slice(3);
  if(!/^DP-[A-Za-z0-9-]{8,70}$/.test(orderId)||!/^01[3-9]\d{8}$/.test(phone))return json({success:false,message:"সঠিক Order ID ও মোবাইল নম্বর দিন।"},400);
  const upstream=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"lookupPublicOrder",apiKey:env.ORDER_API_SECRET,orderId,phone})});
  const data=await upstream.json().catch(()=>null);
  if(!upstream.ok||!data?.success)return json({success:false,message:data?.message||"অর্ডার পাওয়া যায়নি। Order ID ও ফোন নম্বর যাচাই করুন।"},404);
  return json({success:true,order:data.order});
 }catch{return json({success:false,message:"অর্ডারের তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।"},500);}
}

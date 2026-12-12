import { getCustomerSession, normalizeBangladeshPhone } from "../_utils/customer.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 try{
  if(!env.GOOGLE_APPS_SCRIPT_URL||!env.ORDER_API_SECRET)return json({success:false,message:"অর্ডার সিস্টেমের নিরাপত্তা সেটআপ সম্পন্ন হয়নি।"},503);
  if(Number(request.headers.get("content-length")||0)>100000)return json({success:false,message:"অনুরোধটি অনেক বড়।"},413);
  let body;try{body=await request.json();}catch{return json({success:false,message:"সঠিক অর্ডার তথ্য পাঠান।"},400);}
  const {cartType,customer,deliveryArea,note,paymentMethod,items,clientRequestId}=body||{};
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(clientRequestId||"")))return json({success:false,message:"অর্ডার অনুরোধটি যাচাই করা যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।"},400);
  if(!["product","service","mixed"].includes(cartType))return json({success:false,message:"Invalid cart type."},400);
  if(!customer||!/^01[3-9]\d{8}$/.test(normalizeBangladeshPhone(customer.phone)))return json({success:false,message:"সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন।"},400);
  if(!String(customer.name||"").trim()||!String(customer.address||"").trim()||!String(customer.area||"").trim())return json({success:false,message:"গ্রাহকের প্রয়োজনীয় তথ্য পূরণ করুন।"},400);
  if(!Array.isArray(items)||items.length<1||items.length>50)return json({success:false,message:"কার্টে সঠিক আইটেম নেই।"},400);
  const productRequested=items.filter(x=>(x.itemType||cartType)==="product"),serviceRequested=items.filter(x=>(x.itemType||cartType)==="service");
  if(productRequested.length+serviceRequested.length!==items.length)return json({success:false,message:"কার্টে আইটেমের ধরন সঠিক নয়।"},400);
  if((cartType==="product"&&serviceRequested.length)||(cartType==="service"&&productRequested.length)||(cartType==="mixed"&&(!productRequested.length||!serviceRequested.length)))return json({success:false,message:"কার্টের ধরন ও আইটেম মিলছে না।"},400);
  const [pr,sr]=await Promise.all([productRequested.length?fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/products.json",{cf:{cacheTtl:60,cacheEverything:true}}):Promise.resolve(null),serviceRequested.length?fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/src/data/services.json",{cf:{cacheTtl:60,cacheEverything:true}}):Promise.resolve(null)]);
  if((pr&&!pr.ok)||(sr&&!sr.ok))return json({success:false,message:"পণ্য বা সার্ভিসের তালিকা যাচাই করা যাচ্ছে না।"},502);
  const pc=pr?await pr.json():[],sc=sr?await sr.json():[],normalized=[];
  for(const req of items){
   const itemType=req.itemType||cartType,catalog=itemType==="product"?pc:sc,entry=catalog.find(x=>String(x.id)===String(req.id)||String(x.slug)===String(req.id)),quantity=Number(req.quantity);
   if(!entry||entry.active===false||!Number.isInteger(quantity)||quantity<1||quantity>20)return json({success:false,message:"কার্টের একটি আইটেম বা পরিমাণ সঠিক নয়।"},400);
   if(itemType==="service"&&entry.available===false)return json({success:false,message:"এই সার্ভিসটি বর্তমানে পাওয়া যাচ্ছে না।"},409);
   if(itemType==="service"&&entry.priceType==="custom")return json({success:false,message:"এই সার্ভিসের মূল্য জানতে আগে আমাদের সাথে যোগাযোগ করুন।"},400);
   const price=Number(entry.price);if(!Number.isFinite(price)||price<0)return json({success:false,message:"এই আইটেমের মূল্য এখনো নির্ধারণ করা হয়নি।"},400);
   if(req.expectedPrice!==undefined&&Number(req.expectedPrice)!==price)return json({success:false,message:"“"+String(entry.name?.bn||entry.name?.en||entry.name||"একটি পণ্য")+"”-এর দাম পরিবর্তিত হয়েছে। কার্ট থেকে আইটেমটি সরিয়ে বর্তমান দামে আবার যোগ করে অর্ডার দিন।"},409);
   if(itemType==="product"){const stock=Number(entry.stock??0);if(!Number.isInteger(stock)||stock<quantity)return json({success:false,message:"“"+String(entry.name?.bn||entry.name?.en||entry.name||"পণ্য")+"” পর্যাপ্ত স্টকে নেই। বর্তমান স্টক: "+Math.max(0,Number.isFinite(stock)?stock:0)+"টি।"},409);}
   const oldPrice=Number(entry.oldPrice||0),discountPerUnit=Number.isFinite(oldPrice)&&oldPrice>price?oldPrice-price:0,purchasePrice=itemType==="product"&&entry.purchasePrice!==""&&entry.purchasePrice!==null&&entry.purchasePrice!==undefined?Number(entry.purchasePrice):null;
   if(itemType==="product"&&purchasePrice!==null&&(!Number.isFinite(purchasePrice)||purchasePrice<0))return json({success:false,message:"পণ্যের ক্রয়মূল্য সঠিক নয়। Admin Panel থেকে ক্রয়মূল্য যাচাই করুন।"},400);
   normalized.push({id:String(entry.id??entry.slug),itemType,name:entry.name,price,discountPerUnit,...(itemType==="service"?{deliveryTime:String(entry.deliveryTime||"")}:{purchasePrice}),quantity,lineTotal:price*quantity});
  }
  const subtotal=normalized.reduce((s,x)=>s+x.lineTotal,0),productSubtotal=normalized.filter(x=>x.itemType==="product").reduce((s,x)=>s+x.lineTotal,0),discountTotal=normalized.reduce((s,x)=>s+x.discountPerUnit*x.quantity,0),hasProducts=productRequested.length>0;
  if(!env.GITHUB_TOKEN)return json({success:false,message:"অর্ডার সেটিংস সার্ভিস কনফিগার করা হয়নি।"},503);
  const settingsResponse=await fetch("https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/src/data/settings.json?ref=main",{headers:{Authorization:"Bearer "+env.GITHUB_TOKEN,"User-Agent":"Digital-Point-Shop/1.0",Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Cache-Control":"no-cache"},cache:"no-store"});
  const settingsFile=await settingsResponse.json().catch(()=>null);
  if(!settingsResponse.ok||!settingsFile?.content)return json({success:false,message:"দোকানের অর্ডার সেটিংস যাচাই করা যায়নি।"},502);
  const settingsDecoded=atob(settingsFile.content.replace(/\s/g,"")),settingsBytes=Uint8Array.from(settingsDecoded,ch=>ch.charCodeAt(0));
  const site=JSON.parse(new TextDecoder().decode(settingsBytes)),operations=site.operations||{},shipping=operations.shipping||{};
  if(operations.maintenanceMode)return json({success:false,message:"ওয়েবসাইটে সাময়িক রক্ষণাবেক্ষণ চলছে। এখন নতুন অর্ডার নেওয়া হচ্ছে না।"},503);
  let deliveryFee=0,selectedArea=deliveryArea==="outsideDhaka"?"outsideDhaka":"insideDhaka";
  if(hasProducts){
   if(shipping.enabled===false)return json({success:false,message:"ডেলিভারি সাময়িকভাবে বন্ধ রয়েছে।"},503);
   deliveryFee=Number(site.delivery?.[selectedArea]);if(!Number.isInteger(deliveryFee)||deliveryFee<0)return json({success:false,message:"Website Settings-এ ডেলিভারি চার্জ সঠিকভাবে সেট করা নেই।"},503);
   const threshold=Number(shipping.freeShippingThreshold||0);if(threshold>0&&productSubtotal>=threshold)deliveryFee=0;
  }
  const session=await getCustomerSession(request,env),validSession=session&&session.phone===normalizeBangladeshPhone(customer.phone);
  if(operations.customerAccess?.guestCheckout===false&&!validSession)return json({success:false,message:"অর্ডার করতে Customer Account-এ লগইন করুন।"},403);
  const pay=String(paymentMethod||"COD").toUpperCase(),enabled=operations.paymentMethods||{cod:true},allowed=pay==="COD"?enabled.cod!==false:pay==="BKASH"?Boolean(enabled.bkash):pay==="NAGAD"?Boolean(enabled.nagad):false;
  if(!allowed)return json({success:false,message:"নির্বাচিত পেমেন্ট পদ্ধতি চালু নেই।"},400);
  const paymentReference=String(body.paymentReference||"").trim().slice(0,100);if(pay!=="COD"&&!paymentReference)return json({success:false,message:"Transaction ID / Payment Reference প্রয়োজন।"},400);
  const times=normalized.filter(x=>x.itemType==="service").map(x=>x.deliveryTime).filter(Boolean),estimate=[hasProducts?String((selectedArea==="outsideDhaka"?shipping.estimatedDaysOutsideDhaka:shipping.estimatedDaysInsideDhaka)||""):"",...times].filter(Boolean).join(" · ");
  const order={customerId:validSession?session.customerId:"",orderId:`DP-${clientRequestId}`,createdAt:new Date().toISOString(),cartType,customer:{name:String(customer.name).trim().slice(0,120),phone:normalizeBangladeshPhone(customer.phone).slice(0,20),alternativePhone:normalizeBangladeshPhone(customer.alternativePhone||"").slice(0,20),email:String(customer.email||"").trim().slice(0,160),district:String(customer.district||"").trim().slice(0,100),area:String(customer.area).trim().slice(0,120),address:String(customer.address).trim().slice(0,500)},deliveryArea:hasProducts?selectedArea:"",deliveryMethod:hasProducts?(serviceRequested.length?"Courier + Service fulfillment":"Courier"):"Service fulfillment",deliveryEstimate:estimate,note:String(note||"").trim().slice(0,500),paymentMethod:pay,paymentReference,items:normalized,subtotal,productSubtotal,serviceSubtotal:subtotal-productSubtotal,discountTotal,deliveryFee,total:subtotal+deliveryFee,status:"Pending"};
  const upstream=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"createOrder",apiKey:env.ORDER_API_SECRET,order})}),result=await upstream.json().catch(()=>null);
  if(!upstream.ok||!result?.success)return json({success:false,message:"অর্ডার সংরক্ষণ করা যায়নি। পরে আবার চেষ্টা করুন।"},502);
  return json({success:true,orderId:order.orderId,message:"Order received.",order:{subtotal:order.subtotal,productSubtotal:order.productSubtotal,serviceSubtotal:order.serviceSubtotal,discountTotal:order.discountTotal,deliveryFee:order.deliveryFee,total:order.total,deliveryEstimate:order.deliveryEstimate,items:order.items.map(({id,itemType,name,price,quantity,lineTotal,deliveryTime})=>({id,itemType,name,price,quantity,lineTotal,deliveryTime}))}},201);
 }catch{return json({success:false,message:"অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।"},500);}
}

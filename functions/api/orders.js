import { getCustomerSession, normalizeBangladeshPhone } from "../_utils/customer.js";

const CATALOG_PATH="src/data/products.json";
const CATALOG_URL="https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/"+CATALOG_PATH;
function githubHeaders(env){return {Authorization:"Bearer "+env.GITHUB_TOKEN,"User-Agent":"Digital-Point-Shop/1.0",Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"};}
async function appsScriptRequest(env,action,extra={}) {
 const response=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,apiKey:env.ORDER_API_SECRET,...extra})});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data?.success)throw new Error(data?.message||"Google Sheets request failed");
 return data;
}
async function adjustProductStock(env,items,direction,orderId){
 const quantities=new Map();
 for(const item of items.filter(x=>x.itemType==="product")){
  const id=String(item.id||""),quantity=Number(item.quantity);
  if(!id||!Number.isInteger(quantity)||quantity<1)throw new Error("পণ্যের স্টক তথ্য সঠিক নয়।");
  quantities.set(id,(quantities.get(id)||0)+quantity);
 }
 if(!quantities.size)return [];
 for(let attempt=0;attempt<4;attempt++){
  const response=await fetch(CATALOG_URL,{headers:githubHeaders(env),cache:"no-store"});
  const file=await response.json().catch(()=>null);
  if(!response.ok||!file?.content)throw new Error("GitHub থেকে পণ্যের স্টক যাচাই করা যায়নি।");
  const binary=atob(file.content.replace(/\s/g,"")),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
  const products=JSON.parse(new TextDecoder().decode(bytes)),changes=[];
  for(const [id,quantity] of quantities){
   const product=products.find(p=>String(p.id)===id||String(p.slug)===id);
   if(!product)throw new Error("পণ্যের তথ্য পাওয়া যায়নি: "+id);
   const previous=Number(product.stock??0),next=previous+direction*quantity;
   if(!Number.isInteger(previous)||previous<0||next<0)throw new Error("“"+String(product.name?.bn||product.name?.en||product.name||id)+"” পর্যাপ্ত স্টকে নেই। বর্তমান স্টক: "+Math.max(0,Number.isFinite(previous)?previous:0)+"টি।");
   changes.push({productId:String(product.id??product.slug),productName:String(product.name?.bn||product.name?.en||product.name||id),quantity,previousStock:previous,newStock:next,direction});
   product.stock=next;
  }
  const content=JSON.stringify(products,null,2),encoded=btoa(String.fromCharCode(...new TextEncoder().encode(content)));
  const saved=await fetch(CATALOG_URL,{method:"PUT",headers:githubHeaders(env),body:JSON.stringify({message:(direction<0?"Reserve stock for order ":"Restore stock for order ")+orderId,content:encoded,sha:file.sha,branch:"main"})});
  if(saved.ok)return changes;
  if(saved.status===409&&attempt<3)continue;
  const error=await saved.json().catch(()=>null);
  throw new Error("পণ্যের স্টক আপডেট করা যায়নি: "+String(error?.message||"GitHub update failed").slice(0,180));
 }
 throw new Error("একই সময়ে স্টক পরিবর্তন হয়েছে। আবার চেষ্টা করুন।");
}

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
   normalized.push({id:String(entry.id??entry.slug),itemType,name:entry.name,price,discountPerUnit,...(itemType==="service"?{deliveryTime:String(entry.deliveryTime||"")}:{purchasePrice}),...(itemType==="product"&&req.bundleId?{bundleId:String(req.bundleId)}:{}),quantity,lineTotal:price*quantity});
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
  const bundleGroups=new Map();
  for(const item of normalized.filter(x=>x.bundleId)){if(item.itemType!=="product")return json({success:false,message:"Bundle-এ শুধু পণ্য রাখা যাবে।"},400);const list=bundleGroups.get(item.bundleId)||[];list.push(item);bundleGroups.set(item.bundleId,list);}
  let bundleDiscount=0;
  for(const [bundleId,group] of bundleGroups){
   const bundle=(Array.isArray(site.bundles)?site.bundles:[]).find(x=>String(x.id)===bundleId&&x.active!==false);
   const expected=[...(bundle?.productIds||[])].map(String).sort(),actual=group.map(x=>String(x.id)).sort();
   if(!bundle||expected.length<2||expected.length!==actual.length||expected.some((id,i)=>id!==actual[i])||group.some(x=>x.quantity!==1))return json({success:false,message:"Bundle-এর পণ্যের তালিকা পরিবর্তিত হয়েছে। কার্ট থেকে Bundle সরিয়ে আবার যোগ করুন।"},409);
   const regular=group.reduce((sum,x)=>sum+x.lineTotal,0),bundlePrice=Number(bundle.price);
   if(!Number.isFinite(bundlePrice)||bundlePrice<=0||bundlePrice>regular)return json({success:false,message:"Bundle-এর মূল্য সঠিক নয়।"},409);
   bundleDiscount+=regular-bundlePrice;
  }
  const couponCode=String(body.couponCode||"").trim().toUpperCase().slice(0,24);
  let couponDiscount=0,coupon=null;
  if(couponCode){
   coupon=(Array.isArray(site.coupons)?site.coupons:[]).find(x=>String(x.code||"").toUpperCase()===couponCode&&x.active!==false);
   const now=Date.now();
   if(!coupon)return json({success:false,message:"কুপন কোডটি সঠিক নয় অথবা বর্তমানে চালু নেই।"},400);
   if(coupon.startsAt&&Date.parse(coupon.startsAt)>now||coupon.endsAt&&Date.parse(coupon.endsAt)<now)return json({success:false,message:"এই কুপনের মেয়াদ শেষ অথবা এখনো শুরু হয়নি।"},400);
   if(coupon.usageLimit&&Number(coupon.usedCount||0)>=Number(coupon.usageLimit))return json({success:false,message:"এই কুপনের ব্যবহারের সীমা শেষ হয়েছে।"},400);
   if(productSubtotal-bundleDiscount<Number(coupon.minOrder||0))return json({success:false,message:"কুপন ব্যবহারে ন্যূনতম পণ্যের মূল্য "+Number(coupon.minOrder||0)+" টাকা হতে হবে।"},400);
   couponDiscount=coupon.type==="percent"?Math.floor((productSubtotal-bundleDiscount)*Number(coupon.value||0)/100):Number(coupon.value||0);
   if(coupon.maxDiscount!==null&&coupon.maxDiscount!==undefined&&coupon.maxDiscount!=="")couponDiscount=Math.min(couponDiscount,Number(coupon.maxDiscount)||0);
   couponDiscount=Math.max(0,Math.min(productSubtotal-bundleDiscount,couponDiscount));
   if(!couponDiscount)return json({success:false,message:"এই অর্ডারে কুপনের ছাড় প্রযোজ্য নয়।"},400);
  }
  if(hasProducts&&Number(shipping.freeShippingThreshold||0)>0){const afterDiscount=productSubtotal-bundleDiscount-couponDiscount;deliveryFee=afterDiscount>=Number(shipping.freeShippingThreshold)?0:Number(site.delivery?.[selectedArea]);}
  const session=await getCustomerSession(request,env),validSession=session&&session.phone===normalizeBangladeshPhone(customer.phone);
  if(operations.customerAccess?.guestCheckout===false&&!validSession)return json({success:false,message:"অর্ডার করতে Customer Account-এ লগইন করুন।"},403);
  const pay=String(paymentMethod||"COD").toUpperCase(),enabled=operations.paymentMethods||{cod:true},allowed=pay==="COD"?enabled.cod!==false:pay==="BKASH"?Boolean(enabled.bkash):pay==="NAGAD"?Boolean(enabled.nagad):false;
  if(!allowed)return json({success:false,message:"নির্বাচিত পেমেন্ট পদ্ধতি চালু নেই।"},400);
  const paymentReference=String(body.paymentReference||"").trim().slice(0,100);if(pay!=="COD"&&!paymentReference)return json({success:false,message:"Transaction ID / Payment Reference প্রয়োজন।"},400);
  const times=normalized.filter(x=>x.itemType==="service").map(x=>x.deliveryTime).filter(Boolean),estimate=[hasProducts?String((selectedArea==="outsideDhaka"?shipping.estimatedDaysOutsideDhaka:shipping.estimatedDaysInsideDhaka)||""):"",...times].filter(Boolean).join(" · ");
  const order={customerId:validSession?session.customerId:"",orderId:`DP-${clientRequestId}`,createdAt:new Date().toISOString(),cartType,customer:{name:String(customer.name).trim().slice(0,120),phone:normalizeBangladeshPhone(customer.phone).slice(0,20),alternativePhone:normalizeBangladeshPhone(customer.alternativePhone||"").slice(0,20),email:String(customer.email||"").trim().slice(0,160),district:String(customer.district||"").trim().slice(0,100),area:String(customer.area).trim().slice(0,120),address:String(customer.address).trim().slice(0,500)},deliveryArea:hasProducts?selectedArea:"",deliveryMethod:hasProducts?(serviceRequested.length?"Courier + Service fulfillment":"Courier"):"Service fulfillment",deliveryEstimate:estimate,note:String(note||"").trim().slice(0,500),paymentMethod:pay,paymentReference,items:normalized,subtotal,productSubtotal,serviceSubtotal:subtotal-productSubtotal,discountTotal:discountTotal+bundleDiscount+couponDiscount,bundleDiscount,couponCode,couponDiscount,deliveryFee,total:subtotal-bundleDiscount-couponDiscount+deliveryFee,status:"Pending"};
  const signaturePayload={cartType:order.cartType,customer:order.customer,deliveryArea:order.deliveryArea,note:order.note,paymentMethod:order.paymentMethod,paymentReference:order.paymentReference,couponCode:order.couponCode,couponDiscount:order.couponDiscount,bundleDiscount:order.bundleDiscount,items:order.items.map(({id,itemType,price,quantity,lineTotal,bundleId})=>({id,itemType,price,quantity,lineTotal,bundleId})),subtotal:order.subtotal,deliveryFee:order.deliveryFee,total:order.total};
  order.requestSignature=JSON.stringify(signaturePayload);
  let existing;
  try{existing=await appsScriptRequest(env,"getOrderRequest",{orderId:order.orderId,requestSignature:order.requestSignature});}
  catch{return json({success:false,message:"অর্ডার সিস্টেম আপডেট প্রয়োজন। Google Apps Script-এর নতুন সংস্করণ Deploy করুন।"},503);}
  if(existing.exists){
   if(!existing.matches)return json({success:false,code:existing.legacy?"LEGACY_ORDER_EXISTS":"REQUEST_CONFLICT",message:existing.legacy?"এই Order ID-তে আগের একটি অর্ডার রয়েছে। নতুন অর্ডার দেওয়ার আগে Order Lookup দিয়ে আগের অর্ডারটি যাচাই করুন।":"অর্ডারের তথ্য পরিবর্তিত হয়েছে। নতুন অনুরোধ তৈরি করে আবার চেষ্টা করুন।"},409);
   return json({success:true,orderId:order.orderId,message:"Order received.",order:{subtotal:order.subtotal,productSubtotal:order.productSubtotal,serviceSubtotal:order.serviceSubtotal,discountTotal:order.discountTotal,deliveryFee:order.deliveryFee,total:order.total,couponCode:order.couponCode,couponDiscount:order.couponDiscount,bundleDiscount:order.bundleDiscount,deliveryEstimate:order.deliveryEstimate,items:order.items.map(({id,itemType,name,price,quantity,lineTotal,deliveryTime})=>({id,itemType,name,price,quantity,lineTotal,deliveryTime}))}},200);
  }
  let stockChanges=[];
  try{stockChanges=await adjustProductStock(env,order.items,-1,order.orderId);}
  catch(error){return json({success:false,message:error?.message||"পণ্যের স্টক সংরক্ষণ করা যায়নি।"},409);}
  let result=null,upstreamOk=false;
  try{
   const upstream=await fetch(env.GOOGLE_APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"createOrder",apiKey:env.ORDER_API_SECRET,order:{...order,stockReserved:stockChanges.length>0}})});
   result=await upstream.json().catch(()=>null);upstreamOk=upstream.ok&&Boolean(result?.success);
  }catch{}
  if(upstreamOk&&result?.duplicate){
   try{if(stockChanges.length)await adjustProductStock(env,order.items,1,order.orderId);}
   catch{return json({success:false,message:"একই অর্ডার পুনরায় জমা হয়েছে, তবে অতিরিক্ত স্টক ফেরানো যায়নি। Admin Inventory জরুরি ভিত্তিতে যাচাই করুন।"},502);}
   return json({success:true,orderId:order.orderId,message:"Order received.",order:{subtotal:order.subtotal,productSubtotal:order.productSubtotal,serviceSubtotal:order.serviceSubtotal,discountTotal:order.discountTotal,deliveryFee:order.deliveryFee,total:order.total,deliveryEstimate:order.deliveryEstimate,items:order.items.map(({id,itemType,name,price,quantity,lineTotal,deliveryTime})=>({id,itemType,name,price,quantity,lineTotal,deliveryTime}))}},200);
  }
  if(!upstreamOk){
   let check;
   try{check=await appsScriptRequest(env,"getOrderRequest",{orderId:order.orderId,requestSignature:order.requestSignature});}
   catch{return json({success:false,message:"অর্ডারটি সংরক্ষিত হয়েছে কি না নিশ্চিত হওয়া যায়নি। অনুগ্রহ করে পুনরায় অর্ডার না দিয়ে দোকানের সাথে যোগাযোগ করুন; স্টক নিরাপত্তার জন্য সংরক্ষিত রাখা হয়েছে।"},502);}
   const savedOrder=check.exists&&check.matches;
   if(check.exists&&!check.matches){
    try{if(stockChanges.length)await adjustProductStock(env,order.items,1,order.orderId);}
    catch{return json({success:false,message:"অর্ডারের অনুরোধ মেলেনি এবং অতিরিক্ত স্টক ফেরানো যায়নি। Admin Inventory জরুরি ভিত্তিতে যাচাই করুন।"},502);}
    return json({success:false,code:check.legacy?"LEGACY_ORDER_EXISTS":"REQUEST_CONFLICT",message:check.legacy?"এই Order ID-তে আগের একটি অর্ডার রয়েছে। নতুন অর্ডার দেওয়ার আগে Order Lookup দিয়ে আগের অর্ডারটি যাচাই করুন।":"অর্ডারের তথ্য পরিবর্তিত হয়েছে। নতুন অনুরোধ তৈরি করে আবার চেষ্টা করুন।"},409);
   }
   if(!savedOrder){
    try{if(stockChanges.length)await adjustProductStock(env,order.items,1,order.orderId);}
    catch(rollbackError){return json({success:false,message:"অর্ডার সংরক্ষণে সমস্যা হয়েছে এবং স্টক স্বয়ংক্রিয়ভাবে ফেরানো যায়নি। Admin Inventory-তে স্টক জরুরি ভিত্তিতে যাচাই করুন।"},502);}
    return json({success:false,message:"অর্ডার Google Sheets-এ সংরক্ষণ করা যায়নি। পরে আবার চেষ্টা করুন।"},502);
   }
  }
  return json({success:true,orderId:order.orderId,message:"Order received.",order:{subtotal:order.subtotal,productSubtotal:order.productSubtotal,serviceSubtotal:order.serviceSubtotal,discountTotal:order.discountTotal,deliveryFee:order.deliveryFee,total:order.total,deliveryEstimate:order.deliveryEstimate,items:order.items.map(({id,itemType,name,price,quantity,lineTotal,deliveryTime})=>({id,itemType,name,price,quantity,lineTotal,deliveryTime}))}},201);
 }catch{return json({success:false,message:"অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।"},500);}
}

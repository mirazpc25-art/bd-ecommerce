import { isAdmin, json } from "../../_utils/admin.js";
export async function onRequestPost({request,env}){
 if(!(await isAdmin(request,env)))return json({success:false,message:"অনুমতি নেই।"},401);
 if(!env.GITHUB_TOKEN)return json({success:false,message:"ছবি আপলোডের জন্য GITHUB_TOKEN প্রয়োজন।"},503);
 try{
  const b=await request.json();const mime=String(b.mime||"");const allowed={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};
  if(!allowed[mime]||typeof b.data!=="string"||b.data.length>7_000_000)return json({success:false,message:"JPG, PNG, WebP বা AVIF ছবি (সর্বোচ্চ 5MB) দিন।"},400);
  const raw=b.data.replace(/^data:[^,]+,/,"");if(!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))return json({success:false,message:"ছবির ডেটা সঠিক নয়।"},400);
  const bytes=Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0));if(bytes.length>5*1024*1024)return json({success:false,message:"ছবির সাইজ 5MB-এর বেশি।"},413);
  const filename="public/uploads/"+Date.now()+"-"+crypto.randomUUID().slice(0,8)+"."+allowed[mime];
  const encoded=raw;
  const response=await fetch("https://api.github.com/repos/mirazpc25-art/bd-ecommerce/contents/"+filename,{method:"PUT",headers:{Authorization:"Bearer "+env.GITHUB_TOKEN,"User-Agent":"Digital-Point-Shop/1.0",Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:JSON.stringify({message:"Upload catalog image",content:encoded,branch:"main"})});
  const data=await response.json().catch(()=>null);if(!response.ok)return json({success:false,message:data?.message||"GitHub-এ ছবি সংরক্ষণ হয়নি।"},502);
  return json({success:true,path:"/"+filename.replace(/^public\//,""),commit:data.commit?.sha||""},201);
 }catch{return json({success:false,message:"ছবি আপলোড করা যায়নি।"},500);}
}

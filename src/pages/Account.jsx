import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, LogIn, UserPlus, Package, LogOut, Save, LockKeyhole } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

const money = (v) => "৳" + Number(v || 0).toLocaleString("en-BD");
export default function Account() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const accountEnabled = settings.operations?.customerAccess?.customerAccounts !== false;
  const [customer,setCustomer]=useState(null), [orders,setOrders]=useState([]);
  const [mode,setMode]=useState("login"), [busy,setBusy]=useState(false), [error,setError]=useState(""), [notice,setNotice]=useState("");
  const [form,setForm]=useState({name:"",phone:"",email:"",password:"",district:"",area:"",address:""});
  const [passwordForm,setPasswordForm]=useState({currentPassword:"",newPassword:"",confirmPassword:""});
  const update=(e)=>setForm(v=>({...v,[e.target.name]:e.target.value}));
  const load=async()=>{
    const r=await fetch("/api/customer/me"), d=await r.json().catch(()=>({}));
    if(!r.ok) { setCustomer(null); return; }
    setCustomer(d.customer); setForm(v=>({...v,...d.customer,password:""}));
    const o=await fetch("/api/customer/orders"), od=await o.json().catch(()=>({}));
    if(o.ok) setOrders(od.orders||[]);
  };
  useEffect(()=>{if(accountEnabled) load().catch(()=>{});},[accountEnabled]);
  const submit=async(e)=>{
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try{
      const endpoint=mode==="login"?"/api/customer/login":"/api/customer/register";
      const payload=mode==="login"?{phone:form.phone,password:form.password}:form;
      const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.success) throw new Error(d.message||"অনুরোধটি সম্পন্ন হয়নি।");
      setNotice(mode==="login"?"সফলভাবে লগইন হয়েছে।":"অ্যাকাউন্ট তৈরি হয়েছে।");
      await load();
    }catch(err){setError(err.message||"সমস্যা হয়েছে।");}
    finally{setBusy(false);}
  };
  const save=async(e)=>{
    e.preventDefault();setBusy(true);setError("");setNotice("");
    try{const r=await fetch("/api/customer/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
      const d=await r.json();if(!r.ok||!d.success)throw new Error(d.message||"আপডেট হয়নি।");
      setCustomer(d.customer);setNotice("প্রোফাইল আপডেট হয়েছে।");
    }catch(err){setError(err.message);}finally{setBusy(false);}
  };
  const changePassword=async(e)=>{
    e.preventDefault();setBusy(true);setError("");setNotice("");
    if(passwordForm.newPassword!==passwordForm.confirmPassword){setError("নতুন পাসওয়ার্ড দুটি মিলছে না।");setBusy(false);return;}
    try{
      const r=await fetch("/api/customer/password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({currentPassword:passwordForm.currentPassword,newPassword:passwordForm.newPassword})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.success)throw new Error(d.message||"পাসওয়ার্ড পরিবর্তন হয়নি।");
      setPasswordForm({currentPassword:"",newPassword:"",confirmPassword:""});
      setNotice("পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।");
    }catch(err){setError(err.message||"সমস্যা হয়েছে।");}
    finally{setBusy(false);}
  };
  const logout=async()=>{await fetch("/api/customer/me",{method:"DELETE"});setCustomer(null);setOrders([]);setForm({name:"",phone:"",email:"",password:"",district:"",area:"",address:""});setNotice("লগআউট হয়েছে।");};
  const field=(name,label,type="text",required=false)=> <label className="block text-sm font-semibold text-slate-700">{label}<input name={name} type={type} value={form[name]||""} onChange={update} required={required} autoComplete={name==="password"?(mode==="login"?"current-password":"new-password"):name} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"/></label>;
  if (!accountEnabled) return <section className="container-shell py-16 text-center"><div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-extrabold text-slate-900">Customer Account সাময়িকভাবে বন্ধ</h1><p className="mt-3 text-sm text-slate-500">এ মুহূর্তে গ্রাহক অ্যাকাউন্ট সুবিধা চালু নেই। Guest Checkout ব্যবহার করে অর্ডার করতে পারবেন।</p><Link to="/" className="mt-5 inline-flex rounded-xl bg-brand-600 px-5 py-3 font-bold text-white">হোমে ফিরে যান</Link></div></section>;
  return <section className="container-shell py-9 sm:py-12">
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700"><UserRound size={24}/></span><div><h1 className="text-2xl font-extrabold text-slate-900">{t("আমার অ্যাকাউন্ট","My Account")}</h1><p className="text-sm text-slate-500">{t("অ্যাকাউন্ট ও অর্ডার পরিচালনা করুন","Manage your profile and orders")}</p></div></div>
      {error&&<p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice&&<p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      {!customer?<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex gap-2"><button type="button" onClick={()=>setMode("login")} className={"flex-1 rounded-xl px-4 py-3 text-sm font-bold "+(mode==="login"?"bg-brand-600 text-white":"bg-slate-100 text-slate-600")}><LogIn className="mr-2 inline" size={16}/>{t("লগইন","Login")}</button><button type="button" onClick={()=>setMode("register")} className={"flex-1 rounded-xl px-4 py-3 text-sm font-bold "+(mode==="register"?"bg-brand-600 text-white":"bg-slate-100 text-slate-600")}><UserPlus className="mr-2 inline" size={16}/>{t("নতুন অ্যাকাউন্ট","Register")}</button></div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {mode==="register"&&<>{field("name",t("আপনার নাম *","Full name *"),"text",true)}{field("email",t("ইমেইল (ঐচ্ছিক)","Email (optional)"),"email")}</>}
          {field("phone",t("মোবাইল নম্বর *","Mobile number *"),"tel",true)}
          {field("password",t("পাসওয়ার্ড *","Password *"),"password",true)}
          {mode==="register"&&<p className="text-xs text-slate-500 sm:col-span-2">কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড ব্যবহার করুন।</p>}
          <button disabled={busy} className="rounded-xl bg-brand-600 px-5 py-3 font-bold text-white disabled:opacity-60 sm:col-span-2">{busy?"অপেক্ষা করুন...":mode==="login"?"লগইন করুন":"অ্যাকাউন্ট তৈরি করুন"}</button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">Guest Checkout-ও আগের মতো ব্যবহার করতে পারবেন।</p>
      </div>:<>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div><p className="font-bold text-slate-900">{customer.name}</p><p className="text-sm text-slate-500">{customer.phone}</p></div>
          <button onClick={logout} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"><LogOut className="mr-1 inline" size={15}/>লগআউট</button>
        </div>
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-5">
          <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-extrabold text-slate-900">প্রোফাইল তথ্য</h2>
            <div className="grid gap-3">{field("name","নাম *","text",true)}<label className="block text-sm font-semibold text-slate-700">মোবাইল নম্বর<input value={customer.phone||""} readOnly className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-normal"/></label>{field("email","ইমেইল","email")}{field("district","জেলা")}{field("area","এলাকা / থানা")}{field("address","সম্পূর্ণ ঠিকানা")}</div>
            <button disabled={busy} className="mt-4 w-full rounded-xl bg-brand-600 px-4 py-3 font-bold text-white"><Save className="mr-2 inline" size={16}/>তথ্য সংরক্ষণ</button>
          </form>
          <form onSubmit={changePassword} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 font-extrabold text-slate-900"><LockKeyhole size={18}/>পাসওয়ার্ড পরিবর্তন</h2>
            <div className="grid gap-3">
              <label className="block text-sm font-semibold text-slate-700">বর্তমান পাসওয়ার্ড<input required type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={e=>setPasswordForm(v=>({...v,currentPassword:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal"/></label>
              <label className="block text-sm font-semibold text-slate-700">নতুন পাসওয়ার্ড<input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={e=>setPasswordForm(v=>({...v,newPassword:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal"/></label>
              <label className="block text-sm font-semibold text-slate-700">নতুন পাসওয়ার্ড আবার লিখুন<input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.confirmPassword} onChange={e=>setPasswordForm(v=>({...v,confirmPassword:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal"/></label>
            </div>
            <button disabled={busy} className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 font-bold text-white">পাসওয়ার্ড আপডেট করুন</button>
          </form>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 font-extrabold text-slate-900"><Package size={19}/>আমার অর্ডার</h2>
            {!orders.length?<p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">এখনো কোনো অর্ডার পাওয়া যায়নি। <Link to="/products" className="font-bold text-brand-700">পণ্য দেখুন</Link></p>:
              <div className="space-y-3">{orders.map(o=><article key={o.orderId} className="rounded-xl border border-slate-100 p-4"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm text-slate-900">{o.orderId}</strong><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{o.status}</span></div><p className="mt-2 text-xs text-slate-500">{o.cartType==="mixed"?"পণ্য + সার্ভিস":o.cartType==="product"?"পণ্য":"সার্ভিস"} · {o.items?.length||0}টি আইটেম · {o.createdAt ? new Date(o.createdAt).toLocaleDateString("bn-BD") : ""}</p><div className="mt-2 flex justify-between text-sm"><span className="text-slate-500">মোট</span><strong>{money(o.total)}</strong></div><details className="mt-3 border-t border-slate-100 pt-3"><summary className="cursor-pointer text-xs font-bold text-brand-700">অর্ডারের বিস্তারিত দেখুন</summary><div className="mt-3 space-y-2">{(o.items||[]).map((item,index)=><div key={item.id+"-"+index} className="flex justify-between gap-3 text-xs"><span className="text-slate-600"><span className="mr-1 text-[10px] font-bold">{item.itemType==="service"?"সার্ভিস":"পণ্য"}</span>{item.name} × {item.quantity}</span><strong className="shrink-0 text-slate-800">{money(item.lineTotal)}</strong></div>)}</div><div className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-500"><div className="flex justify-between"><span>সাবটোটাল</span><span>{money(o.subtotal)}</span></div><div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{money(o.deliveryFee)}</span></div></div></details></article>)}</div>}
          </div>
        </div>
      </>}
    </div>
  </section>;
}

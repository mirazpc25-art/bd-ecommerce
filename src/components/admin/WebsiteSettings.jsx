import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Save, Image as ImageIcon, Globe, Megaphone, Search } from "lucide-react";
import { useSiteSettings } from "../../context/SiteSettingsContext";

const Field = ({ label, value, onChange, type = "text", hint, ...props }) => (
  <label className="block text-sm font-bold text-slate-700">{label}
    <input type={type} value={value ?? ""} onChange={e => onChange(e.target.value)} {...props}
      className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-50"/>
    {hint && <span className="mt-1 block text-xs font-normal text-slate-400">{hint}</span>}
  </label>
);

export default function WebsiteSettings() {
  const { settings: liveSettings, setSettings: setLiveSettings, refresh } = useSiteSettings();
  const [form, setForm] = useState(liveSettings);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/site-settings");
      const data = await response.json();
      if (response.status === 401) throw new Error("সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "Website Settings লোড হয়নি।");
      setForm(data.settings);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const set = (path, value) => setForm(current => {
    const next = structuredClone(current);
    const keys = path.split(".");
    let target = next;
    keys.slice(0, -1).forEach(key => { target[key] ??= {}; target = target[key]; });
    target[keys[keys.length - 1]] = value;
    return next;
  });

  const fileData = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve({ dataUrl: reader.result }); reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।")); reader.readAsDataURL(file); });

  const save = async e => {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/site-settings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: form, assets: { ...(logoFile ? { logo: await fileData(logoFile) } : {}), ...(faviconFile ? { favicon: await fileData(faviconFile) } : {}) } })
      });
      const data = await response.json();
      if (response.status === 401) throw new Error("সেশন শেষ হয়েছে। আবার লগইন করুন।");
      if (!response.ok || !data.success) throw new Error(data.message || "Settings সংরক্ষণ হয়নি।");
      setForm(data.settings);
      setLogoFile(null); setFaviconFile(null);
      setLiveSettings(data.settings);
      setMessage(data.message || "Settings সংরক্ষণ হয়েছে।");
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="rounded-2xl border bg-white p-8 text-center text-slate-500"><RefreshCw className="mx-auto mb-2 animate-spin"/>Website Settings লোড হচ্ছে...</div>;

  return <form onSubmit={save} className="space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><h3 className="text-lg font-extrabold text-slate-900">Website Identity</h3><p className="mt-1 text-sm text-slate-500">ওয়েবসাইটের নাম, লোগো ও Favicon নিয়ন্ত্রণ করুন।</p></div><Globe className="text-emerald-600"/></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Website Name (বাংলা)" value={form.storeName?.bn} onChange={v=>set("storeName.bn",v)} required/>
        <Field label="Website Name (English)" value={form.storeName?.en} onChange={v=>set("storeName.en",v)} required/>
        <div className="space-y-2"><Field label="Website Logo URL / Path" value={form.logo} onChange={v=>set("logo",v)} hint="আগে থেকে public-এ থাকা ফাইলের path বা image URL দিন।"/><label className="block text-xs font-semibold text-slate-600">অথবা কম্পিউটার থেকে Logo Upload (সর্বোচ্চ ২ MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setLogoFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-lg border border-slate-200 p-2 text-xs"/></label>{logoFile && <p className="text-xs text-emerald-700">নতুন ফাইল: {logoFile.name}</p>}</div>
        <div className="space-y-2"><Field label="Favicon URL / Path" value={form.favicon} onChange={v=>set("favicon",v)} hint="আগে থেকে public-এ থাকা ফাইলের path বা image URL দিন।"/><label className="block text-xs font-semibold text-slate-600">অথবা কম্পিউটার থেকে Favicon Upload (সর্বোচ্চ ২ MB)<input type="file" accept="image/png,image/jpeg,image/webp,image/x-icon" onChange={e=>setFaviconFile(e.target.files?.[0] || null)} className="mt-2 block w-full rounded-lg border border-slate-200 p-2 text-xs"/></label>{faviconFile && <p className="text-xs text-emerald-700">নতুন ফাইল: {faviconFile.name}</p>}</div>
      </div>
      {form.logo && <div className="mt-4 flex items-center gap-4 rounded-xl bg-slate-50 p-3"><img src={form.logo} alt="Logo preview" className="h-16 w-16 rounded-xl bg-white object-contain p-1"/><div className="text-xs text-slate-500"><ImageIcon size={15} className="mb-1"/>Logo preview</div></div>}
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Contact Information</h3>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Contact Number" value={form.contact?.phone} onChange={v=>set("contact.phone",v)}/>
        <Field label="WhatsApp Number (Future use)" value={form.contact?.whatsapp} onChange={v=>set("contact.whatsapp",v)} hint="আন্তর্জাতিক ফরম্যাটে লিখুন, যেমন 8801XXXXXXXXX।"/>
        <Field label="Email Address" type="email" value={form.contact?.email} onChange={v=>set("contact.email",v)}/>
        <Field label="Store Address" value={form.contact?.address} onChange={v=>set("contact.address",v)}/>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Social Media Links</h3>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Facebook Page Link" value={form.socialLinks?.facebookPage} onChange={v=>set("socialLinks.facebookPage",v)}/>
        <Field label="Instagram Link" value={form.socialLinks?.instagram} onChange={v=>set("socialLinks.instagram",v)}/>
        <Field label="Facebook Group Link" value={form.socialLinks?.facebookGroup} onChange={v=>set("socialLinks.facebookGroup",v)}/>
        <Field label="YouTube Link" value={form.socialLinks?.youtube} onChange={v=>set("socialLinks.youtube",v)}/>
        <Field label="WhatsApp Link" value={form.socialLinks?.whatsapp} onChange={v=>set("socialLinks.whatsapp",v)}/>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Currency & Homepage</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold text-slate-700">Currency<select value="BDT" disabled className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3"><option value="BDT">BDT — বাংলাদেশি টাকা (৳)</option></select><span className="mt-1 block text-xs font-normal text-slate-400">বর্তমান Checkout, অর্ডার ও রিপোর্ট সিস্টেম BDT-তে পরিচালিত হয়।</span></label>
        <div className="rounded-xl bg-slate-50 p-4"><p className="mb-3 text-sm font-bold text-slate-700">Homepage Sections</p>
          {[[ "hero","Hero Banner"],["promo","Promotional Banner"],["productCategories","Product Categories"],["featuredProducts","Featured Products"],["latestProducts","Latest Products"],["bestSelling","Best Selling Products"],["specialOffers","Special Offers"],["serviceCategories","Service Categories"],["featuredServices","Featured Services"],["whyChooseUs","Why Choose Us"],["reviews","Customer Reviews"],["faq","Frequently Asked Questions"],["newsletter","Newsletter / WhatsApp Updates"],["footer","Footer"]].map(([key,label])=><label key={key} className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.homepageSections?.[key] === true || (form.homepageSections?.[key] === undefined && !["newsletter"].includes(key))} onChange={e=>set("homepageSections."+key,e.target.checked)} className="h-4 w-4 accent-emerald-600"/>{label}</label>)}
        </div>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Homepage Content</h3>
      <p className="mt-1 text-sm text-slate-500">Promotional banner ও Customer Reviews-এর লেখা এখানে নিয়ন্ত্রণ করুন।</p>
      <div className="mt-4 space-y-4">
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={Boolean(form.promotion?.enabled)} onChange={e=>set("promotion.enabled",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>Promotional Banner চালু রাখুন</label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Promotion Title (বাংলা)" value={form.promotion?.title?.bn} onChange={v=>set("promotion.title.bn",v)}/>
          <Field label="Promotion Title (English)" value={form.promotion?.title?.en} onChange={v=>set("promotion.title.en",v)}/>
          <Field label="Promotion Description (বাংলা)" value={form.promotion?.description?.bn} onChange={v=>set("promotion.description.bn",v)}/>
          <Field label="Promotion Description (English)" value={form.promotion?.description?.en} onChange={v=>set("promotion.description.en",v)}/>
          <div className="sm:col-span-2"><Field label="Promotion Link" value={form.promotion?.link} onChange={v=>set("promotion.link",v)} hint="যেমন /products অথবা কোনো নির্দিষ্ট পেজের লিংক।"/></div>
        </div>
        <label className="block text-sm font-bold text-slate-700">Customer Reviews (প্রতি লাইনে: নাম | মতামত)
          <textarea rows="5" value={(form.homepageReviews||[]).map(r=>r.name+" | "+r.text).join("\n")} onChange={e=>set("homepageReviews",e.target.value.split(/\r?\n/).map(line=>{const [name,...parts]=line.split("|");return {name:name.trim(),text:parts.join("|").trim()};}).filter(r=>r.name&&r.text))} placeholder={"গ্রাহকের নাম | গ্রাহকের অনুমতি পাওয়া প্রকৃত মতামত"} className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal"/>
          <span className="mt-1 block text-xs font-normal text-slate-400">শুধু গ্রাহকের অনুমতি পাওয়া প্রকৃত মতামত যুক্ত করুন। কোনো ভুয়া রিভিউ যোগ করবেন না।</span>
        </label>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Footer Content</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Footer Description (বাংলা)" value={form.footer?.description?.bn} onChange={v=>set("footer.description.bn",v)}/>
        <Field label="Footer Description (English)" value={form.footer?.description?.en} onChange={v=>set("footer.description.en",v)}/>
        <Field label="Footer Tagline (বাংলা)" value={form.footer?.tagline?.bn} onChange={v=>set("footer.tagline.bn",v)}/>
        <Field label="Footer Tagline (English)" value={form.footer?.tagline?.en} onChange={v=>set("footer.tagline.en",v)}/>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2"><Search className="text-emerald-600"/><h3 className="text-lg font-extrabold text-slate-900">SEO Settings</h3></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="SEO Title (বাংলা)" value={form.seo?.title?.bn} onChange={v=>set("seo.title.bn",v)}/>
        <Field label="SEO Title (English)" value={form.seo?.title?.en} onChange={v=>set("seo.title.en",v)}/>
        <Field label="Meta Description (বাংলা)" value={form.seo?.description?.bn} onChange={v=>set("seo.description.bn",v)}/>
        <Field label="Meta Description (English)" value={form.seo?.description?.en} onChange={v=>set("seo.description.en",v)}/>
        <div className="sm:col-span-2"><Field label="SEO Keywords (comma separated)" value={form.seo?.keywords} onChange={v=>set("seo.keywords",v)}/></div><div className="sm:col-span-2"><Field label="Social Sharing Image URL / Path" value={form.seo?.socialImage} onChange={v=>set("seo.socialImage",v)} hint="Facebook, WhatsApp ও X-এ শেয়ার করলে এই ছবি দেখাবে। 1200×630 px JPG/PNG/WebP ব্যবহার করুন।"/></div>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2"><Megaphone className="text-emerald-600"/><h3 className="text-lg font-extrabold text-slate-900">Website Announcement</h3></div>
      <label className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={Boolean(form.announcement?.enabled)} onChange={e=>set("announcement.enabled",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>Announcement চালু রাখুন</label>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Announcement Text (বাংলা)" value={form.announcement?.text?.bn} onChange={v=>set("announcement.text.bn",v)}/>
        <Field label="Announcement Text (English)" value={form.announcement?.text?.en} onChange={v=>set("announcement.text.en",v)}/>
        <div className="sm:col-span-2"><Field label="Announcement Link (optional)" value={form.announcement?.link} onChange={v=>set("announcement.link",v)}/></div>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Shop Operations & Checkout</h3>
      <p className="mt-1 text-sm text-slate-500">দোকানের সাময়িক বন্ধ, পেমেন্ট ও গ্রাহক অর্ডার পদ্ধতি নিয়ন্ত্রণ করুন।</p>
      <div className="mt-5 space-y-4">
        <label className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm font-bold text-slate-800">
          <input type="checkbox" checked={Boolean(form.operations?.maintenanceMode)} onChange={e=>set("operations.maintenanceMode",e.target.checked)} className="mt-1 h-4 w-4 accent-emerald-600"/>
          <span>Maintenance Mode চালু করুন <small className="mt-1 block font-normal text-slate-500">চালু করলে সাধারণ ভিজিটর ওয়েবসাইটের পেজ ও নতুন অর্ডার করতে পারবে না; Admin Panel চালু থাকবে।</small></span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Maintenance Message (বাংলা)" value={form.operations?.maintenanceMessage?.bn} onChange={v=>set("operations.maintenanceMessage.bn",v)}/>
          <Field label="Maintenance Message (English)" value={form.operations?.maintenanceMessage?.en} onChange={v=>set("operations.maintenanceMessage.en",v)}/>
        </div>
        <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={form.operations?.notificationsEnabled !== false} onChange={e=>set("operations.notificationsEnabled",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>
          Admin Browser Notification চালু রাখুন
        </label>
        <div className="rounded-xl border border-slate-200 p-4">
          <h4 className="font-bold text-slate-800">Payment Methods</h4>
          <p className="mt-1 text-xs text-slate-500">bKash/Nagad এখানে Manual Payment হিসেবে যুক্ত হবে; স্বয়ংক্রিয় Payment Gateway নয়।</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[[ "cod","Cash on Delivery"],["bkash","bKash Manual"],["nagad","Nagad Manual"]].map(([key,label])=><label key={key} className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={key==="cod" ? form.operations?.paymentMethods?.cod !== false : Boolean(form.operations?.paymentMethods?.[key])} onChange={e=>set("operations.paymentMethods."+key,e.target.checked)} className="h-4 w-4 accent-emerald-600"/>{label}</label>)}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="bKash Merchant/Personal Number" value={form.operations?.paymentAccounts?.bkash} onChange={v=>set("operations.paymentAccounts.bkash",v)} hint="গ্রাহককে যে নম্বরে Send Money/Payment করতে বলবেন।"/>
            <Field label="Nagad Number" value={form.operations?.paymentAccounts?.nagad} onChange={v=>set("operations.paymentAccounts.nagad",v)}/>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h4 className="font-bold text-slate-800">Customer Access</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.operations?.customerAccess?.guestCheckout !== false} onChange={e=>set("operations.customerAccess.guestCheckout",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>Guest Checkout অনুমতি দিন</label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.operations?.customerAccess?.customerAccounts !== false} onChange={e=>set("operations.customerAccess.customerAccounts",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>Customer Account চালু রাখুন</label>
          </div>
        </div>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Shipping Settings</h3>
      <p className="mt-1 text-sm text-slate-500">ডেলিভারি চালু/বন্ধ, Free Delivery এবং আনুমানিক সময় নিয়ন্ত্রণ করুন। মূল ডেলিভারি চার্জ নিচের Delivery Charge Settings থেকে নির্ধারণ হবে।</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.operations?.shipping?.enabled !== false} onChange={e=>set("operations.shipping.enabled",e.target.checked)} className="h-4 w-4 accent-emerald-600"/>Delivery / Shipping চালু রাখুন</label>
        <Field label="Free Delivery Threshold (৳)" type="number" value={form.operations?.shipping?.freeShippingThreshold ?? 0} onChange={v=>set("operations.shipping.freeShippingThreshold",Math.max(0,Number(v)||0))} hint="০ রাখলে Free Delivery চালু হবে না। এই পরিমাণ বা বেশি অর্ডারে ডেলিভারি চার্জ ০ হবে।"/>
        <Field label="ঢাকায় আনুমানিক ডেলিভারি সময়" value={form.operations?.shipping?.estimatedDaysInsideDhaka} onChange={v=>set("operations.shipping.estimatedDaysInsideDhaka",v)}/>
        <Field label="ঢাকার বাইরে আনুমানিক ডেলিভারি সময়" value={form.operations?.shipping?.estimatedDaysOutsideDhaka} onChange={v=>set("operations.shipping.estimatedDaysOutsideDhaka",v)}/>
        <Field label="Shipping Note (বাংলা)" value={form.operations?.shipping?.note?.bn} onChange={v=>set("operations.shipping.note.bn",v)}/>
        <Field label="Shipping Note (English)" value={form.operations?.shipping?.note?.en} onChange={v=>set("operations.shipping.note.en",v)}/>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-extrabold text-slate-900">Delivery Charge Settings</h3>
      <p className="mt-1 text-sm text-slate-500">ঢাকার ভিতরে ও ঢাকার বাইরে ডেলিভারি চার্জ এখানে নির্ধারণ করুন। চার্জ Website Settings-এ সংরক্ষিত হবে; Google Sheets/Apps Script-এর প্রয়োজন নেই।</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Inside Dhaka Delivery Charge (৳)" type="number" min="0" max="100000" step="1" required value={form.delivery?.insideDhaka ?? ""} onChange={v=>set("delivery.insideDhaka",v===""?null:Math.max(0,Math.min(100000,Math.floor(Number(v)||0))))} hint="ঢাকার ভিতরে ডেলিভারি চার্জ। ০ দিলে ফ্রি ডেলিভারি।"/>
        <Field label="Outside Dhaka Delivery Charge (৳)" type="number" min="0" max="100000" step="1" required value={form.delivery?.outsideDhaka ?? ""} onChange={v=>set("delivery.outsideDhaka",v===""?null:Math.max(0,Math.min(100000,Math.floor(Number(v)||0))))} hint="ঢাকার বাইরে ডেলিভারি চার্জ। ০ দিলে ফ্রি ডেলিভারি।"/>
      </div>
    </section>

    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    <div className="flex flex-wrap items-center gap-3"><button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-60">{busy?<RefreshCw size={17} className="animate-spin"/>:<Save size={17}/>} {busy?"Saving...":"Save Website Settings"}</button><button type="button" onClick={load} disabled={busy||loading} className="rounded-xl border bg-white px-4 py-3 text-sm font-bold text-slate-700">Reload</button></div>
    <p className="text-xs leading-5 text-slate-400">সেটিংস GitHub-এ সংরক্ষিত হয় এবং সাইট API থেকে নতুন তথ্য নেয়। নতুন Logo/Favicon ফাইল আপলোড করলে ছবিগুলো প্রকাশ করতে Cloudflare Pages-এ সর্বশেষ main deploy দিন।</p>
  </form>;
}

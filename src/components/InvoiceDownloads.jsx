import { Download, FileText } from "lucide-react";

const money = value => `৳${Number(value || 0).toLocaleString("en-BD")}`;
const localized = (value, language) => typeof value === "object" && value !== null ? value[language] || value.bn || value.en || "" : value || "";
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const dateText = value => new Date(value || Date.now()).toLocaleString("en-BD", { dateStyle:"medium", timeStyle:"short" });

function saveJpg(order, language, kind) {
  const rows = (order.orderedItems || []).map(item => ({ name:localized(item.name, language), type:(item.itemType || kind)==="service" ? "Service" : "Product", qty:Number(item.quantity || 0), price:Number(item.price || 0) }));
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  const width = 1200, height = 1150 + Math.max(0, rows.length - 3) * 82;
  canvas.width = width; canvas.height = height;
  const round = (x,y,w,h,r,color) => { ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); };
  const txt = (s,x,y,size=22,color="#172554",weight="400",align="left") => { ctx.font=weight+" "+size+"px Arial,sans-serif"; ctx.fillStyle=color; ctx.textAlign=align; ctx.fillText(String(s ?? ""),x,y); };
  const logo = new Image();
  const render = () => {
    ctx.fillStyle="#f1f5f9"; ctx.fillRect(0,0,width,height); round(38,38,width-76,height-76,28,"#fff"); round(38,38,width-76,220,28,"#073b35"); round(38,200,width-76,58,0,"#073b35"); if(logo.complete && logo.naturalWidth) ctx.drawImage(logo,78,72,112,112);
    txt("DIGITAL POINT",220,112,40,"#fff","700"); txt("COMPUTER • ONLINE SERVICE",222,153,19,"#b8f3e5","600"); txt("Free School Street, Kathalbagan, Dhaka-1205",222,185,15,"#d1fae5","400"); txt("Mobile: 01842409206",222,210,15,"#d1fae5","400");
    txt("INVOICE",1110,108,36,"#fff","700","right"); txt("Order ID: "+(order.orderId || "—"),1110,150,19,"#fff","600","right"); txt("Date: "+dateText(order.invoiceDate),1110,184,17,"#d1fae5","400","right");
    txt("CUSTOMER DETAILS",82,310,18,"#0f766e","700"); txt(order.customer?.name || "Customer",82,352,26,"#0f172a","700");
    txt("Phone: "+(order.customer?.phone || "—"),82,390,19,"#475569");
    const address=[order.customer?.area,order.customer?.district,order.customer?.address].filter(Boolean).join(", ");
    txt("Address: "+(address || "—"),82,428,17,"#475569");
    round(78,470,width-156,55,10,"#ecfdf5"); txt("ITEM / SERVICE",100,505,16,"#0f766e","700"); txt("QTY",790,505,16,"#0f766e","700","center"); txt("UNIT PRICE",930,505,16,"#0f766e","700","right"); txt("AMOUNT",1095,505,16,"#0f766e","700","right");
    let y=565;
    rows.forEach(item=>{ txt(item.type,100,y,14,"#64748b","600"); txt(item.name,100,y+27,20,"#0f172a","600"); txt(item.qty,790,y+22,19,"#334155","600","center"); txt(money(item.price),930,y+22,18,"#334155","400","right"); txt(money(item.price*item.qty),1095,y+22,19,"#0f172a","700","right"); y+=78; ctx.strokeStyle="#e2e8f0"; ctx.beginPath(); ctx.moveTo(98,y-15); ctx.lineTo(1100,y-15); ctx.stroke(); });
    let yy=Math.max(y+8,800);
    const total=(label,value,at,color="#334155",weight="400")=>{txt(label,780,at,19,color,weight);txt(value,1095,at,20,color,"700","right");};
    total("Subtotal",money(order.subtotal),yy); yy+=38;
    
    total("Delivery charge",money(order.deliveryFee),yy); yy+=45; round(760,yy-15,350,58,12,"#073b35"); txt("TOTAL",785,yy+22,19,"#fff","700"); txt(money(order.total),1085,yy+22,24,"#fff","700","right");
    txt("Payment: "+(order.paymentMethod || "—")+"   •   Status: "+(order.status || "Pending"),82,height-105,17,"#475569","600");
    txt("Thank you for choosing Digital Point!",width/2,height-65,21,"#0f766e","700","center");
    const a=document.createElement("a"); a.download="Digital-Point-Invoice-"+String(order.orderId || "order").replace(/[^a-z0-9_-]/gi,"")+".jpg"; a.href=canvas.toDataURL("image/jpeg",0.94); a.click();
  };
  logo.onload=render;
  logo.onerror=render; logo.src=window.location.origin+"/digital-point-original.webp";
}

function savePdf(order, language, kind) {
  const rows=(order.orderedItems || []).map(item=>`<tr><td><small>${(item.itemType || kind)==="service"?"Service":"Product"}</small><br><b>${esc(localized(item.name,language))}</b></td><td>${Number(item.quantity || 0)}</td><td>${money(item.price)}</td><td>${money(Number(item.price || 0)*Number(item.quantity || 0))}</td></tr>`).join("");
  const address=[order.customer?.area,order.customer?.district,order.customer?.address].filter(Boolean).join(", ");
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(order.orderId)}</title><style>
  *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172554;margin:0;background:#eef2f7;padding:30px}.paper{max-width:850px;margin:auto;background:#fff;border-radius:16px;overflow:hidden}.head{background:#073b35;color:#fff;padding:30px 36px;display:flex;justify-content:space-between;align-items:center}.brand{display:flex;gap:16px;align-items:center}.brand img{width:72px;height:72px}.brand h1{margin:0 0 7px;font-size:27px}.brand p{margin:0;color:#b8f3e5;font-size:12px}.brand .contact{display:block;margin-top:7px;color:#d1fae5;font-size:11px;line-height:1.5}.meta{text-align:right}.meta h2{margin:0 0 10px;font-size:28px;letter-spacing:2px}.meta p{margin:5px 0;font-size:13px}.body{padding:32px 36px}.customer{padding:18px 20px;background:#f0fdfa;border-radius:12px;margin-bottom:24px}.label{font-size:11px;color:#0f766e;font-weight:bold}.customer h3{margin:9px 0}.customer p{font-size:13px;color:#475569;margin:5px 0}table{width:100%;border-collapse:collapse}th{background:#ecfdf5;color:#0f766e;text-align:left;font-size:11px;padding:13px 10px}td{padding:15px 10px;border-bottom:1px solid #e2e8f0;font-size:13px}td small{color:#64748b}th:nth-child(n+2),td:nth-child(n+2){text-align:right}.totals{width:330px;margin:22px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#475569}.totals .grand{background:#073b35;color:white;border-radius:9px;padding:15px;margin-top:8px;font-size:17px;font-weight:bold}.payment{margin-top:22px;padding-top:17px;border-top:1px solid #e2e8f0;font-size:13px;color:#475569}.foot{text-align:center;background:#f8fafc;padding:22px;color:#0f766e;font-weight:bold}.foot small{display:block;color:#64748b;font-weight:normal;margin-top:7px}@page{size:A4;margin:12mm}@media print{body{padding:0;background:white}.paper{border-radius:0}.head,.customer,th,.totals .grand,.foot{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><article class="paper"><header class="head"><div class="brand"><img src="${window.location.origin}/digital-point-original.webp"><div><h1>Digital Point</h1><p>COMPUTER • ONLINE SERVICE</p><span class="contact">Free School Street, Kathalbagan, Dhaka-1205<br>Mobile: 01842409206</span></div></div><div class="meta"><h2>INVOICE</h2><p>Order ID: <b>${esc(order.orderId || "—")}</b></p><p>Date: ${esc(dateText(order.invoiceDate))}</p></div></header><main class="body"><section class="customer"><div class="label">BILL TO</div><h3>${esc(order.customer?.name || "Customer")}</h3><p>Phone: ${esc(order.customer?.phone || "—")}</p><p>Address: ${esc(address || "—")}</p></section><table><thead><tr><th>ITEM / SERVICE</th><th>QTY</th><th>UNIT PRICE</th><th>AMOUNT</th></tr></thead><tbody>${rows}</tbody></table><section class="totals"><div><span>Subtotal</span><b>${money(order.subtotal)}</b></div><div><span>Delivery charge</span><b>${money(order.deliveryFee)}</b></div><div class="grand"><span>TOTAL</span><span>${money(order.total)}</span></div></section><div class="payment">Payment method: <b>${esc(order.paymentMethod || "—")}</b> &nbsp; | &nbsp; Status: <b>${esc(order.status || "Pending")}</b></div></main><footer class="foot">Thank you for choosing Digital Point!<small>Your trusted computer & online service shop</small></footer></article><script>window.onload=()=>setTimeout(()=>window.print(),500)</script></body></html>`;
  const win=window.open("","_blank","width=980,height=780"); if(!win){window.alert("Please allow pop-ups to save the invoice as PDF.");return;} win.document.open();win.document.write(html);win.document.close();
}

export default function InvoiceDownloads({ order, language, kind, t }) {
  return <section className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
    <div className="mb-2 flex items-center gap-2 font-extrabold text-slate-800"><FileText size={19} className="text-emerald-700"/>{t("আপনার ইনভয়েস","Your invoice")}</div>
    <p className="mb-4 text-xs leading-5 text-slate-600">{t("Digital Point-এর লোগোসহ ইনভয়েস JPG অথবা PDF হিসেবে সংরক্ষণ করুন।","Save your branded Digital Point invoice as a JPG image or PDF.")}</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={()=>saveJpg(order,language,kind)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white hover:bg-emerald-800"><Download size={18}/>{t("JPG ডাউনলোড","Download JPG")}</button>
      <button type="button" onClick={()=>savePdf(order,language,kind)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-white px-4 py-3 font-bold text-emerald-800 hover:bg-emerald-50"><FileText size={18}/>{t("PDF ডাউনলোড","Download PDF")}</button>
    </div>
    <p className="mt-2 text-center text-[11px] text-slate-500">{t("PDF অপশনে Print উইন্ডো খুলবে—সেখানে Save as PDF নির্বাচন করুন।","PDF opens the print window; choose Save as PDF.")}</p>
  </section>;
}

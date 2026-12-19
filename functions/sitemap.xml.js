const ORIGIN = "https://digital-point-shop.pages.dev";
const xml = value => String(value || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
async function read(path) {
  const r = await fetch("https://raw.githubusercontent.com/mirazpc25-art/bd-ecommerce/main/" + path, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) return [];
  const data = await r.json();
  return Array.isArray(data) ? data : Array.isArray(data.posts) ? data.posts : [];
}
export async function onRequestGet() {
  const [products, services, posts] = await Promise.all([read("src/data/products.json"), read("src/data/services.json"), read("src/data/blog.json")]);
  const fixed = ["/","/products","/services","/government-services","/government-services/nid","/government-services/birth-registration","/government-services/e-passport","/government-services/e-tin","/government-services/trade-license","/government-services/land-mutation-khatian","/government-services/income-tax-return","/government-services/driving-license","/government-services/police-clearance","/government-services/land-development-tax","/government-services/online-gd","/government-services/fire-license","/government-services/mygov-services","/about","/contact","/policies","/privacy-policy","/terms-conditions","/return-policy","/refund-policy","/cancellation-policy","/shipping-delivery-policy","/service-policy","/warranty-policy"];
  const urls = fixed.map(path => ORIGIN + path);
  for (const [items, base] of [[products,"products"],[services,"services"],[posts.filter(p => p.status === "published"),"blog"]]) {
    for (const item of items) if (item.active !== false && (item.slug || item.id)) urls.push(ORIGIN + "/" + base + "/" + encodeURIComponent(item.slug || item.id));
  }
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map(url => '<url><loc>' + xml(url) + '</loc></url>').join("") +
    '</urlset>';
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=300" } });
}
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, ArrowLeft, RefreshCw } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { translateGuideObject } from "../utils/guide-translation";

const dateText = (value, language) => {
 const d = new Date(value);
 return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(language === "bn" ? "bn-BD" : "en-US", { year: "numeric", month: "long", day: "numeric" });
};

export default function Blog() {
 const { slug } = useParams();
 const { language, t } = useLanguage();
 const [posts, setPosts] = useState([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [translatedPosts, setTranslatedPosts] = useState([]);
 const [translationError, setTranslationError] = useState(false);

 useEffect(() => {
  let live = true;
  fetch("/api/blog")
   .then(async response => {
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "ব্লগ লোড করা যায়নি");
    return data.posts || [];
   })
   .then(data => { if (live) { setPosts(data); setError(""); } })
   .catch(err => { if (live) setError(err.message || "ব্লগ লোড করা যায়নি"); })
   .finally(() => { if (live) setLoading(false); });
  return () => { live = false; };
 }, []);

 useEffect(() => {
  let live = true;
  if (language === "bn" || !posts.length) {
   setTranslatedPosts([]);
   setTranslationError(false);
   return () => { live = false; };
  }
  translateGuideObject(posts)
   .then(result => { if (live) { setTranslatedPosts(result); setTranslationError(false); } })
   .catch(() => { if (live) setTranslationError(true); });
  return () => { live = false; };
 }, [language, posts]);

 const visiblePosts = language === "bn" ? posts : (translatedPosts.length ? translatedPosts : posts);
 const post = useMemo(() => slug ? visiblePosts.find(item => item.slug === slug) : null, [slug, visiblePosts]);

 useEffect(() => {
  document.title = post ? post.title + " | Digital Point" : t("ব্লগ | Digital Point", "Blog | Digital Point");
 }, [post, t]);

 if (loading) return <div className="container-shell py-10 text-center text-slate-500"><RefreshCw className="mx-auto mb-3 animate-spin"/>{t("ব্লগ লোড হচ্ছে...", "Loading blog...")}</div>;
 if (error) return <div className="container-shell py-8 text-center text-rose-600">{language === "en" ? error : error}</div>;

 if (slug) return <article className="container-shell max-w-4xl py-4 sm:py-6">
  <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-brand-700"><ArrowLeft size={17}/>{t("সব ব্লগ", "All blogs")}</Link>
  {!post
   ? <div className="py-20 text-center"><h1 className="text-2xl font-extrabold">{t("লেখাটি পাওয়া যায়নি", "Article not found")}</h1><Link to="/blog" className="mt-4 inline-block text-brand-700">{t("ব্লগে ফিরে যান", "Back to blog")}</Link></div>
   : <><div className="mt-3"><p className="text-sm font-bold text-brand-700">{post.category || t("টেকনোলজি", "Technology")}</p><h1 className="mt-2 text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{post.title}</h1><p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={16}/>{dateText(post.publishedAt, language)}</p></div>{post.image && <img src={post.image} alt={post.title} className="mt-4 max-h-[480px] w-full rounded-2xl object-cover" loading="eager"/>}<div className="prose prose-slate mt-5 max-w-none whitespace-pre-wrap leading-7">{post.content}</div>{language === "en" && translationError && <p className="mt-4 text-xs text-amber-700">{t("কিছু লেখা অনুবাদ করা যায়নি।", "Some content could not be translated. Please try again later.")}</p>}</>}
 </article>;

 return <section className="container-shell py-4 sm:py-6">
  <header className="mb-5 border-b border-slate-100 pb-4 sm:mb-6 sm:pb-5"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-700">Digital Point · Blog</p><h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t("টেকনোলজি ও ডিজিটাল গাইড", "Technology & Digital Guides")}</h1><p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">{t("কম্পিউটার, প্রিন্টার, Windows এবং প্রয়োজনীয় ডিজিটাল সেবা সম্পর্কে প্রয়োজনীয় তথ্য ও পরামর্শ।", "Useful information and advice about computers, printers, Windows and essential digital services.")}</p></header>
  {visiblePosts.length === 0
   ? <div className="py-10 text-center text-slate-500">{t("এখনো কোনো ব্লগ প্রকাশ করা হয়নি। নতুন লেখা শীঘ্রই আসছে।", "No blog posts have been published yet. New articles are coming soon.")}</div>
   : <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visiblePosts.map(item => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">{item.image ? <img src={item.image} alt={item.title} loading="lazy" className="h-48 w-full object-cover"/> : <div className="h-48 bg-slate-100" aria-hidden="true"/>}<div className="p-5"><p className="text-xs font-bold text-brand-700">{item.category || t("টেকনোলজি", "Technology")} · {dateText(item.publishedAt, language)}</p><h2 className="mt-2 line-clamp-2 text-lg font-extrabold text-slate-900">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{item.excerpt}</p><Link to={"/blog/" + item.slug} className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-brand-700">{t("বিস্তারিত পড়ুন", "Read more")} <ArrowLeft size={15} className="rotate-180"/></Link></div></article>)}</div>}
  {language === "en" && translationError && <p className="mt-4 text-center text-xs text-amber-700">{t("কিছু লেখা অনুবাদ করা যায়নি।", "Some content could not be translated. Please try again later.")}</p>}
 </section>;
}

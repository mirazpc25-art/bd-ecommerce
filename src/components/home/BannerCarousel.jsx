import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

const textOf = (value, language) => typeof value === "object" && value !== null
  ? value[language] || value.bn || value.en || ""
  : value || "";

const themes = [
  "linear-gradient(115deg, #063f3b 0%, #087e70 55%, #14b8a6 100%)",
  "linear-gradient(115deg, #172554 0%, #1d4ed8 55%, #38bdf8 100%)",
  "linear-gradient(115deg, #4c1d95 0%, #7c3aed 55%, #c084fc 100%)",
  "linear-gradient(115deg, #7c2d12 0%, #ea580c 55%, #fbbf24 100%)"
];

export default function BannerCarousel() {
  const { language, t } = useLanguage();
  const { settings } = useSiteSettings();
  const config = settings.homepageBanners || {};
  const slides = useMemo(() => (Array.isArray(config.slides) ? config.slides : []).filter(slide => slide && slide.active !== false), [config.slides]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (active >= slides.length) setActive(0);
  }, [active, slides.length]);

  useEffect(() => {
    if (!config.enabled || !config.autoplay || paused || slides.length < 2) return undefined;
    if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => setActive(current => (current + 1) % slides.length), Math.max(3000, Math.min(15000, Number(config.intervalSeconds || 5) * 1000)));
    return () => window.clearInterval(timer);
  }, [config.enabled, config.autoplay, config.intervalSeconds, paused, slides.length]);

  if (config.enabled === false || slides.length === 0) return null;
  const slide = slides[active] || slides[0];
  const currentIndex = Math.min(active, slides.length - 1);
  const go = direction => setActive(current => (current + direction + slides.length) % slides.length);

  return <section
    aria-label={t("হোমপেজ প্রচার ব্যানার", "Homepage promotional banners")}
    className="container-shell pt-3 pb-2 md:pt-5 md:pb-4"
    onMouseEnter={() => setPaused(true)}
    onMouseLeave={() => setPaused(false)}
    onFocusCapture={() => setPaused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
  >
    <div className="relative isolate min-h-[300px] overflow-hidden rounded-[24px] bg-slate-900 text-white shadow-xl shadow-slate-900/10 sm:min-h-[330px] md:min-h-[390px] md:rounded-[30px]">
      <div className="absolute inset-0 -z-20" style={{ background: themes[currentIndex % themes.length] }}/>
      {slide.imageUrl && <img key={slide.imageUrl} src={slide.imageUrl} alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full object-cover" loading="eager" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/15"/>
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[34px] border-white/10 md:h-[28rem] md:w-[28rem]"/>
      <div className="pointer-events-none absolute -bottom-32 right-[20%] h-72 w-72 rounded-full bg-teal-300/20 blur-3xl"/>
      <div key={slide.id || active} className="relative z-10 flex min-h-[300px] items-center px-5 py-10 sm:min-h-[330px] sm:px-9 md:min-h-[390px] md:px-14">
        <div className="max-w-2xl dp-banner-enter">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wide text-white/90 backdrop-blur sm:text-xs">
            <Sparkles size={14}/>{t("আপনার বিশ্বস্ত ডিজিটাল শপ", "YOUR TRUSTED DIGITAL SHOP")}
          </span>
          <h1 className="mt-4 max-w-2xl text-[1.8rem] font-black leading-[1.2] tracking-tight sm:text-3xl md:text-5xl">
            {textOf(slide.title, language)}
          </h1>
          <p className="mt-3 max-w-xl text-xs leading-6 text-white/90 sm:text-sm md:text-base md:leading-7">
            {textOf(slide.description, language)}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {textOf(slide.buttonText, language) && (String(slide.buttonLink || "/products").startsWith("http") ? <a href={slide.buttonLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-50 sm:text-sm">{textOf(slide.buttonText, language)}<ArrowRight size={16}/></a> : <Link to={slide.buttonLink || "/products"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-50 sm:text-sm">{textOf(slide.buttonText, language)}<ArrowRight size={16}/></Link>)}
            {textOf(slide.secondaryButtonText, language) && slide.secondaryButtonLink && <a href={slide.secondaryButtonLink} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/45 bg-white/10 px-5 py-3 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-sm">
              {textOf(slide.secondaryButtonText, language)}<ArrowLeft size={15}/>
            </a>}
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-7 right-7 hidden items-center justify-center sm:flex md:bottom-10 md:right-12">
          <div className="grid h-32 w-32 place-items-center rounded-[2rem] border border-white/25 bg-white/10 text-center shadow-2xl backdrop-blur-xl md:h-44 md:w-44">
            <div><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-emerald-700 md:h-20 md:w-20"><span className="text-3xl font-black md:text-4xl">DP</span></div><p className="mt-3 text-[10px] font-black tracking-[.22em] text-white/90 md:text-xs">DIGITAL POINT</p></div>
          </div>
        </div>
      </div>
      {slides.length > 1 && <>
        <button type="button" aria-label={t("আগের ব্যানার", "Previous banner")} onClick={() => go(-1)} className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/20 text-white backdrop-blur transition hover:bg-white/20 sm:left-5 sm:h-11 sm:w-11"><ChevronLeft size={21}/></button>
        <button type="button" aria-label={t("পরের ব্যানার", "Next banner")} onClick={() => go(1)} className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/20 text-white backdrop-blur transition hover:bg-white/20 sm:right-5 sm:h-11 sm:w-11"><ChevronRight size={21}/></button>
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3 py-2 backdrop-blur">
          {slides.map((item, index) => <button key={item.id || index} type="button" aria-label={t("ব্যানার", "Banner") + " " + (index + 1)} aria-current={index === currentIndex ? "true" : undefined} onClick={() => setActive(index)} className={"h-2 rounded-full transition-all " + (index === currentIndex ? "w-7 bg-white" : "w-2 bg-white/55 hover:bg-white/90")}/>)}
        </div>
      </>}
    </div>
  </section>;
}

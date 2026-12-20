import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";

export default function BannerCarousel() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const config = settings.homepageBanners || {};
  const slides = useMemo(() => (Array.isArray(config.slides) ? config.slides : []).filter(slide => slide && slide.active !== false && slide.imageUrl), [config.slides]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => { if (active >= slides.length) setActive(0); }, [active, slides.length]);
  useEffect(() => {
    if (config.enabled === false || config.autoplay === false || paused || slides.length < 2) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => setActive(current => (current + 1) % slides.length), Math.max(3000, Math.min(15000, Number(config.intervalSeconds || 5) * 1000)));
    return () => window.clearInterval(timer);
  }, [config.enabled, config.autoplay, config.intervalSeconds, paused, slides.length]);

  if (config.enabled === false || slides.length === 0) return null;
  const currentIndex = Math.min(active, slides.length - 1);
  const slide = slides[currentIndex];
  const link = slide.link || "/products";
  const isExternal = /^https?:\/\//i.test(link);
  const shopButton = <span className="inline-flex min-h-9 items-center justify-center rounded-lg bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-md transition hover:-translate-y-0.5 hover:bg-emerald-50 sm:min-h-10 sm:px-5 sm:text-sm">Shop Now</span>;

  return <section aria-label={t("প্রচার ব্যানার", "Promotional banners")} className="container-shell pt-2 pb-2 md:pt-3 md:pb-3" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
    <div className="relative isolate h-[132px] overflow-hidden rounded-2xl bg-slate-100 shadow-sm sm:h-[166px] md:h-[210px] md:rounded-[20px]">
      <img key={slide.imageUrl} src={slide.imageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" loading="eager"/>
      <div className="absolute bottom-3 left-3 z-10 sm:bottom-4 sm:left-4 md:bottom-5 md:left-6">
        {isExternal ? <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Shop Now">{shopButton}</a> : <Link to={link} aria-label="Shop Now">{shopButton}</Link>}
      </div>
      {slides.length > 1 && <>
        <button type="button" aria-label={t("আগের ব্যানার", "Previous banner")} onClick={() => setActive(current => (current - 1 + slides.length) % slides.length)} className="absolute left-2 top-1/2 z-20 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-slate-800 shadow-sm backdrop-blur hover:bg-white sm:left-3 sm:h-9 sm:w-9"><ChevronLeft size={19}/></button>
        <button type="button" aria-label={t("পরের ব্যানার", "Next banner")} onClick={() => setActive(current => (current + 1) % slides.length)} className="absolute right-2 top-1/2 z-20 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-slate-800 shadow-sm backdrop-blur hover:bg-white sm:right-3 sm:h-9 sm:w-9"><ChevronRight size={19}/></button>
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 rounded-full bg-slate-950/25 px-2 py-1.5 backdrop-blur-sm sm:bottom-4 sm:right-4">
          {slides.map((item, index) => <button key={item.id || index} type="button" aria-label={t("ব্যানার", "Banner") + " " + (index + 1)} aria-current={index === currentIndex ? "true" : undefined} onClick={() => setActive(index)} className={"h-1.5 rounded-full transition-all " + (index === currentIndex ? "w-5 bg-white" : "w-1.5 bg-white/65")}/>)}
        </div>
      </>}
    </div>
  </section>;
}

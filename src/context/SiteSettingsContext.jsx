import { createContext, useCallback, useContext, useEffect, useState } from "react";
import defaults from "../data/settings.json";
import { useLanguage } from "./LanguageContext";

const SiteSettingsContext = createContext(null);

export function SiteSettingsProvider({ children }) {
  const { language } = useLanguage();
  const [settings, setSettings] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/site-settings", { cache: "no-store" });
      const data = await response.json();
      if (response.ok && data.success && data.settings) setSettings(current => ({ ...current, ...data.settings }));
    } catch { /* Keep bundled defaults when settings endpoint is unavailable. */ }
    finally { setLoaded(true); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const name = settings.storeName || defaults.storeName;
    const seo = settings.seo || {};
    const title = typeof seo.title === "object" ? seo.title : name;
    const description = typeof seo.description === "object" ? seo.description : null;
    document.title = title?.[language] || title?.bn || title?.en || name?.[language] || name?.en || "Digital Point";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", description?.[language] || description?.bn || description?.en || "Digital Point");
    let keywords = document.querySelector('meta[name="keywords"]');
    if (!keywords) { keywords = document.createElement("meta"); keywords.name = "keywords"; document.head.appendChild(keywords); }
    keywords.setAttribute("content", seo.keywords || "Digital Point");
    const icon = document.querySelector('link[rel="icon"]');
    if (icon && settings.favicon) {
      icon.setAttribute("href", settings.favicon);
      const extension = settings.favicon.split("?")[0].split(".").pop().toLowerCase();
      const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ico: "image/x-icon" }[extension];
      if (mime) icon.setAttribute("type", mime);
    }
  }, [settings, language]);

  return <SiteSettingsContext.Provider value={{ settings, setSettings, refresh, loaded }}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const value = useContext(SiteSettingsContext);
  if (!value) throw new Error("useSiteSettings must be used inside SiteSettingsProvider");
  return value;
}

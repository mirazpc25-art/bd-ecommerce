import { createContext, useCallback, useContext, useMemo, useState } from "react";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try { return localStorage.getItem("digital-point-language") === "bn" ? "bn" : "en"; }
    catch { return "en"; }
  });
  const setLanguage = useCallback((nextLanguage) => {
    setLanguageState(nextLanguage);
    try { localStorage.setItem("digital-point-language", nextLanguage); } catch { /* Ignore storage restrictions. */ }
  }, []);
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (bn, en) => language === "bn" ? bn : en
  }), [language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

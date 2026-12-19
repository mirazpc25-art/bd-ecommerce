import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LanguageProvider } from "./context/LanguageContext";
import { CommerceProvider } from "./context/CommerceContext";
import { SiteSettingsProvider } from "./context/SiteSettingsContext";
import "./styles/index.css";

const isDigitalPointApp = new URLSearchParams(window.location.search).get("app") === "1";
if (isDigitalPointApp) document.documentElement.dataset.digitalPointApp = "true";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((registration) => registration.update()).catch((error) => {
      console.error("PWA service worker registration failed:", error);
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <CommerceProvider>
          <SiteSettingsProvider>
            <App />
          </SiteSettingsProvider>
        </CommerceProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LanguageProvider } from "./context/LanguageContext";
import { CommerceProvider } from "./context/CommerceContext";
import { SiteSettingsProvider } from "./context/SiteSettingsContext";
import "./styles/index.css";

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
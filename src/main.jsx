import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LanguageProvider } from "./context/LanguageContext";
import { CommerceProvider } from "./context/CommerceContext";
import "./styles/index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <CommerceProvider>
          <App />
        </CommerceProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);
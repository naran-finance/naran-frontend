import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./assets/fonts/pretendard/pretendard.css";
import "./styles/base.css";
import "./styles/ui.css";
import "./styles/prerender.css";
import App from "./App.tsx";
import ErrorBoundary from "./components/ErrorBoundary";
import { holdBaked } from "./lib/bakedHold";
import { startClientErrors } from "./lib/clientErrors";

startClientErrors();
holdBaked();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);

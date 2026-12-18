import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./styles/global.css";
import "./styles/variables.css";
import "./styles/motion.css";
import "./styles/ui.css";

import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import { applyStoredFontScale } from "./utils/fontScale";
import "./utils/installPrompt";
import { watchForUpdates } from "./utils/swUpdate";

/* ============================= */
/* TAMANHO DE FONTE (antes do 1º paint, evita flash) */
/* ============================= */

applyStoredFontScale();

/* ============================= */
/* RENDER APP */
/* ============================= */

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);

/* ============================= */
/* PWA SERVICE WORKER */
/* ============================= */

/*
Registro + vigia de versão nova em utils/swUpdate.ts. A atualização NÃO é mais
automática: o <UpdateBanner/> (no App) avisa e a pessoa decide quando recarregar.
*/
watchForUpdates();

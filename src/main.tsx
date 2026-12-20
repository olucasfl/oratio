import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/literata/wght.css";
import "@fontsource-variable/literata/wght-italic.css";
import "@fontsource-variable/figtree/wght.css";
import "@fontsource/cinzel/latin-600.css"; /* só o wordmark "ORATIO" */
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

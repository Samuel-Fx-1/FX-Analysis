import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { LegalPage, type LegalKind } from "./legal/LegalPage";

/** Static legal routes, resolved without a router so the bundle stays small. */
const LEGAL_ROUTES: Record<string, LegalKind> = {
  "/privacy": "privacy",
  "/terms": "terms",
  "/disclaimer": "disclaimer",
};

const path = window.location.pathname.replace(/\/+$/, "") || "/";
const legal = LEGAL_ROUTES[path];

createRoot(document.getElementById("root")!).render(
  <StrictMode>{legal ? <LegalPage kind={legal} /> : <App />}</StrictMode>
);

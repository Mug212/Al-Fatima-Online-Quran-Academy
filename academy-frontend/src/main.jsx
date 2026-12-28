import { startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";
import { LangProvider, applyLang, savedLang } from "./i18n.jsx";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "@fontsource/noto-naskh-arabic/400.css";
import "@fontsource/noto-naskh-arabic/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "./styles.css";

if ("serviceWorker" in navigator && import.meta.env.PROD) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));

// A tab left open during a new release asks for page files that no longer exist: reload once to get the new ones.
window.addEventListener("vite:preloadError", (e) => {
  if (Date.now() - Number(sessionStorage.getItem("reloaded") || 0) < 60000) return;
  sessionStorage.setItem("reloaded", Date.now());
  e.preventDefault(); location.reload();
});

applyLang(savedLang()); // before the first paint, so Urdu does not start left-to-right and then flip
const root = document.getElementById("root");
const app = <BrowserRouter><LangProvider><AuthProvider><App /></AuthProvider></LangProvider></BrowserRouter>;
// The built home page already contains the English content (see scripts/prerender.mjs);
// startTransition lets React attach to it in small steps, so the page stays responsive.
if (location.pathname === "/" && root.firstElementChild && savedLang() === "en") startTransition(() => { hydrateRoot(root, app); });
else createRoot(root).render(app);

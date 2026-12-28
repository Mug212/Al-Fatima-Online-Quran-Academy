// Used only at build time (scripts/prerender.mjs) to turn the English home page into plain HTML.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";
import { LangProvider } from "./i18n.jsx";

export const render = () => renderToString(
  <StaticRouter location="/"><LangProvider><AuthProvider><App /></AuthProvider></LangProvider></StaticRouter>
);

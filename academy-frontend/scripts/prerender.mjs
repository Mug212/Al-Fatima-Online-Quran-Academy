// Runs after the Vite build. Puts the home page content and the CSS straight into index.html, so visitors
// and search engines see the page before any JavaScript loads. app.html is the plain shell for all other URLs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist"), ssr = path.join(root, "dist-ssr");
const { render } = await import(pathToFileURL(path.join(ssr, "entry-server.js")));

const assets = fs.readdirSync(path.join(dist, "assets"));
const fontFile = (re) => {
  const f = assets.find((a) => re.test(a));
  if (!f) throw new Error(`Prerender: font ${re} not found`);
  return `/assets/${f}`;
};
const font = (re) => `<link rel="preload" href="${fontFile(re)}" as="font" type="font/woff2" crossorigin>`;
const fill = (html, find, put) => {
  if (!html.includes(find)) throw new Error(`Prerender: "${find}" not found`);
  return html.replace(find, () => put);
};

let shell = fs.readFileSync(path.join(dist, "index.html"), "utf8");
shell = shell.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/, (_m, f) => `<style>${fs.readFileSync(path.join(dist, f), "utf8").trim()}</style>`);
if (!shell.includes("<style>")) throw new Error("Prerender: stylesheet not found");

const preload = font(/^plus-jakarta-sans-latin-wght-normal.*\.woff2$/) + font(/^amiri-latin-700-normal.*\.woff2$/);
// Visitors who chose another language should not see the English version flash first,
// and the fonts for that language start downloading straight away.
const langFonts = JSON.stringify({
  ur: [fontFile(/^noto-naskh-arabic-arabic-400-normal.*\.woff2$/), fontFile(/^amiri-arabic-700-normal.*\.woff2$/)],
  hi: [fontFile(/^noto-sans-devanagari-devanagari-400-normal.*\.woff2$/)],
});
const guard = `<script>try{var l=localStorage.getItem("lang");if((l&&l!=="en")||location.pathname!=="/")document.getElementById("root").textContent="";(${langFonts}[l]||[]).forEach(function(h){var k=document.createElement("link");k.rel="preload";k.as="font";k.type="font/woff2";k.crossOrigin="";k.href=h;document.head.appendChild(k)})}catch(e){}</script>`;
let home = fill(shell, "</title>", `</title>${preload}`);
home = fill(home, '<div id="root"></div>', `<div id="root">${render()}</div>${guard}`);
fs.writeFileSync(path.join(dist, "index.html"), home);

const app = shell.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");
fs.writeFileSync(path.join(dist, "app.html"), app);
fs.rmSync(ssr, { recursive: true, force: true });
console.log("Prerendered home page:", Math.round(home.length / 1024) + " KB");

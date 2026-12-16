// Construit dist/index.html : une seule page, CSS et JS en ligne, aucune ressource externe.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const res = await build({
  entryPoints: [`${root}src/ui/main.ts`],
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  write: false,
  legalComments: "none",
  charset: "utf8",
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const css = readFileSync(`${root}src/ui/style.css`, "utf8");
let html = readFileSync(`${root}src/ui/index.html`, "utf8");
html = html.replace("/*CSS*/", () => css).replace("/*JS*/", () => js);
mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/index.html`, html);
console.log(`dist/index.html : ${(html.length / 1024).toFixed(0)} Ko`);

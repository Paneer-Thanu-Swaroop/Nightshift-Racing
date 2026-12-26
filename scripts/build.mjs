// Build the static site or a self-contained HTML file for offline play.
import { build } from "esbuild";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname } from "node:path";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const mediaTypes = {
  ".mp3": "audio/mpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".bin": "application/octet-stream",
};
const assets = {};
for (const name of (await readdir("src/assets")).sort()) {
  const type = mediaTypes[extname(name)];
  if (!type) throw new Error("Unknown media format " + name);
  assets[name] = [type, (await readFile("src/assets/" + name)).toString("base64")];
}
const { outputFiles } = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  loader: { ".css": "text" },
  supported: { "inline-script": true },
});
const program = outputFiles[0].text;
if (/<\/script/i.test(program)) throw new Error("Unexpected closing script tag");
const notices = [];
for (const file of (await readdir("licenses")).sort())
  notices.push(file + "\n" + (await readFile("licenses/" + file, "utf8")));
const escaped = notices.join("\n\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const standalone = process.argv.includes("--standalone");
const page = (await readFile("src/template.html", "utf8"))
  .replace(
    "<!-- CREDITS -->",
    () => '<template id="asset-credits"><pre>' + escaped + "</pre></template>",
  )
  .replace(
    "<!-- ASSETS -->",
    () =>
      '<script type="application/json" id="game-assets">' + JSON.stringify(assets) + "</script>",
  )
  .replace("<!-- GAME -->", () =>
    standalone ? "<script>" + program + "</script>" : '<script src="game.js"></script>',
  );
const output = standalone ? "Nightshift.html" : "index.html";
if (!standalone) await writeFile("game.js", program);
await writeFile(output, page);
console.log("Built", output, standalone ? "" : "and game.js", "with", Object.keys(assets).length, "assets.");

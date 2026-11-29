import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.argv[2] || "_site");
const exists = async (relative) => {
  await access(path.join(root, relative));
  return true;
};
const read = (relative) => readFile(path.join(root, relative), "utf8");

await exists(".nojekyll");
await exists("index.html");
await exists("assets/legacy-pages.json");
await exists("assets/legacy-page-runtime.js");
await exists("assets/legacy-query-redirect.js");
await exists("templates/index.html");
await exists("templates/electrichki.html");
await exists("electrichki_files/js/main.js");
await exists("electrichki_files/css/style.css");

const requiredLegacyRoutes = [
  "pages/formatters", "pages/links", "pages/learning", "pages/accumulators",
  "pages/mods", "pages/link-checker", "pages/countries", "pages/favicon-generator",
  "pages/textovod"
];
for (const route of requiredLegacyRoutes) {
  await exists(path.join(route, "index.html"));
  await exists(path.join(route, "_lumo", "manifest.json"));
}

for (const app of ["timeline", "timeline-editor", "kaleidoskopus"]) {
  const appRoot = path.join("apps", app);
  await exists(path.join(appRoot, "index.html"));
  const manifestPath = path.join(appRoot, "_lumo", "manifest.json");
  await exists(manifestPath);
  const manifest = JSON.parse(await read(manifestPath));
  assert.ok(manifest.componentModules && Object.keys(manifest.componentModules).length > 0,
    app + " component manifest");
  for (const relative of Object.values(manifest.componentModules)) {
    const localPath = relative.replace(/^\.\//, "");
    await exists(path.join(appRoot, "_lumo", localPath));
  }
}

const rootHtml = await read("index.html");
assert.match(rootHtml, /<main/i);
assert.doesNotMatch(rootHtml, /LUMO_START|lumo_framework\/lumo\.js|window\.LumoBackgrounds/i);

const pageData = JSON.parse(await read("assets/legacy-pages.json"));
assert.deepEqual(
  Object.keys(pageData).sort(),
  ["accums", "anycraft", "boring", "checker", "country", "favgen", "menu", "mod", "textovod"].sort()
);
for (const [name, page] of Object.entries(pageData)) {
  assert.equal(typeof page.html, "string", name + " HTML");
  assert.doesNotMatch(page.html, /<script\b|\son[a-z]+\s*=|javascript:/i, name + " unsafe markup");
  const cleanCss = String(page.css || "").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(cleanCss, /@import\b|\burl\s*\(|\bexpression\s*\(|(^|[;{]\s*)behavior\s*:|-moz-binding\s*:/i,
    name + " unsafe CSS");
}

for (const oldPath of [
  "lumo_framework", "templates/planning.html",
  "assets/index-PGyjSnau.js", "assets/index-CMwZxsLz.css",
  "assets/index-Jvpj9iwo.js", "assets/index-JUx2FXls.css",
  "assets/checker.js", "assets/countries.js", "assets/favgen.js"
]) {
  let found = true;
  try { await access(path.join(root, oldPath)); } catch { found = false; }
  assert.equal(found, false, "legacy file must not be published: " + oldPath);
}

for (const [file, destination] of [
  ["templates/timeline.html", "/apps/timeline/"],
  ["templates/caleidoskopus.html", "/apps/kaleidoskopus/"],
  ["templates/editor.html", "/apps/timeline-editor/"]
]) {
  assert.ok((await read(file)).includes(destination), file + " redirect");
}

const publishedFiles = [];
async function walk(directory, relative = "") {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const child = path.join(directory, item.name);
    const childRelative = path.join(relative, item.name);
    if (item.isDirectory()) await walk(child, childRelative);
    else publishedFiles.push(childRelative);
  }
}
await walk(root);
for (const app of ["timeline", "timeline-editor", "kaleidoskopus"]) {
  assert.ok(publishedFiles.includes(path.join("apps", app, "index.html")));
}
process.stdout.write("Verified " + publishedFiles.length +
  " published files, 9 legacy routes and 3 ZTMF applications.\n");

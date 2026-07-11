import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });

for (const entry of [
  "index.html",
  "rohi-calculadora.html",
  "manifest.webmanifest",
  "sw.js",
  "icons"
]) {
  await cp(entry, `dist/${entry}`, { recursive: true });
}

await cp(".openai/hosting.json", "dist/.openai/hosting.json");

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png"
};

const routes = [
  ["index.html", "index.html"],
  ["rohi-calculadora.html", "rohi-calculadora.html"],
  ["manifest.webmanifest", "manifest.webmanifest"],
  ["sw.js", "sw.js"],
  ["icons/apple-touch-icon.png", "icons/apple-touch-icon.png"],
  ["icons/icon-192.png", "icons/icon-192.png"],
  ["icons/icon-512.png", "icons/icon-512.png"],
  ["icons/maskable-512.png", "icons/maskable-512.png"]
];

const assets = {};
for (const [route, file] of routes) {
  const data = await readFile(file);
  const ext = file.slice(file.lastIndexOf("."));
  assets[`/${route}`] = {
    body: data.toString("base64"),
    type: contentTypes[ext] || "application/octet-stream"
  };
}
assets["/"] = assets["/rohi-calculadora.html"];

const server = `const ASSETS = ${JSON.stringify(assets)};

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function serve(pathname) {
  const asset = ASSETS[pathname] || ASSETS[pathname.replace(/\\/$/, "")] || null;
  if (!asset) return new Response("Not found", { status: 404 });
  return new Response(decodeBase64(asset.body), {
    headers: {
      "content-type": asset.type,
      "cache-control": pathname === "/sw.js" ? "no-cache" : "public, max-age=300"
    }
  });
}

export default {
  fetch(request) {
    const url = new URL(request.url);
    return serve(url.pathname);
  }
};
`;

await writeFile("dist/server/index.js", server);

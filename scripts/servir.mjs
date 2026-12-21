// Servidor estático mínimo para revisar la carpeta out/ (node scripts/servir.mjs [puerto])
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const raiz = path.resolve("out"); const puerto = Number(process.argv[2] || 5190);
const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pdf": "application/pdf", ".json": "application/json", ".txt": "text/plain", ".ico": "image/x-icon" };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  let f = path.join(raiz, p); if (!f.startsWith(raiz)) { r.writeHead(403).end(); return; }
  if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!fs.existsSync(f)) { r.writeHead(404, { "content-type": "text/html" }); fs.createReadStream(path.join(raiz, "404.html")).pipe(r); return; }
  r.writeHead(200, { "content-type": tipos[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(puerto, () => console.log("http://localhost:" + puerto));

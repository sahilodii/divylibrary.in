// Tiny static file server for local preview (no dependencies).
// Usage: node tools/serve.js [port]   -> http://localhost:8000
//
// gzip and Cache-Control mirror what htaccess-apache.txt does in production
// (mod_deflate + mod_expires), so local Lighthouse runs measure the same
// conditions the real site runs under instead of flagging missing compression.
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.argv[2]) || 8000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

http
  .createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400).end("Bad request");
      return;
    }
    if (pathname.endsWith("/")) pathname += "index.html";

    const filePath = path.join(ROOT, pathname);
    // Block anything outside the project folder.
    if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
      res.writeHead(403).end("Forbidden");
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("404 Not Found: " + pathname);
        return;
      }

      const type = TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";

      // Same cache policy as htaccess-apache.txt: HTML is always revalidated,
      // hashed/static assets are cached for a week, images for 30 days.
      const cacheControl = type.startsWith("text/html")
        ? "no-cache"
        : /\.(woff2?|png|jpe?g|webp|ico|svg)$/i.test(filePath)
          ? "public, max-age=2592000"
          : "public, max-age=604800";

      // Compress the same types mod_deflate handles in production.
      const compressible =
        /^(text\/|application\/(javascript|json|xml)|image\/svg\+xml)/.test(type) && data.length > 1024;
      const acceptsGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");

      const headers = { "Content-Type": type, "Cache-Control": cacheControl };

      if (compressible && acceptsGzip) {
        zlib.gzip(data, (gzErr, buf) => {
          if (gzErr) {
            res.writeHead(200, headers).end(data);
            return;
          }
          headers["Content-Encoding"] = "gzip";
          headers["Vary"] = "Accept-Encoding";
          res.writeHead(200, headers).end(buf);
        });
        return;
      }

      res.writeHead(200, headers).end(data);
    });
  })
  .listen(PORT, () => console.log(`Serving ${ROOT} -> http://localhost:${PORT}`));

// Tiny static file server for local preview (no dependencies).
// Usage: node tools/serve.js [port] [root]   -> http://localhost:8000
//   node tools/serve.js            serve the repository (development)
//   node tools/serve.js 8001 dist  serve the public build (deployment check)
//
// gzip, ETag revalidation and Cache-Control mirror htaccess-apache.txt so local
// Lighthouse runs measure the same conditions the real site runs under.
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..", process.argv[3] || ".");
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

    fs.stat(filePath, (statError, stat) => {
      if (statError || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("404 Not Found: " + pathname);
        return;
      }

      const type = TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";

      // Same policy as htaccess-apache.txt: HTML/CSS/JS revalidate every time
      // (no hashed filenames exist, so a long max-age would serve stale code),
      // fonts and images cache for 30 days.
      const isCacheableAsset = /\.(woff2?|png|jpe?g|webp|ico|svg)$/i.test(filePath);
      const cacheControl = isCacheableAsset ? "public, max-age=2592000" : "no-cache";
      const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;

      if (req.headers["if-none-match"] === etag) {
        res.writeHead(304, { ETag: etag, "Cache-Control": cacheControl }).end();
        return;
      }

      fs.readFile(filePath, (error, data) => {
        if (error) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("404 Not Found: " + pathname);
          return;
        }

        // Compress the same types mod_deflate handles in production.
        const compressible =
          /^(text\/|application\/(javascript|json|xml)|image\/svg\+xml)/.test(type) &&
          data.length > 1024;
        const acceptsGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");

        const headers = {
          "Content-Type": type,
          "Cache-Control": cacheControl,
          ETag: etag,
          Vary: "Accept-Encoding",
        };

        if (compressible && acceptsGzip) {
          zlib.gzip(data, (gzipError, buffer) => {
            if (gzipError) {
              res.writeHead(200, headers).end(data);
              return;
            }
            headers["Content-Encoding"] = "gzip";
            res.writeHead(200, headers).end(buffer);
          });
          return;
        }

        res.writeHead(200, headers).end(data);
      });
    });
  })
  .listen(PORT, () => console.log(`Serving ${ROOT} -> http://localhost:${PORT}`));

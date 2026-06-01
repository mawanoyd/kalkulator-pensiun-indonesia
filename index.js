// Vercel serverless handler — serves static files from dist/
// This file is the ONLY server-side code; it does NOT import any client modules.
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown',
  '.txt': 'text/plain',
};

function serveFile(filePath, res) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const content = fs.readFileSync(filePath);
    const ct = MIME[path.extname(filePath)] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': ct,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(content);
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = function handler(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  // Route mapping
  let filePath;
  if (urlPath === '/' || urlPath === '/index.html') {
    filePath = path.join(DIST, 'index.html');
  } else if (urlPath === '/dashboard') {
    filePath = path.join(DIST, 'dashboard.html');
  } else {
    filePath = path.join(DIST, urlPath);
  }

  if (serveFile(filePath, res)) return;

  // SPA fallback
  if (serveFile(path.join(DIST, 'index.html'), res)) return;

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
};

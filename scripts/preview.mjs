#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Preview the site on your computer:   node scripts/preview.mjs
//  then open http://localhost:8000 in your browser. Drafts show here, never on the live site.
//
//  It tells the browser never to keep old copies of files, so a normal refresh always
//  shows your latest changes. Only your own computer can open it. Stop it with Ctrl + C.
//  Like the GitHub robot, it also opens the "Map:" link in content/1-about.md (at the
//  start and whenever you save that file), so the map shows your new place straight away.
//  Another port:   node scripts/preview.mjs 8080
// -----------------------------------------------------------------------------

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { updateMap } from './update-map.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8000);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function send(req, res, status, file, stat) {
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Last-Modified': stat.mtime.toUTCString(), // the site uses it for "Last updated" in the preview
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file).pipe(res);
}

function notFound(req, res) {
  const page = path.join(ROOT, '404.html');
  fs.stat(page, (err, stat) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Not found');
    } else send(req, res, 404, page, stat);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  // Never serve anything outside the project, or hidden folders such as .git
  const file = path.join(ROOT, pathname);
  const inside = file === ROOT || file.startsWith(ROOT + path.sep);
  if (!inside || pathname.split('/').some((part) => part.startsWith('.'))) {
    notFound(req, res);
    return;
  }
  fs.stat(file, (err, stat) => {
    if (err) return notFound(req, res);
    if (stat.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${pathname}/` }).end();
        return;
      }
      const index = path.join(file, 'index.html');
      fs.stat(index, (err2, stat2) => (err2 ? notFound(req, res) : send(req, res, 200, index, stat2)));
      return;
    }
    send(req, res, 200, file, stat);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is already in use. Is the preview already running in another window?`);
    console.log(`Use another port instead:   node scripts/preview.mjs ${PORT + 1}`);
    process.exitCode = 1;
  } else throw err;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview running: http://localhost:${PORT}`);
  console.log('Edit anything in content/, save, and refresh the page. Stop with Ctrl + C.');
  refreshMap();
});

// The map: look up the "Map:" line now, and again a moment after content/1-about.md is saved
let mapTimer = 0;
function refreshMap() {
  updateMap(ROOT)
    .then(({ changed, data }) => changed && data && console.log(`Map updated: ${data.place || 'place not found'} (${data.timeZone || 'time zone not found'})`))
    .catch((err) => console.log(`Map: couldn't update it right now (${err.message}).`));
}
try {
  fs.watch(path.join(ROOT, 'content'), (event, name) => {
    if (name !== '1-about.md') return;
    clearTimeout(mapTimer);
    mapTimer = setTimeout(refreshMap, 400);
  });
} catch {
  /* watching isn't possible here: run node scripts/update-map.mjs after changing the map */
}

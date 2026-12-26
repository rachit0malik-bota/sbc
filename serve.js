const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const GZIP_CACHE = new Map();
const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.xml', '.txt']);

// Auto-load local .env / .env.local variables if present
for (const envFile of ['.env', '.env.local']) {
  try {
    const p = path.join(__dirname, envFile);
    if (fs.existsSync(p)) {
      for (const line of fs.readFileSync(p, 'utf-8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq > 0) {
          const k = trimmed.slice(0, eq).trim();
          const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
          if (!process.env[k]) process.env[k] = v;
        }
      }
    }
  } catch (_) {}
}

const { renderBlogDirectory, renderArticlePage, generateSitemapXml } = require('./blog_renderer');
const { renderAdminDashboard } = require('./admin_renderer');
const { handleApiRoute, readData, writeData } = require('./lib/api_router');
const { syncGoogleMapsFiveStarReviews, getEffectiveKeys } = require('./lib/google_reviews_sync');

const PORT = process.env.PORT || 3005;
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

async function handleRequest(req, res) {
  const host = req.headers.host ? `http://${req.headers.host}` : `http://localhost:${PORT}`;
  const [urlPath, queryString] = req.url.split('?');
  const params = new URLSearchParams(queryString || '');

  // 1. Sitemap.xml & Robots.txt
  if (urlPath === '/sitemap.xml') {
    const xml = generateSitemapXml(host);
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end(xml);
    return;
  }

  if (urlPath === '/robots.txt') {
    const robotsFile = path.join(__dirname, 'robots.txt');
    const robots = fs.existsSync(robotsFile)
      ? fs.readFileSync(robotsFile, 'utf-8')
      : `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`;
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(robots);
    return;
  }

  if (urlPath === '/llms.txt' || urlPath === '/llms-full.txt') {
    const llmsFile = path.join(__dirname, urlPath.slice(1));
    if (fs.existsSync(llmsFile)) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(fs.readFileSync(llmsFile, 'utf-8'));
      return;
    }
  }

  // 1.2 Favicon
  if (urlPath === '/favicon.ico') {
    const favPath = path.join(__dirname, 'coffee-bean.svg');
    if (fs.existsSync(favPath)) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(fs.readFileSync(favPath));
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  // 1.5 Official Menu PDF Direct Download
  if (urlPath === '/download-menu' || urlPath === '/menu.pdf') {
    const pdfPath = path.join(__dirname, 'section-b-coffee-menu.pdf');
    if (fs.existsSync(pdfPath)) {
      const stat = fs.statSync(pdfPath);
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': stat.size,
        'Content-Disposition': 'attachment; filename="Section-B-Coffee-Official-Menu.pdf"',
      });
      fs.createReadStream(pdfPath).pipe(res);
      return;
    }
  }

  // 1.8 Dedicated Story / About Page Route
  if (urlPath === '/story' || urlPath === '/story/' || urlPath === '/our-story' || urlPath === '/about' || urlPath === '/about/') {
    const storyFile = path.join(__dirname, 'story.html');
    if (fs.existsSync(storyFile)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(storyFile, 'utf-8'));
      return;
    }
  }

  // 1.9 Dedicated Franchise Page Route
  if (urlPath === '/franchise' || urlPath === '/franchise/') {
    const franchiseFile = path.join(__dirname, 'franchise.html');
    if (fs.existsSync(franchiseFile)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(franchiseFile, 'utf-8'));
      return;
    }
  }

  // 1.95 Café TV Display Reel Route
  if (urlPath === '/tv' || urlPath === '/tv/' || urlPath === '/display' || urlPath === '/display/') {
    const tvFile = path.join(__dirname, 'tv.html');
    if (fs.existsSync(tvFile)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(tvFile, 'utf-8'));
      return;
    }
  }

  // 1.96 Festive Christmas Light Café TV Reel Route
  if (urlPath === '/tv-festive' || urlPath === '/tv-festive/' || urlPath === '/holiday-tv') {
    const tvFestiveFile = path.join(__dirname, 'tv-festive.html');
    if (fs.existsSync(tvFestiveFile)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(tvFestiveFile, 'utf-8'));
      return;
    }
  }

  // 2. Dynamic SSR Journal & Blog Directory Routes (/journal, /blog)
  if (urlPath === '/journal' || urlPath === '/journal/' || urlPath === '/blog' || urlPath === '/blog/') {
    const html = renderBlogDirectory(host);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  // Dynamic SSR Article Routes (/journal/:slug, /blog/:slug)
  if (urlPath.startsWith('/journal/') || urlPath.startsWith('/blog/')) {
    const slug = decodeURIComponent(urlPath.replace(/^\/(journal|blog)\//, '').replace(/\/$/, ''));
    if (slug) {
      const isPreview = params.get('preview') === '1';
      const html = renderArticlePage(slug, host, isPreview);
      if (html) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
    }
  }

  // 3. Desk 14 Stealth Admin, CMS & Petpooja-style POS Routes
  if (
    urlPath === '/stealth-desk-14' ||
    urlPath === '/admin' ||
    urlPath === '/admin/' ||
    urlPath === '/pos' ||
    urlPath === '/pos/'
  ) {
    const html = renderAdminDashboard();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  // 4. Unified REST API Router
  if (await handleApiRoute(req, res, urlPath, params)) {
    return;
  }

  // 5. Static File Serving with Range Streaming
  let reqPath = decodeURI(urlPath);
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.join(__dirname, reqPath);

  fs.stat(filePath, (err, stats) => {
    if (res.writableEnded || res.destroyed || res.headersSent) return;
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('File not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;
    const etag = `W/"${stats.size}-${Math.trunc(stats.mtimeMs)}"`;

    if (range && (ext === '.mp4' || ext === '.webm')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = Math.max(0, parseInt(parts[0], 10) || 0);
      const end = parts[1] ? Math.min(stats.size - 1, parseInt(parts[1], 10)) : stats.size - 1;
      const chunksize = Math.max(1, end - start + 1);
      const file = fs.createReadStream(filePath, { start, end });
      file.on('error', () => file.destroy());
      res.on('close', () => file.destroy());
      if (!res.headersSent) {
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
        });
      }
      file.pipe(res);
    } else {
      const isCodeOrDoc = ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css';
      const cacheControl = isCodeOrDoc ? 'public, max-age=60, must-revalidate' : 'public, max-age=86400';

      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl });
        res.end();
        return;
      }

      const acceptsGzip = /\bgzip\b/i.test(req.headers['accept-encoding'] || '');
      if (acceptsGzip && COMPRESSIBLE_EXTS.has(ext) && stats.size > 1024) {
        const cached = GZIP_CACHE.get(filePath);
        const sendGz = (gzBuf) => {
          if (res.headersSent || res.writableEnded || res.destroyed) return;
          res.writeHead(200, {
            'Content-Type': contentType,
            'Content-Encoding': 'gzip',
            'Content-Length': gzBuf.length,
            'Vary': 'Accept-Encoding',
            ETag: etag,
            'Cache-Control': cacheControl,
          });
          res.end(gzBuf);
        };
        if (cached && cached.etag === etag) {
          sendGz(cached.buf);
          return;
        }
        fs.readFile(filePath, (readErr, rawBuf) => {
          if (readErr) {
            if (!res.headersSent) {
              res.writeHead(500);
              res.end('Read error');
            }
            return;
          }
          zlib.gzip(rawBuf, { level: 6 }, (gzErr, gzBuf) => {
            if (gzErr) {
              if (!res.headersSent) {
                res.writeHead(200, { 'Content-Length': rawBuf.length, 'Content-Type': contentType });
                res.end(rawBuf);
              }
              return;
            }
            if (GZIP_CACHE.size > 200) GZIP_CACHE.clear();
            GZIP_CACHE.set(filePath, { etag, buf: gzBuf });
            sendGz(gzBuf);
          });
        });
        return;
      }

      if (!res.headersSent) {
        res.writeHead(200, {
          'Content-Length': stats.size,
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          ETag: etag,
          'Cache-Control': cacheControl,
        });
      }
      const file = fs.createReadStream(filePath);
      file.on('error', () => file.destroy());
      res.on('close', () => file.destroy());
      file.pipe(res);
    }
  });
}

const server = http.createServer(handleRequest);

server.on('clientError', (err, socket) => {
  if (err.code === 'ECONNRESET' || !socket.writable) return;
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

process.on('uncaughtException', (err) => {
  console.error('Handled exception:', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Section-B Coffee server running at http://localhost:${PORT}`);
  });

  // Periodic Google Maps 5-star review collector timer (checks every 30 mins)
  setInterval(async () => {
    try {
      const cfg = await readData('reviews_config.json');
      const keys = getEffectiveKeys(cfg);
      if (!cfg?.enabled || (!keys.googleKey && !keys.serpKey)) return;
      const intervalMs = Math.max(1, Number(cfg.autoSyncIntervalHours || 6)) * 3600 * 1000;
      const last = cfg.lastRunAt ? new Date(cfg.lastRunAt).getTime() : 0;
      if (Date.now() - last >= intervalMs) {
        const res = await syncGoogleMapsFiveStarReviews({ readData, writeData });
        console.log('Auto-synced Google Maps 5★ reviews:', res.summary || res.message);
      }
    } catch (_) {}
  }, 30 * 60 * 1000).unref();
}

module.exports = handleRequest;
module.exports.server = server;

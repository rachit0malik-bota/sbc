const http = require('http');
const fs = require('fs');
const path = require('path');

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
    const robots = `User-agent: *\nAllow: /\nAllow: /blog\nAllow: /blog/*\nDisallow: /stealth-desk-14\nDisallow: /admin\nDisallow: /pos\nDisallow: /api/\n\nSitemap: ${host}/sitemap.xml\n`;
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(robots);
    return;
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

  // 1.8 Dedicated Story Page Route
  if (urlPath === '/story' || urlPath === '/story/' || urlPath === '/our-story') {
    const storyFile = path.join(__dirname, 'story.html');
    if (fs.existsSync(storyFile)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(storyFile, 'utf-8'));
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
          'Cache-Control': 'public, max-age=3600',
        });
      }
      file.pipe(res);
    } else {
      if (!res.headersSent) {
        const isCodeOrDoc = ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css';
        res.writeHead(200, {
          'Content-Length': stats.size,
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': isCodeOrDoc ? 'no-store, no-cache, must-revalidate' : 'public, max-age=3600',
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

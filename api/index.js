// =============================================================================
// Section-B Coffee (SBC) — Dedicated Vercel Serverless Function Handler
// Shares unified REST API router with local server (lib/api_router.js).
// =============================================================================
const { renderBlogDirectory, renderArticlePage } = require('../blog_renderer');
const { renderAdminDashboard } = require('../admin_renderer');
const { handleApiRoute } = require('../lib/api_router');

module.exports = async (req, res) => {
  const host = req.headers.host ? `https://${req.headers.host}` : 'https://sectionbcoffee.com';
  const urlObj = new URL(req.url, host);
  const urlPath = urlObj.pathname;
  const params = urlObj.searchParams;

  // 1. Dynamic SSR Journal / Blog Directory
  if (urlPath === '/journal' || urlPath === '/journal/' || urlPath === '/blog' || urlPath === '/blog/') {
    const html = renderBlogDirectory(host);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  // 2. Dynamic SSR Article Pages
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
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Dispatch not found');
    return;
  }

  // 3. Desk 14 Admin, CMS & POS Portal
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

  // 4. Unified REST APIs
  if (await handleApiRoute(req, res, urlPath, params)) {
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
};

/**
 * Section-B Coffee (SBC) — Unified REST API & Storage Router
 * Shared between local Node.js server (serve.js) and Vercel Serverless (api/index.js).
 */
const fs = require('fs');
const path = require('path');
const supabaseStore = require('./supabase_store');
const { syncGoogleMapsFiveStarReviews, resolvePlaceId, getEffectiveKeys } = require('./google_reviews_sync');

// Static requires so @vercel/nft guarantees all data files are bundled
const BUNDLED_DATA = {
  'blog_posts.json': require('../data/blog_posts.json'),
  'faqs.json': require('../data/faqs.json'),
  'reviews.json': require('../data/reviews.json'),
  'reviews_config.json': require('../data/reviews_config.json'),
  'gallery.json': require('../data/gallery.json'),
  'menu_catalog.json': require('../data/menu_catalog.json'),
  'cms_content.json': require('../data/cms_content.json'),
  'pos_tables.json': require('../data/pos_tables.json'),
  'pos_orders.json': require('../data/pos_orders.json'),
  'pos_inventory.json': require('../data/pos_inventory.json'),
  'pos_expenses.json': require('../data/pos_expenses.json'),
  'franchise_inquiries.json': require('../data/franchise_inquiries.json'),
};

const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOADS_DIR = path.join(__dirname, '..', 'assets', 'uploads');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const inMemoryCache = {};

function readJson(filename) {
  if (IS_SERVERLESS && inMemoryCache[filename]) {
    return inMemoryCache[filename];
  }

  if (IS_SERVERLESS) {
    try {
      const tmpPath = path.join('/tmp', filename);
      if (fs.existsSync(tmpPath)) {
        return JSON.parse(fs.readFileSync(tmpPath, 'utf-8'));
      }
    } catch (_) {}
  }

  try {
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (err) {
    console.error(`Error reading ${filename}:`, err.message);
  }

  return inMemoryCache[filename] || JSON.parse(JSON.stringify(BUNDLED_DATA[filename] || []));
}

function writeJson(filename, data) {
  inMemoryCache[filename] = data;

  if (!IS_SERVERLESS) {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2), 'utf-8');
      return { persisted: 'disk' };
    } catch (err) {
      console.warn(`Disk write failed for ${filename}, falling back to /tmp:`, err.message);
    }
  }

  try {
    fs.writeFileSync(path.join('/tmp', filename), JSON.stringify(data, null, 2), 'utf-8');
    return { persisted: 'tmp' };
  } catch (_) {
    return { persisted: 'memory' };
  }
}

async function readData(filename) {
  const remote = await supabaseStore.loadDocument(filename);
  if (remote !== null && remote !== undefined) {
    inMemoryCache[filename] = remote;
    if (!IS_SERVERLESS) {
      try {
        fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(remote, null, 2), 'utf-8');
      } catch (_) {}
    }
    return remote;
  }
  return readJson(filename);
}

async function writeData(filename, data) {
  const localRes = writeJson(filename, data);
  const supaRes = await supabaseStore.saveDocument(filename, data);
  if (supaRes.saved) {
    return { persisted: IS_SERVERLESS ? 'supabase' : 'supabase+disk', supabase: true };
  }
  return { ...localRes, supabase: false };
}

function triggerStaticBlogRebuild() {
  if (IS_SERVERLESS) return false;
  try {
    const { renderBlogDirectory, renderArticlePage, generateSitemapXml } = require('../blog_renderer');
    const rootDir = path.join(__dirname, '..');
    const hostUrl = 'https://sectionbcoffee.com';
    const journalHtml = renderBlogDirectory(hostUrl);
    fs.writeFileSync(path.join(rootDir, 'journal.html'), journalHtml, 'utf-8');

    const blogDir = path.join(rootDir, 'blog');
    const journalDir = path.join(rootDir, 'journal');
    if (!fs.existsSync(blogDir)) fs.mkdirSync(blogDir, { recursive: true });
    if (!fs.existsSync(journalDir)) fs.mkdirSync(journalDir, { recursive: true });
    fs.writeFileSync(path.join(blogDir, 'index.html'), journalHtml, 'utf-8');
    fs.writeFileSync(path.join(journalDir, 'index.html'), journalHtml, 'utf-8');

    const posts = readJson('blog_posts.json');
    for (const post of posts) {
      if (!post.slug) continue;
      const html = renderArticlePage(post.slug, hostUrl, false);
      if (!html) continue;
      fs.writeFileSync(path.join(blogDir, `${post.slug}.html`), html, 'utf-8');
      fs.writeFileSync(path.join(journalDir, `${post.slug}.html`), html, 'utf-8');
      const bSub = path.join(blogDir, post.slug);
      const jSub = path.join(journalDir, post.slug);
      if (!fs.existsSync(bSub)) fs.mkdirSync(bSub, { recursive: true });
      if (!fs.existsSync(jSub)) fs.mkdirSync(jSub, { recursive: true });
      fs.writeFileSync(path.join(bSub, 'index.html'), html, 'utf-8');
      fs.writeFileSync(path.join(jSub, 'index.html'), html, 'utf-8');
    }
    fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), generateSitemapXml(hostUrl), 'utf-8');
    return true;
  } catch (err) {
    console.warn('Static rebuild warning:', err.message);
    return false;
  }
}

function parseBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= maxBytes) {
        body += chunk.toString();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (_) {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

function listAvailableMedia() {
  const rootDir = path.join(__dirname, '..');
  const results = [];
  const imgExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);
  const vidExts = new Set(['.mp4', '.webm', '.mov']);

  // Root curated assets
  try {
    for (const file of fs.readdirSync(rootDir)) {
      const ext = path.extname(file).toLowerCase();
      if (imgExts.has(ext)) {
        results.push({ label: file, url: '/' + file, group: 'Brand & Hero', kind: 'image' });
      }
    }
  } catch (_) {}

  // Root /assets images & videos
  try {
    const assetsDir = path.join(rootDir, 'assets');
    if (fs.existsSync(assetsDir)) {
      for (const file of fs.readdirSync(assetsDir)) {
        const ext = path.extname(file).toLowerCase();
        if (vidExts.has(ext)) {
          results.push({ label: file, url: '/assets/' + file, group: 'Videos', kind: 'video' });
        } else if (imgExts.has(ext)) {
          results.push({ label: file, url: '/assets/' + file, group: 'Assets', kind: 'image' });
        }
      }
    }
  } catch (_) {}

  // /videos folder
  try {
    const videosDir = path.join(rootDir, 'videos');
    if (fs.existsSync(videosDir)) {
      for (const file of fs.readdirSync(videosDir)) {
        const ext = path.extname(file).toLowerCase();
        if (vidExts.has(ext)) {
          results.push({ label: file, url: '/videos/' + file, group: 'Videos', kind: 'video' });
        }
      }
    }
  } catch (_) {}

  // Uploaded assets (images & videos)
  try {
    if (fs.existsSync(UPLOADS_DIR)) {
      for (const file of fs.readdirSync(UPLOADS_DIR)) {
        const ext = path.extname(file).toLowerCase();
        if (vidExts.has(ext)) {
          results.push({ label: file, url: '/assets/uploads/' + file, group: 'Uploads (Video)', kind: 'video' });
        } else if (imgExts.has(ext)) {
          results.push({ label: file, url: '/assets/uploads/' + file, group: 'Uploads', kind: 'image' });
        }
      }
    }
  } catch (_) {}

  // Menu category photos
  try {
    const menuDir = path.join(rootDir, 'assets', 'menu');
    if (fs.existsSync(menuDir)) {
      for (const cat of fs.readdirSync(menuDir)) {
        const catPath = path.join(menuDir, cat);
        if (fs.statSync(catPath).isDirectory()) {
          for (const file of fs.readdirSync(catPath)) {
            if (imgExts.has(path.extname(file).toLowerCase())) {
              results.push({
                label: `${cat} / ${file}`,
                url: `/assets/menu/${cat}/${file}`,
                group: 'Menu Photos',
                kind: 'image',
              });
            }
          }
        }
      }
    }
  } catch (_) {}

  return results;
}

/**
 * Handles all /api/* routes uniformly. Returns true if handled, false otherwise.
 */
async function handleApiRoute(req, res, urlPath, params) {
  if (!urlPath.startsWith('/api/')) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return true;
  }

  // 1. Auth (Strict operator credentials — Desk 14 public badge is non-loginable)
  if (urlPath === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req);
    const uname = String(body.username || '').trim().toLowerCase();
    const pwd = String(body.password || '');
    if (uname === 'us@sectionbcoffee.com' && pwd === 'SectionBcoffee@best901') {
      sendJson(res, 200, {
        success: true,
        token: 'sbc_admin_session_token_us',
        operator: 'us@sectionbcoffee.com',
        persistence: IS_SERVERLESS ? 'serverless-tmp' : 'local-disk',
      });
    } else {
      sendJson(res, 401, { success: false, error: 'Invalid credentials' });
    }
    return true;
  }

  // 2. System Status & Supabase DB Sync
  if (urlPath === '/api/system/status' && req.method === 'GET') {
    const supabase = await supabaseStore.getSupabaseHealth();
    sendJson(res, 200, {
      mode: IS_SERVERLESS ? 'vercel-serverless' : 'local-node',
      writableDisk: !IS_SERVERLESS,
      supabase,
      timestamp: new Date().toISOString(),
    });
    return true;
  }

  if (urlPath === '/api/system/supabase-schema' && req.method === 'GET') {
    sendJson(res, 200, {
      url: supabaseStore.getConfig().url,
      sql: supabaseStore.getSchemaSql(),
    });
    return true;
  }

  if (urlPath === '/api/system/supabase-sync' && req.method === 'POST') {
    const datasets = {};
    for (const fname of Object.keys(BUNDLED_DATA)) {
      datasets[fname] = readJson(fname);
    }
    const syncRes = await supabaseStore.syncAllDatasets(datasets);
    sendJson(res, syncRes.ok ? 200 : 400, syncRes);
    return true;
  }

  // 3. Blog Posts CRUD
  if (urlPath === '/api/blog/posts') {
    if (req.method === 'GET') {
      sendJson(res, 200, await readData('blog_posts.json'));
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const posts = await readData('blog_posts.json');
      const cleanSlug = (body.slug || body.title || `dispatch-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const newPost = {
        id: 'post-' + Date.now(),
        title: body.title || 'Untitled Dispatch',
        slug: cleanSlug || `dispatch-${Date.now()}`,
        category: body.category || 'Brewing Guides',
        author: body.author || 'Arpit · Founder (Desk 14)',
        readTime: body.readTime || '4 min read',
        published: body.published !== undefined ? !!body.published : true,
        createdAt: new Date().toISOString(),
        coverImage: body.coverImage || 'hero-coffee.jpg',
        primaryKeyword: body.primaryKeyword || '',
        metaTitle: body.metaTitle || body.title || 'SBC Dispatch',
        metaDescription: body.metaDescription || body.excerpt || '',
        excerpt: body.excerpt || '',
        content: body.content || '',
      };
      posts.unshift(newPost);
      await writeData('blog_posts.json', posts);
      triggerStaticBlogRebuild();
      sendJson(res, 201, newPost);
      return true;
    }
  }

  if (urlPath.startsWith('/api/blog/posts/')) {
    const id = decodeURIComponent(urlPath.replace('/api/blog/posts/', ''));
    let posts = await readData('blog_posts.json');

    if (req.method === 'PUT') {
      const body = await parseBody(req);
      const idx = posts.findIndex((p) => p.id === id);
      if (idx !== -1) {
        posts[idx] = { ...posts[idx], ...body, updatedAt: new Date().toISOString() };
        await writeData('blog_posts.json', posts);
        triggerStaticBlogRebuild();
        sendJson(res, 200, posts[idx]);
      } else {
        sendJson(res, 404, { error: 'Post not found' });
      }
      return true;
    }

    if (req.method === 'DELETE') {
      posts = posts.filter((p) => p.id !== id);
      await writeData('blog_posts.json', posts);
      triggerStaticBlogRebuild();
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // 4. Community Gallery API
  if (urlPath === '/api/gallery') {
    if (req.method === 'GET') {
      const gallery = await readData('gallery.json');
      const cat = params.get('category');
      const filtered = cat && cat !== 'all' ? gallery.filter((g) => g.category === cat) : gallery;
      sendJson(res, 200, filtered);
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const gallery = await readData('gallery.json');
      const newItem = {
        id: 'gal-' + Date.now(),
        title: body.title || 'Community Snapshot',
        category: body.category || 'workshops',
        categoryLabel: body.categoryLabel || 'Coffee School & Workshops',
        image: body.image || 'interior.jpg',
        video: body.video || '',
        tag: body.tag || 'Campus Highlight',
        reelHandle: body.reelHandle || '@sectionbcoffee.india',
        caption: body.caption || '',
      };
      gallery.unshift(newItem);
      await writeData('gallery.json', gallery);
      sendJson(res, 201, newItem);
      return true;
    }
  }

  if (urlPath.startsWith('/api/gallery/')) {
    const id = decodeURIComponent(urlPath.replace('/api/gallery/', ''));
    let gallery = await readData('gallery.json');
    if (req.method === 'DELETE') {
      gallery = gallery.filter((g) => g.id !== id);
      await writeData('gallery.json', gallery);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // 5. Reviews API & Automated Google Maps 5-Star Sync
  if (urlPath === '/api/reviews/sync-config') {
    if (req.method === 'GET') {
      const cfg = await readData('reviews_config.json');
      const keys = getEffectiveKeys(cfg);
      sendJson(res, 200, {
        enabled: cfg.enabled !== false,
        autoSyncIntervalHours: Number(cfg.autoSyncIntervalHours) || 6,
        minRating: Number(cfg.minRating) || 5,
        autoApprove5Star: !!cfg.autoApprove5Star,
        provider: cfg.provider || 'google_places',
        hasGoogleKey: Boolean(keys.googleKey),
        hasSerpApiKey: Boolean(keys.serpKey),
        locations: cfg.locations || [],
        lastRunAt: cfg.lastRunAt || null,
        lastRunSummary: cfg.lastRunSummary || '',
      });
      return true;
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await parseBody(req);
      const current = await readData('reviews_config.json');
      const updated = {
        ...current,
        enabled: body.enabled !== undefined ? !!body.enabled : current.enabled,
        autoSyncIntervalHours: body.autoSyncIntervalHours ? Math.max(1, Number(body.autoSyncIntervalHours)) : current.autoSyncIntervalHours,
        autoApprove5Star: body.autoApprove5Star !== undefined ? !!body.autoApprove5Star : current.autoApprove5Star,
        provider: body.provider || current.provider || 'google_places',
        googlePlacesApiKey: body.googlePlacesApiKey !== undefined && body.googlePlacesApiKey !== '' ? String(body.googlePlacesApiKey).trim() : current.googlePlacesApiKey,
        serpApiKey: body.serpApiKey !== undefined && body.serpApiKey !== '' ? String(body.serpApiKey).trim() : current.serpApiKey,
        locations: Array.isArray(body.locations) ? body.locations : current.locations,
      };
      await writeData('reviews_config.json', updated);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  if (urlPath === '/api/reviews/resolve-place' && req.method === 'POST') {
    const body = await parseBody(req);
    const cfg = await readData('reviews_config.json');
    const keys = getEffectiveKeys({ ...cfg, googlePlacesApiKey: body.googlePlacesApiKey || cfg.googlePlacesApiKey });
    try {
      const resolved = await resolvePlaceId(body, keys.googleKey);
      sendJson(res, 200, { success: true, ...resolved });
    } catch (err) {
      sendJson(res, 400, { success: false, error: err.message });
    }
    return true;
  }

  if ((urlPath === '/api/reviews/sync-now' && req.method === 'POST') || (urlPath === '/api/cron/sync-reviews' && req.method === 'GET')) {
    const result = await syncGoogleMapsFiveStarReviews({ readData, writeData });
    sendJson(res, result.ok ? 200 : 200, result);
    return true;
  }

  if (urlPath === '/api/reviews') {
    if (req.method === 'GET') {
      const reviews = await readData('reviews.json');
      const isAdmin = params.get('admin') === '1';
      sendJson(res, 200, isAdmin ? reviews : reviews.filter((r) => r.status === 'approved'));
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const reviews = await readData('reviews.json');
      const initials = (body.name || 'Friend')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const themes = ['forest', 'caramel', 'espresso'];
      const newReview = {
        id: 'rev-' + Date.now(),
        name: body.name || 'Community Friend',
        role: body.role || 'Class of Section-B · Regular',
        initials,
        theme: themes[Math.floor(Math.random() * themes.length)],
        rating: Math.min(5, Math.max(1, parseInt(body.rating, 10) || 5)),
        quote: body.quote || '',
        favoriteOrder: body.favoriteOrder || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      reviews.unshift(newReview);
      await writeData('reviews.json', reviews);
      sendJson(res, 201, {
        success: true,
        ...newReview,
        message: 'Review received! It will appear once approved by Section-B desk moderators.',
      });
      return true;
    }
  }

  if (urlPath.startsWith('/api/reviews/')) {
    const id = decodeURIComponent(urlPath.replace('/api/reviews/', ''));
    let reviews = await readData('reviews.json');
    if (req.method === 'PUT') {
      const body = await parseBody(req);
      const idx = reviews.findIndex((r) => r.id === id);
      if (idx !== -1) {
        reviews[idx] = { ...reviews[idx], ...body };
        await writeData('reviews.json', reviews);
        sendJson(res, 200, reviews[idx]);
      } else {
        sendJson(res, 404, { error: 'Review not found' });
      }
      return true;
    }
    if (req.method === 'DELETE') {
      reviews = reviews.filter((r) => r.id !== id);
      await writeData('reviews.json', reviews);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // 6. SEO Knowledge Base & FAQs API
  if (urlPath === '/api/faqs') {
    if (req.method === 'GET') {
      const faqs = await readData('faqs.json');
      const cat = params.get('category');
      sendJson(res, 200, cat && cat !== 'All' ? faqs.filter((f) => f.category === cat) : faqs);
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const faqs = await readData('faqs.json');
      const newFaq = {
        id: 'faq-' + Date.now(),
        question: body.question || 'Untitled Question',
        targetQuery: body.targetQuery || '',
        category: body.category || 'Bean Sourcing & Terroir',
        answer: body.answer || '',
        annotation: body.annotation || '',
        relatedSlug: body.relatedSlug || null,
        order: parseInt(body.order, 10) || faqs.length + 1,
        createdAt: new Date().toISOString(),
      };
      faqs.push(newFaq);
      await writeData('faqs.json', faqs);
      triggerStaticBlogRebuild();
      sendJson(res, 201, newFaq);
      return true;
    }
  }

  if (urlPath.startsWith('/api/faqs/')) {
    const id = decodeURIComponent(urlPath.replace('/api/faqs/', ''));
    let faqs = await readData('faqs.json');
    if (req.method === 'PUT') {
      const body = await parseBody(req);
      const idx = faqs.findIndex((f) => f.id === id);
      if (idx !== -1) {
        faqs[idx] = { ...faqs[idx], ...body, updatedAt: new Date().toISOString() };
        await writeData('faqs.json', faqs);
        triggerStaticBlogRebuild();
        sendJson(res, 200, faqs[idx]);
      } else {
        sendJson(res, 404, { error: 'FAQ not found' });
      }
      return true;
    }
    if (req.method === 'DELETE') {
      faqs = faqs.filter((f) => f.id !== id);
      await writeData('faqs.json', faqs);
      triggerStaticBlogRebuild();
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // 7. CMS Live Site Content API (On-page visual editor + Console forms)
  if (urlPath === '/api/cms/content') {
    if (req.method === 'GET') {
      sendJson(res, 200, await readData('cms_content.json'));
      return true;
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await parseBody(req);
      const current = await readData('cms_content.json');
      const merged = deepMerge(current, body);
      merged.updatedAt = new Date().toISOString();
      const saveRes = await writeData('cms_content.json', merged);
      sendJson(res, 200, { success: true, content: merged, ...saveRes });
      return true;
    }
  }

  if (urlPath === '/api/site/rebuild' && req.method === 'POST') {
    const rebuilt = triggerStaticBlogRebuild();
    sendJson(res, 200, { success: true, rebuilt });
    return true;
  }

  // 8. Media Upload & Asset Library API
  if (urlPath === '/api/media/list' && req.method === 'GET') {
    sendJson(res, 200, listAvailableMedia());
    return true;
  }

  if (urlPath === '/api/media/upload' && req.method === 'POST') {
    const body = await parseBody(req, 55 * 1024 * 1024);
    if (!body.dataUrl || !body.filename) {
      sendJson(res, 400, { error: 'filename and dataUrl required' });
      return true;
    }
    const match = String(body.dataUrl).match(/^data:((image|video)\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      sendJson(res, 400, { error: 'Invalid base64 image or video dataUrl' });
      return true;
    }
    const extMap = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'video/quicktime': '.mov',
    };
    const ext = extMap[match[1]] || (match[2] === 'video' ? '.mp4' : '.jpg');
    const baseName = String(body.filename)
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const safeName = `${baseName || 'sbc-upload'}-${Date.now()}${ext}`;
    const buffer = Buffer.from(match[3], 'base64');

    try {
      if (!IS_SERVERLESS) {
        if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);
        sendJson(res, 201, { success: true, url: `/assets/uploads/${safeName}`, filename: safeName, kind: match[2] });
      } else {
        sendJson(res, 201, { success: true, url: body.dataUrl, filename: safeName, kind: match[2], note: 'Serverless inline preview' });
      }
    } catch (err) {
      sendJson(res, 500, { error: 'Upload write failed: ' + err.message });
    }
    return true;
  }

  // 9. Official Menu Catalog & Stock API
  if (urlPath === '/api/menu' && req.method === 'GET') {
    const catalog = await readData('menu_catalog.json');
    const includeInactive = params.get('all') === '1';
    if (!includeInactive) {
      return sendJson(res, 200, {
        categories: catalog.categories || [],
        items: (catalog.items || []).filter((i) => i.active !== false),
      });
    }
    sendJson(res, 200, catalog);
    return true;
  }

  if (urlPath === '/api/menu/items' && req.method === 'POST') {
    const body = await parseBody(req);
    const catalog = await readData('menu_catalog.json');
    const newItem = {
      id: body.id || 'item-' + Date.now(),
      name: body.name || 'New Brew / Dish',
      category: body.category || 'Speciality Cold Coffee',
      description: body.description || '',
      image: body.image || '/hero-coffee.jpg',
      variants: Array.isArray(body.variants) && body.variants.length
        ? body.variants
        : [{ name: 'Regular', price: Number(body.price) || 199 }],
      addons: Array.isArray(body.addons) ? body.addons : [],
      veg: body.veg !== false,
      topperGrade: body.topperGrade || null,
      cupPreset: body.cupPreset || null,
      flavorTags: Array.isArray(body.flavorTags) ? body.flavorTags : [],
      availableAt: body.availableAt || { indirapuram: true, rajendra_nagar: true },
      inStock: body.inStock || { indirapuram: true, rajendra_nagar: true },
      active: body.active !== false,
    };
    catalog.items = [newItem, ...(catalog.items || [])];
    await writeData('menu_catalog.json', catalog);
    sendJson(res, 201, newItem);
    return true;
  }

  if (urlPath.startsWith('/api/menu/items/')) {
    const id = decodeURIComponent(urlPath.replace('/api/menu/items/', ''));
    const catalog = await readData('menu_catalog.json');
    const items = catalog.items || [];

    if (req.method === 'PUT') {
      const body = await parseBody(req);
      const idx = items.findIndex((i) => i.id === id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Menu item not found' });
        return true;
      }
      items[idx] = { ...items[idx], ...body };
      catalog.items = items;
      await writeData('menu_catalog.json', catalog);
      sendJson(res, 200, items[idx]);
      return true;
    }

    if (req.method === 'DELETE') {
      catalog.items = items.filter((i) => i.id !== id);
      await writeData('menu_catalog.json', catalog);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // 10. Petpooja-Style Dual-Location POS & Billing APIs
  if (urlPath === '/api/pos/bootstrap' && req.method === 'GET') {
    const [posTables, catalog, orders, inventory, expenses] = await Promise.all([
      readData('pos_tables.json'),
      readData('menu_catalog.json'),
      readData('pos_orders.json'),
      readData('pos_inventory.json'),
      readData('pos_expenses.json'),
    ]);
    sendJson(res, 200, {
      locations: posTables.locations || [],
      tables: posTables.tables || {},
      menu: catalog,
      orders,
      inventory,
      expenses,
    });
    return true;
  }

  // Add / Number a new table for a campus location
  if (urlPath === '/api/pos/tables' && req.method === 'POST') {
    const body = await parseBody(req);
    const loc = body.locationId || 'indirapuram';
    const posTables = await readData('pos_tables.json');
    if (!posTables.tables[loc]) posTables.tables[loc] = [];
    const newTable = {
      id: `${loc.slice(0, 3)}-t-${Date.now().toString().slice(-5)}`,
      number: (body.number || `T-${posTables.tables[loc].length + 1}`).trim(),
      zone: (body.zone || 'Indoor Sanctuary').trim(),
      seats: parseInt(body.seats, 10) || 4,
      status: 'vacant',
      activeOrder: null,
    };
    posTables.tables[loc].push(newTable);
    await writeData('pos_tables.json', posTables);
    sendJson(res, 201, newTable);
    return true;
  }

  // Transfer active order from one table to another
  if (urlPath === '/api/pos/tables/transfer' && req.method === 'POST') {
    const { locationId, fromTableId, toTableId } = await parseBody(req);
    const posTables = await readData('pos_tables.json');
    const list = posTables.tables[locationId] || [];
    const fromTbl = list.find((t) => t.id === fromTableId);
    const toTbl = list.find((t) => t.id === toTableId);
    if (!fromTbl || !toTbl || !fromTbl.activeOrder) {
      sendJson(res, 400, { error: 'Valid source order and destination table required' });
      return true;
    }
    if (toTbl.activeOrder && toTbl.activeOrder.items && toTbl.activeOrder.items.length > 0) {
      // Merge items into destination table
      toTbl.activeOrder.items = [...toTbl.activeOrder.items, ...fromTbl.activeOrder.items];
      toTbl.activeOrder.kots = [...(toTbl.activeOrder.kots || []), ...(fromTbl.activeOrder.kots || [])];
    } else {
      toTbl.activeOrder = { ...fromTbl.activeOrder };
    }
    toTbl.status = 'occupied';
    fromTbl.activeOrder = null;
    fromTbl.status = 'vacant';
    await writeData('pos_tables.json', posTables);
    sendJson(res, 200, { success: true, tables: list });
    return true;
  }

  // Update table metadata, active cart, or delete vacant table
  if (urlPath.startsWith('/api/pos/tables/')) {
    const parts = urlPath.replace('/api/pos/tables/', '').split('/').map(decodeURIComponent);
    const [loc, tableId] = parts;
    const posTables = await readData('pos_tables.json');
    const list = posTables.tables[loc] || [];
    const idx = list.findIndex((t) => t.id === tableId);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Table not found' });
      return true;
    }

    if (req.method === 'PUT') {
      const body = await parseBody(req);
      list[idx] = { ...list[idx], ...body };
      posTables.tables[loc] = list;
      await writeData('pos_tables.json', posTables);
      sendJson(res, 200, list[idx]);
      return true;
    }

    if (req.method === 'DELETE') {
      if (list[idx].activeOrder && list[idx].activeOrder.items && list[idx].activeOrder.items.length > 0) {
        sendJson(res, 400, { error: 'Cannot delete a table with a running order. Settle or void first.' });
        return true;
      }
      posTables.tables[loc] = list.filter((t) => t.id !== tableId);
      await writeData('pos_tables.json', posTables);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // Settle Bill & Record Invoice in pos_orders.json (+ Supabase relational log)
  if (urlPath === '/api/pos/orders/settle' && req.method === 'POST') {
    const body = await parseBody(req);
    const loc = body.locationId || 'indirapuram';
    const [posTables, orders] = await Promise.all([
      readData('pos_tables.json'),
      readData('pos_orders.json'),
    ]);
    const locMeta = (posTables.locations || []).find((l) => l.id === loc) || { name: loc, shortCode: 'SBC' };

    const locOrdersCount = orders.filter((o) => o.locationId === loc).length + 101;
    const invoiceNo = `SBC-${locMeta.shortCode}-${String(locOrdersCount).padStart(5, '0')}`;

    const invoice = {
      id: 'ord-' + Date.now(),
      invoiceNo,
      locationId: loc,
      locationName: locMeta.name,
      tableId: body.tableId || null,
      tableNumber: body.tableNumber || 'Counter',
      orderType: body.orderType || 'dine-in',
      customerName: body.customerName || 'Walk-In Guest',
      customerPhone: body.customerPhone || '',
      items: body.items || [],
      subtotal: Number(body.subtotal) || 0,
      discountType: body.discountType || 'none',
      discountValue: Number(body.discountValue) || 0,
      discountAmount: Number(body.discountAmount) || 0,
      promoCode: body.promoCode || '',
      taxEnabled: body.taxEnabled !== false,
      cgst: Number(body.cgst) || 0,
      sgst: Number(body.sgst) || 0,
      taxTotal: Number(body.taxTotal) || 0,
      grandTotal: Number(body.grandTotal) || 0,
      paymentMode: body.paymentMode || 'upi',
      paymentSplit: body.paymentSplit || null,
      status: body.status || 'settled',
      voidReason: body.voidReason || '',
      cashier: body.cashier || 'us@sectionbcoffee.com',
      kots: body.kots || [],
      createdAt: body.createdAt || new Date().toISOString(),
      settledAt: new Date().toISOString(),
    };

    orders.unshift(invoice);
    await writeData('pos_orders.json', orders);
    await supabaseStore.logPosInvoice(invoice);

    // Clear table back to vacant if settled from a table
    if (body.tableId && posTables.tables[loc]) {
      const tbl = posTables.tables[loc].find((t) => t.id === body.tableId);
      if (tbl) {
        tbl.status = 'vacant';
        tbl.activeOrder = null;
        await writeData('pos_tables.json', posTables);
      }
    }

    sendJson(res, 201, { success: true, invoice });
    return true;
  }

  if (urlPath === '/api/pos/orders' && req.method === 'GET') {
    const orders = await readData('pos_orders.json');
    const loc = params.get('location');
    sendJson(res, 200, loc && loc !== 'all' ? orders.filter((o) => o.locationId === loc) : orders);
    return true;
  }

  if (urlPath.startsWith('/api/pos/orders/') && req.method === 'PUT') {
    const id = decodeURIComponent(urlPath.replace('/api/pos/orders/', ''));
    const body = await parseBody(req);
    const orders = await readData('pos_orders.json');
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      sendJson(res, 404, { error: 'Invoice not found' });
      return true;
    }
    orders[idx] = { ...orders[idx], ...body };
    await writeData('pos_orders.json', orders);
    await supabaseStore.logPosInvoice(orders[idx]);
    sendJson(res, 200, orders[idx]);
    return true;
  }

  // Inventory CRUD
  if (urlPath === '/api/pos/inventory') {
    if (req.method === 'GET') {
      sendJson(res, 200, await readData('pos_inventory.json'));
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const inv = await readData('pos_inventory.json');
      const newInv = {
        id: 'inv-' + Date.now(),
        name: body.name || 'New Supply Item',
        unit: body.unit || 'units',
        minThreshold: Number(body.minThreshold) || 3,
        stock: body.stock || { indirapuram: 10, rajendra_nagar: 10 },
        updatedAt: new Date().toISOString(),
      };
      inv.unshift(newInv);
      await writeData('pos_inventory.json', inv);
      sendJson(res, 201, newInv);
      return true;
    }
  }

  if (urlPath.startsWith('/api/pos/inventory/')) {
    const id = decodeURIComponent(urlPath.replace('/api/pos/inventory/', ''));
    let inv = await readData('pos_inventory.json');
    if (req.method === 'PUT') {
      const body = await parseBody(req);
      const idx = inv.findIndex((i) => i.id === id);
      if (idx !== -1) {
        inv[idx] = { ...inv[idx], ...body, updatedAt: new Date().toISOString() };
        await writeData('pos_inventory.json', inv);
        sendJson(res, 200, inv[idx]);
      } else {
        sendJson(res, 404, { error: 'Inventory item not found' });
      }
      return true;
    }
    if (req.method === 'DELETE') {
      inv = inv.filter((i) => i.id !== id);
      await writeData('pos_inventory.json', inv);
      sendJson(res, 200, { success: true });
      return true;
    }
  }

  // Petty Cash / Expenses CRUD
  if (urlPath === '/api/pos/expenses') {
    if (req.method === 'GET') {
      const expenses = await readData('pos_expenses.json');
      const loc = params.get('location');
      sendJson(res, 200, loc && loc !== 'all' ? expenses.filter((e) => e.locationId === loc) : expenses);
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const expenses = await readData('pos_expenses.json');
      const newExp = {
        id: 'exp-' + Date.now(),
        locationId: body.locationId || 'indirapuram',
        title: body.title || 'Outlet Expense',
        category: body.category || 'Raw Ingredients',
        amount: Number(body.amount) || 0,
        paidBy: body.paidBy || 'Cash Drawer',
        createdAt: new Date().toISOString(),
      };
      expenses.unshift(newExp);
      await writeData('pos_expenses.json', expenses);
      sendJson(res, 201, newExp);
      return true;
    }
  }

  if (urlPath.startsWith('/api/pos/expenses/') && req.method === 'DELETE') {
    const id = decodeURIComponent(urlPath.replace('/api/pos/expenses/', ''));
    let expenses = await readData('pos_expenses.json');
    expenses = expenses.filter((e) => e.id !== id);
    await writeData('pos_expenses.json', expenses);
    sendJson(res, 200, { success: true });
    return true;
  }

  // Franchise Inquiries API (Persisted to local JSON + Supabase)
  if (urlPath === '/api/franchise/inquiries') {
    if (req.method === 'GET') {
      sendJson(res, 200, await readData('franchise_inquiries.json'));
      return true;
    }
    if (req.method === 'POST') {
      const body = await parseBody(req);
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();
      const city = String(body.city || '').trim();
      if (!name || !phone || !email || !city) {
        sendJson(res, 400, { error: 'Name, phone, email, and target city are required.' });
        return true;
      }
      const list = await readData('franchise_inquiries.json');
      const items = Array.isArray(list) ? list : [];
      const refId = 'FR-' + String(Date.now()).slice(-6);
      const entry = {
        id: refId,
        name,
        phone,
        email,
        city,
        format: String(body.format || 'Express Bar'),
        spaceStatus: String(body.spaceStatus || 'Early exploration'),
        notes: String(body.notes || '').trim(),
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      items.unshift(entry);
      await writeData('franchise_inquiries.json', items);
      sendJson(res, 201, { success: true, inquiry: entry });
      return true;
    }
  }

  sendJson(res, 404, { error: 'API endpoint not found' });
  return true;
}

function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return source;
  const out = { ...(target && typeof target === 'object' ? target : {}) };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      out[key] = deepMerge(out[key], source[key]);
    } else {
      out[key] = source[key];
    }
  }
  return out;
}

module.exports = { handleApiRoute, readJson, writeJson, readData, writeData, BUNDLED_DATA };

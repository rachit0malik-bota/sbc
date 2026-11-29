/**
 * Section-B Coffee (SBC) — Supabase PostgREST Persistence Adapter
 * Uses built-in Node 18+ `fetch` (zero external runtime dependencies for fast Vercel cold starts).
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_SUPABASE_URL = 'https://sxpmufpmzwdwesbkafpg.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable__aobQby5NfvQ82dboxJLMA_KrlH1FnB';

function getConfig() {
  const url = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, '');
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    DEFAULT_SUPABASE_KEY;

  return {
    url,
    key,
    configured: Boolean(url && key),
    usingServiceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
  };
}

function authHeaders(cfg, extra = {}) {
  return {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

// Short-lived request cache to keep Vercel SSR & API responses snappy while always syncing writes
const remoteCache = new Map();
const CACHE_TTL_MS = 12000;
let schemaMissingUntil = 0;

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getSupabaseHealth() {
  schemaMissingUntil = 0;
  const cfg = getConfig();
  if (!cfg.configured) {
    return { configured: false, tableReady: false, url: cfg.url, reason: 'Missing SUPABASE_URL or key' };
  }
  try {
    const res = await fetchWithTimeout(`${cfg.url}/rest/v1/sbc_documents?select=doc_key,updated_at`, {
      method: 'GET',
      headers: authHeaders(cfg),
    });
    if (res.ok) {
      const rows = await res.json();
      return {
        configured: true,
        tableReady: true,
        url: cfg.url,
        usingServiceKey: cfg.usingServiceKey,
        documentsCount: Array.isArray(rows) ? rows.length : 0,
        keys: Array.isArray(rows) ? rows.map((r) => r.doc_key) : [],
      };
    }
    const bodyText = await res.text();
    let parsed = {};
    try { parsed = JSON.parse(bodyText); } catch (_) {}
    if (res.status === 404 || parsed.code === 'PGRST205') {
      schemaMissingUntil = Date.now() + 30000;
    }
    return {
      configured: true,
      tableReady: false,
      url: cfg.url,
      status: res.status,
      code: parsed.code || '',
      reason: parsed.message || bodyText.slice(0, 200),
    };
  } catch (err) {
    return { configured: true, tableReady: false, url: cfg.url, reason: err.message };
  }
}

async function loadDocument(docKey, bypassCache = false) {
  const cfg = getConfig();
  if (!cfg.configured || Date.now() < schemaMissingUntil) return null;

  const cached = remoteCache.get(docKey);
  if (!bypassCache && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.payload;
  }

  try {
    const res = await fetchWithTimeout(
      `${cfg.url}/rest/v1/sbc_documents?doc_key=eq.${encodeURIComponent(docKey)}&select=payload`,
      { method: 'GET', headers: authHeaders(cfg) }
    );
    if (res.status === 404) {
      schemaMissingUntil = Date.now() + 30000;
      return null;
    }
    if (!res.ok) return null;
    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0 && rows[0].payload !== undefined) {
      remoteCache.set(docKey, { payload: rows[0].payload, ts: Date.now() });
      return rows[0].payload;
    }
    return null;
  } catch (_) {
    return null;
  }
}

async function saveDocument(docKey, payload) {
  const cfg = getConfig();
  if (!cfg.configured || Date.now() < schemaMissingUntil) return { saved: false, reason: 'standby' };

  remoteCache.set(docKey, { payload, ts: Date.now() });

  try {
    const res = await fetchWithTimeout(`${cfg.url}/rest/v1/sbc_documents?on_conflict=doc_key`, {
      method: 'POST',
      headers: authHeaders(cfg, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        doc_key: docKey,
        payload,
        updated_at: new Date().toISOString(),
      }),
    });
    if (res.ok) {
      return { saved: true, provider: 'supabase' };
    }
    if (res.status === 404) {
      schemaMissingUntil = Date.now() + 30000;
    }
    const errText = await res.text();
    return { saved: false, status: res.status, error: errText };
  } catch (err) {
    return { saved: false, error: err.message };
  }
}

async function logPosInvoice(inv) {
  const cfg = getConfig();
  if (!cfg.configured || !inv || !inv.invoiceNo) return { saved: false };

  try {
    const res = await fetchWithTimeout(`${cfg.url}/rest/v1/sbc_pos_invoices?on_conflict=invoice_no`, {
      method: 'POST',
      headers: authHeaders(cfg, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        invoice_no: inv.invoiceNo,
        location_id: inv.locationId || 'indirapuram',
        location_name: inv.locationName || '',
        table_number: inv.tableNumber || '',
        order_type: inv.orderType || 'dine-in',
        customer_name: inv.customerName || '',
        customer_phone: inv.customerPhone || '',
        payment_mode: inv.paymentMode || 'upi',
        subtotal: Number(inv.subtotal || 0),
        discount_amount: Number(inv.discountAmount || 0),
        cgst: Number(inv.cgst || 0),
        sgst: Number(inv.sgst || 0),
        grand_total: Number(inv.grandTotal || 0),
        items: inv.items || [],
        status: inv.status || 'settled',
        settled_at: inv.settledAt || new Date().toISOString(),
      }),
    });
    return { saved: res.ok };
  } catch (_) {
    return { saved: false };
  }
}

async function syncAllDatasets(datasetsMap) {
  const health = await getSupabaseHealth();
  if (!health.tableReady) {
    return { ok: false, health };
  }

  const results = {};
  for (const [docKey, payload] of Object.entries(datasetsMap)) {
    results[docKey] = await saveDocument(docKey, payload);
  }

  // Also backfill invoices into structured relational invoice log
  const orders = datasetsMap['pos_orders.json'] || [];
  let invoiceCount = 0;
  for (const inv of orders) {
    const r = await logPosInvoice(inv);
    if (r.saved) invoiceCount++;
  }

  return { ok: true, health, syncedDocuments: results, syncedInvoices: invoiceCount };
}

function getSchemaSql() {
  try {
    return fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf-8');
  } catch (_) {
    return '';
  }
}

module.exports = {
  getConfig,
  getSupabaseHealth,
  loadDocument,
  saveDocument,
  logPosInvoice,
  syncAllDatasets,
  getSchemaSql,
};

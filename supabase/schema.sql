-- Section-B Coffee (SBC) — Supabase PostgreSQL Schema
-- Run this once in your Supabase SQL Editor (Project: sxpmufpmzwdwesbkafpg)
-- This creates persistent storage for POS Tables, Bills, Inventory, Expenses,
-- Website CMS Content, Full Menu Catalog, Blogs, Gallery, Reviews, and SEO FAQs.

CREATE TABLE IF NOT EXISTS public.sbc_documents (
  doc_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Structured GST Invoice Audit Log for Indirapuram & Rajendra Nagar POS Analytics
CREATE TABLE IF NOT EXISTS public.sbc_pos_invoices (
  invoice_no TEXT PRIMARY KEY,
  location_id TEXT NOT NULL,
  location_name TEXT,
  table_number TEXT,
  order_type TEXT DEFAULT 'dine-in',
  customer_name TEXT,
  customer_phone TEXT,
  payment_mode TEXT DEFAULT 'upi',
  subtotal NUMERIC(10, 2) DEFAULT 0,
  discount_amount NUMERIC(10, 2) DEFAULT 0,
  cgst NUMERIC(10, 2) DEFAULT 0,
  sgst NUMERIC(10, 2) DEFAULT 0,
  grand_total NUMERIC(10, 2) DEFAULT 0,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'settled',
  settled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sbc_pos_invoices_loc_date
  ON public.sbc_pos_invoices (location_id, settled_at DESC);

-- Enable Row Level Security & allow API key access cleanly
ALTER TABLE public.sbc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sbc_pos_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "SBC API access sbc_documents" ON public.sbc_documents;
CREATE POLICY "SBC API access sbc_documents"
  ON public.sbc_documents
  FOR ALL
  TO anon, authenticated, service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "SBC API access sbc_pos_invoices" ON public.sbc_pos_invoices;
CREATE POLICY "SBC API access sbc_pos_invoices"
  ON public.sbc_pos_invoices
  FOR ALL
  TO anon, authenticated, service_role
  USING (true)
  WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.sbc_documents TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.sbc_pos_invoices TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';

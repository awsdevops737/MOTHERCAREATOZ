-- Run once in Supabase > SQL Editor (after setup.sql)
alter table products
  add column if not exists description text,
  add column if not exists bullets jsonb,      -- ["point 1", "point 2"]
  add column if not exists attributes jsonb,   -- {"Material": "Cotton", "Pack size": "3 pieces"}
  add column if not exists images jsonb;       -- ["https://...jpg", "https://...jpg"] extra photos

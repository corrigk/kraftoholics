-- ============================================================
-- KRAFTOHOLICS — SEVERAL PHOTOS PER PRODUCT
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run again. Nothing already in the shop changes.
--
-- image_url stays the main photo. image_urls is the whole list,
-- main photo first.
-- ============================================================

alter table public.products
  add column if not exists image_urls jsonb not null default '[]'::jsonb;

update public.products
  set image_urls = jsonb_build_array(image_url)
  where image_url is not null and image_urls = '[]'::jsonb;

-- Let the site see the new column straight away.
notify pgrst, 'reload schema';

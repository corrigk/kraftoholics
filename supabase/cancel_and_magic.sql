-- ============================================================
-- CANCEL ORDERS + THEME EFFECTS SWITCH
-- ------------------------------------------------------------
-- Run this once in the Supabase SQL Editor, AFTER
-- security_and_options.sql. Safe to re-run, and all-or-nothing.
-- ============================================================

begin;

-- When the shopper's money was sent back (empty = no refund was made).
alter table public.orders
  add column if not exists refunded_at timestamptz;

-- Moving effects (drifting petals, glowing pollen) in the Enchanted
-- Bloom theme. Set from the dashboard's Theme tab.
alter table public.site_settings
  add column if not exists theme_motion boolean not null default true;

-- Called only by the cancel-order function, after any refund.
-- Marks the order cancelled and puts its items back in stock, together.
-- Returns false if the order isn't waiting to ship, which also stops
-- a double click from restocking twice.
create or replace function public.cancel_order(p_order_id uuid, p_refunded boolean)
returns boolean as $$
begin
  update public.orders
  set status = 'cancelled',
      refunded_at = case when p_refunded then now() end
  where id = p_order_id and status = 'placed';

  if not found then
    return false;
  end if;

  -- Blank stock means "always in stock", so those are left alone.
  update public.products p
  set stock_quantity = p.stock_quantity + s.qty
  from (
    select product_id, sum(qty)::int as qty
    from public.order_items
    where order_id = p_order_id and product_id is not null
    group by product_id
  ) s
  where p.id = s.product_id and p.stock_quantity is not null;

  return true;
end;
$$ language plpgsql security definer set search_path = public;

revoke all on function public.cancel_order(uuid, boolean) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid, boolean) to service_role;

commit;

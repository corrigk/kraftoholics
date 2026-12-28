-- ============================================================
-- SECURITY FIXES + CUSTOM ITEM BOXES + SHIPPING SETTINGS
-- ------------------------------------------------------------
-- Run this once in the Supabase SQL Editor, AFTER schema.sql,
-- theme_settings.sql, payments_setup.sql and features_update.sql.
-- Safe to re-run. It runs as one transaction: if anything fails,
-- nothing is changed.
-- See GO-LIVE.md for the full order of steps.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. ORDERS: only the Stripe webhook may create them.
--    (The old rules let anyone on the internet insert orders.)
-- ------------------------------------------------------------
drop policy if exists "Anyone can place an order" on public.orders;
drop policy if exists "Anyone can insert order items" on public.order_items;

-- The dashboard's Delete button needs this. Without it the delete
-- silently does nothing. Order items are removed along with the order.
drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders"
  on public.orders for delete
  using (public.is_admin());

alter table public.orders
  add column if not exists shipping_cost numeric(10,2) not null default 0,
  add column if not exists state text;

-- ------------------------------------------------------------
-- 2. PUBLIC FORMS: only accept what the site actually sends.
-- ------------------------------------------------------------
drop policy if exists "Anyone can send a message" on public.messages;
create policy "Anyone can send a message"
  on public.messages for insert
  with check (
    char_length(message) between 1 and 2000
    and source in ('contact_form', 'chat_widget')
    and char_length(coalesce(name, '')) <= 120
    and char_length(coalesce(email, '')) <= 254
    and is_read = false
    and reply is null
    and replied_at is null
  );

drop policy if exists "Anyone can submit a review" on public.reviews;
create policy "Anyone can submit a review"
  on public.reviews for insert
  with check (
    char_length(message) between 1 and 1000
    and char_length(name) between 1 and 80
    and rating between 1 and 5
  );

drop policy if exists "Anyone can subscribe" on public.newsletter_signups;
create policy "Anyone can subscribe"
  on public.newsletter_signups for insert
  with check (char_length(email) between 3 and 254 and position('@' in email) > 1);

-- ------------------------------------------------------------
-- 3. PAYMENTS SWITCH + SHIPPING: set from the dashboard's Checkout tab.
--    Payments start on. Shipping of 0 = free, which is what the site
--    does today.
-- ------------------------------------------------------------
alter table public.site_settings
  add column if not exists payments_enabled boolean not null default true,
  add column if not exists shipping_flat numeric(10,2) not null default 0
    check (shipping_flat >= 0),
  add column if not exists free_shipping_over numeric(10,2)
    check (free_shipping_over is null or free_shipping_over > 0);

-- ------------------------------------------------------------
-- 4. CUSTOM BOXES on each product.
--    A JSON list; each entry looks like:
--      { "id": "size", "label": "Wrist size", "type": "select",
--        "required": true, "choices": [{ "label": "Youth", "price": 0 }] }
--      { "id": "name", "label": "Add a name", "type": "text",
--        "required": false, "max_length": 20, "price": 2 }
--      { "id": "wrap", "label": "Gift wrap", "type": "checkbox",
--        "required": false, "price": 3 }
-- ------------------------------------------------------------
alter table public.products add column if not exists custom_fields jsonb;

create or replace function pg_temp.to_choices(vals text[])
returns jsonb as $$
  select coalesce(jsonb_agg(jsonb_build_object('label', v, 'price', 0) order by n), '[]'::jsonb)
  from unnest(vals) with ordinality as t(v, n);
$$ language sql;

-- Turn each product's existing rope colors / charms / sizes into
-- boxes, so every item looks the same to shoppers as it did before.
-- (Only touches products that haven't been converted yet.)
update public.products p set custom_fields =
  case when p.category in ('catholic', 'school', 'custom') then
    jsonb_build_array(
      jsonb_build_object('id', 'rope', 'label', 'Rope color', 'type', 'select', 'required', true,
        'choices', pg_temp.to_choices(case when cardinality(p.rope_colors) > 0 then p.rope_colors
          else array['Natural','Black','Navy','Blush Pink','Multi-color'] end)),
      jsonb_build_object('id', 'charm', 'label', 'Charm', 'type', 'select', 'required', true,
        'choices', pg_temp.to_choices(case when cardinality(p.charms) > 0 then p.charms
          when p.category = 'catholic' then array['As shown','Miraculous Medal','Saint Benedict Medal','Cross','Dove']
          when p.category = 'school' then array['As shown','Initial Charm','Mascot Charm','No Charm']
          else array['As shown','Miraculous Medal','Cross','Initial Charm','Heart Charm','No Charm'] end)),
      jsonb_build_object('id', 'size', 'label', 'Wrist size', 'type', 'select', 'required', true,
        'choices', pg_temp.to_choices(case when cardinality(p.sizes) > 0 then p.sizes
          else array['Child','Youth','Adult','Adult XL'] end)),
      jsonb_build_object('id', 'name', 'label', 'Personalize with a name', 'type', 'text',
        'required', false, 'max_length', 20, 'price', 0)
    )
  else
    jsonb_build_array(
      jsonb_build_object('id', 'size', 'label', 'Size', 'type', 'select', 'required', true,
        'choices', pg_temp.to_choices(case when cardinality(p.sizes) > 0 then p.sizes
          else array['5×7 Print','8×10 Print','Notecard'] end)),
      jsonb_build_object('id', 'note', 'label', 'Add a name or verse', 'type', 'text',
        'required', false, 'max_length', 40, 'price', 0)
    )
  end
where p.custom_fields is null;

alter table public.products alter column custom_fields set default '[]'::jsonb;
alter table public.products alter column custom_fields set not null;
alter table public.products drop constraint if exists custom_fields_is_list;
alter table public.products add constraint custom_fields_is_list
  check (jsonb_typeof(custom_fields) = 'array');

-- ------------------------------------------------------------
-- 5. RECORD A PAID ORDER
--    Called only by the stripe-webhook function. Saves the order,
--    its items, and the stock change together: all or nothing.
--    Returns false if this payment was already recorded.
-- ------------------------------------------------------------
create or replace function public.record_paid_order(p_order jsonb, p_items jsonb)
returns boolean as $$
declare
  v_order_id uuid;
begin
  insert into public.orders
    (customer_name, email, address, city, state, zip, subtotal, shipping_cost,
     status, stripe_session_id, gift_note)
  values
    (p_order->>'customer_name', p_order->>'email', p_order->>'address',
     p_order->>'city', p_order->>'state', p_order->>'zip',
     (p_order->>'subtotal')::numeric, (p_order->>'shipping_cost')::numeric,
     'placed', p_order->>'stripe_session_id', p_order->>'gift_note')
  on conflict (stripe_session_id) do nothing
  returning id into v_order_id;

  if v_order_id is null then
    return false;
  end if;

  -- The join leaves product_id empty if the product was deleted mid-checkout.
  insert into public.order_items (order_id, product_id, product_name, unit_price, qty, options)
  select v_order_id, p.id, i->>'product_name', (i->>'unit_price')::numeric,
         (i->>'qty')::int, coalesce(i->'options', '{}'::jsonb)
  from jsonb_array_elements(p_items) as i
  left join public.products p on p.id = nullif(i->>'product_id', '')::uuid;

  -- Blank stock means "always in stock", so those are left alone.
  update public.products p
  set stock_quantity = greatest(0, p.stock_quantity - s.qty)
  from (
    select product_id, sum(qty)::int as qty
    from public.order_items
    where order_id = v_order_id and product_id is not null
    group by product_id
  ) s
  where p.id = s.product_id and p.stock_quantity is not null;

  return true;
end;
$$ language plpgsql security definer set search_path = public;

revoke all on function public.record_paid_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_paid_order(jsonb, jsonb) to service_role;

commit;

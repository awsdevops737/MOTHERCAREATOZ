-- Run once in Supabase > SQL Editor (after setup.sql and shipping.sql)
alter table orders
  add column if not exists delivered_at timestamptz,
  add column if not exists return_status text,          -- Requested / Approved / Rejected
  add column if not exists return_reason text,
  add column if not exists return_note text,
  add column if not exists return_requested_at timestamptz;

-- Record the delivery date the first time an order is marked Delivered.
create or replace function set_delivered_at() returns trigger language plpgsql as $$
begin
  if new.status = 'Delivered' and old.status is distinct from 'Delivered' then
    new.delivered_at := coalesce(old.delivered_at, now());
  end if;
  return new;
end $$;
drop trigger if exists orders_delivered_at on orders;
create trigger orders_delivered_at before update on orders for each row execute function set_delivered_at();

-- Orders ALREADY marked Delivered have no date yet. This gives them a fresh 7-day window from today.
-- Change now() to a real date if you know it (or to created_at for a stricter window).
update orders set delivered_at = now() where status = 'Delivered' and delivered_at is null;

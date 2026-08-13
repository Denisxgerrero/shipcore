create table if not exists public.quickbooks_conexiones (
  id text primary key default 'default',
  realm_id text not null,
  access_token text not null,
  refresh_token text not null,
  access_token_expires_at timestamptz not null,
  refresh_token_expires_at timestamptz,
  environment text not null default 'sandbox',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quickbooks_paquetes_ignorados (
  id uuid primary key default gen_random_uuid(),
  quickbooks_invoice_id text not null,
  quickbooks_line_id text not null default '',
  tracking text,
  motivo text,
  created_at timestamptz not null default now(),
  unique (quickbooks_invoice_id, quickbooks_line_id)
);

alter table public.quickbooks_conexiones enable row level security;

alter table public.pedidos add column if not exists quickbooks_invoice_id text;
alter table public.pedidos add column if not exists quickbooks_invoice_number text;
alter table public.pedidos add column if not exists quickbooks_customer_id text;
alter table public.pedidos add column if not exists quickbooks_status text;
alter table public.pedidos add column if not exists quickbooks_balance numeric;
alter table public.pedidos add column if not exists quickbooks_invoice_total numeric;
alter table public.pedidos add column if not exists quickbooks_invoice_date date;
alter table public.pedidos add column if not exists quickbooks_due_date date;
alter table public.pedidos add column if not exists quickbooks_invoice_lines jsonb;
alter table public.pedidos add column if not exists quickbooks_attachments jsonb;
alter table public.pedidos add column if not exists quickbooks_line_id text;
alter table public.pedidos add column if not exists quickbooks_line_amount numeric;
alter table public.pedidos add column if not exists quickbooks_line_item_name text;
alter table public.pedidos add column if not exists quickbooks_sync_at timestamptz;

alter table public.clientes add column if not exists quickbooks_customer_id text;
alter table public.clientes add column if not exists quickbooks_company_name text;
alter table public.clientes add column if not exists quickbooks_display_name text;
alter table public.clientes add column if not exists quickbooks_open_balance numeric;
alter table public.clientes add column if not exists quickbooks_bill_addr text;
alter table public.clientes add column if not exists quickbooks_ship_addr text;
alter table public.clientes add column if not exists quickbooks_sync_at timestamptz;
alter table public.clientes add column if not exists latitud numeric;
alter table public.clientes add column if not exists longitud numeric;

grant all on table public.quickbooks_conexiones to service_role;
grant select, insert, update, delete on table public.quickbooks_paquetes_ignorados to service_role;
grant select, insert, update, delete on table public.quickbooks_conexiones to authenticated;
grant select, insert, update on table public.clientes to service_role;
grant select, insert, update on table public.pedidos to service_role;
grant insert on table public.historial_estados to service_role;

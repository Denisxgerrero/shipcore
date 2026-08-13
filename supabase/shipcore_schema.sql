create extension if not exists pgcrypto;

create table if not exists public.configuracion (
  id text primary key,
  valor numeric not null default 0,
  descripcion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  codigo text,
  nombre text not null,
  apellido text,
  email text,
  telefono text,
  direccion text,
  ciudad text,
  pais text,
  notas text,
  latitud numeric,
  longitud numeric,
  quickbooks_customer_id text unique,
  quickbooks_company_name text,
  quickbooks_display_name text,
  quickbooks_open_balance numeric,
  quickbooks_bill_addr text,
  quickbooks_ship_addr text,
  quickbooks_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete restrict,
  tracking text not null unique,
  categoria text,
  destino text,
  tipo_envio text,
  estado text not null default 'Comprado',
  peso numeric,
  total numeric not null default 0,
  comision numeric not null default 0,
  costo_envio numeric not null default 0,
  valor_producto numeric not null default 0,
  repacking numeric not null default 0,
  pagado boolean not null default false,
  metodo_pago text,
  fecha_pago timestamptz,
  tienda text,
  link_producto text,
  notas text,
  recibido_por text,
  fecha_recepcion_bodega timestamptz,
  qr_generado_at timestamptz,
  fecha_estimada_entrega date,
  fecha_entrega timestamptz,
  viaje_fecha date,
  viaje_nombre text,
  viaje_notas text,
  quickbooks_invoice_id text,
  quickbooks_invoice_number text,
  quickbooks_customer_id text,
  quickbooks_status text,
  quickbooks_balance numeric,
  quickbooks_invoice_total numeric,
  quickbooks_invoice_date date,
  quickbooks_due_date date,
  quickbooks_invoice_lines jsonb,
  quickbooks_attachments jsonb,
  quickbooks_line_id text,
  quickbooks_line_amount numeric,
  quickbooks_line_item_name text,
  quickbooks_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.repartidores (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  nombre text not null,
  telefono text,
  email text unique,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listas_entrega (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  repartidor_id uuid not null references public.repartidores(id) on delete restrict,
  fecha date not null default current_date,
  estado text not null default 'pendiente',
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lista_entrega_pedidos (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas_entrega(id) on delete cascade,
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  estado text not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lista_id, pedido_id)
);

create table if not exists public.historial_estados (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references public.pedidos(id) on delete cascade,
  estado_anterior text,
  estado_nuevo text not null,
  notas text,
  created_at timestamptz not null default now()
);

create table if not exists public.comprobantes_entrega (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  repartidor_id uuid references public.repartidores(id) on delete set null,
  recibido_por text not null,
  telefono_recibe text,
  firma_url text,
  firma_path text,
  foto_url text,
  foto_path text,
  fotos jsonb,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_clientes_nombre on public.clientes(nombre);
create index if not exists idx_clientes_email on public.clientes(email);
create index if not exists idx_pedidos_cliente_id on public.pedidos(cliente_id);
create index if not exists idx_pedidos_estado on public.pedidos(estado);
create index if not exists idx_pedidos_tracking on public.pedidos(tracking);
create index if not exists idx_historial_pedido_id on public.historial_estados(pedido_id);
create index if not exists idx_lista_entrega_lista_id on public.lista_entrega_pedidos(lista_id);
create index if not exists idx_lista_entrega_pedido_id on public.lista_entrega_pedidos(pedido_id);

alter table public.configuracion enable row level security;
alter table public.categorias enable row level security;
alter table public.clientes enable row level security;
alter table public.pedidos enable row level security;
alter table public.repartidores enable row level security;
alter table public.listas_entrega enable row level security;
alter table public.lista_entrega_pedidos enable row level security;
alter table public.historial_estados enable row level security;
alter table public.comprobantes_entrega enable row level security;

drop policy if exists "authenticated can manage configuracion" on public.configuracion;
create policy "authenticated can manage configuracion" on public.configuracion for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can manage categorias" on public.categorias;
create policy "authenticated can manage categorias" on public.categorias for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can manage clientes" on public.clientes;
create policy "authenticated can manage clientes" on public.clientes for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can manage pedidos" on public.pedidos;
create policy "authenticated can manage pedidos" on public.pedidos for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can read repartidores" on public.repartidores;
create policy "authenticated can read repartidores" on public.repartidores for select to authenticated using (true);

drop policy if exists "admin can manage repartidores" on public.repartidores;
create policy "admin can manage repartidores" on public.repartidores
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'rol') = 'admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'rol') = 'admin');

drop policy if exists "authenticated can manage listas entrega" on public.listas_entrega;
create policy "authenticated can manage listas entrega" on public.listas_entrega for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can manage lista entrega pedidos" on public.lista_entrega_pedidos;
create policy "authenticated can manage lista entrega pedidos" on public.lista_entrega_pedidos for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can manage historial estados" on public.historial_estados;
create policy "authenticated can manage historial estados" on public.historial_estados for all to authenticated using (true) with check (true);

drop policy if exists "authenticated can read comprobantes entrega" on public.comprobantes_entrega;
create policy "authenticated can read comprobantes entrega" on public.comprobantes_entrega for select to authenticated using (true);

drop policy if exists "admin can manage comprobantes entrega" on public.comprobantes_entrega;
create policy "admin can manage comprobantes entrega" on public.comprobantes_entrega
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'rol') = 'admin')
  with check ((auth.jwt() -> 'user_metadata' ->> 'rol') = 'admin');

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

insert into public.configuracion (id, valor, descripcion) values
  ('tarifa_aereo', 8.50, 'Tarifa por libra aereo'),
  ('tarifa_barco', 4.50, 'Tarifa por libra barco'),
  ('comision_default', 0, 'Comision default')
on conflict (id) do nothing;

insert into public.categorias (nombre, descripcion) values
  ('wholesale', 'Mercancia general'),
  ('electronica', 'Electronica'),
  ('ropa', 'Ropa y accesorios')
on conflict do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprobantes-entrega',
  'comprobantes-entrega',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

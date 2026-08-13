-- ShipCore role hardening
-- This locks direct table access by app role.
-- Admin/asistente can operate. Repartidor can only read assigned delivery data.
-- Direct DELETE is blocked for authenticated users; destructive actions should go through Edge Functions.

create or replace function public.app_role()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'user_metadata' ->> 'rol', '');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.app_role() = 'admin';
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select public.app_role() in ('admin', 'asistente');
$$;

create or replace function public.is_repartidor()
returns boolean
language sql
stable
as $$
  select public.app_role() = 'repartidor';
$$;

create or replace function public.repartidor_asignado_pedido(p_pedido_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.lista_entrega_pedidos lep
    join public.listas_entrega le on le.id = lep.lista_id
    join public.repartidores r on r.id = le.repartidor_id
    where lep.pedido_id = p_pedido_id
      and (
        r.auth_user_id = auth.uid()
        or lower(coalesce(r.email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

create or replace function public.repartidor_asignado_cliente(p_cliente_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.pedidos p
    where p.cliente_id = p_cliente_id
      and public.repartidor_asignado_pedido(p.id)
  );
$$;

create or replace function public.repartidor_asignado_lista(p_lista_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.listas_entrega le
    join public.repartidores r on r.id = le.repartidor_id
    where le.id = p_lista_id
      and (
        r.auth_user_id = auth.uid()
        or lower(coalesce(r.email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

create or replace function public.repartidor_asignado_lista_item(p_item_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.lista_entrega_pedidos lep
    where lep.id = p_item_id
      and public.repartidor_asignado_lista(lep.lista_id)
  );
$$;

grant execute on function public.app_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_repartidor() to authenticated;
grant execute on function public.repartidor_asignado_pedido(uuid) to authenticated;
grant execute on function public.repartidor_asignado_cliente(uuid) to authenticated;
grant execute on function public.repartidor_asignado_lista(uuid) to authenticated;
grant execute on function public.repartidor_asignado_lista_item(uuid) to authenticated;

-- Enable RLS everywhere important.
alter table public.configuracion enable row level security;
alter table public.categorias enable row level security;
alter table public.clientes enable row level security;
alter table public.pedidos enable row level security;
alter table public.repartidores enable row level security;
alter table public.listas_entrega enable row level security;
alter table public.lista_entrega_pedidos enable row level security;
alter table public.historial_estados enable row level security;
alter table public.comprobantes_entrega enable row level security;
alter table public.quickbooks_conexiones enable row level security;
alter table public.quickbooks_paquetes_ignorados enable row level security;

-- Remove old broad policies.
drop policy if exists "authenticated can manage configuracion" on public.configuracion;
drop policy if exists "authenticated can manage categorias" on public.categorias;
drop policy if exists "authenticated can manage clientes" on public.clientes;
drop policy if exists "authenticated can manage pedidos" on public.pedidos;
drop policy if exists "authenticated can read repartidores" on public.repartidores;
drop policy if exists "admin can manage repartidores" on public.repartidores;
drop policy if exists "authenticated can manage listas entrega" on public.listas_entrega;
drop policy if exists "authenticated can manage lista entrega pedidos" on public.lista_entrega_pedidos;
drop policy if exists "authenticated can manage historial estados" on public.historial_estados;
drop policy if exists "authenticated can read comprobantes entrega" on public.comprobantes_entrega;
drop policy if exists "admin can manage comprobantes entrega" on public.comprobantes_entrega;

drop policy if exists "staff select configuracion" on public.configuracion;
drop policy if exists "admin write configuracion" on public.configuracion;
drop policy if exists "staff select categorias" on public.categorias;
drop policy if exists "admin write categorias" on public.categorias;
drop policy if exists "staff select clientes" on public.clientes;
drop policy if exists "staff insert clientes" on public.clientes;
drop policy if exists "staff update clientes" on public.clientes;
drop policy if exists "repartidor select assigned clientes" on public.clientes;
drop policy if exists "staff select pedidos" on public.pedidos;
drop policy if exists "staff insert pedidos" on public.pedidos;
drop policy if exists "staff update pedidos" on public.pedidos;
drop policy if exists "repartidor select assigned pedidos" on public.pedidos;
drop policy if exists "staff select repartidores" on public.repartidores;
drop policy if exists "admin insert repartidores" on public.repartidores;
drop policy if exists "admin update repartidores" on public.repartidores;
drop policy if exists "repartidor select own record" on public.repartidores;
drop policy if exists "staff select listas entrega" on public.listas_entrega;
drop policy if exists "staff insert listas entrega" on public.listas_entrega;
drop policy if exists "staff update listas entrega" on public.listas_entrega;
drop policy if exists "repartidor select own listas" on public.listas_entrega;
drop policy if exists "staff select lista entrega pedidos" on public.lista_entrega_pedidos;
drop policy if exists "staff insert lista entrega pedidos" on public.lista_entrega_pedidos;
drop policy if exists "staff update lista entrega pedidos" on public.lista_entrega_pedidos;
drop policy if exists "repartidor select own lista items" on public.lista_entrega_pedidos;
drop policy if exists "staff select historial estados" on public.historial_estados;
drop policy if exists "staff insert historial estados" on public.historial_estados;
drop policy if exists "repartidor select assigned historial" on public.historial_estados;
drop policy if exists "staff select comprobantes entrega" on public.comprobantes_entrega;
drop policy if exists "repartidor select assigned comprobantes" on public.comprobantes_entrega;

-- Remove dangerous direct privileges. Service role is unaffected.
revoke all on table public.quickbooks_conexiones from anon, authenticated;
revoke all on table public.quickbooks_paquetes_ignorados from anon, authenticated;
revoke delete on table public.configuracion from authenticated;
revoke delete on table public.categorias from authenticated;
revoke delete on table public.clientes from authenticated;
revoke delete on table public.pedidos from authenticated;
revoke delete on table public.repartidores from authenticated;
revoke delete on table public.listas_entrega from authenticated;
revoke delete on table public.lista_entrega_pedidos from authenticated;
revoke delete on table public.historial_estados from authenticated;
revoke delete on table public.comprobantes_entrega from authenticated;

grant select on table public.configuracion to authenticated;
grant select on table public.categorias to authenticated;
grant select, insert, update on table public.clientes to authenticated;
grant select, insert, update on table public.pedidos to authenticated;
grant select, insert, update on table public.repartidores to authenticated;
grant select, insert, update on table public.listas_entrega to authenticated;
grant select, insert, update on table public.lista_entrega_pedidos to authenticated;
grant select, insert on table public.historial_estados to authenticated;
grant select, insert, update on table public.comprobantes_entrega to authenticated;

-- configuracion/categorias
create policy "staff select configuracion" on public.configuracion
  for select to authenticated using (public.is_staff());
create policy "admin write configuracion" on public.configuracion
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "staff select categorias" on public.categorias
  for select to authenticated using (public.is_staff());
create policy "admin write categorias" on public.categorias
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- clientes
create policy "staff select clientes" on public.clientes
  for select to authenticated using (public.is_staff());
create policy "staff insert clientes" on public.clientes
  for insert to authenticated with check (public.is_staff());
create policy "staff update clientes" on public.clientes
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "repartidor select assigned clientes" on public.clientes
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_cliente(id));

-- pedidos
create policy "staff select pedidos" on public.pedidos
  for select to authenticated using (public.is_staff());
create policy "staff insert pedidos" on public.pedidos
  for insert to authenticated with check (public.is_staff());
create policy "staff update pedidos" on public.pedidos
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "repartidor select assigned pedidos" on public.pedidos
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_pedido(id));

-- repartidores
create policy "staff select repartidores" on public.repartidores
  for select to authenticated using (public.is_staff());
create policy "admin insert repartidores" on public.repartidores
  for insert to authenticated with check (public.is_admin());
create policy "admin update repartidores" on public.repartidores
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "repartidor select own record" on public.repartidores
  for select to authenticated using (
    public.is_repartidor()
    and (
      auth_user_id = auth.uid()
      or lower(coalesce(email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

-- listas de entrega
create policy "staff select listas entrega" on public.listas_entrega
  for select to authenticated using (public.is_staff());
create policy "staff insert listas entrega" on public.listas_entrega
  for insert to authenticated with check (public.is_staff());
create policy "staff update listas entrega" on public.listas_entrega
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "repartidor select own listas" on public.listas_entrega
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_lista(id));

create policy "staff select lista entrega pedidos" on public.lista_entrega_pedidos
  for select to authenticated using (public.is_staff());
create policy "staff insert lista entrega pedidos" on public.lista_entrega_pedidos
  for insert to authenticated with check (public.is_staff());
create policy "staff update lista entrega pedidos" on public.lista_entrega_pedidos
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "repartidor select own lista items" on public.lista_entrega_pedidos
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_lista_item(id));

-- historial/comprobantes
create policy "staff select historial estados" on public.historial_estados
  for select to authenticated using (public.is_staff());
create policy "staff insert historial estados" on public.historial_estados
  for insert to authenticated with check (public.is_staff());
create policy "repartidor select assigned historial" on public.historial_estados
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_pedido(pedido_id));

create policy "staff select comprobantes entrega" on public.comprobantes_entrega
  for select to authenticated using (public.is_staff());
create policy "repartidor select assigned comprobantes" on public.comprobantes_entrega
  for select to authenticated using (public.is_repartidor() and public.repartidor_asignado_pedido(pedido_id));

-- No direct access to QuickBooks tokens/tables from frontend users.
-- Edge Functions with service_role keep working.

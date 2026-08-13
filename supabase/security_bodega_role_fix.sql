-- ShipCore bodega role fix
-- Run in Supabase SQL Editor after security_roles_hardening.sql.
-- Allows users with auth user_metadata.rol = 'bodega' to receive packages
-- without giving them admin/asistente access.

create or replace function public.is_bodega()
returns boolean
language sql
stable
as $$
  select public.app_role() = 'bodega';
$$;

grant execute on function public.is_bodega() to authenticated;

drop policy if exists "bodega select clientes" on public.clientes;
drop policy if exists "bodega select pedidos" on public.pedidos;
drop policy if exists "bodega update pedidos" on public.pedidos;
drop policy if exists "bodega select historial estados" on public.historial_estados;
drop policy if exists "bodega insert historial estados" on public.historial_estados;

create policy "bodega select clientes" on public.clientes
  for select to authenticated using (public.is_bodega());

create policy "bodega select pedidos" on public.pedidos
  for select to authenticated using (public.is_bodega());

create policy "bodega update pedidos" on public.pedidos
  for update to authenticated using (public.is_bodega()) with check (public.is_bodega());

create policy "bodega select historial estados" on public.historial_estados
  for select to authenticated using (public.is_bodega());

create policy "bodega insert historial estados" on public.historial_estados
  for insert to authenticated with check (public.is_bodega());

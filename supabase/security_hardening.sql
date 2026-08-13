-- ShipCore security hardening
-- Run this in Supabase SQL Editor after confirming public tracking uses track_package_public().

-- 1) Remove direct anonymous access to operational tables.
revoke all on table public.configuracion from anon;
revoke all on table public.categorias from anon;
revoke all on table public.clientes from anon;
revoke all on table public.pedidos from anon;
revoke all on table public.repartidores from anon;
revoke all on table public.listas_entrega from anon;
revoke all on table public.lista_entrega_pedidos from anon;
revoke all on table public.historial_estados from anon;
revoke all on table public.comprobantes_entrega from anon;
revoke all on table public.quickbooks_conexiones from anon;
revoke all on table public.quickbooks_paquetes_ignorados from anon;

-- 2) Public tracking endpoint with limited fields only.
create or replace function public.track_package_public(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_code text := upper(trim(coalesce(p_code, '')));
  base_id uuid;
  base_invoice_id text;
  base_invoice_number text;
  base_cliente_id uuid;
  result jsonb;
begin
  if clean_code = '' then
    return jsonb_build_object('error', 'codigo_requerido');
  end if;

  select p.id, p.quickbooks_invoice_id, p.quickbooks_invoice_number, p.cliente_id
    into base_id, base_invoice_id, base_invoice_number, base_cliente_id
  from public.pedidos p
  where upper(coalesce(p.tracking, '')) = clean_code
     or upper(coalesce(p.tracking_courier, '')) = clean_code
     or upper(coalesce(p.quickbooks_invoice_number, '')) = clean_code
  order by p.tracking
  limit 1;

  if base_id is null then
    return jsonb_build_object('error', 'no_encontrado');
  end if;

  with related as (
    select p.*
    from public.pedidos p
    where p.id = base_id
       or (
        base_invoice_id is not null
        and p.quickbooks_invoice_id = base_invoice_id
        and p.cliente_id = base_cliente_id
      )
       or (
        base_invoice_id is null
        and base_invoice_number is not null
        and p.quickbooks_invoice_number = base_invoice_number
        and p.cliente_id = base_cliente_id
      )
  ),
  payload as (
    select
      p.id,
      p.tracking,
      p.estado,
      p.destino,
      p.notas,
      p.categoria,
      p.tipo_envio,
      p.viaje_fecha,
      p.viaje_nombre,
      p.viaje_notas,
      p.quickbooks_invoice_id,
      p.quickbooks_invoice_number,
      p.quickbooks_line_item_name,
      p.quickbooks_balance,
      p.quickbooks_invoice_total,
      p.total,
      jsonb_build_object(
        'nombre', c.nombre,
        'apellido', c.apellido,
        'latitud', c.latitud,
        'longitud', c.longitud
      ) as clientes
    from related p
    left join public.clientes c on c.id = p.cliente_id
  )
  select jsonb_build_object(
    'base', (select to_jsonb(payload) from payload where id = base_id limit 1),
    'paquetes', coalesce((select jsonb_agg(to_jsonb(payload) order by tracking) from payload), '[]'::jsonb)
  )
  into result;

  return result;
end;
$$;

revoke all on function public.track_package_public(text) from public;
grant execute on function public.track_package_public(text) to anon, authenticated;

-- 3) Keep authenticated users working for now, but do not give anon table access back.
grant usage on schema public to anon, authenticated;

-- ShipCore public tracking hardening v2
-- Restricts public tracking to exact ShipCore code only and removes internal notes/financial fields.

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
  base_cliente_id uuid;
  result jsonb;
begin
  if clean_code = '' then
    return jsonb_build_object('error', 'codigo_requerido');
  end if;

  -- Public tracking only accepts the exact ShipCore package code.
  -- Do not search by invoice number or external courier code because those are easier to guess.
  select p.id, p.quickbooks_invoice_id, p.cliente_id
    into base_id, base_invoice_id, base_cliente_id
  from public.pedidos p
  where upper(coalesce(p.tracking, '')) = clean_code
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
  ),
  payload as (
    select
      p.id,
      p.tracking,
      p.estado,
      p.destino,
      p.categoria,
      coalesce(nullif(p.notas, ''), nullif(p.quickbooks_line_item_name, ''), p.categoria, 'Contenido en proceso') as notas,
      case
        when p.viaje_fecha is not null or p.viaje_nombre is not null then p.tipo_envio
        else null
      end as tipo_envio,
      p.viaje_fecha,
      p.viaje_nombre,
      p.quickbooks_invoice_number,
      p.quickbooks_line_item_name,
      jsonb_build_object(
        'nombre', c.nombre,
        'apellido', c.apellido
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

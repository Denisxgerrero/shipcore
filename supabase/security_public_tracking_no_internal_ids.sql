-- ShipCore public tracking hardening
-- Public customers only need the discreet ShipCore tracking, not internal UUIDs.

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

  -- Exact discreet ShipCore code only. Do not expose search by invoice or external courier code.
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
  -- Los codigos son correlativos (1093, 1094, 1096...), asi que cualquiera puede
  -- contar hacia arriba y consultar paquetes ajenos. Por eso aca solo sale el
  -- avance del proceso: nada que identifique a la persona ni diga que compro.
  -- Ojo: 'destino' NO puede volver, suele traer el nombre del cliente adentro
  -- ("Xiomara Salinas, La Ceiba"). Lo interno no cambia: la app autenticada
  -- sigue leyendo las tablas directo y ve todo.
  payload as (
    select
      p.tracking,
      p.estado,
      case
        when p.viaje_fecha is not null or p.viaje_nombre is not null then p.tipo_envio
        else null
      end as tipo_envio,
      p.viaje_fecha
    from related p
  )
  select jsonb_build_object(
    'base', (select to_jsonb(payload) from payload where tracking = clean_code limit 1),
    'paquetes', coalesce((select jsonb_agg(to_jsonb(payload) order by tracking) from payload), '[]'::jsonb)
  )
  into result;

  return result;
end;
$$;

revoke all on function public.track_package_public(text) from public;
grant execute on function public.track_package_public(text) to anon, authenticated;

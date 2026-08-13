do $$
declare
  tablas text[];
begin
  select array_agg(format('%I.%I', table_schema, table_name))
  into tablas
  from information_schema.tables
  where table_schema = 'public'
    and table_name in (
      'lista_entrega_pedidos',
      'listas_entrega',
      'historial_estados',
      'pedidos',
      'clientes'
    );

  if tablas is not null then
    execute 'truncate table ' || array_to_string(tablas, ', ') || ' restart identity cascade';
  end if;
end $$;


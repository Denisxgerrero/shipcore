-- Tabla de gastos operativos.
-- Antes vivian solo en localStorage del navegador: se perdian al limpiar cache
-- y no se compartian entre dispositivos ni usuarios.
-- Solo admin puede verlos y administrarlos (igual que el modulo Estadisticas).

create table if not exists public.gastos (
  id uuid primary key default gen_random_uuid(),
  mes text not null,                  -- formato YYYY-MM
  descripcion text,
  monto numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create index if not exists idx_gastos_mes on public.gastos(mes);

alter table public.gastos enable row level security;

drop policy if exists "admin manage gastos" on public.gastos;
create policy "admin manage gastos" on public.gastos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.gastos to authenticated;

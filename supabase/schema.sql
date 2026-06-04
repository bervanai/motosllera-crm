-- ============================================================
-- MOTOSLLERA CRM — Schema Supabase
-- Ejecuta esto en Supabase → SQL Editor → New Query
-- ============================================================

-- Tabla de motos
create table if not exists motos (
  id uuid primary key default gen_random_uuid(),
  marca text not null,
  modelo text not null,
  año integer,
  km integer default 0,
  precio_compra decimal(10,2),
  precio_venta decimal(10,2),
  estado text default 'disponible' check (estado in ('disponible','reservada','vendida')),
  color text,
  descripcion text,
  foto_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Activar Row Level Security
alter table motos enable row level security;

-- Solo usuarios autenticados pueden acceder
create policy "Empleados autenticados" on motos
  for all
  using (auth.role() = 'authenticated');

-- Bucket de fotos en Storage
-- (Créalo manualmente en Supabase → Storage → New bucket → "fotos-motos" → Public)

-- Función para updated_at automático
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at
  before update on motos
  for each row execute procedure update_updated_at();

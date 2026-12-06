-- =====================================================================
-- SpaceFit Gym · Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar completo en: Supabase Dashboard → SQL Editor → New query → Run
-- =====================================================================

-- ---------- Tipos ----------
do $$ begin
  create type public.plan_tipo as enum ('Mensualidad', 'Quincena');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.metodo_pago as enum ('Sinpe', 'Efectivo', 'Tarjeta', 'Transferencia');
exception when duplicate_object then null; end $$;

-- ---------- updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Clientes ----------
create table if not exists public.clientes (
  id                uuid primary key default gen_random_uuid(),
  nombre            text not null check (length(trim(nombre)) > 0),
  telefono          text,                          -- solo dígitos, ej. 88887777
  plan              public.plan_tipo   not null default 'Mensualidad',
  metodo_pago       public.metodo_pago not null default 'Sinpe',
  fecha_pago        date,                          -- puede ser null ("Sin fecha de pago")
  fecha_vencimiento date,
  combo             text,                          -- ej. "Ana y Carlos" (mismo texto en cada persona del grupo)
  activo            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists clientes_vencimiento_idx on public.clientes (fecha_vencimiento);
drop trigger if exists clientes_updated_at on public.clientes;
create trigger clientes_updated_at before update on public.clientes
  for each row execute function public.set_updated_at();

-- ---------- Historial de pagos (no se muestra en la UI, queda como respaldo) ----------
create table if not exists public.pagos (
  id                uuid primary key default gen_random_uuid(),
  cliente_id        uuid not null references public.clientes(id) on delete cascade,
  fecha_pago        date not null,
  plan              public.plan_tipo   not null,
  metodo_pago       public.metodo_pago not null,
  fecha_vencimiento date not null,
  registrado_por    uuid default auth.uid(),
  created_at        timestamptz not null default now()
);
create index if not exists pagos_cliente_idx on public.pagos (cliente_id, fecha_pago desc);

-- ---------- Productos (inventario) ----------
create table if not exists public.productos (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null check (length(trim(nombre)) > 0),
  categoria    text not null default 'Otros' check (categoria in
                ('Energizantes','Creatinas','Proteínas','Multivitamínicos','Pre-entrenos','Barritas','Bebidas','Accesorios','Otros')),
  precio       integer not null default 0 check (precio >= 0),        -- colones
  stock        integer not null default 0 check (stock >= 0),
  stock_minimo integer not null default 0 check (stock_minimo >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
drop trigger if exists productos_updated_at on public.productos;
create trigger productos_updated_at before update on public.productos
  for each row execute function public.set_updated_at();

-- ---------- Citas del instructor (bloques de 30 min, 05:00 a 21:30) ----------
create table if not exists public.citas (
  id             uuid primary key default gen_random_uuid(),
  fecha          date not null,
  hora           time not null check (
                   hora >= time '05:00' and hora <= time '21:30'
                   and extract(minute from hora) in (0, 30)
                   and extract(second from hora) = 0),
  cliente_nombre text not null check (length(trim(cliente_nombre)) > 0),
  cliente_id     uuid references public.clientes(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint citas_un_espacio unique (fecha, hora)   -- un solo cliente por bloque
);
drop trigger if exists citas_updated_at on public.citas;
create trigger citas_updated_at before update on public.citas
  for each row execute function public.set_updated_at();

-- ---------- Funciones (RPC) ----------
-- Registrar pago: calcula el vencimiento (+1 mes o +15 días), actualiza el cliente
-- y guarda el historial, todo en una sola transacción.
-- Nota: date + interval '1 month' ajusta fin de mes (31 ene → 28 feb), igual que el prototipo.
create or replace function public.registrar_pago(
  p_cliente uuid, p_fecha date, p_plan public.plan_tipo, p_metodo public.metodo_pago)
returns public.clientes
language plpgsql security invoker as $$
declare
  v_venc date;
  v_row  public.clientes;
begin
  v_venc := case when p_plan = 'Quincena' then p_fecha + 15
                 else (p_fecha + interval '1 month')::date end;
  update public.clientes
     set fecha_pago = p_fecha, fecha_vencimiento = v_venc,
         plan = p_plan, metodo_pago = p_metodo, activo = true
   where id = p_cliente
  returning * into v_row;
  if v_row.id is null then raise exception 'Cliente no encontrado'; end if;
  insert into public.pagos (cliente_id, fecha_pago, plan, metodo_pago, fecha_vencimiento)
  values (p_cliente, p_fecha, p_plan, p_metodo, v_venc);
  return v_row;
end $$;

-- Ajustar stock de forma atómica (botones + y − del inventario). Nunca baja de 0.
create or replace function public.ajustar_stock(p_id uuid, p_delta integer)
returns public.productos
language sql security invoker as $$
  update public.productos
     set stock = greatest(0, stock + p_delta)
   where id = p_id
  returning *;
$$;

-- ---------- Seguridad (RLS): solo personal con sesión iniciada ----------
alter table public.clientes  enable row level security;
alter table public.pagos     enable row level security;
alter table public.productos enable row level security;
alter table public.citas     enable row level security;

drop policy if exists "personal autenticado" on public.clientes;
create policy "personal autenticado" on public.clientes  for all to authenticated using (true) with check (true);
drop policy if exists "personal autenticado" on public.pagos;
create policy "personal autenticado" on public.pagos     for all to authenticated using (true) with check (true);
drop policy if exists "personal autenticado" on public.productos;
create policy "personal autenticado" on public.productos for all to authenticated using (true) with check (true);
drop policy if exists "personal autenticado" on public.citas;
create policy "personal autenticado" on public.citas     for all to authenticated using (true) with check (true);

-- Permisos de tabla para el personal con sesión (en proyectos nuevos de Supabase no vienen por defecto;
-- sin esto la app entra pero todas las lecturas fallan con «permission denied»). La RLS de arriba sigue aplicando.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.clientes, public.pagos, public.productos, public.citas to authenticated;

grant execute on function public.registrar_pago(uuid, date, public.plan_tipo, public.metodo_pago) to authenticated;
grant execute on function public.ajustar_stock(uuid, integer) to authenticated;

-- ---------- Tiempo real ----------
-- Envía INSERT/UPDATE/DELETE de estas tablas a los navegadores conectados.
alter table public.clientes  replica identity full;
alter table public.productos replica identity full;
alter table public.citas     replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.clientes;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.productos;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.citas;
exception when duplicate_object then null; end $$;

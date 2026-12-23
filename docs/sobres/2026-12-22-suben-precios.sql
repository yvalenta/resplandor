-- Sobre de datos — Entradas y Platos Fuertes suben 5.000, los bowls quedan a 17.000 y el Seco a 20.000 (tareas/2026-12-22-suben-precios.md).
-- Lo corre Yonatan contra el proyecto lccgehvyymladqvumcez (Línea Roja: aparca).
--
-- CÓRRELO CON EL LOCAL CERRADO (sin cuentas abiertas). El trigger `productos_tocan_cuentas` le cambia el precio a toda
-- cuenta ABIERTA en el momento. Por eso este sobre ABORTA si hay alguna. Las cuentas cerradas no cambian.
--
-- Decidido por Yonatan (2026-12-22): «esto subirá 5.000 · salmón conserva el precio · bowls 17.000», sobre las capturas de
-- Entradas, Platos Fuertes y Bowls. El Salmón gratinado sigue a 70.000. Las promociones no se tocan.
-- Y el 2026-12-23, sobre la captura de Ejecutivos: «cambia únicamente el seco a 20.000» (estaba a 23.000); los demás
-- ejecutivos siguen igual.
--
-- Los precios van escritos, no sumados: correrlo dos veces deja lo mismo. Si un plato no está en el precio de antes ni en el
-- nuevo, aborta sin escribir nada. Todo en UNA transacción.
--
-- Reversa (también con el local cerrado):
--   update public.productos set precio = precio - 5000 where categoria in ('Entradas', 'Platos Fuertes') and id <> 'pf1';
--   update public.productos set precio = 15000 where categoria = 'Bowls';
--   update public.productos set precio = 23000 where id = 'ej2';

begin;

create temporary table suben (id text primary key, categoria text, nombre text, antes int, ahora int) on commit drop;
insert into suben values
  ('en1', 'Entradas', 'Patacón al estilo mexicano', 15000, 20000),
  ('en2', 'Entradas', 'Empanadas operadas', 18000, 23000),
  ('en3', 'Entradas', 'Arepitas montadas', 12000, 17000),
  ('en4', 'Entradas', 'Papas Resplandor', 25000, 30000),
  ('en5', 'Entradas', 'Ceviche de chicharrón', 22000, 27000),
  ('pf1', 'Platos Fuertes', 'Salmón gratinado', 70000, 70000),
  ('pf2', 'Platos Fuertes', 'Punta de anca (250g)', 58000, 63000),
  ('pf3', 'Platos Fuertes', 'Churrasco (250g)', 54000, 59000),
  ('pf4', 'Platos Fuertes', 'Filete de pechuga', 39000, 44000),
  ('pf5', 'Platos Fuertes', 'Solomo salteado', 48000, 53000),
  ('pf6', 'Platos Fuertes', 'Bandeja paisa Resplandor', 49000, 54000),
  ('pf7', 'Platos Fuertes', 'Hamburguesa Resplandor', 30000, 35000),
  ('pf8', 'Platos Fuertes', 'Ensalada con proteína', 30000, 35000),
  ('pf9', 'Platos Fuertes', 'Menú infantil', 28000, 33000),
  ('pf10', 'Platos Fuertes', 'Picada Resplandor', 110000, 115000),
  ('bowl_criollo', 'Bowls', 'Bowl criollo', 15000, 17000),
  ('bowl_mixto', 'Bowls', 'Bowl mixto', 15000, 17000),
  ('bowl_resplandor', 'Bowls', 'Bowl Resplandor', 15000, 17000),
  ('bowl_arma', 'Bowls', 'Arma tu bowl', 15000, 17000),
  ('ej2', 'Ejecutivos', 'Seco', 23000, 20000);

do $$
declare
  v_mal text;
  v_abiertas int;
begin
  select count(*) into v_abiertas from public.ordenes where estado = 'abierta';
  if v_abiertas > 0 then
    raise exception 'Hay % cuenta(s) abierta(s) y les cambiaría el precio. Córrelo con el local cerrado. No se aplicó nada.', v_abiertas;
  end if;

  select string_agg(coalesce(s.nombre, p.nombre) || ' (' || coalesce(p.precio::text, 'no está') || ')', ', ') into v_mal
    from suben s
    full join (select * from public.productos where activo and (categoria in ('Entradas', 'Platos Fuertes', 'Bowls') or id = 'ej2')) p on p.id = s.id
   where s.id is null or p.id is null or p.nombre <> s.nombre or p.categoria <> s.categoria or p.precio not in (s.antes, s.ahora);
  if v_mal is not null then
    raise exception 'La carta no es la que se miró el 2026-12-22: %. No se aplicó nada.', v_mal;
  end if;
end $$;

update public.productos p
   set precio = s.ahora
  from suben s
 where p.id = s.id
   and p.precio <> s.ahora;

do $$
begin
  if exists (select 1 from suben s join public.productos p on p.id = s.id where p.precio <> s.ahora) then
    raise exception 'Algún precio no quedó como debía. Se deshizo todo.';
  end if;
end $$;

commit;

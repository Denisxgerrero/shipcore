-- ============================================================
-- ShipCore2 - Datos de PRUEBA (ficticios) para ambiente DEMO
-- Ejecutar DESPUES de shipcore2_schema.sql, en un proyecto de
-- Supabase SEPARADO del de producción del cliente.
-- Ningún dato real de clientes está incluido en este archivo.
-- ============================================================

-- ============================================================
-- Usuario de acceso (login) de prueba, creado automaticamente
-- Correo: admin@demo.com   /   Contrasena: Demo1234
-- ============================================================
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@demo.com',
  crypt('Demo1234', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"rol":"admin"}',
  now(),
  now(),
  '',
  ''
);

INSERT INTO auth.identities (
  id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
)
SELECT gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email', now(), now(), now()
FROM auth.users u WHERE u.email = 'admin@demo.com';

-- ---------- categorias ----------
INSERT INTO categorias (id, nombre, activo, comision_pct, comision_min) VALUES
  (gen_random_uuid(), 'Electrónica', true, 10.00, 50.00),
  (gen_random_uuid(), 'Ropa y calzado', true, 8.00, 30.00),
  (gen_random_uuid(), 'Repuestos de auto', true, 12.00, 45.00),
  (gen_random_uuid(), 'Cosméticos', true, 5.00, 20.00),
  (gen_random_uuid(), 'Juguetería', false, 6.00, 25.00);

-- ---------- clientes ----------
INSERT INTO clientes (id, nombre, apellido, email, telefono, direccion, codigo_cliente, created_at) VALUES
  (gen_random_uuid(), 'Carlos', 'Martínez', 'carlos.martinez@demo.com', '+504 9988-1122', 'Col. Palmira, Tegucigalpa', 'DEMO-001', now()),
  (gen_random_uuid(), 'Ana', 'Reyes', 'ana.reyes@demo.com', '+504 9977-3344', 'Barrio Los Andes, San Pedro Sula', 'DEMO-002', now()),
  (gen_random_uuid(), 'Luis', 'Fernández', 'luis.fernandez@demo.com', '+504 9966-5566', 'Col. Miramontes, Roatán', 'DEMO-003', now()),
  (gen_random_uuid(), 'María', 'Gómez', 'maria.gomez@demo.com', '+504 9955-7788', 'Res. El Trapiche, Tegucigalpa', 'DEMO-004', now()),
  (gen_random_uuid(), 'Jorge', 'Cáceres', 'jorge.caceres@demo.com', '+504 9944-9900', 'Col. Kennedy, Tegucigalpa', 'DEMO-005', now());

-- ---------- configuracion ----------
INSERT INTO configuracion (id, descripcion, valor) VALUES
  ('tarifa_base_libra', 'Tarifa base por libra (USD)', 4.50),
  ('comision_default', 'Comisión por defecto (%)', 8.00);

-- ---------- repartidores ----------
INSERT INTO repartidores (id, nombre, email, telefono, activo, created_at) VALUES
  (gen_random_uuid(), 'Pedro Sánchez', 'pedro.sanchez@demo.com', '+504 9911-2233', true, now()),
  (gen_random_uuid(), 'Rosa Villeda', 'rosa.villeda@demo.com', '+504 9922-4455', true, now());

-- ---------- usuarios ----------
INSERT INTO usuarios (id, nombre, email, rol, created_at) VALUES
  (gen_random_uuid(), 'Admin Demo', 'admin@demo.com', 'administrador', now()),
  (gen_random_uuid(), 'Operador Demo', 'operador@demo.com', 'operador', now());

-- ---------- pedidos (usa subconsultas para tomar clientes ya insertados) ----------
INSERT INTO pedidos (id, cliente_id, tracking, tienda, categoria, peso, valor_producto, precio_cotizado, comision, costo_envio, total, metodo_pago, pagado, estado, destino, tipo_envio, created_at)
SELECT gen_random_uuid(), c.id, 'DEMO-TRK-'||row_number() over(), 'Amazon', 'Electrónica', 3.5, 120.00, 135.00, 10.80, 15.75, 150.75, 'tarjeta', true, 'entregado', 'Tegucigalpa', 'aéreo', now()
FROM clientes c WHERE c.codigo_cliente = 'DEMO-001'
UNION ALL
SELECT gen_random_uuid(), c.id, 'DEMO-TRK-'||row_number() over(), 'eBay', 'Ropa y calzado', 1.2, 45.00, 50.00, 4.00, 5.40, 55.40, 'efectivo', true, 'en tránsito', 'San Pedro Sula', 'aéreo', now()
FROM clientes c WHERE c.codigo_cliente = 'DEMO-002'
UNION ALL
SELECT gen_random_uuid(), c.id, 'DEMO-TRK-'||row_number() over(), 'AutoZone', 'Repuestos de auto', 8.0, 200.00, 220.00, 26.40, 36.00, 256.00, 'transferencia', false, 'en bodega Miami', 'Roatán', 'marítimo', now()
FROM clientes c WHERE c.codigo_cliente = 'DEMO-003';

-- ---------- listas_entrega ----------
INSERT INTO listas_entrega (id, nombre, fecha, repartidor_id, repartidor_email, repartidor_nombre, estado, created_at)
SELECT gen_random_uuid(), 'Ruta Tegucigalpa AM', current_date, r.id, r.email, r.nombre, 'en curso', now()
FROM repartidores r WHERE r.email = 'pedro.sanchez@demo.com';

-- ---------- historial_estados (ejemplo con un par de pedidos) ----------
INSERT INTO historial_estados (id, pedido_id, estado_anterior, estado_nuevo, notas, fecha)
SELECT gen_random_uuid(), p.id, 'en bodega Miami', 'en tránsito', 'Salió en vuelo de las 10am', now()
FROM pedidos p LIMIT 1;

-- ============================================================
-- Fin de datos demo
-- ============================================================

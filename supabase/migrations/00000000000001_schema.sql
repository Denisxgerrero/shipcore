-- ============================================================
-- ShipCore2 - Script de creación de base de datos
-- Sistema de logística Prime Value & Logistics (Miami -> Honduras/Venezuela)
-- Generado a partir del schema real de Supabase (PostgreSQL)
-- ============================================================

-- Extensión necesaria para generar UUIDs automáticamente
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. TABLAS SIN DEPENDENCIAS (se crean primero)
-- ============================================================

CREATE TABLE categorias (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    activo boolean,
    comision_pct numeric,
    comision_min numeric,
    PRIMARY KEY (id)
);

CREATE TABLE clientes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    apellido text,
    email text,
    telefono text,
    direccion text,
    notas_internas text,
    foto_url text,
    latitud numeric,
    longitud numeric,
    codigo_cliente text,
    created_at timestamp without time zone DEFAULT now(),
    quickbooks_customer_id text,
    quickbooks_company_name text,
    quickbooks_display_name text,
    quickbooks_bill_addr text,
    quickbooks_ship_addr text,
    quickbooks_open_balance numeric,
    quickbooks_sync_at timestamp with time zone,
    PRIMARY KEY (id)
);

CREATE TABLE configuracion (
    id text NOT NULL,
    descripcion text,
    valor numeric NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE repartidores (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    auth_user_id uuid,
    nombre text NOT NULL,
    email text NOT NULL,
    telefono text,
    activo boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id)
);

CREATE TABLE usuarios (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nombre text,
    email text NOT NULL,
    rol text,
    created_at timestamp without time zone DEFAULT now(),
    PRIMARY KEY (id)
);

CREATE TABLE quickbooks_conexiones (
    id text NOT NULL,
    realm_id text NOT NULL,
    access_token text NOT NULL,
    access_token_expires_at timestamp with time zone NOT NULL,
    refresh_token text NOT NULL,
    refresh_token_expires_at timestamp with time zone,
    environment text NOT NULL,
    sync_from_date date,
    sync_from_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id)
);

CREATE TABLE quickbooks_paquetes_ignorados (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    quickbooks_invoice_id text NOT NULL,
    quickbooks_line_id text NOT NULL,
    tracking text,
    motivo text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id)
);

-- ============================================================
-- 2. TABLAS QUE DEPENDEN DE clientes
-- ============================================================

CREATE TABLE pedidos (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    cliente_id uuid,
    tracking text NOT NULL,
    tracking_courier text,
    tienda text,
    link_producto text,
    foto_producto text,
    categoria text,
    peso numeric,
    valor_producto numeric,
    precio_cotizado numeric,
    comision numeric,
    costo_envio numeric,
    total numeric,
    metodo_pago text,
    pagado boolean,
    fecha_pago date,
    estado text,
    destino text,
    tipo_envio text,
    viaje_nombre text,
    viaje_fecha date,
    viaje_notas text,
    recibido_por text,
    fecha_recepcion_bodega timestamp without time zone,
    fecha_estimada_entrega date,
    fecha_envio date,
    fecha_entrega date,
    qr_generado_at timestamp with time zone,
    notas text,
    created_at timestamp without time zone DEFAULT now(),
    quickbooks_customer_id text,
    quickbooks_invoice_id text,
    quickbooks_invoice_number text,
    quickbooks_invoice_date date,
    quickbooks_due_date date,
    quickbooks_invoice_total numeric,
    quickbooks_line_id text,
    quickbooks_line_item_name text,
    quickbooks_line_amount numeric,
    quickbooks_invoice_lines jsonb,
    quickbooks_attachments jsonb,
    quickbooks_balance numeric,
    quickbooks_status text,
    quickbooks_sync_at timestamp with time zone,
    PRIMARY KEY (id),
    FOREIGN KEY (cliente_id) REFERENCES clientes (id)
);

-- ============================================================
-- 3. TABLAS QUE DEPENDEN DE repartidores
-- ============================================================

CREATE TABLE listas_entrega (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nombre text NOT NULL,
    fecha date NOT NULL,
    repartidor_id uuid,
    repartidor_email text,
    repartidor_nombre text,
    estado text NOT NULL,
    notas text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (repartidor_id) REFERENCES repartidores (id)
);

-- ============================================================
-- 4. TABLAS QUE DEPENDEN DE pedidos Y/O listas_entrega
-- ============================================================

CREATE TABLE historial_estados (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    pedido_id uuid,
    estado_anterior text,
    estado_nuevo text,
    notas text,
    fecha timestamp without time zone DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
);

CREATE TABLE lista_entrega_pedidos (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    lista_id uuid NOT NULL,
    pedido_id uuid NOT NULL,
    orden integer NOT NULL,
    estado text,
    estado_entrega text NOT NULL,
    motivo_no_entregado text,
    notas text,
    entregado_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (lista_id) REFERENCES listas_entrega (id),
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
);

CREATE TABLE comprobantes_entrega (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    pedido_id uuid NOT NULL,
    lista_id uuid,
    recibido_por text NOT NULL,
    telefono_recibe text,
    firma text,
    foto_nombre text,
    notas text,
    repartidor_email text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id),
    FOREIGN KEY (lista_id) REFERENCES listas_entrega (id)
);

-- ============================================================
-- 5. TABLA gastos (created_by referencia usuarios, sin FK
--    formal en producción pero se agrega por integridad)
-- ============================================================

CREATE TABLE gastos (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    mes text NOT NULL,
    monto numeric NOT NULL,
    descripcion text,
    created_by uuid,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY (id)
);

-- ============================================================
-- Fin del script
-- ============================================================

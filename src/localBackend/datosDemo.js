// Datos de demostracion del backend local.
// Equivalen a supabase/migrations/00000000000002_datos_demo.sql, pero en JavaScript
// para poder sembrarlos en localStorage sin base de datos.
// Ningun dato real de clientes esta incluido aqui.

const ID = {
  usuarioAdmin: '11111111-1111-4111-8111-111111111101',
  usuarioAsistente: '11111111-1111-4111-8111-111111111102',
  usuarioBodega: '11111111-1111-4111-8111-111111111103',
  usuarioRepartidor: '11111111-1111-4111-8111-111111111104',

  repartidor1: '22222222-2222-4222-8222-222222222201',
  repartidor2: '22222222-2222-4222-8222-222222222202',

  cliente1: '33333333-3333-4333-8333-333333333301',
  cliente2: '33333333-3333-4333-8333-333333333302',
  cliente3: '33333333-3333-4333-8333-333333333303',
  cliente4: '33333333-3333-4333-8333-333333333304',
  cliente5: '33333333-3333-4333-8333-333333333305',

  lista1: '55555555-5555-4555-8555-555555555501',
}

const dias = (cantidad) => {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + cantidad)
  return fecha.toISOString()
}

const soloFecha = (cantidad) => dias(cantidad).slice(0, 10)

// Logins de prueba del modo local. La contrasena se guarda cifrada de forma simple
// (ver auth.js): es un ambiente demo en el navegador, no un sistema de seguridad real.
export const USUARIOS_DEMO = [
  {
    id: ID.usuarioAdmin,
    email: 'admin@demo.com',
    password: 'Demo1234',
    user_metadata: { rol: 'admin', nombre: 'Admin Demo', telefono: '+504 9900-0001', ubicacion: '', activo: true },
  },
  {
    id: ID.usuarioAsistente,
    email: 'asistente@demo.com',
    password: 'Demo1234',
    user_metadata: { rol: 'asistente', nombre: 'Asistente Demo', telefono: '+504 9900-0002', ubicacion: '', activo: true },
  },
  {
    id: ID.usuarioBodega,
    email: 'bodega@demo.com',
    password: 'Demo1234',
    user_metadata: { rol: 'bodega', nombre: 'Bodega Demo', telefono: '+504 9900-0003', ubicacion: 'Honduras', activo: true },
  },
  {
    id: ID.usuarioRepartidor,
    email: 'repartidor@demo.com',
    password: 'Demo1234',
    user_metadata: { rol: 'repartidor', nombre: 'Pedro Sanchez', telefono: '+504 9911-2233', ubicacion: '', activo: true },
  },
]

const pedido = (id, clienteId, tracking, extra) => ({
  id,
  cliente_id: clienteId,
  tracking,
  tracking_courier: null,
  tienda: 'Amazon',
  link_producto: null,
  foto_producto: null,
  categoria: 'Electronica',
  peso: 3.5,
  valor_producto: 120,
  precio_cotizado: 135,
  comision: 10.8,
  costo_envio: 15.75,
  total: 150.75,
  metodo_pago: 'tarjeta',
  pagado: true,
  fecha_pago: soloFecha(-5),
  estado: 'Comprado',
  destino: 'Roatan',
  tipo_envio: 'aereo',
  viaje_nombre: null,
  viaje_fecha: null,
  viaje_notas: null,
  recibido_por: null,
  fecha_recepcion_bodega: null,
  fecha_estimada_entrega: soloFecha(4),
  fecha_envio: null,
  fecha_entrega: null,
  qr_generado_at: null,
  notas: null,
  created_at: dias(-6),
  updated_at: dias(-6),
  quickbooks_customer_id: null,
  quickbooks_invoice_id: null,
  quickbooks_invoice_number: null,
  quickbooks_invoice_date: null,
  quickbooks_due_date: null,
  quickbooks_invoice_total: null,
  quickbooks_line_id: null,
  quickbooks_line_item_name: null,
  quickbooks_line_amount: null,
  quickbooks_invoice_lines: null,
  quickbooks_attachments: null,
  quickbooks_balance: null,
  quickbooks_status: null,
  quickbooks_sync_at: null,
  ...extra,
})

export const construirDatosDemo = () => {
  const pedidos = [
    pedido('44444444-4444-4444-8444-444444444401', ID.cliente1, 'DEMO-TRK-001', {
      estado: 'Entregado',
      destino: 'Tegucigalpa',
      categoria: 'Electronica',
      tienda: 'Amazon',
      fecha_recepcion_bodega: dias(-12),
      fecha_envio: soloFecha(-9),
      fecha_entrega: soloFecha(-3),
      recibido_por: 'Carlos Martinez',
      created_at: dias(-15),
      updated_at: dias(-3),
    }),
    pedido('44444444-4444-4444-8444-444444444402', ID.cliente2, 'DEMO-TRK-002', {
      estado: 'En camino',
      destino: 'San Pedro Sula',
      categoria: 'Ropa y calzado',
      tienda: 'eBay',
      peso: 1.2,
      valor_producto: 45,
      precio_cotizado: 50,
      comision: 4,
      costo_envio: 5.4,
      total: 55.4,
      metodo_pago: 'efectivo',
      viaje_nombre: 'Vuelo MIA-SAP 214',
      viaje_fecha: soloFecha(-1),
      fecha_recepcion_bodega: dias(-4),
      fecha_envio: soloFecha(-1),
      created_at: dias(-8),
      updated_at: dias(-1),
    }),
    pedido('44444444-4444-4444-8444-444444444403', ID.cliente3, 'DEMO-TRK-003', {
      estado: 'Recibido Miami',
      destino: 'Roatan',
      categoria: 'Repuestos de auto',
      tienda: 'AutoZone',
      tipo_envio: 'maritimo',
      peso: 8,
      valor_producto: 200,
      precio_cotizado: 220,
      comision: 26.4,
      costo_envio: 36,
      total: 256,
      metodo_pago: 'transferencia',
      pagado: false,
      fecha_pago: null,
      fecha_recepcion_bodega: dias(-2),
      created_at: dias(-5),
      updated_at: dias(-2),
    }),
    pedido('44444444-4444-4444-8444-444444444404', ID.cliente4, 'DEMO-TRK-004', {
      estado: 'Empacado',
      destino: 'Tegucigalpa',
      categoria: 'Cosmeticos',
      tienda: 'Ulta',
      peso: 0.8,
      valor_producto: 60,
      precio_cotizado: 70,
      comision: 3.5,
      costo_envio: 3.6,
      total: 73.6,
      fecha_recepcion_bodega: dias(-3),
      created_at: dias(-7),
      updated_at: dias(-3),
    }),
    pedido('44444444-4444-4444-8444-444444444405', ID.cliente5, 'DEMO-TRK-005', {
      estado: 'Comprado',
      destino: 'Roatan',
      categoria: 'Jugueteria',
      tienda: 'Walmart',
      peso: 2.4,
      valor_producto: 90,
      precio_cotizado: 100,
      comision: 6,
      costo_envio: 10.8,
      total: 110.8,
      pagado: false,
      fecha_pago: null,
      created_at: dias(-2),
      updated_at: dias(-2),
    }),
    pedido('44444444-4444-4444-8444-444444444406', ID.cliente1, 'DEMO-TRK-006', {
      estado: 'Recibido en Roatan',
      destino: 'Roatan',
      categoria: 'Electronica',
      tienda: 'BestBuy',
      viaje_nombre: 'Vuelo MIA-RTB 108',
      viaje_fecha: soloFecha(-2),
      fecha_recepcion_bodega: dias(-6),
      fecha_envio: soloFecha(-2),
      created_at: dias(-10),
      updated_at: dias(-1),
    }),
    pedido('44444444-4444-4444-8444-444444444407', ID.cliente2, 'DEMO-TRK-007', {
      estado: 'Atrasado',
      destino: 'San Pedro Sula',
      categoria: 'Ropa y calzado',
      tienda: 'Shein',
      fecha_estimada_entrega: soloFecha(-4),
      fecha_recepcion_bodega: dias(-14),
      created_at: dias(-20),
      updated_at: dias(-4),
    }),
    pedido('44444444-4444-4444-8444-444444444408', ID.cliente3, 'DEMO-TRK-008', {
      estado: 'Recibido en Roatan',
      destino: 'Roatan',
      categoria: 'Electronica',
      tienda: 'Amazon',
      fecha_recepcion_bodega: dias(-5),
      created_at: dias(-9),
      updated_at: dias(-1),
    }),
  ]

  return {
    categorias: [
      { id: '66666666-6666-4666-8666-666666666601', nombre: 'Electronica', activo: true, comision_pct: 10, comision_min: 50 },
      { id: '66666666-6666-4666-8666-666666666602', nombre: 'Ropa y calzado', activo: true, comision_pct: 8, comision_min: 30 },
      { id: '66666666-6666-4666-8666-666666666603', nombre: 'Repuestos de auto', activo: true, comision_pct: 12, comision_min: 45 },
      { id: '66666666-6666-4666-8666-666666666604', nombre: 'Cosmeticos', activo: true, comision_pct: 5, comision_min: 20 },
      { id: '66666666-6666-4666-8666-666666666605', nombre: 'Jugueteria', activo: true, comision_pct: 6, comision_min: 25 },
    ],

    clientes: [
      {
        id: ID.cliente1, nombre: 'Carlos', apellido: 'Martinez', email: 'carlos.martinez@demo.com',
        telefono: '+504 9988-1122', direccion: 'Col. Palmira, Tegucigalpa', notas_internas: null, foto_url: null,
        latitud: 14.0961, longitud: -87.1976, codigo_cliente: 'DEMO-001', created_at: dias(-40),
        quickbooks_customer_id: null, quickbooks_company_name: null, quickbooks_display_name: null,
        quickbooks_bill_addr: null, quickbooks_ship_addr: null, quickbooks_open_balance: null, quickbooks_sync_at: null,
      },
      {
        id: ID.cliente2, nombre: 'Ana', apellido: 'Reyes', email: 'ana.reyes@demo.com',
        telefono: '+504 9977-3344', direccion: 'Barrio Los Andes, San Pedro Sula', notas_internas: null, foto_url: null,
        latitud: 15.5042, longitud: -88.0250, codigo_cliente: 'DEMO-002', created_at: dias(-38),
        quickbooks_customer_id: null, quickbooks_company_name: null, quickbooks_display_name: null,
        quickbooks_bill_addr: null, quickbooks_ship_addr: null, quickbooks_open_balance: null, quickbooks_sync_at: null,
      },
      {
        id: ID.cliente3, nombre: 'Luis', apellido: 'Fernandez', email: 'luis.fernandez@demo.com',
        telefono: '+504 9966-5566', direccion: 'Col. Miramontes, Roatan', notas_internas: null, foto_url: null,
        latitud: 16.3260, longitud: -86.5350, codigo_cliente: 'DEMO-003', created_at: dias(-30),
        quickbooks_customer_id: null, quickbooks_company_name: null, quickbooks_display_name: null,
        quickbooks_bill_addr: null, quickbooks_ship_addr: null, quickbooks_open_balance: null, quickbooks_sync_at: null,
      },
      {
        id: ID.cliente4, nombre: 'Maria', apellido: 'Gomez', email: 'maria.gomez@demo.com',
        telefono: '+504 9955-7788', direccion: 'Res. El Trapiche, Tegucigalpa', notas_internas: null, foto_url: null,
        latitud: 14.1180, longitud: -87.2210, codigo_cliente: 'DEMO-004', created_at: dias(-25),
        quickbooks_customer_id: null, quickbooks_company_name: null, quickbooks_display_name: null,
        quickbooks_bill_addr: null, quickbooks_ship_addr: null, quickbooks_open_balance: null, quickbooks_sync_at: null,
      },
      {
        id: ID.cliente5, nombre: 'Jorge', apellido: 'Caceres', email: 'jorge.caceres@demo.com',
        telefono: '+504 9944-9900', direccion: 'Col. Kennedy, Tegucigalpa', notas_internas: null, foto_url: null,
        latitud: null, longitud: null, codigo_cliente: 'DEMO-005', created_at: dias(-18),
        quickbooks_customer_id: null, quickbooks_company_name: null, quickbooks_display_name: null,
        quickbooks_bill_addr: null, quickbooks_ship_addr: null, quickbooks_open_balance: null, quickbooks_sync_at: null,
      },
    ],

    configuracion: [
      { id: 'tarifa_base_libra', descripcion: 'Tarifa base por libra (USD)', valor: 4.5 },
      { id: 'comision_default', descripcion: 'Comision por defecto (%)', valor: 8 },
      { id: 'precio_aereo', descripcion: 'Precio por libra aereo (USD)', valor: 4.5 },
      { id: 'precio_barco', descripcion: 'Precio por libra maritimo (USD)', valor: 2.25 },
    ],

    repartidores: [
      {
        id: ID.repartidor1, auth_user_id: ID.usuarioRepartidor, nombre: 'Pedro Sanchez',
        email: 'repartidor@demo.com', telefono: '+504 9911-2233', activo: true, created_at: dias(-35),
      },
      {
        id: ID.repartidor2, auth_user_id: null, nombre: 'Rosa Villeda',
        email: 'rosa.villeda@demo.com', telefono: '+504 9922-4455', activo: true, created_at: dias(-33),
      },
    ],

    usuarios: [
      { id: ID.usuarioAdmin, nombre: 'Admin Demo', email: 'admin@demo.com', rol: 'administrador', created_at: dias(-45) },
      { id: ID.usuarioAsistente, nombre: 'Asistente Demo', email: 'asistente@demo.com', rol: 'asistente', created_at: dias(-45) },
    ],

    quickbooks_conexiones: [],
    quickbooks_paquetes_ignorados: [],

    pedidos,

    listas_entrega: [
      {
        id: ID.lista1,
        nombre: 'Ruta Roatan AM',
        fecha: soloFecha(0),
        repartidor_id: ID.repartidor1,
        repartidor_email: 'repartidor@demo.com',
        repartidor_nombre: 'Pedro Sanchez',
        estado: 'en curso',
        notas: 'Entregas de la manana',
        created_at: dias(0),
      },
    ],

    lista_entrega_pedidos: [
      {
        id: '77777777-7777-4777-8777-777777777701',
        lista_id: ID.lista1,
        pedido_id: '44444444-4444-4444-8444-444444444406',
        orden: 1,
        estado: 'pendiente',
        estado_entrega: 'pendiente',
        motivo_no_entregado: null,
        notas: null,
        entregado_at: null,
        created_at: dias(0),
      },
      {
        id: '77777777-7777-4777-8777-777777777702',
        lista_id: ID.lista1,
        pedido_id: '44444444-4444-4444-8444-444444444408',
        orden: 2,
        estado: 'pendiente',
        estado_entrega: 'pendiente',
        motivo_no_entregado: null,
        notas: null,
        entregado_at: null,
        created_at: dias(0),
      },
    ],

    historial_estados: [
      {
        id: '88888888-8888-4888-8888-888888888801',
        pedido_id: '44444444-4444-4444-8444-444444444402',
        estado_anterior: 'Empacado',
        estado_nuevo: 'En camino',
        notas: 'Salio en vuelo de las 10am',
        fecha: dias(-1),
        created_at: dias(-1),
      },
      {
        id: '88888888-8888-4888-8888-888888888802',
        pedido_id: '44444444-4444-4444-8444-444444444401',
        estado_anterior: 'En camino',
        estado_nuevo: 'Entregado',
        notas: 'Entregado en domicilio',
        fecha: dias(-3),
        created_at: dias(-3),
      },
    ],

    comprobantes_entrega: [],

    gastos: [
      {
        id: '99999999-9999-4999-8999-999999999901',
        mes: new Date().toISOString().slice(0, 7),
        monto: 350,
        descripcion: 'Combustible de reparto',
        created_by: ID.usuarioAdmin,
        created_at: dias(-10),
      },
    ],
  }
}

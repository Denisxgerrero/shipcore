// Esquema del backend local. Refleja supabase/migrations/00000000000001_schema.sql
// pero guardado en localStorage en vez de PostgreSQL.

export const TABLAS = [
  'categorias',
  'clientes',
  'configuracion',
  'repartidores',
  'usuarios',
  'quickbooks_conexiones',
  'quickbooks_paquetes_ignorados',
  'pedidos',
  'listas_entrega',
  'historial_estados',
  'lista_entrega_pedidos',
  'comprobantes_entrega',
  'gastos',
]

// Tablas cuyo id es texto puesto por la aplicacion (no se genera uuid solo).
export const TABLAS_ID_MANUAL = new Set(['configuracion', 'quickbooks_conexiones'])

// Tablas que llevan created_at con valor por defecto now().
export const TABLAS_CON_CREATED_AT = new Set([
  'clientes',
  'repartidores',
  'usuarios',
  'quickbooks_conexiones',
  'quickbooks_paquetes_ignorados',
  'pedidos',
  'listas_entrega',
  'lista_entrega_pedidos',
  'comprobantes_entrega',
  'gastos',
  'historial_estados',
])

// Relaciones que se pueden pedir dentro de un select, igual que los embeds de PostgREST.
//   tipo 'uno'    -> devuelve un objeto (o null)
//   tipo 'muchos' -> devuelve un arreglo
export const RELACIONES = {
  pedidos: {
    clientes: { tipo: 'uno', tabla: 'clientes', columnaLocal: 'cliente_id', columnaForanea: 'id' },
    historial_estados: { tipo: 'muchos', tabla: 'historial_estados', columnaLocal: 'id', columnaForanea: 'pedido_id' },
    lista_entrega_pedidos: { tipo: 'muchos', tabla: 'lista_entrega_pedidos', columnaLocal: 'id', columnaForanea: 'pedido_id' },
    comprobantes_entrega: { tipo: 'muchos', tabla: 'comprobantes_entrega', columnaLocal: 'id', columnaForanea: 'pedido_id' },
  },
  clientes: {
    pedidos: { tipo: 'muchos', tabla: 'pedidos', columnaLocal: 'id', columnaForanea: 'cliente_id' },
  },
  listas_entrega: {
    repartidores: { tipo: 'uno', tabla: 'repartidores', columnaLocal: 'repartidor_id', columnaForanea: 'id' },
    lista_entrega_pedidos: { tipo: 'muchos', tabla: 'lista_entrega_pedidos', columnaLocal: 'id', columnaForanea: 'lista_id' },
    comprobantes_entrega: { tipo: 'muchos', tabla: 'comprobantes_entrega', columnaLocal: 'id', columnaForanea: 'lista_id' },
  },
  repartidores: {
    listas_entrega: { tipo: 'muchos', tabla: 'listas_entrega', columnaLocal: 'id', columnaForanea: 'repartidor_id' },
  },
  lista_entrega_pedidos: {
    pedidos: { tipo: 'uno', tabla: 'pedidos', columnaLocal: 'pedido_id', columnaForanea: 'id' },
    listas_entrega: { tipo: 'uno', tabla: 'listas_entrega', columnaLocal: 'lista_id', columnaForanea: 'id' },
  },
  historial_estados: {
    pedidos: { tipo: 'uno', tabla: 'pedidos', columnaLocal: 'pedido_id', columnaForanea: 'id' },
  },
  comprobantes_entrega: {
    pedidos: { tipo: 'uno', tabla: 'pedidos', columnaLocal: 'pedido_id', columnaForanea: 'id' },
    listas_entrega: { tipo: 'uno', tabla: 'listas_entrega', columnaLocal: 'lista_id', columnaForanea: 'id' },
  },
}

export const obtenerRelacion = (tabla, nombre) => RELACIONES[tabla]?.[nombre] || null

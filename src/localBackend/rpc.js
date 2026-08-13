// Funciones RPC locales. Equivalen a las funciones SQL de supabase/security_hardening_v2_public_tracking.sql

import { filasDe } from './almacen'

const cargaPublica = (pedido) => {
  const cliente = filasDe('clientes').find((item) => item.id === pedido.cliente_id) || null
  const tieneViaje = Boolean(pedido.viaje_fecha || pedido.viaje_nombre)

  return {
    id: pedido.id,
    tracking: pedido.tracking,
    estado: pedido.estado,
    destino: pedido.destino,
    categoria: pedido.categoria,
    notas: pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Contenido en proceso',
    tipo_envio: tieneViaje ? pedido.tipo_envio : null,
    viaje_fecha: pedido.viaje_fecha || null,
    viaje_nombre: pedido.viaje_nombre || null,
    quickbooks_invoice_number: pedido.quickbooks_invoice_number || null,
    quickbooks_line_item_name: pedido.quickbooks_line_item_name || null,
    clientes: cliente ? { nombre: cliente.nombre, apellido: cliente.apellido } : { nombre: null, apellido: null },
  }
}

// El seguimiento publico solo acepta el codigo exacto de ShipCore, igual que en la funcion SQL.
const trackPackagePublic = ({ p_code: codigo }) => {
  const limpio = String(codigo || '').trim().toUpperCase()
  if (!limpio) return { error: 'codigo_requerido' }

  const base = filasDe('pedidos').find((pedido) => String(pedido.tracking || '').toUpperCase() === limpio)
  if (!base) return { error: 'no_encontrado' }

  const relacionados = filasDe('pedidos').filter(
    (pedido) =>
      pedido.id === base.id ||
      (base.quickbooks_invoice_id &&
        pedido.quickbooks_invoice_id === base.quickbooks_invoice_id &&
        pedido.cliente_id === base.cliente_id),
  )

  const paquetes = relacionados
    .map(cargaPublica)
    .sort((a, b) => String(a.tracking || '').localeCompare(String(b.tracking || '')))

  return { base: cargaPublica(base), paquetes }
}

const FUNCIONES = {
  track_package_public: trackPackagePublic,
}

export const ejecutarRpc = async (nombre, parametros = {}) => {
  const funcion = FUNCIONES[nombre]

  if (!funcion) {
    return {
      data: null,
      error: { message: `La funcion ${nombre} no existe en el backend local`, code: '42883' },
      status: 404,
      statusText: 'Not Found',
    }
  }

  try {
    return { data: funcion(parametros), error: null, status: 200, statusText: 'OK' }
  } catch (error) {
    return {
      data: null,
      error: { message: error?.message || 'Error ejecutando la funcion local' },
      status: 500,
      statusText: 'Internal Server Error',
    }
  }
}

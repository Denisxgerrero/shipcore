// Reglas de negocio compartidas por todos los modulos.
//
// Antes cada archivo (App.js, VistaBodega.js, ViajesModulo.js) tenia su propia
// copia de estas funciones, escritas distinto entre si. Eso hacia que la misma
// pregunta ("¿este pedido esta entregado?") se respondiera diferente segun la
// pantalla, y de ahi salian numeros que no cuadraban entre modulos.
//
// Todo lo que este aca debe ser la UNICA version de esa regla.

/**
 * Texto en minusculas, sin acentos y sin espacios sobrantes, para comparar sin
 * importar como se escribio.
 *
 * OJO: la version que estaba en App.js NO hacia .trim() y las de VistaBodega y
 * ViajesModulo si. Por eso un estado guardado como "En camino " coincidia en una
 * pantalla y en otra no. Se unifica con .trim(), que es lo que hacian 2 de 3.
 */
export const textoNormalizado = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/** Nombre a mostrar del cliente, priorizando el nombre de QuickBooks. */
export const nombreCompletoCliente = (cliente) => {
  const display = String(cliente?.quickbooks_display_name || cliente?.quickbooks_company_name || '').trim()
  const nombre = String(cliente?.nombre || '').trim()
  const apellido = String(cliente?.apellido || '').trim()
  if (display && (!nombre || !display.toLowerCase().includes(nombre.toLowerCase()) || display.split(/\s+/).length > nombre.split(/\s+/).length)) return display
  if (!apellido || nombre.toLowerCase().includes(apellido.toLowerCase())) return nombre || 'Cliente sin nombre'
  return `${nombre} ${apellido}`.trim()
}

/** Lee una linea con formato "Etiqueta: valor" dentro de las notas del viaje. */
export const lineaOperacionPedido = (pedido, etiqueta) => {
  const texto = String(pedido?.viaje_notas || '')
  const regex = new RegExp(`${etiqueta}\\s*:\\s*([^\\n]+)`, 'i')
  return texto.match(regex)?.[1]?.trim() || ''
}

/** Direccion de destino, buscando en orden: nota del viaje, destino, QuickBooks, cliente. */
export const direccionDestinoPedido = (pedido, cliente) =>
  lineaOperacionPedido(pedido, 'Direccion destino') ||
  pedido?.destino ||
  cliente?.quickbooks_ship_addr ||
  cliente?.quickbooks_bill_addr ||
  cliente?.direccion ||
  ''

export const destinoVisiblePedido = (pedido) => direccionDestinoPedido(pedido, pedido?.clientes)

/** Estado de cobro segun QuickBooks: Pagado / Pendiente / Facturado / Sin factura. */
export const estadoQuickBooksPedido = (pedido) => {
  const tieneFactura = pedido?.quickbooks_invoice_id || pedido?.quickbooks_invoice_number
  const balance = Number(pedido?.quickbooks_balance ?? 0)
  const estadoQb = String(pedido?.quickbooks_status || '').toLowerCase()
  if (tieneFactura && (estadoQb.includes('paid') || estadoQb.includes('pagad') || estadoQb.includes('closed') || estadoQb.includes('cerrad'))) return 'Pagado'
  if (tieneFactura && balance <= 0 && Number(pedido?.quickbooks_invoice_total || pedido?.total || 0) > 0) return 'Pagado'
  if (tieneFactura && balance > 0) return 'Pendiente'
  if (pedido?.quickbooks_status) return pedido.quickbooks_status
  if (tieneFactura) return pedido?.pagado ? 'Pagado' : 'Facturado'
  if ((pedido?.total || 0) > 0) return pedido?.pagado || pedido?.estado === 'pagado' ? 'Pagado' : 'Pendiente'
  return 'Sin factura'
}

export const facturaQuickBooksPagada = (pedido) => estadoQuickBooksPedido(pedido) === 'Pagado'

export const saldoPendientePedido = (pedido) => {
  if (facturaQuickBooksPagada(pedido)) return 0
  if (pedido?.quickbooks_invoice_id || pedido?.quickbooks_invoice_number) return Number(pedido?.quickbooks_balance ?? 0)
  return Number(pedido?.total ?? 0)
}

/** Escapa caracteres HTML para insertar texto en plantillas (etiquetas, impresion). */
export const escapeHtml = (valor) => String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[caracter]))

export const escapeAttr = (valor) => escapeHtml(valor).replace(/`/g, '&#96;')

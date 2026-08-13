import React, { useState } from 'react'
import supabase from './supabase'
import { CamaraQR } from './VistaBodega'
import {
  textoNormalizado,
  nombreCompletoCliente,
  lineaOperacionPedido,
  destinoVisiblePedido,
  escapeHtml,
} from './utilsPedidos'

const extraerTrackingDesdeQR = (valor) => {
  const texto = String(valor || '').trim()
  if (!texto) return ''
  try {
    const url = new URL(texto)
    return (url.searchParams.get('code') || url.searchParams.get('tracking') || '').trim() || texto
  } catch (_error) {
    return texto
  }
}

const estadoNormalizado = (valor) => textoNormalizado(valor)


const textoOperativoPedido = (pedido) => textoNormalizado([
  destinoVisiblePedido(pedido),
  pedido?.destino,
  pedido?.notas,
  pedido?.viaje_notas,
  pedido?.tracking,
  pedido?.quickbooks_invoice_number,
  pedido?.quickbooks_line_item_name,
  pedido?.categoria,
  nombreCompletoCliente(pedido?.clientes),
].filter(Boolean).join(' '))


const tieneViajeAsignado = (pedido) => Boolean(pedido?.viaje_fecha || pedido?.viaje_nombre)
const tipoEnvioVisible = (pedido) => tieneViajeAsignado(pedido) ? (pedido?.tipo_envio || '-') : 'Pendiente de viaje'

const agregarNotaViaje = (pedido, notaViaje) => {
  const nota = String(notaViaje || '').trim()
  const actual = String(pedido?.viaje_notas || '').trim()
  const sinNotaAnterior = actual
    .split('\n')
    .filter((linea) => !/^Viaje ShipCore:/i.test(linea.trim()))
    .join('\n')
    .trim()

  if (!nota) return sinNotaAnterior || null
  return [sinNotaAnterior, `Viaje ShipCore: ${nota}`].filter(Boolean).join('\n')
}

const limpiarNotaViaje = (pedido) => {
  const limpia = String(pedido?.viaje_notas || '')
    .split('\n')
    .filter((linea) => !/^Viaje ShipCore:/i.test(linea.trim()))
    .join('\n')
    .trim()

  return limpia || null
}

const formatearLbs = (valor) => {
  const numero = Number(valor) || 0
  return Number.isInteger(numero) ? String(numero) : numero.toFixed(1)
}

const pesoPedido = (pedido) => Number(pedido?.peso) || 0

// Meghan necesita la lista de un viaje agrupada por cliente, no paquete por paquete,
// para poder mandarla completa de una sola vez por WhatsApp.
const consolidarPorCliente = (paquetes) => {
  const porCliente = (paquetes || []).reduce((acc, p) => {
    const nombre = nombreCompletoCliente(p.clientes) || 'Sin cliente'
    if (!acc[nombre]) acc[nombre] = { nombre, lbs: 0, cantidad: 0, sinPeso: 0, pendientes: [] }
    acc[nombre].lbs += pesoPedido(p)
    acc[nombre].cantidad += 1
    if (pesoPedido(p) === 0) {
      acc[nombre].sinPeso += 1
      acc[nombre].pendientes.push(p)
    }
    return acc
  }, {})
  return Object.values(porCliente).sort((a, b) => b.lbs - a.lbs || a.nombre.localeCompare(b.nombre))
}

const paquetesSinPeso = (paquetes) => (paquetes || []).filter((p) => pesoPedido(p) === 0)

const textoConsolidado = (grupo) => {
  const filas = consolidarPorCliente(grupo.paquetes)
  const totalLbs = filas.reduce((suma, fila) => suma + fila.lbs, 0)
  const totalPaquetes = filas.reduce((suma, fila) => suma + fila.cantidad, 0)
  return [
    grupo.nombre,
    '',
    ...filas.map((fila) => `${fila.nombre} - ${formatearLbs(fila.lbs)} lbs (${fila.cantidad})`),
    '',
    `Total: ${formatearLbs(totalLbs)} lbs · ${totalPaquetes} paquetes`,
  ].join('\n')
}

// Lineas de cobro que no son mercaderia. Mismo criterio que PATRONES_SIN_PAQUETE en
// la Edge Function quickbooks-sincronizar-facturas. Importa para el manifiesto: lo que
// se declara en aduanas tiene que ser lo que fisicamente viaja en la caja, y una
// comision no es algo que un inspector pueda encontrar adentro.
const PATRONES_NO_MERCADERIA = [
  /shoo?per.{0,5}commission/i,
  /comisi[oó]n/i,
  /credit\s*card\s*fee/i,
  /cargo por env[ií][oó]/i,
  /\bups service\b/i,
  /env[ií][oó] de .{1,40} a almac[eé]n/i,
]

const esMercaderia = (pedido) => {
  const texto = `${pedido?.quickbooks_line_item_name || ''} ${pedido?.notas || ''}`
  return !PATRONES_NO_MERCADERIA.some((patron) => patron.test(texto))
}

const descripcionArticulo = (pedido) =>
  pedido?.notas || pedido?.quickbooks_line_item_name || pedido?.categoria || 'Sin descripcion'

const copiarAlPortapapeles = async (texto) => {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch (_error) {
    // Safari en iPad y las paginas servidas por HTTP no exponen el portapapeles.
    try {
      const area = document.createElement('textarea')
      area.value = texto
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const copiado = document.execCommand('copy')
      document.body.removeChild(area)
      return copiado
    } catch (_fallbackError) {
      return false
    }
  }
}

export default function ViajesModulo({ pedidos, onDatosActualizados }) {
  const hoy = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({ fecha: hoy, destino: 'HN Roatan', tipo_envio: 'Aereo (~5 dias)', notas: '' })
  // '' = crear viaje nuevo. Si trae un nombre, los paquetes se suman a ese viaje existente.
  const [viajeDestinoExistente, setViajeDestinoExistente] = useState('')
  const [seleccionados, setSeleccionados] = useState([])
  const [codigoEscaneo, setCodigoEscaneo] = useState('')
  const [mostrarCamara, setMostrarCamara] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [paquetePreview, setPaquetePreview] = useState(null)
  const [pesoPreview, setPesoPreview] = useState('')
  const [pesosEditados, setPesosEditados] = useState({})
  // key del viaje -> 'paquetes' | 'consolidado'
  const [vistaViaje, setVistaViaje] = useState({})
  const [copiado, setCopiado] = useState('')
  // "<key del viaje>|<cliente>" de la fila abierta para ver sus paquetes sin pesar
  const [filaExpandida, setFilaExpandida] = useState('')
  const [controlFiltros, setControlFiltros] = useState({
    mes: hoy.slice(0, 7),
    estado: 'Todos',
    destino: 'Todos',
    busqueda: '',
  })

  const paquetesListos = pedidos.filter((p) =>
    ['recibido miami', 'empacado'].includes(estadoNormalizado(p.estado)) &&
    !tieneViajeAsignado(p)
  )
  const destinosViaje = [
    'HN Roatan',
    'HN La Ceiba',
    'HN San Pedro',
    'HN Cortes',
    'HN Santa Barbara',
    'HN Colon',
    'HN Yoro',
    'HN Tela',
    'VE Venezuela',
    'VE Caracas',
  ]
  const paquetesSeleccionados = paquetesListos.filter((p) => seleccionados.includes(p.id))
  const paquetesEnCamino = pedidos.filter((p) => tieneViajeAsignado(p))
  const destinosControl = ['Todos', ...Array.from(new Set(pedidos.map((p) => destinoVisiblePedido(p)).filter(Boolean)))]
  const estadosControlVista = ['Todos', 'Comprado', 'Recibido Miami', 'Empacado', 'En camino', 'Recibido en Roatan', 'Enviado a La Ceiba', 'En transito a su destino final', 'Recibido en Venezuela', 'Entregado', 'Atrasado']
  const fechaControl = (pedido) => pedido.viaje_fecha || pedido.fecha_entrega || pedido.updated_at || pedido.created_at || ''
  const fechaCorta = (valor) => {
    if (!valor) return '-'
    const fecha = String(valor).slice(0, 10)
    return fecha || '-'
  }
  const progresoGrupo = (paquetesGrupo) => {
    const total = paquetesGrupo.length || 0
    const entregados = paquetesGrupo.filter((p) => estadoNormalizado(p.estado) === 'entregado').length
    const recibidos = paquetesGrupo.filter((p) => estadoNormalizado(p.estado).includes('recibido') && estadoNormalizado(p.estado) !== 'recibido miami').length
    const enCamino = paquetesGrupo.filter((p) => estadoNormalizado(p.estado) === 'en camino').length
    const pendientes = Math.max(total - entregados - recibidos - enCamino, 0)
    const porcentaje = total > 0 ? Math.round((entregados / total) * 100) : 0
    return { total, entregados, recibidos, enCamino, pendientes, porcentaje }
  }
  const mesPedido = (pedido) => fechaCorta(fechaControl(pedido)).slice(0, 7)
  const pedidosControl = pedidos
    .filter((p) => controlFiltros.estado === 'Todos' || estadoNormalizado(p.estado) === estadoNormalizado(controlFiltros.estado))
    .filter((p) => controlFiltros.destino === 'Todos' || destinoVisiblePedido(p) === controlFiltros.destino)
    .filter((p) => !controlFiltros.mes || mesPedido(p) === controlFiltros.mes || tieneViajeAsignado(p))
    .filter((p) => {
      const q = textoNormalizado(controlFiltros.busqueda)
      if (!q) return true
      return textoOperativoPedido(p).includes(q) || textoNormalizado(p.estado).includes(q) || textoNormalizado(tipoEnvioVisible(p)).includes(q)
    })
  const grupos = Object.values(paquetesEnCamino.reduce((acc, p) => {
    const key = p.viaje_nombre || `${destinoVisiblePedido(p) || 'Sin destino'}|${p.tipo_envio || 'Sin envio'}|Sin fecha`
    if (!acc[key]) {
      acc[key] = {
        key,
        nombre: p.viaje_nombre || 'Viaje sin fecha registrada',
        fecha: p.viaje_fecha || null,
        notas: lineaOperacionPedido(p, 'Viaje ShipCore') || '',
        destino: destinoVisiblePedido(p),
        tipo_envio: p.tipo_envio,
        paquetes: [],
      }
    }
    acc[key].paquetes.push(p)
    return acc
  }, {})).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))

  // Viaje ya existente al que se le van a sumar paquetes (null si se esta creando uno nuevo)
  const viajeExistenteSeleccionado = viajeDestinoExistente
    ? grupos.find((grupo) => grupo.nombre === viajeDestinoExistente) || null
    : null

  const toggle = (id) => {
    setSeleccionados((actuales) => actuales.includes(id) ? actuales.filter((item) => item !== id) : [...actuales, id])
  }

  const agregarPorTracking = (codigo = codigoEscaneo) => {
    const tracking = extraerTrackingDesdeQR(codigo).trim().toUpperCase()
    if (!tracking) return

    const pedido = paquetesListos.find((p) => String(p.tracking || '').toUpperCase() === tracking)
      || pedidos.find((p) => String(p.tracking || '').toUpperCase() === tracking)

    if (!pedido) {
      setError('No se encontro ningun paquete con ese codigo.')
      return
    }
    if (tieneViajeAsignado(pedido)) {
      setError('Ese paquete ya tiene viaje asignado. Quitalo del viaje anterior si fue un error.')
      return
    }
    if (!['recibido miami', 'empacado'].includes(estadoNormalizado(pedido.estado))) {
      setError('Ese paquete todavia no esta listo para viaje. Debe estar Recibido Miami o Empacado.')
      return
    }

    setPaquetePreview(pedido)
    setPesoPreview(pedido.peso ? String(pedido.peso) : '')
    setError('')
  }

  const guardarPesoFila = async (pedido, valor) => {
    const peso = parseFloat(valor)
    if (isNaN(peso) || peso === pedido.peso) return
    await supabase.from('pedidos').update({ peso }).eq('id', pedido.id)
    onDatosActualizados()
  }

  // Manifiesto para aduanas: sin nombres de clientes, solo la lista de lo que va
  // fisicamente en la caja. Abre su propia ventana para no pelear con el CSS de
  // impresion de las etiquetas QR, que oculta todo menos #etiqueta-print.
  const guardarManifiestoPDF = (grupo) => {
    const articulos = (grupo.paquetes || []).filter(esMercaderia)
    const omitidos = (grupo.paquetes || []).length - articulos.length
    if (articulos.length === 0) {
      setError('Este viaje no tiene articulos para declarar.')
      return
    }
    const totalLbs = articulos.reduce((suma, p) => suma + pesoPedido(p), 0)
    const filas = articulos
      .map((pedido, indice) => `
        <tr>
          <td class="num">${indice + 1}</td>
          <td>${escapeHtml(descripcionArticulo(pedido))}</td>
          <td class="lbs">${formatearLbs(pesoPedido(pedido))}</td>
        </tr>`)
      .join('')

    const ventana = window.open('', '_blank')
    if (!ventana) {
      setError('El navegador bloqueo la ventana. Permite popups para ShipCore e intenta otra vez.')
      return
    }
    setError('')
    ventana.document.write(`
      <html>
        <head>
          <title>Manifiesto - ${escapeHtml(grupo.nombre)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; }
            h1 { margin: 0 0 4px; font-size: 22px; }
            .muted { color: #64748b; font-size: 12px; margin: 0 0 20px; }
            .totales { display: flex; gap: 10px; margin: 0 0 18px; }
            .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; }
            .label { color: #64748b; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; }
            .value { font-size: 20px; font-weight: 800; margin-top: 2px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; vertical-align: top; }
            th { background: #f1f5f9; text-transform: uppercase; font-size: 10px; letter-spacing: .04em; }
            .num { width: 38px; text-align: right; color: #64748b; }
            .lbs { width: 70px; text-align: right; white-space: nowrap; }
            tfoot td { font-weight: 800; background: #f8fafc; }
            .aviso { margin-top: 14px; font-size: 11px; color: #92400e; background: #fffbeb;
                     border: 1px solid #fde68a; border-radius: 6px; padding: 8px 10px; }
            @media print { .no-print { display: none; } body { padding: 0; } }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()" style="float:right;padding:10px 16px;font-weight:bold;cursor:pointer">Guardar PDF</button>
          <h1>Manifiesto de contenido</h1>
          <p class="muted">
            ${escapeHtml(grupo.nombre)}
            &nbsp;|&nbsp; Destino: ${escapeHtml(grupo.destino || '-')}
            &nbsp;|&nbsp; Generado: ${new Date().toLocaleString('es-HN')}
          </p>
          <div class="totales">
            <div class="card"><div class="label">Articulos</div><div class="value">${articulos.length}</div></div>
            <div class="card"><div class="label">Peso total</div><div class="value">${formatearLbs(totalLbs)} lbs</div></div>
          </div>
          <table>
            <thead>
              <tr><th class="num">#</th><th>Descripcion del articulo</th><th class="lbs">Libras</th></tr>
            </thead>
            <tbody>${filas}</tbody>
            <tfoot>
              <tr><td></td><td>TOTAL — ${articulos.length} articulos</td><td class="lbs">${formatearLbs(totalLbs)}</td></tr>
            </tfoot>
          </table>
          ${omitidos > 0 ? `<p class="aviso no-print">Se dejaron fuera ${omitidos} ${omitidos === 1 ? 'linea de cobro' : 'lineas de cobro'} (comisiones, cargos por envio). No son mercaderia y no se declaran.</p>` : ''}
        </body>
      </html>
    `)
    ventana.document.close()
  }

  const copiarConsolidado = async (grupo) => {
    const ok = await copiarAlPortapapeles(textoConsolidado(grupo))
    if (!ok) {
      setError('No pude copiar la lista. Seleccionala a mano y copiala.')
      return
    }
    setError('')
    setCopiado(grupo.key)
    setTimeout(() => setCopiado((actual) => (actual === grupo.key ? '' : actual)), 2000)
  }

  const confirmarAgregar = async () => {
    if (!paquetePreview) return
    const pesoNuevo = parseFloat(pesoPreview)
    if (pesoPreview !== '' && !isNaN(pesoNuevo) && pesoNuevo !== paquetePreview.peso) {
      await supabase.from('pedidos').update({ peso: pesoNuevo }).eq('id', paquetePreview.id)
    }
    setSeleccionados((actuales) => actuales.includes(paquetePreview.id) ? actuales : [...actuales, paquetePreview.id])
    setPaquetePreview(null)
    setPesoPreview('')
    setCodigoEscaneo('')
  }

  const agregarDesdeCamara = (codigo) => {
    const tracking = extraerTrackingDesdeQR(codigo)
    setMostrarCamara(false)
    setCodigoEscaneo(tracking)
    agregarPorTracking(tracking)
  }

  const actualizarEstadoControl = async (pedido, nuevoEstado) => {
    const ahora = new Date().toISOString()
    const cambios = { estado: nuevoEstado }
    if (estadoNormalizado(nuevoEstado) === 'entregado') cambios.fecha_entrega = pedido.fecha_entrega || ahora
    if (estadoNormalizado(pedido.estado) === 'entregado' && estadoNormalizado(nuevoEstado) !== 'entregado') cambios.fecha_entrega = null

    const { error: updateError } = await supabase
      .from('pedidos')
      .update(cambios)
      .eq('id', pedido.id)

    if (!updateError) {
      await supabase.from('historial_estados').insert({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: nuevoEstado,
        notas: 'Actualizado desde control de viajes',
      })
      onDatosActualizados()
      return
    }

    setError(updateError.message)
  }

  const crearViaje = async () => {
    if (seleccionados.length === 0) {
      setError('Selecciona al menos un paquete para el viaje')
      return
    }

    setGuardando(true)
    setError('')
    const seleccionValidos = pedidos.filter((pedido) => seleccionados.includes(pedido.id))
    const invalidos = seleccionValidos.filter((pedido) =>
      !['recibido miami', 'empacado'].includes(estadoNormalizado(pedido.estado)) ||
      tieneViajeAsignado(pedido)
    )

    if (invalidos.length > 0) {
      setGuardando(false)
      setError('Hay paquetes seleccionados que ya no estan listos o no corresponden a esta ruta. Revisa la seleccion.')
      return
    }

    // Si eligio un viaje existente, se reusan su nombre/fecha/tipo para que los paquetes
    // caigan en el mismo grupo. Si no, se arma un viaje nuevo como siempre.
    const horaViaje = new Date().toLocaleTimeString('es-HN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    const nombreViaje = viajeExistenteSeleccionado
      ? viajeExistenteSeleccionado.nombre
      : `Viaje ${form.destino} - ${form.fecha} - ${horaViaje}`
    const fechaViaje = viajeExistenteSeleccionado ? (viajeExistenteSeleccionado.fecha || form.fecha) : form.fecha
    const tipoEnvioViaje = viajeExistenteSeleccionado ? (viajeExistenteSeleccionado.tipo_envio || form.tipo_envio) : form.tipo_envio

    const resultados = await Promise.all(seleccionValidos.map((pedido) =>
      supabase.from('pedidos').update({
        estado: 'En camino',
        tipo_envio: tipoEnvioViaje,
        viaje_fecha: fechaViaje,
        viaje_nombre: nombreViaje,
        viaje_notas: agregarNotaViaje(pedido, form.notas),
      }).eq('id', pedido.id)
    ))
    const updateError = resultados.find((resultado) => resultado.error)?.error

    if (!updateError) {
      await supabase.from('historial_estados').insert(seleccionValidos.map((pedido) => ({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: 'En camino',
        notas: `${nombreViaje}${form.notas ? ` - ${form.notas}` : ''}`,
      })))
    }

    setGuardando(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setSeleccionados([])
    setViajeDestinoExistente('')
    onDatosActualizados()
  }

  const archivarViaje = async (grupo) => {
    const nombres = grupo.paquetes.map((p) => p.tracking).join(', ')
    if (!window.confirm(`Archivar viaje "${grupo.nombre}"?\n\nSe quitaran ${grupo.paquetes.length} paquetes del viaje:\n${nombres}\n\nUsa esto solo si hay paquetes perdidos o quieres cerrar el viaje manualmente.`)) return

    setGuardando(true)
    setError('')
    const ids = grupo.paquetes.map((p) => p.id)
    const { error: updateError } = await supabase
      .from('pedidos')
      .update({ viaje_fecha: null, viaje_nombre: null, tipo_envio: null })
      .in('id', ids)

    if (!updateError) {
      for (const p of grupo.paquetes) {
        if (!['entregado', 'recibido en roatan', 'recibido en venezuela'].some((e) => estadoNormalizado(p.estado).includes(e))) {
          await supabase.from('historial_estados').insert({
            pedido_id: p.id,
            estado_anterior: p.estado,
            estado_nuevo: p.estado,
            notas: `Viaje archivado manualmente: ${grupo.nombre}`,
          })
        }
      }
      onDatosActualizados()
    } else {
      setError(updateError.message)
    }
    setGuardando(false)
  }

  const quitarDeViaje = async (pedido) => {
    if (!window.confirm(`Quitar ${pedido.tracking} de este viaje y regresarlo a Recibido Miami?`)) return

    setGuardando(true)
    setError('')
    const { error: updateError } = await supabase
      .from('pedidos')
      .update({
        estado: 'Recibido Miami',
        tipo_envio: null,
        viaje_fecha: null,
        viaje_nombre: null,
        viaje_notas: limpiarNotaViaje(pedido),
      })
      .eq('id', pedido.id)

    if (!updateError) {
      await supabase.from('historial_estados').insert({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: 'Recibido Miami',
        notas: `Quitado del viaje ${pedido.viaje_nombre || ''}`.trim(),
      })
      onDatosActualizados()
    } else {
      setError(updateError.message)
    }

    setGuardando(false)
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-gray-900 font-bold text-lg">Viajes</h3>
          <p className="text-gray-500 text-sm">Agrupa paquetes empacados para enviarlos a Honduras o Venezuela</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 shadow-sm">
        <h4 className="text-gray-900 font-bold mb-4">{viajeExistenteSeleccionado ? 'Agregar a viaje existente' : 'Crear viaje'}</h4>
        {error && <div className="bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl p-3 mb-4 text-sm">{error}</div>}

        {/* Elegir entre crear viaje nuevo o sumar paquetes a uno que ya salio */}
        <div className="mb-4">
          <label className="text-gray-600 text-sm">¿A dónde van estos paquetes?</label>
          <select value={viajeDestinoExistente} onChange={(e) => { setViajeDestinoExistente(e.target.value); setError('') }}
            className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none font-medium">
            <option value="">➕ Crear viaje nuevo</option>
            {grupos.map((grupo) => (
              <option key={grupo.key} value={grupo.nombre}>
                📦 {grupo.nombre} ({grupo.paquetes.length} paquetes · {grupo.paquetes.reduce((s, p) => s + (p.peso || 0), 0).toFixed(1)} lbs)
              </option>
            ))}
          </select>
          {viajeExistenteSeleccionado && (
            <p className="text-teal-600 text-xs mt-2">
              Los paquetes se van a sumar a este viaje. Destino: {viajeExistenteSeleccionado.destino || '—'} · {viajeExistenteSeleccionado.tipo_envio || '—'}
            </p>
          )}
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 ${viajeExistenteSeleccionado ? 'opacity-50 pointer-events-none' : ''}`}>
          <div>
            <label className="text-gray-600 text-sm">Fecha</label>
            <input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none" />
          </div>
          <div>
            <label className="text-gray-600 text-sm">Destino</label>
            <select value={form.destino} onChange={(e) => {
              setForm({ ...form, destino: e.target.value })
              setSeleccionados([])
              setError('')
            }}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none">
              {destinosViaje.map((destino) => (
                <option key={destino} value={destino}>{destino}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-gray-600 text-sm">Tipo</label>
            <select value={form.tipo_envio} onChange={(e) => setForm({ ...form, tipo_envio: e.target.value })}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none">
              <option value="Aereo (~5 dias)">✈️ Aéreo (~5 días)</option>
              <option value="Barco (~15 dias)">🚢 Barco (~15 días)</option>
            </select>
          </div>
          <div>
            <label className="text-gray-600 text-sm">Notas</label>
            <input type="text" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })}
              placeholder="Maleta, yate, CM..."
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100"><p className="text-gray-500 text-xs">Listos</p><p className="text-gray-900 text-2xl font-black">{paquetesListos.length}</p></div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4"><p className="text-green-400 text-xs">Seleccionados</p><p className="text-green-400 text-2xl font-black">{seleccionados.length}</p></div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4"><p className="text-blue-400 text-xs">Libras</p><p className="text-blue-400 text-2xl font-black">{paquetesSeleccionados.reduce((s, p) => s + (p.peso || 0), 0).toFixed(1)}</p></div>
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4"><p className="text-yellow-400 text-xs">Clientes</p><p className="text-yellow-400 text-2xl font-black">{new Set(paquetesSeleccionados.map(p => nombreCompletoCliente(p.clientes)).filter(Boolean)).size}</p></div>
        </div>

        <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-4">
          <div className="flex flex-col md:flex-row md:items-end gap-3">
            <div className="flex-1">
              <label className="text-gray-600 text-sm">Escanear o escribir QR para armar este viaje</label>
              <input
                type="text"
                value={codigoEscaneo}
                onChange={(e) => setCodigoEscaneo(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && agregarPorTracking()}
                placeholder="SC-000052-A"
                className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 font-mono focus:border-teal-500 focus:outline-none"
              />
            </div>
            <button onClick={agregarPorTracking} className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-5 py-3 rounded-xl">
              Agregar a la lista
            </button>
            <button onClick={() => setMostrarCamara(true)} className="bg-slate-700 hover:bg-slate-600 text-white font-bold px-5 py-3 rounded-xl">
              Escanear QR
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-2">Tambien puedes marcar los checkbox de abajo. El viaje solo enviara los paquetes seleccionados.</p>

          {paquetePreview && (
            <div className="mt-3 bg-green-50 border-2 border-green-400 rounded-xl p-4">
              <p className="text-green-700 font-bold text-sm mb-3">📦 Paquete encontrado — confirma antes de agregar</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                <div><p className="text-gray-500 text-xs">Código</p><p className="text-gray-900 font-mono font-bold">{paquetePreview.tracking}</p></div>
                <div><p className="text-gray-500 text-xs">Cliente</p><p className="text-gray-900 font-bold">{nombreCompletoCliente(paquetePreview.clientes)}</p></div>
                <div><p className="text-gray-500 text-xs">Contenido</p><p className="text-gray-800">{paquetePreview.notas || paquetePreview.categoria || paquetePreview.quickbooks_line_item_name || '—'}</p></div>
                <div><p className="text-gray-500 text-xs">Destino</p><p className="text-orange-600 font-bold">{destinoVisiblePedido(paquetePreview) || '—'}</p></div>
                <div><p className="text-gray-500 text-xs">Peso (lbs)</p><input type="number" min="0" step="0.1" placeholder="0.0" value={pesoPreview} onChange={(e) => setPesoPreview(e.target.value)} className="w-full mt-1 px-2 py-1 border-2 border-blue-400 rounded-lg text-blue-700 font-bold text-sm focus:outline-none focus:border-blue-600" /></div>
                <div><p className="text-gray-500 text-xs">Estado</p><p className="text-yellow-700 font-bold">{paquetePreview.estado}</p></div>
                <div><p className="text-gray-500 text-xs">Factura QB</p><p className="text-gray-800">{paquetePreview.quickbooks_invoice_number || '—'}</p></div>
                <div><p className="text-gray-500 text-xs">Total</p><p className="text-green-700 font-bold">${paquetePreview.total || '0'}</p></div>
              </div>
              <div className="flex gap-2">
                <button onClick={confirmarAgregar} className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-2 rounded-lg text-sm">
                  ✅ Agregar al viaje
                </button>
                <button onClick={() => { setPaquetePreview(null); setPesoPreview(''); setCodigoEscaneo('') }} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg text-sm">
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {mostrarCamara && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 w-full max-w-md shadow-xl">
              <CamaraQR onResult={agregarDesdeCamara} onClose={() => setMostrarCamara(false)} />
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto mb-4 shadow-sm">
          <table className="w-full min-w-max">
            <thead>
              <tr className="text-gray-500 text-xs uppercase border-b border-gray-200 bg-gray-50">
                <th className="text-left p-3">Sel</th><th className="text-left p-3">Codigo</th><th className="text-left p-3">Cliente</th><th className="text-left p-3">Contenido</th><th className="text-left p-3">Peso</th><th className="text-left p-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {paquetesListos.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-gray-400">No hay paquetes listos para ese destino</td></tr>
              ) : paquetesListos.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3"><input type="checkbox" checked={seleccionados.includes(p.id)} onChange={() => toggle(p.id)} className="w-4 h-4 accent-green-500" /></td>
                  <td className="p-3 text-gray-900 font-mono font-bold text-sm">{p.tracking}</td>
                  <td className="p-3 text-gray-800 text-sm">{nombreCompletoCliente(p.clientes)}</td>
                  <td className="p-3 text-gray-600 text-sm">{p.notas || p.quickbooks_line_item_name || p.categoria || '-'}</td>
                  <td className="p-2">
                    <input
                      type="number" min="0" step="0.1" placeholder="lbs"
                      value={pesosEditados[p.id] !== undefined ? pesosEditados[p.id] : (p.peso || '')}
                      onChange={(e) => setPesosEditados((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      onBlur={(e) => guardarPesoFila(p, e.target.value)}
                      className="w-20 px-2 py-1 border border-blue-300 rounded-lg text-blue-700 font-bold text-sm focus:outline-none focus:border-blue-500"
                    />
                  </td>
                  <td className="p-3 text-cyan-700 text-sm font-medium">{p.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button onClick={crearViaje} disabled={guardando || seleccionados.length === 0}
          className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">
          {guardando
            ? (viajeExistenteSeleccionado ? 'Agregando al viaje...' : 'Creando viaje...')
            : (viajeExistenteSeleccionado
                ? `Agregar ${seleccionados.length || ''} ${seleccionados.length === 1 ? 'paquete' : 'paquetes'} al viaje`
                : 'Crear viaje y marcar En camino')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <h4 className="text-gray-900 font-bold mb-4">Viajes en camino</h4>
        {grupos.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">No hay paquetes en camino</p>
        ) : (
          <div className="space-y-4">
            {grupos.map((grupo) => {
              const progreso = progresoGrupo(grupo.paquetes)
              return (
              <div key={grupo.key} className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
                  <div>
                    <p className="text-gray-900 font-bold">{grupo.nombre}</p>
                    <p className="text-gray-500 text-xs">
                      {fechaCorta(grupo.fecha)} · {grupo.destino || 'Sin destino'} · {grupo.tipo_envio || 'Sin tipo'}
                    </p>
                    {grupo.notas && <p className="text-gray-400 text-xs mt-1">{grupo.notas}</p>}
                  </div>
                  <div className="flex gap-2 text-xs flex-wrap items-center">
                    <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full border border-gray-200">{grupo.paquetes.length} paquetes</span>
                    <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full border border-blue-100">{grupo.paquetes.reduce((s, p) => s + (p.peso || 0), 0).toFixed(1)} lbs</span>
                    <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full border border-green-100">{new Set(grupo.paquetes.map(p => nombreCompletoCliente(p.clientes)).filter(Boolean)).size} clientes</span>
                    <button onClick={() => guardarManifiestoPDF(grupo)} className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1 rounded-full text-xs font-bold">
                      Guardar PDF
                    </button>
                    <button onClick={() => archivarViaje(grupo)} disabled={guardando} className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded-full border border-red-300 text-xs font-bold disabled:opacity-50">
                      Archivar viaje
                    </button>
                  </div>
                </div>
                <div className="bg-gray-100 rounded-lg p-3 mb-3 border border-gray-200">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <p className="text-gray-700 text-xs font-bold">Progreso de esta lista</p>
                    <p className="text-green-600 text-xs font-black">{progreso.porcentaje}% entregado</p>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-3">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${progreso.porcentaje}%` }} />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div className="bg-white rounded-lg px-3 py-2 border border-gray-100"><p className="text-gray-500">En camino</p><p className="text-blue-600 font-black">{progreso.enCamino}</p></div>
                    <div className="bg-white rounded-lg px-3 py-2 border border-gray-100"><p className="text-gray-500">Recibidos</p><p className="text-teal-600 font-black">{progreso.recibidos}</p></div>
                    <div className="bg-white rounded-lg px-3 py-2 border border-gray-100"><p className="text-gray-500">Entregados</p><p className="text-green-600 font-black">{progreso.entregados}</p></div>
                    <div className="bg-white rounded-lg px-3 py-2 border border-gray-100"><p className="text-gray-500">Total</p><p className="text-gray-900 font-black">{progreso.total}</p></div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="flex bg-gray-200 rounded-lg p-0.5">
                    <button
                      onClick={() => setVistaViaje((actual) => ({ ...actual, [grupo.key]: 'paquetes' }))}
                      className={`px-3 py-1 rounded-md text-xs font-bold ${vistaViaje[grupo.key] === 'consolidado' ? 'text-gray-600 hover:text-gray-900' : 'bg-white text-gray-900 shadow-sm'}`}
                    >
                      Paquetes
                    </button>
                    <button
                      onClick={() => setVistaViaje((actual) => ({ ...actual, [grupo.key]: 'consolidado' }))}
                      className={`px-3 py-1 rounded-md text-xs font-bold ${vistaViaje[grupo.key] === 'consolidado' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                    >
                      Consolidado por cliente
                    </button>
                  </div>
                  {vistaViaje[grupo.key] === 'consolidado' && (
                    <button
                      onClick={() => copiarConsolidado(grupo)}
                      className="bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                    >
                      {copiado === grupo.key ? 'Copiado' : 'Copiar para WhatsApp'}
                    </button>
                  )}
                </div>
                {vistaViaje[grupo.key] === 'consolidado' ? (
                  <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
                    {paquetesSinPeso(grupo.paquetes).length > 0 && (
                      <div className="bg-amber-50 border-b border-amber-200 p-3">
                        <p className="text-amber-800 text-xs font-bold">
                          {paquetesSinPeso(grupo.paquetes).length === 1
                            ? '1 paquete de este viaje no tiene peso cargado — la lista va incompleta'
                            : `${paquetesSinPeso(grupo.paquetes).length} paquetes de este viaje no tienen peso cargado — la lista va incompleta`}
                        </p>
                        <div className="mt-1 space-y-0.5">
                          {paquetesSinPeso(grupo.paquetes).map((p) => (
                            <p key={p.id} className="text-amber-700 text-xs">
                              {nombreCompletoCliente(p.clientes) || 'Sin cliente'} · <span className="font-mono">{p.tracking}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-gray-500 text-xs border-b border-gray-100">
                          <th className="text-left p-3 font-bold">Cliente</th>
                          <th className="text-right p-3 font-bold">Libras</th>
                          <th className="text-right p-3 font-bold">Paquetes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {consolidarPorCliente(grupo.paquetes).map((fila) => {
                          const claveFila = `${grupo.key}|${fila.nombre}`
                          const abierta = filaExpandida === claveFila
                          return (
                          <React.Fragment key={fila.nombre}>
                          <tr className="border-b border-gray-50 last:border-0">
                            <td className="p-3 text-gray-900 font-medium">
                              {fila.nombre}
                              {fila.sinPeso > 0 && (
                                <button
                                  onClick={() => setFilaExpandida(abierta ? '' : claveFila)}
                                  className="ml-2 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full text-xs font-bold"
                                >
                                  {fila.sinPeso} sin pesar {abierta ? '▲' : '▼'}
                                </button>
                              )}
                            </td>
                            <td className="p-3 text-right text-blue-600 font-black">{formatearLbs(fila.lbs)}</td>
                            <td className="p-3 text-right text-gray-500">{fila.cantidad}</td>
                          </tr>
                          {abierta && (
                            <tr className="bg-amber-50/60 border-b border-amber-100">
                              <td colSpan={3} className="px-3 pb-3 pt-1">
                                <p className="text-amber-800 text-xs font-bold mb-2">
                                  Paquetes de {fila.nombre} sin peso — escribi las libras y salí de la casilla para guardar
                                </p>
                                <div className="space-y-1">
                                  {fila.pendientes.map((p) => (
                                    <div key={p.id} className="flex items-center justify-between gap-3 bg-white rounded-lg px-3 py-2 border border-amber-100">
                                      <div className="min-w-0">
                                        <p className="text-gray-900 font-mono font-bold text-sm">{p.tracking}</p>
                                        <p className="text-gray-500 text-xs truncate">{p.notas || 'Sin descripcion'}</p>
                                      </div>
                                      <input
                                        type="number" min="0" step="0.1" placeholder="lbs"
                                        value={pesosEditados[p.id] !== undefined ? pesosEditados[p.id] : ''}
                                        onChange={(e) => setPesosEditados((prev) => ({ ...prev, [p.id]: e.target.value }))}
                                        onBlur={(e) => guardarPesoFila(p, e.target.value)}
                                        className="w-24 shrink-0 px-2 py-1 border-2 border-amber-300 rounded-lg text-gray-900 font-bold text-sm text-right focus:outline-none focus:border-amber-500"
                                      />
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                          </React.Fragment>
                          )
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-gray-50 border-t border-gray-200">
                          <td className="p-3 text-gray-900 font-black">TOTAL</td>
                          <td className="p-3 text-right text-blue-700 font-black">
                            {formatearLbs(grupo.paquetes.reduce((suma, p) => suma + pesoPedido(p), 0))}
                          </td>
                          <td className="p-3 text-right text-gray-700 font-black">{grupo.paquetes.length}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {grupo.paquetes.map((p) => (
                      <div key={p.id} className="bg-white rounded-lg p-3 border border-gray-100">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-gray-900 font-mono font-bold text-sm">{p.tracking}</p>
                            <p className="text-gray-500 text-xs">{nombreCompletoCliente(p.clientes)} - {p.notas || 'Sin descripcion'}</p>
                            <p className="text-teal-600 text-xs mt-1">{p.estado}</p>
                          </div>
                          {estadoNormalizado(p.estado) === 'en camino' ? (
                            <button
                              onClick={() => quitarDeViaje(p)}
                              disabled={guardando}
                              className="bg-red-100 hover:bg-red-200 text-red-800 px-2 py-1 rounded-lg text-xs font-bold disabled:opacity-50 border border-red-300"
                            >
                              Quitar
                            </button>
                          ) : (
                            <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-lg text-xs">Ya recibido</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 mt-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-gray-900 font-bold">Control de rastreo</h4>
            <p className="text-gray-500 text-sm">Consulta lo que salio, lo que llego y lo pendiente por entregar</p>
          </div>
          <div className="flex gap-2 text-xs flex-wrap">
            <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full border border-gray-200">{pedidosControl.length} paquetes</span>
            <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full border border-blue-100">{pedidosControl.reduce((s, p) => s + (p.peso || 0), 0).toFixed(1)} lbs</span>
            <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full border border-green-100">{new Set(pedidosControl.map(p => nombreCompletoCliente(p.clientes)).filter(Boolean)).size} clientes</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="text-gray-600 text-sm">Mes</label>
            <input type="month" value={controlFiltros.mes} onChange={(e) => setControlFiltros({ ...controlFiltros, mes: e.target.value })}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none" />
          </div>
          <div>
            <label className="text-gray-600 text-sm">Estado</label>
            <select value={controlFiltros.estado} onChange={(e) => setControlFiltros({ ...controlFiltros, estado: e.target.value })}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none">
              {estadosControlVista.map((estado) => <option key={estado} value={estado}>{estado}</option>)}
            </select>
          </div>
          <div>
            <label className="text-gray-600 text-sm">Destino</label>
            <select value={controlFiltros.destino} onChange={(e) => setControlFiltros({ ...controlFiltros, destino: e.target.value })}
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none">
              {destinosControl.map((destino) => <option key={destino} value={destino}>{destino}</option>)}
            </select>
          </div>
          <div>
            <label className="text-gray-600 text-sm">Buscar</label>
            <input type="text" value={controlFiltros.busqueda} onChange={(e) => setControlFiltros({ ...controlFiltros, busqueda: e.target.value })}
              placeholder="Codigo, cliente, contenido..."
              className="w-full mt-1 p-3 bg-white text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-sm">
          <table className="w-full min-w-max">
            <thead>
              <tr className="text-gray-500 text-xs uppercase border-b border-gray-200 bg-gray-50">
                <th className="text-left p-3">Codigo</th>
                <th className="text-left p-3">Cliente</th>
                <th className="text-left p-3">Destino</th>
                <th className="text-left p-3">Tipo</th>
                <th className="text-left p-3">Fecha salida</th>
                <th className="text-left p-3">Ultimo mov.</th>
                <th className="text-left p-3">Estado</th>
                <th className="text-left p-3">Contenido</th>
              </tr>
            </thead>
            <tbody>
              {pedidosControl.length === 0 ? (
                <tr><td colSpan="8" className="p-8 text-center text-gray-400">No hay paquetes para esos filtros</td></tr>
              ) : pedidosControl.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3 text-gray-900 font-mono font-bold text-sm">{p.tracking}</td>
                  <td className="p-3 text-gray-800 text-sm">{nombreCompletoCliente(p.clientes)}</td>
                  <td className="p-3 text-gray-700 text-sm">{destinoVisiblePedido(p) || '-'}</td>
                  <td className="p-3 text-gray-500 text-sm">{tipoEnvioVisible(p)}</td>
                  <td className="p-3 text-blue-600 text-sm">{fechaCorta(p.viaje_fecha)}</td>
                  <td className="p-3 text-gray-500 text-sm">{fechaCorta(fechaControl(p))}</td>
                  <td className="p-3">
                    <select value={p.estado || 'Comprado'} onChange={(e) => actualizarEstadoControl(p, e.target.value)}
                      className="bg-white text-gray-800 rounded-lg px-2 py-1 text-xs border border-gray-200 outline-none focus:border-teal-500">
                      {estadosControlVista.filter((estado) => estado !== 'Todos').map((estado) => <option key={estado} value={estado}>{estado}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-gray-500 text-sm max-w-72 truncate">{p.notas || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

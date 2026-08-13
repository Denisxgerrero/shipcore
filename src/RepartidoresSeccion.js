import React, { useState } from 'react'
import supabase, { supabaseUrl, supabaseKey } from './supabase'
import {
  textoNormalizado,
  nombreCompletoCliente,
  destinoVisiblePedido,
  saldoPendientePedido,
  escapeHtml,
} from './utilsPedidos'

export default function RepartidoresSeccion({ repartidores, pedidos, listasEntrega, onDatosActualizados, onVerPedido }) {
  const [mostrarForm, setMostrarForm] = useState(false)
  const [mostrarLista, setMostrarLista] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ nombre: '', telefono: '', email: '', password: '' })
  const [repartidorEditando, setRepartidorEditando] = useState(null)
  const [listaForm, setListaForm] = useState({
    repartidor_id: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: '',
  })
  const [reporteFiltros, setReporteFiltros] = useState({
    fecha: '',
    repartidor_id: '',
    busqueda: '',
  })
  const [pedidosSeleccionados, setPedidosSeleccionados] = useState([])
  const esPedidoEntregadoLocal = (pedido) => textoNormalizado(pedido?.estado) === 'entregado'
  const esItemEntregadoLocal = (item) => esPedidoEntregadoLocal(item?.pedidos || item?.pedido) || textoNormalizado(item?.estado) === 'entregado'
  const estadoListoParaEntrega = (estado) => {
    const normal = textoNormalizado(estado)
    return normal === 'recibido en roatan' ||
      normal.includes('recibido en roat') ||
      normal === 'recibido en venezuela' ||
      normal === 'listo retirar' ||
      normal === 'listo para retirar'
  }
  const estadoDisponibleEntrega = (pedido) => {
    const texto = textoNormalizado([
      destinoVisiblePedido(pedido),
      pedido?.destino,
      pedido?.viaje_notas,
    ].filter(Boolean).join(' '))
    return texto.includes('venezuela') || texto.includes('caracas')
      ? 'Recibido en Venezuela'
      : 'Recibido en Roatan'
  }

  const pedidosAsignadosActivos = new Set(
    listasEntrega
      .filter((lista) => lista.estado !== 'completada' && lista.estado !== 'cancelada')
      .flatMap((lista) => lista.lista_entrega_pedidos || [])
      .filter((item) => !esItemEntregadoLocal(item))
      .map((item) => item.pedido_id || item.pedidos?.id)
      .filter(Boolean)
  )
  const pedidosDisponibles = pedidos.filter((pedido) =>
    !esPedidoEntregadoLocal(pedido) &&
    estadoListoParaEntrega(pedido.estado) &&
    !pedidosAsignadosActivos.has(pedido.id)
  )
  const listasFiltradasReporte = listasEntrega.filter((lista) => {
    const matchFecha = !reporteFiltros.fecha || lista.fecha === reporteFiltros.fecha
    const matchRepartidor = !reporteFiltros.repartidor_id || lista.repartidor_id === reporteFiltros.repartidor_id
    return matchFecha && matchRepartidor
  })
  const entregasReporte = listasFiltradasReporte.flatMap((lista) =>
    (lista.lista_entrega_pedidos || []).map((item) => ({
      ...item,
      lista,
      pedido: item.pedidos,
      repartidor: lista.repartidores,
    }))
  ).filter((item) => {
    const texto = textoNormalizado([
      item.pedido?.tracking,
      item.pedido?.quickbooks_invoice_number,
      item.pedido?.clientes?.nombre,
      item.pedido?.clientes?.apellido,
      destinoVisiblePedido(item.pedido),
      item.pedido?.destino,
      item.pedido?.notas,
      item.pedido?.quickbooks_line_item_name,
      item.pedido?.categoria,
      item.lista?.nombre,
      item.lista?.fecha,
      item.repartidor?.nombre,
    ].filter(Boolean).join(' '))
    return texto.includes(textoNormalizado(reporteFiltros.busqueda))
  })
  const entregadosReporte = entregasReporte.filter(esItemEntregadoLocal)
  const pendientesReporte = entregasReporte.filter((item) => !esItemEntregadoLocal(item))
  const progresoReporte = entregasReporte.length > 0 ? Math.round((entregadosReporte.length / entregasReporte.length) * 100) : 0
  const listasOrdenadasReporte = [...listasFiltradasReporte].sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))
  const fechaEntregaItem = (item) =>
    item?.pedido?.fecha_entrega ||
    item?.pedidos?.fecha_entrega ||
    item?.updated_at ||
    item?.pedido?.updated_at ||
    item?.pedidos?.updated_at ||
    null
  const entregadoVisibleOperacion = (item) => {
    if (!esItemEntregadoLocal(item)) return true
    const fecha = fechaEntregaItem(item)
    if (!fecha) return false
    const fechaMs = new Date(fecha).getTime()
    if (Number.isNaN(fechaMs)) return false
    return Date.now() - fechaMs <= 24 * 60 * 60 * 1000
  }
  const listaVisibleOperacion = (lista) => {
    const items = lista.lista_entrega_pedidos || []
    if (items.length === 0) return true
    return items.some(entregadoVisibleOperacion)
  }
  const listasOrdenadasOperacion = listasOrdenadasReporte.filter(listaVisibleOperacion)
  const hoyRepartidores = new Date().toISOString().split('T')[0]
  const entregasHoy = entregasReporte.filter((item) => {
    const fechaEntrega = item.pedido?.fecha_entrega ? String(item.pedido.fecha_entrega).slice(0, 10) : ''
    return esItemEntregadoLocal(item) && fechaEntrega === hoyRepartidores
  })
  const listasCerradasReporte = listasFiltradasReporte.filter((lista) => {
    const items = lista.lista_entrega_pedidos || []
    return items.length > 0 && items.every(esItemEntregadoLocal)
  })
  const listasAbiertasReporte = listasFiltradasReporte.filter((lista) => {
    const items = lista.lista_entrega_pedidos || []
    return items.length > 0 && items.some((item) => !esItemEntregadoLocal(item))
  })
  const comprobantesReporte = entregadosReporte.length
  const pendientesPorRuta = Object.values(pendientesReporte.reduce((acc, item) => {
    const ruta = destinoVisiblePedido(item.pedido) || item.pedido?.destino || 'Sin destino'
    if (!acc[ruta]) acc[ruta] = { ruta, total: 0, repartidores: new Set(), clientes: new Set() }
    acc[ruta].total += 1
    if (item.repartidor?.nombre) acc[ruta].repartidores.add(item.repartidor.nombre)
    if (nombreCompletoCliente(item.pedido?.clientes)) acc[ruta].clientes.add(nombreCompletoCliente(item.pedido?.clientes))
    return acc
  }, {})).map((ruta) => ({
    ...ruta,
    repartidoresTexto: Array.from(ruta.repartidores).join(', ') || '-',
    clientesTexto: Array.from(ruta.clientes).join(', ') || '-',
  })).sort((a, b) => b.total - a.total)
  const reportePorRepartidor = repartidores.map((rep) => {
    const listasRep = listasFiltradasReporte.filter((lista) => lista.repartidor_id === rep.id)
    const entregasRep = listasRep.flatMap((lista) => lista.lista_entrega_pedidos || [])
    const entregadasRep = entregasRep.filter(esItemEntregadoLocal)
    const pendientesRep = entregasRep.length - entregadasRep.length
    const avanceRep = entregasRep.length ? Math.round((entregadasRep.length / entregasRep.length) * 100) : 0
    const hoyRep = entregasRep.filter((item) => {
      const fechaEntrega = item.pedidos?.fecha_entrega ? String(item.pedidos.fecha_entrega).slice(0, 10) : ''
      return esItemEntregadoLocal(item) && fechaEntrega === hoyRepartidores
    }).length
    const listasCerradasRep = listasRep.filter((lista) => {
      const items = lista.lista_entrega_pedidos || []
      return items.length > 0 && items.every(esItemEntregadoLocal)
    }).length
    return { ...rep, listas: listasRep, total: entregasRep.length, entregadas: entregadasRep.length, pendientes: pendientesRep, hoy: hoyRep, cerradas: listasCerradasRep, avance: avanceRep }
  }).filter((rep) => rep.listas.length || !reporteFiltros.repartidor_id)

  const estadoProcesoEntrega = (item) => {
    const estadoPedido = item.pedido?.estado || item.pedidos?.estado || ''
    if (esItemEntregadoLocal(item)) return 'Entregado'
    if (estadoPedido === 'En camino') return 'En ruta'
    if (estadoListoParaEntrega(estadoPedido)) return 'Listo para entrega'
    if (estadoPedido === 'Recibido Miami' || estadoPedido === 'Empacado') return 'Bodega / no asignar'
    if (estadoPedido === 'confirmado' || estadoPedido === 'pagado') return 'Pendiente de ruta'
    return estadoPedido || item.estado || 'Pendiente'
  }

  const pagoPedidoTexto = (pedido) => {
    const saldo = Number(saldoPendientePedido(pedido) || 0)
    if (pedido?.quickbooks_invoice_id || pedido?.quickbooks_invoice_number) {
      return saldo <= 0 ? 'Pagado QB' : `Saldo $${saldo.toFixed(2)}`
    }
    return pedido?.pagado ? 'Pagado' : `Saldo $${saldo.toFixed(2)}`
  }

  const fechaHoraLista = (valor) => {
    if (!valor) return '-'
    return new Date(valor).toLocaleString('es-HN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const abrirDetalleEntrega = (pedido) => {
    if (!pedido) return
    const pedidoCompleto = pedidos.find((p) => p.id === pedido.id) || pedido
    onVerPedido?.(pedidoCompleto)
  }

  const imprimirReporteRepartidores = () => {
    const filas = entregasReporte.map((item) => `
      <tr>
        <td>${escapeHtml(item.pedido?.tracking || '-')}</td>
        <td>${escapeHtml(nombreCompletoCliente(item.pedido?.clientes) || '-')}</td>
        <td>${escapeHtml(destinoVisiblePedido(item.pedido) || item.pedido?.destino || '-')}</td>
        <td>${escapeHtml(item.repartidor?.nombre || '-')}</td>
        <td>${escapeHtml(item.lista?.nombre || '-')}</td>
        <td>${escapeHtml(estadoProcesoEntrega(item))}</td>
        <td>${escapeHtml(pagoPedidoTexto(item.pedido))}</td>
      </tr>
    `).join('')
    const rutas = pendientesPorRuta.map((ruta) => `
      <tr>
        <td>${escapeHtml(ruta.ruta)}</td>
        <td>${ruta.total}</td>
        <td>${escapeHtml(ruta.repartidoresTexto)}</td>
        <td>${escapeHtml(ruta.clientesTexto)}</td>
      </tr>
    `).join('')
    const resumenRepartidores = reportePorRepartidor.map((rep) => `
      <tr>
        <td>${escapeHtml(rep.nombre)}</td>
        <td>${rep.total}</td>
        <td>${rep.entregadas}</td>
        <td>${rep.pendientes}</td>
        <td>${rep.hoy}</td>
        <td>${rep.cerradas}</td>
        <td>${rep.avance}%</td>
      </tr>
    `).join('')

    const w = window.open('', '_blank')
    if (!w) {
      alert('El navegador bloqueo la ventana de impresion. Permite popups para ShipCore e intenta otra vez.')
      return
    }
    w.document.write(`
      <html>
        <head>
          <title>Reporte de repartidores</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 24px; }
            h1 { margin: 0 0 6px; font-size: 24px; }
            h2 { margin-top: 24px; font-size: 16px; }
            .muted { color: #64748b; margin-bottom: 18px; }
            .cards { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin: 18px 0; }
            .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; }
            .label { color: #64748b; font-size: 11px; text-transform: uppercase; }
            .value { font-size: 20px; font-weight: 800; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
            th { background: #f1f5f9; color: #334155; text-transform: uppercase; font-size: 11px; }
            @media print { .no-print { display: none; } body { padding: 0; } }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()" style="float:right;padding:10px 14px">Imprimir</button>
          <h1>Reporte de repartidores</h1>
          <p class="muted">Fecha: ${escapeHtml(reporteFiltros.fecha || 'Todas')} | Repartidor: ${escapeHtml(repartidores.find((rep) => rep.id === reporteFiltros.repartidor_id)?.nombre || 'Todos')} | Generado: ${new Date().toLocaleString('es-HN')}</p>
          <div class="cards">
            <div class="card"><div class="label">Asignados</div><div class="value">${entregasReporte.length}</div></div>
            <div class="card"><div class="label">Entregados</div><div class="value">${entregadosReporte.length}</div></div>
            <div class="card"><div class="label">Pendientes</div><div class="value">${pendientesReporte.length}</div></div>
            <div class="card"><div class="label">Hoy</div><div class="value">${entregasHoy.length}</div></div>
            <div class="card"><div class="label">Listas cerradas</div><div class="value">${listasCerradasReporte.length}</div></div>
            <div class="card"><div class="label">Avance</div><div class="value">${progresoReporte}%</div></div>
          </div>
          <h2>Total por repartidor</h2>
          <table><thead><tr><th>Repartidor</th><th>Total</th><th>Entregados</th><th>Pendientes</th><th>Hoy</th><th>Listas cerradas</th><th>Avance</th></tr></thead><tbody>${resumenRepartidores || '<tr><td colspan="7">Sin datos</td></tr>'}</tbody></table>
          <h2>Pendientes por ruta</h2>
          <table><thead><tr><th>Ruta</th><th>Pendientes</th><th>Repartidores</th><th>Clientes</th></tr></thead><tbody>${rutas || '<tr><td colspan="4">Sin pendientes</td></tr>'}</tbody></table>
          <h2>Detalle de entregas</h2>
          <table><thead><tr><th>Pedido</th><th>Cliente</th><th>Destino</th><th>Repartidor</th><th>Lista</th><th>Proceso</th><th>Pago</th></tr></thead><tbody>${filas || '<tr><td colspan="7">Sin entregas</td></tr>'}</tbody></table>
        </body>
      </html>
    `)
    w.document.close()
  }

  const crearRepartidor = async () => {
    if (!form.nombre.trim() || !form.email.trim() || !form.password.trim()) {
      setError('Nombre, email y contrasena son obligatorios')
      return
    }

    setGuardando(true)
    setError('')

    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token

    if (!token) {
      setGuardando(false)
      setError('Sesion vencida. Cierra sesion y vuelve a entrar.')
      return
    }

    const functionUrl = `${supabaseUrl}/functions/v1/crear-repartidor`
    const res = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        password: form.password.trim(),
      }),
    })

    const respuesta = await res.json().catch(() => ({}))

    setGuardando(false)

    if (!res.ok) {
      setError(respuesta.error || 'No se pudo crear el repartidor')
      return
    }

    setForm({ nombre: '', telefono: '', email: '', password: '' })
    setMostrarForm(false)
    onDatosActualizados()
  }

  const guardarRepartidorEditado = async () => {
    if (!repartidorEditando?.nombre?.trim()) {
      setError('El nombre del repartidor es obligatorio')
      return
    }

    setGuardando(true)
    setError('')

    const { error: updateError } = await supabase
      .from('repartidores')
      .update({
        nombre: repartidorEditando.nombre.trim(),
        telefono: repartidorEditando.telefono?.trim() || null,
        activo: repartidorEditando.activo !== false,
      })
      .eq('id', repartidorEditando.id)

    setGuardando(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setRepartidorEditando(null)
    onDatosActualizados()
  }

  const cambiarEstadoRepartidor = async (rep) => {
    const nuevoActivo = !rep.activo
    const accion = nuevoActivo ? 'activar' : 'desactivar'

    if (!window.confirm(`¿Seguro que quieres ${accion} a ${rep.nombre}?`)) return

    setGuardando(true)
    setError('')

    const { error: updateError } = await supabase
      .from('repartidores')
      .update({ activo: nuevoActivo })
      .eq('id', rep.id)

    setGuardando(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    onDatosActualizados()
  }

  const togglePedidoLista = (pedidoId) => {
    setPedidosSeleccionados((actuales) =>
      actuales.includes(pedidoId)
        ? actuales.filter((id) => id !== pedidoId)
        : [...actuales, pedidoId]
    )
  }

  const crearListaEntrega = async () => {
    if (!listaForm.repartidor_id) {
      setError('Selecciona un repartidor para la lista')
      return
    }

    if (pedidosSeleccionados.length === 0) {
      setError('Selecciona al menos un pedido para entregar')
      return
    }

    const repartidorSeleccionado = repartidores.find((rep) => rep.id === listaForm.repartidor_id)

    if (!repartidorSeleccionado || repartidorSeleccionado.activo === false) {
      setError('Ese repartidor no esta activo para recibir listas')
      return
    }

    const pedidosValidos = pedidosDisponibles.filter((pedido) => pedidosSeleccionados.includes(pedido.id))
    const idsValidos = new Set(pedidosValidos.map((pedido) => pedido.id))
    const tienePedidoNoDisponible = pedidosSeleccionados.some((pedidoId) => !idsValidos.has(pedidoId))

    if (tienePedidoNoDisponible || pedidosValidos.length !== pedidosSeleccionados.length) {
      setError('Hay pedidos que ya no estan listos para entrega. Actualiza la lista y vuelve a seleccionar.')
      setPedidosSeleccionados((actuales) => actuales.filter((pedidoId) => idsValidos.has(pedidoId)))
      return
    }

    setGuardando(true)
    setError('')

    const nombreLista = `Entrega ${listaForm.fecha} - ${repartidorSeleccionado?.nombre || 'Repartidor'}`

    const { data: lista, error: listaError } = await supabase
      .from('listas_entrega')
      .insert({
        nombre: nombreLista,
        repartidor_id: listaForm.repartidor_id,
        fecha: listaForm.fecha,
        estado: 'pendiente',
        notas: listaForm.notas.trim() || null,
      })
      .select()
      .single()

    if (listaError || !lista) {
      setGuardando(false)
      setError(listaError?.message || 'No pude crear la lista de entrega')
      return
    }

    const detalle = pedidosValidos.map((pedido) => ({
      lista_id: lista.id,
      pedido_id: pedido.id,
      estado: 'pendiente',
    }))

    const { error: detalleError } = await supabase
      .from('lista_entrega_pedidos')
      .insert(detalle)

    if (detalleError) {
      setGuardando(false)
      setError(detalleError.message)
      return
    }

    await supabase
      .from('pedidos')
      .update({ estado: 'En camino' })
      .in('id', pedidosValidos.map((pedido) => pedido.id))

    await supabase.from('historial_estados').insert(
      pedidosValidos.map((pedido) => ({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: 'En camino',
        notas: 'Asignado a lista de entrega',
      }))
    )

    setGuardando(false)
    setMostrarLista(false)
    setPedidosSeleccionados([])
    setListaForm({
      repartidor_id: '',
      fecha: new Date().toISOString().split('T')[0],
      notas: '',
    })
    onDatosActualizados()
  }

  const quitarPedidoDeLista = async (lista, item) => {
    if (esItemEntregadoLocal(item)) {
      setError('No se puede quitar un pedido ya entregado. Queda guardado para reporte y comprobante.')
      return
    }

    if (!window.confirm(`¿Quitar ${item.pedidos?.tracking || 'este pedido'} de la lista?`)) return

    setGuardando(true)
    setError('')

    const { error: deleteError } = await supabase
      .from('lista_entrega_pedidos')
      .delete()
      .eq('id', item.id)

    if (deleteError) {
      setGuardando(false)
      setError(deleteError.message)
      return
    }

    const quedaEnOtraLista = listasEntrega.some((otraLista) =>
      otraLista.id !== lista.id &&
      otraLista.estado !== 'completada' &&
      otraLista.estado !== 'cancelada' &&
      (otraLista.lista_entrega_pedidos || []).some((otroItem) =>
        (otroItem.pedido_id || otroItem.pedidos?.id) === (item.pedido_id || item.pedidos?.id) &&
          !esItemEntregadoLocal(otroItem)
      )
    )

    if (!quedaEnOtraLista && !esItemEntregadoLocal(item)) {
      const estadoRegreso = estadoDisponibleEntrega(item.pedidos)
      await supabase
        .from('pedidos')
        .update({ estado: estadoRegreso })
        .eq('id', item.pedido_id || item.pedidos?.id)

      await supabase.from('historial_estados').insert({
        pedido_id: item.pedido_id || item.pedidos?.id,
        estado_anterior: item.pedidos?.estado || 'En camino',
        estado_nuevo: estadoRegreso,
        notas: `Quitado de lista de entrega: ${lista.nombre || lista.fecha}`,
      })
    }

    const restantes = (lista.lista_entrega_pedidos || []).filter((otroItem) => otroItem.id !== item.id)
    if (restantes.length === 0) {
      await supabase
        .from('listas_entrega')
        .update({ estado: 'cancelada' })
        .eq('id', lista.id)
    }

    setGuardando(false)
    onDatosActualizados()
  }

  const eliminarListaEntrega = async (lista) => {
    const itemsLista = lista.lista_entrega_pedidos || []
    const totalPedidos = itemsLista.length
    const entregados = itemsLista.filter(esItemEntregadoLocal).length

    if (entregados > 0) {
      setError('No se puede eliminar una lista con pedidos entregados. Esa lista queda como comprobante y reporte.')
      return
    }

    if (!window.confirm(`Eliminar la lista "${lista.nombre || lista.fecha}" con ${totalPedidos} pedido(s)?\n\nLos pedidos volveran a estar disponibles para asignarlos a otra lista.`)) return

    setGuardando(true)
    setError('')

    const pedidosParaLiberar = itemsLista
      .filter((item) => !esItemEntregadoLocal(item))
      .filter((item) => {
        const pedidoId = item.pedido_id || item.pedidos?.id
        return !listasEntrega.some((otraLista) =>
          otraLista.id !== lista.id &&
          otraLista.estado !== 'completada' &&
          otraLista.estado !== 'cancelada' &&
          (otraLista.lista_entrega_pedidos || []).some((otroItem) =>
            (otroItem.pedido_id || otroItem.pedidos?.id) === pedidoId &&
            !esItemEntregadoLocal(otroItem)
          )
        )
      })

    const { error: deleteError } = await supabase
      .from('listas_entrega')
      .delete()
      .eq('id', lista.id)

    if (deleteError) {
      setGuardando(false)
      setError(deleteError.message)
      return
    }

    if (pedidosParaLiberar.length > 0) {
      await Promise.all(
        pedidosParaLiberar.map((item) => {
          const pedidoId = item.pedido_id || item.pedidos?.id
          if (!pedidoId) return Promise.resolve()
          return supabase
            .from('pedidos')
            .update({ estado: estadoDisponibleEntrega(item.pedidos) })
            .eq('id', pedidoId)
        })
      )

      await supabase.from('historial_estados').insert(
        pedidosParaLiberar.map((item) => ({
          pedido_id: item.pedido_id || item.pedidos?.id,
          estado_anterior: item.pedidos?.estado || 'En camino',
          estado_nuevo: estadoDisponibleEntrega(item.pedidos),
          notas: `Lista de entrega eliminada: ${lista.nombre || lista.fecha}`,
        })).filter((historial) => historial.pedido_id)
      )
    }

    setGuardando(false)
    onDatosActualizados()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-white font-bold text-lg">Repartidores</h3>
          <p className="text-slate-500 text-sm">Usuarios de entrega y control operativo</p>
        </div>
        <button onClick={() => setMostrarForm(true)}
          className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg shadow-green-500/20">
          <span>+</span> Nuevo Repartidor
        </button>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-white font-bold">Reporte de entregas</h4>
            <p className="text-slate-500 text-xs mt-1">Supervisa entregas por fecha, repartidor y pedido</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={imprimirReporteRepartidores} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold">
              Imprimir reporte
            </button>
            <button onClick={onDatosActualizados} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold">
              Actualizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="text-slate-400 text-sm">Fecha</label>
            <input type="date" value={reporteFiltros.fecha}
              onChange={(e) => setReporteFiltros({ ...reporteFiltros, fecha: e.target.value })}
              className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          </div>
          <div>
            <label className="text-slate-400 text-sm">Repartidor</label>
            <select value={reporteFiltros.repartidor_id}
              onChange={(e) => setReporteFiltros({ ...reporteFiltros, repartidor_id: e.target.value })}
              className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
              <option value="">Todos</option>
              {repartidores.map((rep) => (
                <option key={rep.id} value={rep.id}>{rep.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-sm">Buscar</label>
            <input type="text" value={reporteFiltros.busqueda}
              onChange={(e) => setReporteFiltros({ ...reporteFiltros, busqueda: e.target.value })}
              placeholder="Tracking, cliente o destino"
              className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-7 gap-3 mb-4">
          <div className="bg-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs">Asignados</p>
            <p className="text-white text-2xl font-black">{entregasReporte.length}</p>
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
            <p className="text-green-400 text-xs">Entregados</p>
            <p className="text-green-400 text-2xl font-black">{entregadosReporte.length}</p>
          </div>
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
            <p className="text-yellow-400 text-xs">Pendientes</p>
            <p className="text-yellow-400 text-2xl font-black">{pendientesReporte.length}</p>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <p className="text-blue-400 text-xs">Avance</p>
            <p className="text-blue-400 text-2xl font-black">{progresoReporte}%</p>
          </div>
          <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-4">
            <p className="text-cyan-300 text-xs">Entregas hoy</p>
            <p className="text-cyan-300 text-2xl font-black">{entregasHoy.length}</p>
          </div>
          <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
            <p className="text-purple-300 text-xs">Listas cerradas</p>
            <p className="text-purple-300 text-2xl font-black">{listasCerradasReporte.length}</p>
          </div>
          <div className="bg-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs">Comprobantes</p>
            <p className="text-white text-2xl font-black">{comprobantesReporte}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-white font-bold">Pendientes por ruta</p>
                <p className="text-slate-500 text-xs">Lo que falta entregar agrupado por destino</p>
              </div>
              <span className="bg-yellow-500/10 text-yellow-300 px-3 py-1 rounded-full text-xs font-bold">{pendientesPorRuta.length} ruta(s)</span>
            </div>
            {pendientesPorRuta.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">No hay rutas pendientes con estos filtros</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {pendientesPorRuta.map((ruta) => (
                  <div key={ruta.ruta} className="bg-slate-900 rounded-lg p-3 border border-slate-700">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-white font-bold text-sm truncate">{ruta.ruta}</p>
                        <p className="text-slate-500 text-xs truncate">Repartidor: {ruta.repartidoresTexto}</p>
                        <p className="text-slate-500 text-xs truncate">Clientes: {ruta.clientesTexto}</p>
                      </div>
                      <span className="bg-yellow-500/20 text-yellow-300 rounded-full px-3 py-1 text-xs font-black">{ruta.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-white font-bold">Listas cerradas</p>
                <p className="text-slate-500 text-xs">Rutas terminadas y listas para reporte</p>
              </div>
              <span className="bg-green-500/10 text-green-300 px-3 py-1 rounded-full text-xs font-bold">{listasAbiertasReporte.length} abierta(s)</span>
            </div>
            {listasCerradasReporte.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">Todavia no hay listas cerradas con estos filtros</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {listasCerradasReporte.map((lista) => (
                  <div key={lista.id} className="bg-slate-900 rounded-lg p-3 border border-slate-700">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-white font-bold text-sm truncate">{lista.nombre || `Lista ${lista.fecha}`}</p>
                        <p className="text-slate-500 text-xs">{lista.repartidores?.nombre || 'Sin repartidor'} - {lista.fecha}</p>
                      </div>
                      <span className="bg-green-500/20 text-green-300 rounded-full px-3 py-1 text-xs font-bold">
                        {(lista.lista_entrega_pedidos || []).length} entregado(s)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 mb-4">
          {reportePorRepartidor.length === 0 ? (
            <div className="xl:col-span-3 bg-slate-800 rounded-xl border border-slate-700 p-4 text-center text-slate-400 text-sm">
              No hay listas creadas para resumir por repartidor
            </div>
          ) : reportePorRepartidor.map((rep) => (
            <div key={rep.id} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-white font-bold">{rep.nombre}</p>
                  <p className="text-slate-500 text-xs">{rep.listas.length} lista(s) asignada(s)</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${rep.activo !== false ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {rep.activo !== false ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-3 text-center">
                <div>
                  <p className="text-white font-black">{rep.total}</p>
                  <p className="text-slate-500 text-[11px]">Pedidos</p>
                </div>
                <div>
                  <p className="text-green-400 font-black">{rep.entregadas}</p>
                  <p className="text-slate-500 text-[11px]">Listos</p>
                </div>
                <div>
                  <p className="text-yellow-400 font-black">{rep.pendientes}</p>
                  <p className="text-slate-500 text-[11px]">Pend.</p>
                </div>
                <div>
                  <p className="text-blue-400 font-black">{rep.avance}%</p>
                  <p className="text-slate-500 text-[11px]">Avance</p>
                </div>
              </div>
              <div className="mt-3 h-2 bg-slate-900 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: `${rep.avance}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-x-auto">
          <table className="w-full min-w-max">
            <thead>
              <tr className="text-slate-500 text-xs uppercase border-b border-slate-700">
                <th className="text-left p-3">Pedido</th>
                <th className="text-left p-3">Cliente</th>
                <th className="text-left p-3">Lista</th>
                <th className="text-left p-3">Repartidor</th>
                <th className="text-left p-3">Proceso</th>
                <th className="text-left p-3">Pago</th>
                <th className="text-left p-3">Accion</th>
              </tr>
            </thead>
            <tbody>
              {entregasReporte.length === 0 ? (
                <tr><td colSpan="7" className="p-8 text-center text-slate-400">No hay entregas con esos filtros</td></tr>
                ) : entregasReporte.map((item) => {
                const entregado = esItemEntregadoLocal(item)
                return (
                  <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-700/40">
                    <td className="p-3">
                      <p className="text-white font-mono font-bold text-sm">{item.pedido?.tracking || '-'}</p>
                      <p className="text-slate-500 text-xs">{item.pedido?.quickbooks_invoice_number ? `QB ${item.pedido.quickbooks_invoice_number}` : item.pedido?.categoria || item.pedido?.quickbooks_line_item_name || '-'}</p>
                    </td>
                    <td className="p-3">
                      <p className="text-white text-sm font-medium">{nombreCompletoCliente(item.pedido?.clientes) || 'Sin cliente'}</p>
                      <p className="text-slate-500 text-xs">{destinoVisiblePedido(item.pedido) || item.pedido?.destino || 'Sin destino'}</p>
                    </td>
                    <td className="p-3">
                      <p className="text-slate-300 text-sm">{item.lista?.nombre || 'Lista de entrega'}</p>
                      <p className="text-slate-500 text-xs">{item.lista?.fecha || '-'}</p>
                    </td>
                    <td className="p-3 text-slate-300 text-sm">{item.repartidor?.nombre || 'Sin repartidor'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${entregado ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                        {estadoProcesoEntrega(item)}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300 text-sm font-bold">{pagoPedidoTexto(item.pedido)}</td>
                    <td className="p-3">
                      <button
                        onClick={() => abrirDetalleEntrega(item.pedido)}
                        className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                      >
                        {entregado ? 'Ver comprobante' : 'Ver pedido'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-white font-bold">Listas de entrega</h4>
            <p className="text-slate-500 text-xs mt-1">Controla varias listas por repartidor, ruta y avance de cada pedido</p>
          </div>
          <button onClick={() => setMostrarLista(!mostrarLista)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold">
            {mostrarLista ? 'Cerrar' : '+ Nueva lista'}
          </button>
        </div>

        {mostrarLista && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 mb-4">
            {error && <div className="bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl p-3 mb-4 text-sm">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-slate-400 text-sm">Repartidor *</label>
                <select value={listaForm.repartidor_id}
                  onChange={(e) => setListaForm({ ...listaForm, repartidor_id: e.target.value })}
                  className="w-full mt-1 p-3 bg-slate-900 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                  <option value="">Selecciona repartidor</option>
                  {repartidores.filter((rep) => rep.activo !== false).map((rep) => (
                    <option key={rep.id} value={rep.id}>{rep.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-sm">Fecha *</label>
                <input type="date" value={listaForm.fecha}
                  onChange={(e) => setListaForm({ ...listaForm, fecha: e.target.value })}
                  className="w-full mt-1 p-3 bg-slate-900 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
              </div>
            </div>

            <div className="mb-4">
              <label className="text-slate-400 text-sm">Notas de ruta</label>
              <input type="text" value={listaForm.notas}
                onChange={(e) => setListaForm({ ...listaForm, notas: e.target.value })}
                placeholder="Ej: ruta Roatan centro, entregar antes de las 4pm"
                className="w-full mt-1 p-3 bg-slate-900 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
            </div>

            <div className="border border-slate-700 rounded-xl overflow-hidden mb-4">
              <div className="bg-slate-900 px-4 py-3 flex items-center justify-between">
                <p className="text-white font-bold text-sm">Pedidos para llevar</p>
                <p className="text-green-400 text-xs font-bold">{pedidosSeleccionados.length} seleccionados</p>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-700">
                {pedidosDisponibles.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-6">No hay pedidos activos para asignar</p>
                ) : pedidosDisponibles.map((pedido) => (
                  <label key={pedido.id} className="flex items-center gap-3 p-3 hover:bg-slate-700/50 cursor-pointer">
                    <input type="checkbox"
                      checked={pedidosSeleccionados.includes(pedido.id)}
                      onChange={() => togglePedidoLista(pedido.id)}
                      className="w-4 h-4 accent-green-500" />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-mono font-bold">{pedido.tracking}</p>
                      <p className="text-slate-400 text-xs truncate">{nombreCompletoCliente(pedido.clientes) || 'Sin cliente'} - {destinoVisiblePedido(pedido) || pedido.destino || 'Sin destino'}</p>
                    </div>
                    <span className="text-blue-400 text-xs">{pedido.estado}</span>
                  </label>
                ))}
              </div>
            </div>

            <button onClick={crearListaEntrega} disabled={guardando}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">
              {guardando ? 'Guardando lista...' : 'Crear lista y asignar pedidos'}
            </button>
          </div>
        )}

        <div className="space-y-3">
          {listasOrdenadasOperacion.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-5">No hay listas activas o entregadas recientes con esos filtros</p>
          ) : listasOrdenadasOperacion.map((lista) => {
            const itemsLista = lista.lista_entrega_pedidos || []
            const entregadosLista = itemsLista.filter(esItemEntregadoLocal).length
            const avanceLista = itemsLista.length ? Math.round((entregadosLista / itemsLista.length) * 100) : 0
            return (
              <div key={lista.id} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 mb-3">
                  <div>
                    <p className="text-white font-bold">{lista.nombre || `Lista ${lista.fecha}`}</p>
                    <p className="text-slate-400 text-xs">{lista.repartidores?.nombre || 'Repartidor sin nombre'} - {lista.fecha} - {lista.estado || 'pendiente'}</p>
                    <p className="text-slate-500 text-xs">Creada: {fechaHoraLista(lista.created_at)} - Actualizada: {fechaHoraLista(lista.updated_at)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="bg-blue-500/20 text-blue-400 rounded-full px-3 py-1 text-xs font-bold">
                      {itemsLista.length} pedido(s)
                    </span>
                    <span className="bg-green-500/20 text-green-400 rounded-full px-3 py-1 text-xs font-bold">
                      {avanceLista}% entregado
                    </span>
                    {entregadosLista === 0 ? (
                      <button onClick={() => eliminarListaEntrega(lista)} disabled={guardando}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-full px-3 py-1 text-xs font-bold disabled:opacity-50">
                        Eliminar lista
                      </button>
                    ) : (
                      <span className="bg-slate-900 text-slate-400 rounded-full px-3 py-1 text-xs font-bold">
                        Reporte 24h
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden mb-3">
                  <div className="h-full bg-green-500 rounded-full" style={{ width: `${avanceLista}%` }} />
                </div>
                {lista.notas && <p className="text-slate-400 text-xs mb-3">{lista.notas}</p>}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                  {itemsLista.length === 0 ? (
                    <p className="xl:col-span-2 text-slate-400 text-sm text-center py-4">Esta lista no tiene pedidos asignados</p>
                  ) : itemsLista.map((item) => {
                    const entregado = esItemEntregadoLocal(item)
                    return (
                      <div key={item.id} className="bg-slate-900 rounded-lg p-3 border border-slate-700">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-white text-sm font-mono font-bold">{item.pedidos?.tracking || 'Pedido'}</p>
                            <p className="text-slate-300 text-xs truncate">{nombreCompletoCliente(item.pedidos?.clientes) || 'Sin cliente'}</p>
                            <p className="text-slate-500 text-xs truncate">{destinoVisiblePedido(item.pedidos) || item.pedidos?.destino || 'Sin destino'}</p>
                          </div>
                          <span className={`shrink-0 px-2 py-1 rounded-full text-xs font-bold ${entregado ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                            {estadoProcesoEntrega(item)}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 mt-3 text-xs">
                          <div className="bg-slate-800 rounded-lg p-2">
                            <p className="text-slate-500">Categoria</p>
                            <p className="text-slate-200 font-bold truncate">{item.pedidos?.categoria || item.pedidos?.quickbooks_line_item_name || '-'}</p>
                          </div>
                          <div className="bg-slate-800 rounded-lg p-2">
                            <p className="text-slate-500">Contenido</p>
                            <p className="text-slate-200 font-bold truncate">{item.pedidos?.notas || item.pedidos?.quickbooks_line_item_name || '-'}</p>
                          </div>
                          <div className="bg-slate-800 rounded-lg p-2">
                            <p className="text-slate-500">Pago</p>
                            <p className="text-slate-200 font-bold truncate">{pagoPedidoTexto(item.pedidos)}</p>
                          </div>
                          <div className="bg-slate-800 rounded-lg p-2">
                            <p className="text-slate-500">Factura / tel.</p>
                            <p className="text-slate-200 font-bold truncate">{item.pedidos?.quickbooks_invoice_number || '-'} / {item.pedidos?.clientes?.telefono || '-'}</p>
                          </div>
                          <div className="bg-slate-800 rounded-lg p-2 sm:col-span-2 xl:col-span-4">
                            <p className="text-slate-500">Control</p>
                            <p className="text-slate-200 font-bold">
                              Asignado: {fechaHoraLista(item.created_at)} - Estado pedido: {item.pedidos?.estado || item.estado || '-'} - Entrega: {fechaHoraLista(item.pedidos?.fecha_entrega)}
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-3">
                          <button onClick={() => abrirDetalleEntrega(item.pedidos)}
                            className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold">
                            Ver pedido
                          </button>
                          {!entregado && (
                            <button onClick={() => quitarPedidoDeLista(lista, item)}
                              className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold">
                              Quitar
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {mostrarForm && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-white font-bold">Crear repartidor</h4>
              <p className="text-slate-500 text-xs mt-1">Se creara usuario de login y registro operativo</p>
            </div>
            <button onClick={() => setMostrarForm(false)} className="text-slate-400 hover:text-white text-xl">×</button>
          </div>

          {error && <div className="bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl p-3 mb-4 text-sm">{error}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 text-sm">Nombre *</label>
              <input type="text" value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej: Juan Perez"
                className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
            </div>
            <div>
              <label className="text-slate-400 text-sm">Telefono</label>
              <input type="text" value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="+504..."
                className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
            </div>
            <div>
              <label className="text-slate-400 text-sm">Email de acceso *</label>
              <input type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="repartidor@empresa.com"
                className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
            </div>
            <div>
              <label className="text-slate-400 text-sm">Contrasena temporal *</label>
              <input type="text" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimo 8 caracteres"
                className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
            </div>
          </div>

          <div className="flex gap-3 mt-5">
            <button onClick={() => setMostrarForm(false)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl">Cancelar</button>
            <button onClick={crearRepartidor} disabled={guardando}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">
              {guardando ? 'Creando...' : 'Crear Repartidor'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
        <table className="w-full min-w-max">
          <thead>
            <tr className="text-slate-500 text-xs uppercase border-b border-slate-800">
              <th className="text-left p-4">Nombre</th>
              <th className="text-left p-4">Email</th>
              <th className="text-left p-4">Telefono</th>
              <th className="text-left p-4">Estado</th>
              <th className="text-left p-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {repartidores.length === 0 ? (
              <tr><td colSpan="5" className="p-8 text-center text-slate-400">No hay repartidores registrados</td></tr>
            ) : repartidores.map((rep) => (
              <tr key={rep.id} className="border-b border-slate-800">
                <td className="p-4 text-white font-medium">{rep.nombre}</td>
                <td className="p-4 text-slate-400">{rep.email}</td>
                <td className="p-4 text-slate-400">{rep.telefono || '—'}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${rep.activo ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {rep.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <button onClick={() => setRepartidorEditando({ ...rep })}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold">
                      Editar
                    </button>
                    <button onClick={() => cambiarEstadoRepartidor(rep)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${rep.activo ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'}`}>
                      {rep.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {repartidorEditando && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-white font-bold text-lg">Editar repartidor</h3>
                <p className="text-slate-500 text-xs">{repartidorEditando.email}</p>
              </div>
              <button onClick={() => setRepartidorEditando(null)} className="text-slate-400 hover:text-white text-xl">x</button>
            </div>

            {error && <div className="bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl p-3 mb-4 text-sm">{error}</div>}

            <div className="space-y-4">
              <div>
                <label className="text-slate-400 text-sm">Nombre *</label>
                <input type="text" value={repartidorEditando.nombre || ''}
                  onChange={(e) => setRepartidorEditando({ ...repartidorEditando, nombre: e.target.value })}
                  className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
              </div>
              <div>
                <label className="text-slate-400 text-sm">Telefono</label>
                <input type="text" value={repartidorEditando.telefono || ''}
                  onChange={(e) => setRepartidorEditando({ ...repartidorEditando, telefono: e.target.value })}
                  className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
              </div>
              <label className="flex items-center gap-2 text-slate-300 text-sm">
                <input type="checkbox" checked={repartidorEditando.activo !== false}
                  onChange={(e) => setRepartidorEditando({ ...repartidorEditando, activo: e.target.checked })}
                  className="w-4 h-4 accent-green-500" />
                Repartidor activo
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setRepartidorEditando(null)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl">Cancelar</button>
              <button onClick={guardarRepartidorEditado} disabled={guardando}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

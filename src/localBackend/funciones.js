// Equivalente local de las Edge Functions de Supabase (supabase/functions/*).
// Se instala un interceptor de fetch: las llamadas a `${supabaseUrl}/functions/v1/<nombre>`
// se resuelven aqui mismo, contra localStorage, sin salir a internet.

import { crearConsulta } from './consultas'
import { usuarioDesdeToken, crearAuthLocal } from './auth'
import { filasDe } from './almacen'

export const URL_LOCAL = 'local://shipcore'

const auth = crearAuthLocal()
const desde = (tabla) => crearConsulta(tabla)

const ROLES_PERMITIDOS = new Set(['admin', 'asistente', 'bodega', 'repartidor'])

const ok = (payload) => ({ estado: 200, cuerpo: payload })
const falla = (mensaje, estado = 400) => ({ estado, cuerpo: { error: mensaje } })

const rolDe = (usuario) => String(usuario?.user_metadata?.rol || '').toLowerCase()

const repartidorDeSesion = async (usuario) => {
  const { data } = await desde('repartidores')
    .select('*')
    .or(`auth_user_id.eq.${usuario.id},email.eq.${usuario.email || ''}`)
    .maybeSingle()
  return data
}

// --------------------------------------------------------------- funciones

const administrarUsuarios = async (usuario, cuerpo) => {
  if (rolDe(usuario) !== 'admin') return falla('Solo admin puede administrar usuarios', 403)

  const accion = String(cuerpo?.action || 'guardar').trim().toLowerCase()

  if (accion === 'listar') {
    const { data } = await auth.admin.listUsers()
    const usuarios = data.users
      .map((item) => {
        const metadata = item.user_metadata || {}
        const rol = String(metadata.rol || '').toLowerCase()
        if (!ROLES_PERMITIDOS.has(rol)) return null
        return {
          id: item.id,
          email: item.email,
          nombre: metadata.nombre || item.email,
          telefono: metadata.telefono || '',
          rol,
          ubicacion: metadata.ubicacion || '',
          activo: metadata.activo !== false,
          creado: item.created_at,
          ultimo_ingreso: item.last_sign_in_at,
        }
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          String(a.rol).localeCompare(String(b.rol)) || String(a.nombre).localeCompare(String(b.nombre)),
      )

    return ok({ usuarios })
  }

  if (accion === 'eliminar') {
    const id = String(cuerpo?.id || '').trim()
    if (!id) return falla('Falta el usuario a eliminar')
    if (id === usuario.id) return falla('No puedes eliminar tu propio login activo')

    const { data: objetivo, error } = await auth.admin.getUserById(id)
    if (error || !objetivo.user) return falla('Usuario no encontrado', 404)

    const correo = objetivo.user.email || ''
    await desde('repartidores').delete().eq('auth_user_id', id)
    if (correo) await desde('repartidores').delete().eq('email', correo)

    const { error: errorBorrado } = await auth.admin.deleteUser(id)
    if (errorBorrado) return falla(errorBorrado.message)

    return ok({ ok: true })
  }

  const id = String(cuerpo?.id || '').trim()
  const nombre = String(cuerpo?.nombre || '').trim()
  const telefono = String(cuerpo?.telefono || '').trim()
  const email = String(cuerpo?.email || '').trim().toLowerCase()
  const password = String(cuerpo?.password || '').trim()
  const rolSolicitado = String(cuerpo?.rol || 'asistente').trim().toLowerCase()
  const ubicacion = String(cuerpo?.ubicacion || '').trim()
  const activo = cuerpo?.activo !== false

  if (!ROLES_PERMITIDOS.has(rolSolicitado)) return falla('Rol no permitido')
  if (!nombre || !email || (!id && !password)) {
    return falla('Nombre, email y contrasena son obligatorios para crear usuario')
  }
  if (password && password.length < 8) return falla('La contrasena debe tener al menos 8 caracteres')

  const metadata = {
    rol: rolSolicitado,
    nombre,
    telefono,
    ubicacion: rolSolicitado === 'bodega' ? ubicacion || 'Honduras' : '',
    activo,
  }

  let usuarioAuth = null

  if (id) {
    const cambios = { email, user_metadata: metadata }
    if (password) cambios.password = password
    const { data, error } = await auth.admin.updateUserById(id, cambios)
    if (error) return falla(error.message)
    usuarioAuth = data.user
  } else {
    const { data, error } = await auth.admin.createUser({ email, password, user_metadata: metadata })
    usuarioAuth = data?.user

    if (error) {
      const { data: lista } = await auth.admin.listUsers()
      const existente = lista.users.find((item) => item.email?.toLowerCase() === email)
      if (!existente) return falla(error.message || 'No se pudo crear el usuario')

      const { data: actualizado, error: errorActualizar } = await auth.admin.updateUserById(existente.id, {
        ...(password ? { password } : {}),
        user_metadata: { ...existente.user_metadata, ...metadata },
      })
      if (errorActualizar) return falla(errorActualizar.message)
      usuarioAuth = actualizado.user
    }
  }

  if (!usuarioAuth) return falla('No se pudo guardar el usuario')

  if (rolSolicitado === 'repartidor') {
    await desde('repartidores').upsert(
      { auth_user_id: usuarioAuth.id, nombre, telefono, email, activo },
      { onConflict: 'email' },
    )
  }

  return ok({
    usuario: {
      id: usuarioAuth.id,
      email: usuarioAuth.email,
      nombre,
      telefono,
      rol: rolSolicitado,
      ubicacion: metadata.ubicacion,
      activo,
    },
  })
}

const crearAsistente = async (usuario, cuerpo) => {
  if (rolDe(usuario) !== 'admin') return falla('Solo admin puede crear asistentes', 403)

  const nombre = String(cuerpo?.nombre || '').trim()
  const telefono = String(cuerpo?.telefono || '').trim()
  const email = String(cuerpo?.email || '').trim().toLowerCase()
  const password = String(cuerpo?.password || '').trim()

  if (!nombre || !email || !password) return falla('Nombre, email y contrasena son obligatorios')
  if (password.length < 8) return falla('La contrasena debe tener al menos 8 caracteres')

  const { data, error } = await auth.admin.createUser({
    email,
    password,
    user_metadata: { rol: 'asistente', nombre, telefono, activo: true },
  })

  if (error) return falla('Ese correo ya tiene un login creado')

  await desde('usuarios').upsert({ nombre, email, rol: 'asistente' }, { onConflict: 'email' })

  return ok({ usuario: { id: data.user.id, email: data.user.email, nombre, telefono, rol: 'asistente' } })
}

const crearRepartidor = async (usuario, cuerpo) => {
  const rol = rolDe(usuario)
  if (rol !== 'admin' && rol !== 'asistente') return falla('No autorizado para crear repartidores', 403)

  const nombre = String(cuerpo?.nombre || '').trim()
  const telefono = String(cuerpo?.telefono || '').trim()
  const email = String(cuerpo?.email || '').trim().toLowerCase()
  const password = String(cuerpo?.password || '').trim()

  if (!nombre || !email || !password) return falla('Nombre, email y contrasena son obligatorios')
  if (password.length < 8) return falla('La contrasena debe tener al menos 8 caracteres')

  const metadata = { rol: 'repartidor', nombre, telefono, activo: true }
  const { data, error } = await auth.admin.createUser({ email, password, user_metadata: metadata })

  let usuarioAuth = data?.user

  if (error) {
    const { data: lista } = await auth.admin.listUsers()
    const existente = lista.users.find((item) => item.email?.toLowerCase() === email)
    if (!existente) return falla(error.message || 'No se pudo crear el usuario')

    const { data: actualizado, error: errorActualizar } = await auth.admin.updateUserById(existente.id, {
      password,
      user_metadata: { ...existente.user_metadata, ...metadata },
    })
    if (errorActualizar) return falla(errorActualizar.message)
    usuarioAuth = actualizado.user
  }

  const { data: repartidor, error: errorRepartidor } = await desde('repartidores')
    .upsert(
      { auth_user_id: usuarioAuth.id, nombre, telefono: telefono || null, email, activo: true },
      { onConflict: 'email' },
    )
    .select()
    .single()

  if (errorRepartidor) return falla(errorRepartidor.message)

  return ok({ repartidor })
}

const eliminarCliente = async (usuario, cuerpo) => {
  const rol = rolDe(usuario)
  if (rol !== 'admin' && rol !== 'asistente') return falla('No autorizado para eliminar clientes', 403)

  const clienteId = String(cuerpo?.cliente_id || '').trim()
  if (!clienteId) return falla('cliente_id es obligatorio')

  const { count } = await desde('pedidos').select('id', { count: 'exact', head: true }).eq('cliente_id', clienteId)
  if ((count || 0) > 0) {
    return falla('No se puede borrar un cliente que tiene pedidos. Borra o mueve esos pedidos primero.')
  }

  const { error } = await desde('clientes').delete().eq('id', clienteId)
  if (error) return falla(error.message)

  return ok({ ok: true })
}

const eliminarPedido = async (usuario, cuerpo) => {
  const rol = rolDe(usuario)
  if (rol !== 'admin' && rol !== 'asistente') return falla('No autorizado para eliminar pedidos', 403)

  const pedidoId = String(cuerpo?.pedido_id || '').trim()
  if (!pedidoId) return falla('pedido_id es obligatorio')

  const { data: pedido } = await desde('pedidos')
    .select('id, tracking, quickbooks_invoice_id, quickbooks_line_id')
    .eq('id', pedidoId)
    .maybeSingle()

  if (pedido?.quickbooks_invoice_id) {
    await desde('quickbooks_paquetes_ignorados').upsert(
      {
        quickbooks_invoice_id: String(pedido.quickbooks_invoice_id),
        quickbooks_line_id: String(pedido.quickbooks_line_id || ''),
        tracking: pedido.tracking || null,
        motivo: 'Eliminado manualmente en ShipCore',
      },
      { onConflict: 'quickbooks_invoice_id,quickbooks_line_id' },
    )
  }

  await desde('comprobantes_entrega').delete().eq('pedido_id', pedidoId)
  await desde('lista_entrega_pedidos').delete().eq('pedido_id', pedidoId)
  await desde('historial_estados').delete().eq('pedido_id', pedidoId)

  const { error } = await desde('pedidos').delete().eq('id', pedidoId)
  if (error) return falla(error.message)

  return ok({ ok: true })
}

const confirmarEntrega = async (usuario, cuerpo) => {
  const pedidoId = String(cuerpo?.pedido_id || '').trim()
  const recibidoPor = String(cuerpo?.recibido_por || '').trim()
  const telefonoRecibe = String(cuerpo?.telefono_recibe || '').trim()
  const firma = String(cuerpo?.firma || '').trim()
  const fotosCuerpo = Array.isArray(cuerpo?.fotos) ? cuerpo.fotos : []

  if (!pedidoId || !recibidoPor || !firma) {
    return falla('Pedido, recibido por y firma son obligatorios')
  }

  const repartidor = await repartidorDeSesion(usuario)
  if (!repartidor) return falla('No encontre el repartidor de esta sesion', 403)

  const { data: pedido } = await desde('pedidos').select('id, estado').eq('id', pedidoId).maybeSingle()
  if (!pedido) return falla('Pedido no encontrado', 404)

  const { data: asignaciones } = await desde('lista_entrega_pedidos')
    .select('id, lista_id, listas_entrega!inner(repartidor_id)')
    .eq('pedido_id', pedidoId)
    .eq('listas_entrega.repartidor_id', repartidor.id)

  const entregadoEn = new Date().toISOString()

  // Sin Storage de Supabase, la firma y las fotos se guardan como data URL dentro del comprobante.
  const fotos = fotosCuerpo
    .filter((foto) => String(foto?.data || '').startsWith('data:image'))
    .map((foto, indice) => ({
      nombre: foto?.nombre ? String(foto.nombre).trim() : null,
      url: String(foto.data),
      path: `local/fotos/${pedidoId}-${indice + 1}`,
    }))

  const comprobante = {
    tipo: 'entrega_repartidor',
    repartidor: repartidor.nombre || 'Repartidor',
    repartidor_id: repartidor.id,
    recibido_por: recibidoPor,
    telefono_recibe: telefonoRecibe,
    firma_url: firma.startsWith('data:image') ? firma : null,
    firma_path: firma.startsWith('data:image') ? `local/firmas/${pedidoId}` : null,
    fotos,
    foto_nombre: fotos[0]?.nombre || null,
    foto_url: fotos[0]?.url || null,
    foto_path: fotos[0]?.path || null,
    entregado_at: entregadoEn,
  }

  const { error: errorPedido } = await desde('pedidos')
    .update({ estado: 'Entregado', fecha_entrega: entregadoEn, recibido_por: recibidoPor, updated_at: entregadoEn })
    .eq('id', pedidoId)
  if (errorPedido) return falla(errorPedido.message)

  const { error: errorHistorial } = await desde('historial_estados').insert({
    pedido_id: pedidoId,
    estado_anterior: pedido.estado,
    estado_nuevo: 'Entregado',
    notas: JSON.stringify(comprobante),
  })
  if (errorHistorial) return falla(errorHistorial.message)

  // Registro liviano en comprobantes_entrega (las imagenes viven en el historial para no duplicarlas).
  await desde('comprobantes_entrega').insert({
    pedido_id: pedidoId,
    lista_id: asignaciones?.[0]?.lista_id || null,
    recibido_por: recibidoPor,
    telefono_recibe: telefonoRecibe,
    firma: null,
    foto_nombre: fotos[0]?.nombre || null,
    notas: null,
    repartidor_email: usuario.email || null,
  })

  await desde('lista_entrega_pedidos')
    .update({ estado: 'entregado', estado_entrega: 'entregado', entregado_at: entregadoEn })
    .eq('pedido_id', pedidoId)

  const listaIds = [...new Set((asignaciones || []).map((item) => item.lista_id).filter(Boolean))]

  for (const listaId of listaIds) {
    const { data: itemsLista } = await desde('lista_entrega_pedidos')
      .select('estado, pedidos(estado)')
      .eq('lista_id', listaId)

    const quedanPendientes = (itemsLista || []).some(
      (item) => item.estado !== 'entregado' && item.pedidos?.estado !== 'Entregado',
    )

    if (!quedanPendientes) {
      await desde('listas_entrega').update({ estado: 'completada' }).eq('id', listaId)
    }
  }

  return ok({ ok: true, comprobante })
}

const extraerComprobante = (registros, pedido) => {
  const comprobante = registros
    .map((item) => {
      try {
        const parsed = JSON.parse(item.notas || '{}')
        return parsed.tipo === 'entrega_repartidor' ? { ...parsed, historial_at: item.fecha } : null
      } catch (e) {
        return null
      }
    })
    .find(Boolean)

  if (comprobante) return comprobante

  if (pedido.recibido_por || pedido.fecha_entrega) {
    return {
      tipo: 'entrega_respaldo',
      recibido_por: pedido.recibido_por || '',
      telefono_recibe: '',
      entregado_at: pedido.fecha_entrega || null,
      historial_at: pedido.fecha_entrega || null,
      sin_detalle_completo: true,
    }
  }

  return null
}

const obtenerComprobante = async (usuario, cuerpo) => {
  const pedidoId = String(cuerpo?.pedido_id || '').trim()
  if (!pedidoId) return falla('Pedido es obligatorio')

  const rol = rolDe(usuario)
  const puedeVerTodo = rol === 'admin' || rol === 'asistente' || rol === 'bodega'

  const { data: pedido } = await desde('pedidos')
    .select('id, estado, recibido_por, fecha_entrega')
    .eq('id', pedidoId)
    .maybeSingle()

  if (!pedido) return falla('Pedido no encontrado', 404)

  if (!puedeVerTodo) {
    if (rol !== 'repartidor') return falla('No autorizado para ver este comprobante', 403)

    const repartidor = await repartidorDeSesion(usuario)
    if (!repartidor) return falla('No encontre el repartidor de esta sesion', 403)

    const { data: asignacion } = await desde('lista_entrega_pedidos')
      .select('id, listas_entrega!inner(repartidor_id)')
      .eq('pedido_id', pedidoId)
      .eq('listas_entrega.repartidor_id', repartidor.id)
      .limit(1)

    if (!asignacion?.length) return falla('Este comprobante no pertenece a tu ruta', 403)
  }

  const { data: historial } = await desde('historial_estados')
    .select('notas, fecha')
    .eq('pedido_id', pedidoId)
    .order('fecha', { ascending: false })
    .limit(30)

  return ok({ comprobante: extraerComprobante(historial || [], pedido) })
}

const quickbooksNoDisponible = async () =>
  falla(
    'QuickBooks no esta disponible en el modo local: necesita un servidor con las credenciales de Intuit. ' +
      'Configura las variables de Supabase para volver a habilitarlo.',
    501,
  )

const FUNCIONES = {
  'administrar-usuarios': administrarUsuarios,
  'crear-asistente': crearAsistente,
  'crear-repartidor': crearRepartidor,
  'eliminar-cliente': eliminarCliente,
  'eliminar-pedido': eliminarPedido,
  'confirmar-entrega': confirmarEntrega,
  'obtener-comprobante': obtenerComprobante,
  'quickbooks-auth-url': quickbooksNoDisponible,
  'quickbooks-callback': quickbooksNoDisponible,
  'quickbooks-crear-factura': quickbooksNoDisponible,
  'quickbooks-reiniciar-pedidos': quickbooksNoDisponible,
  'quickbooks-sincronizar-clientes': quickbooksNoDisponible,
  'quickbooks-sincronizar-facturas': quickbooksNoDisponible,
  'quickbooks-webhook': quickbooksNoDisponible,
}

export const invocarFuncionLocal = async (nombre, cuerpo, token) => {
  const funcion = FUNCIONES[nombre]
  if (!funcion) return falla(`La funcion ${nombre} no existe en el modo local`, 404)

  const usuario = usuarioDesdeToken(token)
  if (!usuario) return falla('Sesion invalida', 401)
  if (usuario.user_metadata?.activo === false) return falla('Este login esta desactivado', 403)

  try {
    return await funcion(usuario, cuerpo || {})
  } catch (error) {
    return falla(error?.message || 'Error inesperado en la funcion local', 500)
  }
}

// ------------------------------------------------- interceptor de fetch

const construirRespuesta = (estado, cuerpo) => {
  const texto = JSON.stringify(cuerpo)

  if (typeof Response === 'function') {
    return new Response(texto, {
      status: estado,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return {
    ok: estado >= 200 && estado < 300,
    status: estado,
    statusText: estado === 200 ? 'OK' : 'Error',
    json: async () => JSON.parse(texto),
    text: async () => texto,
  }
}

const leerAutorizacion = (opciones) => {
  const cabeceras = opciones?.headers || {}
  const valor =
    typeof cabeceras.get === 'function'
      ? cabeceras.get('Authorization')
      : cabeceras.Authorization || cabeceras.authorization
  return String(valor || '').replace(/^Bearer\s+/i, '')
}

export const instalarFuncionesLocales = () => {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') return
  if (window.__shipcoreFetchLocalInstalado) return

  const fetchOriginal = window.fetch.bind(window)
  window.__shipcoreFetchLocalInstalado = true

  window.fetch = async (entrada, opciones = {}) => {
    const url = typeof entrada === 'string' ? entrada : entrada?.url || ''
    const prefijo = `${URL_LOCAL}/functions/v1/`

    if (!url.startsWith(prefijo)) return fetchOriginal(entrada, opciones)

    const nombre = url.slice(prefijo.length).split('?')[0]
    let cuerpo = {}
    try {
      cuerpo = opciones?.body ? JSON.parse(opciones.body) : {}
    } catch (e) {
      cuerpo = {}
    }

    const { estado, cuerpo: respuesta } = await invocarFuncionLocal(nombre, cuerpo, leerAutorizacion(opciones))
    return construirRespuesta(estado, respuesta)
  }
}

// Se exporta para depurar desde la consola.
export const tablasLocales = filasDe

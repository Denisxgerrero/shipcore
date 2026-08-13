import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const DEFAULT_DESTINO = '🇭🇳 Roatán'
const DEFAULT_ENVIO = '✈️ Aéreo (~5 días)'

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return json({ error: 'Metodo no permitido' }, 405)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SERVICE_ROLE_KEY')
    const clientId = Deno.env.get('QB_CLIENT_ID')
    const clientSecret = Deno.env.get('QB_CLIENT_SECRET')

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !clientId || !clientSecret) {
      return json({ error: 'Faltan variables de entorno' }, 500)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'No autorizado' }, 401)

    // Llamada interna desde el webhook (usa service role key directamente)
    const esLlamadaInterna = authHeader === `Bearer ${serviceRoleKey}`
    if (!esLlamadaInterna) {
      const supabaseUser = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      })
      const { data: userData, error: userError } = await supabaseUser.auth.getUser()
      if (userError || !userData.user) return json({ error: 'Sesion invalida' }, 401)
      if (!puedeOperarQuickBooks(userData.user.user_metadata?.rol)) {
        return json({ error: 'Solo admin o asistente puede sincronizar QuickBooks' }, 403)
      }
    }

    const body = await req.json().catch(() => ({}))
    const fechaDesdeSolicitada = fechaValidaQuickBooks(body?.fecha_desde) || null
    const esWebhook = Boolean(body?.webhook_sync)

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const conexion = await obtenerConexionValida(supabaseAdmin, clientId, clientSecret)
    if ('error' in conexion) return json({ error: conexion.error }, 400)
    let fechaDesdeConexion = fechaValidaQuickBooks(conexion.sync_from_date) || null
    let fechaHoraDesdeConexion = fechaHoraValidaQuickBooks(conexion.sync_from_at) || null

    if (!fechaHoraDesdeConexion) {
      const ahoraConexion = new Date().toISOString()
      fechaDesdeConexion = ahoraConexion.slice(0, 10)
      fechaHoraDesdeConexion = fechaHoraValidaQuickBooks(ahoraConexion) || ahoraConexion
      await supabaseAdmin
        .from('quickbooks_conexiones')
        .update({
          sync_from_date: fechaDesdeConexion,
          sync_from_at: ahoraConexion,
          updated_at: ahoraConexion,
        })
        .eq('id', 'default')

      return json({
        ok: true,
        sync_inicializado: true,
        mensaje: 'Inicio de sincronizacion registrado. No se importaron facturas anteriores.',
        fecha_desde: fechaDesdeConexion,
        sync_from_date: fechaDesdeConexion,
        sync_from_at: fechaHoraDesdeConexion,
        total_quickbooks: 0,
        facturas_conectadas: 0,
        clientes_creados: 0,
        clientes_actualizados: 0,
        paquetes_creados: 0,
        paquetes_actualizados: 0,
        clientes_sin_direccion: 0,
        clientes_sin_coordenadas: 0,
        facturas_sin_cliente: 0,
        adjuntos_encontrados: 0,
        adjuntos_sin_imagen: 0,
        errores: [],
      })
    }
    // Si el admin pide una fecha anterior (recuperación), se respeta sin limitarla al sync_from_date
    const esRecuperacion = esWebhook || Boolean(fechaDesdeSolicitada && fechaDesdeSolicitada < (fechaDesdeConexion || '9999'))
    const fechaDesde = esRecuperacion ? fechaDesdeSolicitada : fechaMayorQuickBooks(fechaDesdeSolicitada, fechaDesdeConexion)

    const baseUrl = conexion.environment === 'production'
      ? 'https://quickbooks.api.intuit.com'
      : 'https://sandbox-quickbooks.api.intuit.com'
    const companyUrl = `${baseUrl}/v3/company/${conexion.realm_id}`
    const accessToken = conexion.access_token

    const invoicesRaw = await obtenerFacturasQuickBooks(companyUrl, accessToken, fechaDesde)
    const recibosRaw = await obtenerRecibosVentaQuickBooks(companyUrl, accessToken, fechaDesde)
    const invoices = [...invoicesRaw, ...recibosRaw]
    const syncAt = new Date().toISOString()
    let clientesCreados = 0
    let clientesActualizados = 0
    let paquetesCreados = 0
    let paquetesActualizados = 0
    let facturasConectadas = 0
    let clientesSinDireccion = 0
    let clientesSinCoordenadas = 0
    let adjuntosEncontrados = 0
    let adjuntosSinImagen = 0
    let facturasSinCliente = 0
    let lineasOmitidas = 0
    const errores: string[] = []
    const { data: ignoradosData } = await supabaseAdmin
      .from('quickbooks_paquetes_ignorados')
      .select('quickbooks_invoice_id, quickbooks_line_id')
    const ignorados = new Set(
      (ignoradosData || []).map((item: Record<string, any>) =>
        `${String(item.quickbooks_invoice_id || '')}|${String(item.quickbooks_line_id || '')}`
      )
    )

    for (const invoice of invoices) {
      const qbCustomer = await obtenerClienteQuickBooks(companyUrl, accessToken, invoice.CustomerRef?.value)
      if (clienteQuickBooksInactivo(qbCustomer, invoice.CustomerRef)) {
        facturasSinCliente += 1
        continue
      }
      const customer = await obtenerOConectarCliente(supabaseAdmin, invoice.CustomerRef, qbCustomer)
      if (customer.created) clientesCreados += 1
      if (customer.updated) clientesActualizados += 1
      if (!customer.data?.id) {
        facturasSinCliente += 1
        errores.push(`Factura ${invoice.DocNumber || invoice.Id}: no pude conectar el cliente`)
        continue
      }
      if (!customer.data?.direccion) clientesSinDireccion += 1
      if (!customer.data?.latitud || !customer.data?.longitud) clientesSinCoordenadas += 1

      const lineas = extraerLineas(invoice)
      const lineasParaPaquetes = lineas.length > 0 ? lineas : [lineaFallback(invoice)]
      const estadoQb = estadoQuickBooks(invoice)
      const direccionFactura = direccionDestinoFactura(invoice, qbCustomer)
      const destinoFactura = destinoPedidoDesdeDireccion(direccionFactura)
      const coordenadasDestino = direccionFactura ? await geocodificarDireccionConPais(direccionFactura) : null
      const adjuntos = await obtenerAdjuntosFactura(companyUrl, accessToken, invoice.Id)
      adjuntosEncontrados += adjuntos.length
      adjuntosSinImagen += adjuntos.filter((adjunto: Record<string, any>) => !esImagenAdjunto(adjunto)).length
      const trackingBase = await obtenerTrackingBase(supabaseAdmin, invoice)
      const existentes = await obtenerPedidosPorFactura(supabaseAdmin, invoice)
      const existentesPorLinea = new Map(
        (existentes || [])
          .map((pedido: Record<string, any>) => [String(pedido.quickbooks_line_id || ''), pedido])
          .filter(([lineId]) => lineId)
      )
      const usados = new Set<string>()
      let paquetesFactura = 0

      for (let index = 0; index < lineasParaPaquetes.length; index += 1) {
        const linea = lineasParaPaquetes[index]
        if (
          ignorados.has(`${String(invoice.Id || '')}|${String(linea.line_id || '')}`) ||
          ignorados.has(`${String(invoice.Id || '')}|${String(linea.base_line_id || '')}`)
        ) continue

        // Saltar líneas de comisión/cargo — no son paquetes físicos
        if (esLineaSinPaquete(linea)) {
          lineasOmitidas += 1
          continue
        }

        const tracking = lineasParaPaquetes.length > 1 ? `${trackingBase}-${letra(index)}` : trackingBase
        const categoriaQuickBooks = categoriaPedidoQuickBooks(linea)
        const descripcionOperativa = descripcionPedidoQuickBooks(invoice, linea, qbCustomer)
        const textoParaInstrucciones = textoInstruccionesQuickBooks(invoice, linea, qbCustomer)
        const entregaRoatan = extraerEntregaRoatan(textoParaInstrucciones)
        const notasOperacion = notasOperacionFactura({
          direccionFactura,
          coordenadasDestino,
          textoInstrucciones: textoParaInstrucciones,
          entregaRoatan,
        })
        await asegurarCategoriaShipCore(supabaseAdmin, categoriaQuickBooks)
        const payload = {
          cliente_id: customer.data.id,
          tracking,
          categoria: categoriaQuickBooks,
          destino: destinoFactura,
          tipo_envio: DEFAULT_ENVIO,
          estado: 'Comprado',
          total: Number(invoice.TotalAmt || 0),
          notas: descripcionOperativa,
          quickbooks_invoice_id: String(invoice.Id || ''),
          quickbooks_invoice_number: String(invoice.DocNumber || invoice.Id || ''),
          quickbooks_customer_id: String(invoice.CustomerRef?.value || ''),
          quickbooks_status: estadoQb,
          quickbooks_balance: Number(invoice.Balance || 0),
          quickbooks_invoice_total: Number(invoice.TotalAmt || 0),
          quickbooks_invoice_date: invoice.TxnDate || null,
          quickbooks_due_date: invoice.DueDate || null,
          quickbooks_invoice_lines: lineas,
          quickbooks_attachments: adjuntos,
          quickbooks_line_id: linea.line_id,
          quickbooks_line_amount: linea.amount,
          quickbooks_line_item_name: linea.item_name,
          ...(notasOperacion ? { viaje_notas: notasOperacion } : {}),
          quickbooks_sync_at: syncAt,
        }

        const existente = existentesPorLinea.get(linea.line_id) || existentes?.find((pedido: Record<string, any>) => !usados.has(pedido.id))
        if (existente?.id) {
          usados.add(existente.id)
          const { error } = await supabaseAdmin
            .from('pedidos')
            .update({
              ...payload,
              tracking: existente.tracking || tracking,
              destino: payload.destino || existente.destino,
              tipo_envio: existente.tipo_envio || DEFAULT_ENVIO,
              estado: existente.estado || 'Comprado',
              notas: existente.notas || payload.notas,
              viaje_notas: mezclarNotasOperacion(existente.viaje_notas, payload.viaje_notas),
            })
            .eq('id', existente.id)
          if (!error) {
            paquetesActualizados += 1
            paquetesFactura += 1
          } else {
            errores.push(`Factura ${invoice.DocNumber || invoice.Id}: ${error.message}`)
          }
        } else {
          const { data: insertado, error } = await supabaseAdmin
            .from('pedidos')
            .insert(payload)
            .select('id')
            .single()
          if (!error && insertado?.id) {
            paquetesCreados += 1
            paquetesFactura += 1
            await supabaseAdmin.from('historial_estados').insert({
              pedido_id: insertado.id,
              estado_anterior: null,
              estado_nuevo: 'Comprado',
              notas: `Creado desde factura QuickBooks ${invoice.DocNumber || invoice.Id}`,
            })
          } else if (error) {
            errores.push(`Factura ${invoice.DocNumber || invoice.Id}: ${error.message}`)
          }
        }
      }

      if (paquetesFactura > 0) facturasConectadas += 1
    }

    return json({
      ok: true,
      fecha_desde: fechaDesde,
      sync_from_date: fechaDesdeConexion,
      sync_from_at: fechaHoraDesdeConexion,
      total_quickbooks: invoices.length,
      total_quickbooks_leidas: invoicesRaw.length,
      facturas_ignoradas_por_fecha: invoicesRaw.length - invoices.length,
      facturas_conectadas: facturasConectadas,
      clientes_creados: clientesCreados,
      clientes_actualizados: clientesActualizados,
      paquetes_creados: paquetesCreados,
      paquetes_actualizados: paquetesActualizados,
      lineas_omitidas_sin_paquete: lineasOmitidas,
      clientes_sin_direccion: clientesSinDireccion,
      clientes_sin_coordenadas: clientesSinCoordenadas,
      facturas_sin_cliente: facturasSinCliente,
      adjuntos_encontrados: adjuntosEncontrados,
      adjuntos_sin_imagen: adjuntosSinImagen,
      errores,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado sincronizando facturas'
    return json({ error: message }, 500)
  }
})

function esImagenAdjunto(adjunto: Record<string, any>) {
  const contentType = String(adjunto.content_type || '').toLowerCase()
  const fileName = String(adjunto.file_name || '').toLowerCase()
  return contentType.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i.test(fileName)
}

function filtrarFacturasPosterioresAConexion(invoices: Record<string, any>[], syncFromAt: string | null) {
  const desde = new Date(String(syncFromAt || '')).getTime()
  if (Number.isNaN(desde)) return invoices

  return invoices.filter((invoice) => {
    const creada = fechaCreacionFacturaQuickBooks(invoice)
    return creada > 0 && creada >= desde
  })
}

function fechaCreacionFacturaQuickBooks(invoice: Record<string, any>) {
  const raw = invoice?.MetaData?.CreateTime || invoice?.MetaData?.LastUpdatedTime || ''
  const time = new Date(String(raw || '')).getTime()
  return Number.isNaN(time) ? 0 : time
}

async function obtenerFacturasQuickBooks(
  companyUrl: string,
  accessToken: string,
  fechaDesde: string | null = null,
) {
  const todas: Record<string, any>[] = []
  const pageSize = 1000
  let start = 1

  while (true) {
    const where = fechaDesde ? ` where TxnDate >= '${fechaDesde}'` : ''
    const query = `select * from Invoice${where} startposition ${start} maxresults ${pageSize}`
    const qbRes = await qbFetch(`${companyUrl}/query?minorversion=75`, accessToken, {
      method: 'POST',
      body: query,
      contentType: 'application/text',
    })
    const qbData = await qbRes.json().catch(() => ({}))
    if (!qbRes.ok) {
      throw new Error(qbData?.Fault?.Error?.[0]?.Message || 'No pude leer facturas de QuickBooks')
    }

    const pagina = qbData?.QueryResponse?.Invoice || []
    todas.push(...pagina)
    if (pagina.length < pageSize) break
    start += pageSize
  }

  return todas
}

async function obtenerRecibosVentaQuickBooks(
  companyUrl: string,
  accessToken: string,
  fechaDesde: string | null = null,
) {
  const todas: Record<string, any>[] = []
  const pageSize = 1000
  let start = 1

  while (true) {
    const where = fechaDesde ? ` where TxnDate >= '${fechaDesde}'` : ''
    const query = `select * from SalesReceipt${where} startposition ${start} maxresults ${pageSize}`
    const qbRes = await qbFetch(`${companyUrl}/query?minorversion=75`, accessToken, {
      method: 'POST',
      body: query,
      contentType: 'application/text',
    })
    const qbData = await qbRes.json().catch(() => ({}))
    if (!qbRes.ok) break // SalesReceipt puede no existir en sandbox — no lanzar error

    const pagina = qbData?.QueryResponse?.SalesReceipt || []
    todas.push(...pagina)
    if (pagina.length < pageSize) break
    start += pageSize
  }

  // Normalizar recibos para que el loop de procesamiento los trate igual que invoices
  return todas.map((r): Record<string, any> => ({
    ...r,
    _tipo: 'SalesReceipt',
    Id: `SR-${r.Id}`,
    Balance: 0,
    LinkedTxns: [],
  }))
}

function fechaValidaQuickBooks(valor: unknown) {
  const texto = String(valor || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return ''
  return texto
}

function fechaHoraValidaQuickBooks(valor: unknown) {
  const fecha = new Date(String(valor || ''))
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

function fechaMayorQuickBooks(...fechas: Array<string | null>) {
  const validas = fechas.filter(Boolean) as string[]
  if (validas.length === 0) return null
  return validas.sort().at(-1) || null
}

// Líneas de factura que son cobros, no mercadería. El cliente nunca recibe algo
// físico por ellas, así que no deben convertirse en paquetes.
// Meghan las escribe de dos formas: como ítem de QuickBooks (Shopper Commission)
// o como texto libre en la descripción de un Product-Item.
const PATRONES_SIN_PAQUETE = [
  /shoo?per.{0,5}commission/i,
  /comisi[oó]n/i,
  /credit\s*card\s*fee/i,
  /\bfee\b.{0,15}tarjeta\s*(de\s*)?cr[eé]dito/i,
  /tarjeta\s*(de\s*)?cr[eé]dito.{0,15}\bfee\b/i,
  // Cobros de flete y servicio. OJO: Meghan los factura bajo los items
  // "International Shipping Charge" y "Package insurance", pero bajo ESOS MISMOS
  // items tambien carga productos reales (scooter, gear box, lock box, camisetas).
  // Por eso se filtra por la descripcion del cobro y nunca por el nombre del item.
  /cargo por env[ií][oó]/i,
  /\bups service\b/i,
  /env[ií][oó] de .{1,40} a almac[eé]n/i,
]

function esLineaSinPaquete(linea: Record<string, any>) {
  const texto = `${linea.item_name || ''} ${linea.description || ''}`
  return PATRONES_SIN_PAQUETE.some((patron) => patron.test(texto))
}

function extraerLineas(invoice: Record<string, any>) {
  return (invoice.Line || [])
    .filter((line: Record<string, any>) => line.DetailType === 'SalesItemLineDetail')
    .map((line: Record<string, any>, index: number) => ({
      line_id: String(line.Id || line.LineNum || `line-${index + 1}`),
      line_num: line.LineNum || null,
      description: String(line.Description || '').trim(),
      amount: Number(line.Amount || 0),
      item_id: String(line.SalesItemLineDetail?.ItemRef?.value || ''),
      item_name: String(line.SalesItemLineDetail?.ItemRef?.name || '').trim(),
      qty: Number(line.SalesItemLineDetail?.Qty || 1),
      unit_price: Number(line.SalesItemLineDetail?.UnitPrice || line.Amount || 0),
    }))
}

function lineaFallback(invoice: Record<string, any>) {
  return {
    line_id: `invoice-${invoice.Id}`,
    base_line_id: `invoice-${invoice.Id}`,
    line_num: null,
    description: `Factura QuickBooks ${invoice.DocNumber || invoice.Id}`,
    amount: Number(invoice.TotalAmt || 0),
    item_id: '',
    item_name: 'QuickBooks',
    qty: 1,
    unit_price: Number(invoice.TotalAmt || 0),
  }
}

function categoriaPedidoQuickBooks(linea: Record<string, any>) {
  return String(linea.item_name || '').trim() || 'QuickBooks'
}

async function asegurarCategoriaShipCore(supabaseAdmin: ReturnType<typeof createClient>, nombreCategoria: string) {
  const nombre = String(nombreCategoria || '').trim()
  if (!nombre || nombre === 'QuickBooks') return

  const { data } = await supabaseAdmin
    .from('categorias')
    .select('id, activo')
    .eq('nombre', nombre)
    .maybeSingle()

  if (data?.id) {
    if (data.activo === false) {
      await supabaseAdmin.from('categorias').update({ activo: true }).eq('id', data.id)
    }
    return
  }

  await supabaseAdmin.from('categorias').insert({
    nombre,
    comision_pct: 0,
    activo: true,
  })
}

function estadoQuickBooks(invoice: Record<string, any>) {
  const total = Number(invoice.TotalAmt || 0)
  const balance = Number(invoice.Balance || 0)
  if (balance <= 0) return 'Pagado'
  if (total > 0) return 'Pendiente'
  return 'Facturado'
}

async function obtenerPedidosPorFactura(supabaseAdmin: ReturnType<typeof createClient>, invoice: Record<string, any>) {
  const invoiceId = String(invoice.Id || '')
  const invoiceNumber = String(invoice.DocNumber || '')

  if (invoiceId) {
    const { data } = await supabaseAdmin
      .from('pedidos')
      .select('*')
      .eq('quickbooks_invoice_id', invoiceId)
      .order('created_at', { ascending: true })
    if (data?.length) return data
  }

  if (invoiceNumber) {
    const { data } = await supabaseAdmin
      .from('pedidos')
      .select('*')
      .eq('quickbooks_invoice_number', invoiceNumber)
      .order('created_at', { ascending: true })
    if (data?.length) return data
  }

  if (invoiceNumber) {
    const tracking = /^SC-\d{6}(-[A-Z0-9]+)?$/i.test(invoiceNumber) ? invoiceNumber.toUpperCase() : ''
    if (tracking) {
      const { data } = await supabaseAdmin
        .from('pedidos')
        .select('*')
        .eq('tracking', tracking)
        .order('created_at', { ascending: true })
      if (data?.length) return data
    }
  }

  // Fallback: buscar por tracking que empiece con el DocNumber (ej. "1001" o "1001-A")
  // Esto recupera paquetes cuyo QB ID fue borrado pero cuyo tracking viene del mismo DocNumber
  if (invoiceNumber) {
    const { data } = await supabaseAdmin
      .from('pedidos')
      .select('*')
      .or(`tracking.eq.${invoiceNumber.toUpperCase()},tracking.like.${invoiceNumber.toUpperCase()}-%`)
      .order('created_at', { ascending: true })
    if (data?.length) return data
  }

  return []
}

async function obtenerTrackingBase(supabaseAdmin: ReturnType<typeof createClient>, invoice: Record<string, any>) {
  const doc = String(invoice.DocNumber || '').trim()
  if (doc) return doc.toUpperCase()

  const existentes = await obtenerPedidosPorFactura(supabaseAdmin, invoice)
  const primero = existentes?.[0]?.tracking
  if (primero) return String(primero).replace(/-[A-Z0-9]+$/, '')

  return generarTrackingDesdeFactura(invoice)
}

function generarTrackingDesdeFactura(invoice: Record<string, any>) {
  const raw = String(invoice.Id || invoice.DocNumber || Date.now())
  let hash = 0
  for (let index = 0; index < raw.length; index += 1) {
    hash = ((hash * 31) + raw.charCodeAt(index)) % 1_000_000
  }
  return `SC-${String(hash).padStart(6, '0')}`
}

async function obtenerClienteQuickBooks(companyUrl: string, accessToken: string, customerId?: string) {
  const qbId = String(customerId || '').trim()
  if (!qbId) return null

  const res = await qbFetch(`${companyUrl}/customer/${encodeURIComponent(qbId)}?minorversion=75`, accessToken, {
    method: 'GET',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) return null
  return data?.Customer || null
}

async function obtenerAdjuntosFactura(companyUrl: string, accessToken: string, invoiceId?: string) {
  const id = String(invoiceId || '').trim()
  if (!id) return []

  const query = `select * from Attachable where AttachableRef.EntityRef.value = '${id}'`
  const res = await qbFetch(`${companyUrl}/query?query=${encodeURIComponent(query)}&minorversion=75`, accessToken, {
    method: 'GET',
  })

  if (!res.ok) return []

  const data = await res.json().catch(() => ({}))
  const attachables = data?.QueryResponse?.Attachable || []
  return attachables.map((item: Record<string, any>) => {
    const ref = Array.isArray(item.AttachableRef) ? item.AttachableRef[0] : item.AttachableRef
    return {
      id: String(item.Id || ''),
      file_name: String(item.FileName || item.Name || 'Adjunto QuickBooks'),
      content_type: String(item.ContentType || ''),
      note: String(item.Note || ''),
      size: item.Size || null,
      temp_download_uri: item.TempDownloadUri || '',
      file_access_uri: item.FileAccessUri || '',
      thumbnail_file_access_uri: item.ThumbnailFileAccessUri || '',
      thumbnail_temp_download_uri: item.ThumbnailTempDownloadUri || '',
      entity_ref: ref?.EntityRef?.value || id,
      sync_at: new Date().toISOString(),
    }
  })
}

async function obtenerOConectarCliente(
  supabaseAdmin: ReturnType<typeof createClient>,
  customerRef: Record<string, any> = {},
  qbCustomer: Record<string, any> | null = null,
) {
  const qbId = String(customerRef?.value || qbCustomer?.Id || '')
  const displayName = String(qbCustomer?.DisplayName || customerRef?.name || 'Cliente QuickBooks').trim()
  const companyName = String(qbCustomer?.CompanyName || '').trim()
  const nombreVisible = nombreApellidoDesdeQuickBooks(qbCustomer, displayName)
  const billAddr = direccionQuickBooks(qbCustomer?.BillAddr)
  const shipAddr = direccionQuickBooks(qbCustomer?.ShipAddr) || billAddr
  const direccion = shipAddr || billAddr
  const email = String(qbCustomer?.PrimaryEmailAddr?.Address || '').trim()
  const telefono = String(qbCustomer?.PrimaryPhone?.FreeFormNumber || '').trim()

  if (qbId) {
    const { data } = await supabaseAdmin
      .from('clientes')
      .select('*')
      .eq('quickbooks_customer_id', qbId)
      .maybeSingle()
    if (data) {
      const coordenadas = direccion ? await geocodificarDireccionConPais(direccion) : null
      const updates = {
        nombre: nombreVisible.nombre || data.nombre,
        apellido: nombreVisible.apellido,
        quickbooks_company_name: companyName || data.quickbooks_company_name,
        quickbooks_display_name: displayName,
        quickbooks_open_balance: Number(qbCustomer?.Balance || 0),
        quickbooks_bill_addr: billAddr || data.quickbooks_bill_addr,
        quickbooks_ship_addr: shipAddr || data.quickbooks_ship_addr,
        quickbooks_sync_at: new Date().toISOString(),
        email: data.email || email,
        telefono: data.telefono || telefono,
        direccion: data.direccion || direccion,
        latitud: coordenadas?.latitud || data.latitud || null,
        longitud: coordenadas?.longitud || data.longitud || null,
      }
      await supabaseAdmin.from('clientes').update(updates).eq('id', data.id)
      return { data: { ...data, ...updates }, created: false, updated: true }
    }
  }

  const { data: porNombre } = await supabaseAdmin
    .from('clientes')
    .select('*')
    .eq('nombre', displayName)
    .maybeSingle()

  if (porNombre?.id) {
    const coordenadas = direccion ? await geocodificarDireccionConPais(direccion) : null
    await supabaseAdmin
      .from('clientes')
      .update({
        nombre: nombreVisible.nombre || porNombre.nombre,
        apellido: nombreVisible.apellido,
        quickbooks_customer_id: qbId || porNombre.quickbooks_customer_id,
        quickbooks_company_name: companyName || porNombre.quickbooks_company_name,
        quickbooks_display_name: displayName,
        quickbooks_open_balance: Number(qbCustomer?.Balance || 0),
        quickbooks_bill_addr: billAddr || porNombre.quickbooks_bill_addr,
        quickbooks_ship_addr: shipAddr || porNombre.quickbooks_ship_addr,
        quickbooks_sync_at: new Date().toISOString(),
        email: porNombre.email || email,
        telefono: porNombre.telefono || telefono,
        direccion: porNombre.direccion || direccion,
        latitud: coordenadas?.latitud || porNombre.latitud || null,
        longitud: coordenadas?.longitud || porNombre.longitud || null,
      })
      .eq('id', porNombre.id)
    return { data: { ...porNombre, quickbooks_customer_id: qbId || porNombre.quickbooks_customer_id }, created: false, updated: true }
  }

  const { nombre, apellido } = nombreVisible
  const coordenadas = await geocodificarDireccionConPais(direccion)
  const { data: creado, error } = await supabaseAdmin
    .from('clientes')
    .insert({
      nombre,
      apellido,
      telefono,
      email,
      direccion,
      latitud: coordenadas?.latitud || null,
      longitud: coordenadas?.longitud || null,
      quickbooks_customer_id: qbId,
      quickbooks_company_name: companyName,
      quickbooks_display_name: displayName,
      quickbooks_open_balance: Number(qbCustomer?.Balance || 0),
      quickbooks_bill_addr: billAddr,
      quickbooks_ship_addr: shipAddr,
      quickbooks_sync_at: new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error) return { data: null, created: false, updated: false }
  return { data: creado, created: true, updated: false }
}

function direccionQuickBooks(addr: Record<string, any> | null | undefined) {
  if (!addr) return ''
  return [
    addr.Line1,
    addr.Line2,
    addr.Line3,
    addr.City,
    addr.CountrySubDivisionCode,
    addr.PostalCode,
    addr.Country,
  ].filter(Boolean).join(', ')
}

function direccionDestinoFactura(invoice: Record<string, any>, qbCustomer: Record<string, any> | null) {
  return (
    direccionQuickBooks(invoice.BillAddr) ||
    direccionQuickBooks(invoice.ShipAddr) ||
    direccionQuickBooks(qbCustomer?.ShipAddr) ||
    direccionQuickBooks(qbCustomer?.BillAddr) ||
    ''
  )
}

function destinoPedidoDesdeDireccion(direccion: string) {
  const texto = normalizarTexto(direccion)
  if (!texto) return DEFAULT_DESTINO
  if (texto.includes('roatan') || texto.includes('islas de la bahia') || texto.includes('isla de la bahia')) return 'HN Roatan'
  if (texto.includes('ceiba') || texto.includes('atlantida')) return 'HN La Ceiba'
  if (texto.includes('san pedro') || texto.includes('sps')) return 'HN San Pedro'
  if (texto.includes('cortes') || texto.includes('cortez')) return 'HN Cortes'
  if (texto.includes('santa barbara')) return 'HN Santa Barbara'
  if (texto.includes('colon')) return 'HN Colon'
  if (texto.includes('yoro')) return 'HN Yoro'
  if (texto.includes('tela')) return 'HN Tela'
  if (texto.includes('caracas')) return 'VE Caracas'
  if (texto.includes('venezuela')) return 'VE Venezuela'
  return String(direccion || '').trim() || DEFAULT_DESTINO
}

function destinoActualizable(destino: unknown) {
  const texto = normalizarTexto(String(destino || ''))
  return !texto || texto === normalizarTexto(DEFAULT_DESTINO) || texto === 'hn roatan' || texto === 'roatan'
}

function notasOperacionFactura({
  direccionFactura,
  coordenadasDestino,
  textoInstrucciones,
  entregaRoatan,
}: {
  direccionFactura: string,
  coordenadasDestino: { latitud: number, longitud: number } | null,
  textoInstrucciones: string,
  entregaRoatan: string,
}) {
  const partes = [
    direccionFactura ? `Direccion destino: ${direccionFactura}` : '',
    coordenadasDestino ? `Mapa destino: ${coordenadasDestino.latitud},${coordenadasDestino.longitud}` : '',
    textoInstrucciones ? `Instrucciones factura: ${textoInstrucciones}` : '',
    entregaRoatan,
  ].filter(Boolean)

  return Array.from(new Set(partes)).join('\n')
}

function mezclarNotasOperacion(existentes: unknown, nuevas: unknown) {
  const textoExistente = String(existentes || '').trim()
  const textoNuevo = String(nuevas || '').trim()
  if (!textoExistente) return textoNuevo || null
  if (!textoNuevo) return textoExistente

  const lineasManuales = textoExistente
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((linea) => !/^(Direccion destino|Mapa destino|Instrucciones factura|Entrega Roatan):/i.test(linea))

  return Array.from(new Set([...textoNuevo.split(/\n+/).map((item) => item.trim()).filter(Boolean), ...lineasManuales])).join('\n')
}

function nombreClienteFactura(invoice: Record<string, any>, qbCustomer: Record<string, any> | null) {
  return String(qbCustomer?.CompanyName || qbCustomer?.DisplayName || invoice.CustomerRef?.name || 'Cliente QuickBooks').trim()
}

function notaClienteQuickBooks(qbCustomer: Record<string, any> | null) {
  return String(
    qbCustomer?.Notes ||
    qbCustomer?.PrintOnCheckName ||
    ''
  ).trim()
}

function descripcionPedidoQuickBooks(invoice: Record<string, any>, linea: Record<string, any>, qbCustomer: Record<string, any> | null) {
  const descripcionLinea = String(linea.description || '').trim()
  if (descripcionLinea) return descripcionLinea

  return `${nombreClienteFactura(invoice, qbCustomer)} - Factura QuickBooks ${invoice.DocNumber || invoice.Id}`
}

function textoInstruccionesQuickBooks(invoice: Record<string, any>, linea: Record<string, any>, qbCustomer: Record<string, any> | null) {
  const partes = [
    linea.description,
    linea.item_name,
    textoMemoQuickBooks(invoice.CustomerMemo),
    invoice.PrivateNote,
    notaClienteQuickBooks(qbCustomer),
  ]
    .map((item) => String(item || '').trim())
    .filter(Boolean)

  return Array.from(new Set(partes)).join(' | ')
}

function textoMemoQuickBooks(memo: unknown) {
  if (!memo) return ''
  if (typeof memo === 'string') return memo.trim()
  if (typeof memo === 'object' && memo !== null && 'value' in memo) {
    return String((memo as Record<string, unknown>).value || '').trim()
  }
  return ''
}

function extraerEntregaRoatan(texto: string) {
  const normal = String(texto || '').replace(/\r?\n/g, ' | ')
  const match = normal.match(/(?:ENTREGA\s*ROATAN|ENTREGA\s*ROATÁN|VIA\s*ROATAN|VIA\s*ROATÁN|ROATAN)\s*:\s*([^|]+)/i)
  if (!match) return ''

  const via = match[1].trim()
  const recibe = extraerCampoInstruccion(normal, ['RECIBE', 'RECIBE EN', 'NOMBRE RECIBE'])
  const identidad = extraerCampoInstruccion(normal, ['IDENTIDAD', 'ID', 'DNI'])
  const telefono = extraerCampoInstruccion(normal, ['TELEFONO', 'TEL', 'CEL'])
  const partes = [
    via,
    recibe ? `Recibe: ${recibe}` : '',
    identidad ? `Identidad: ${identidad}` : '',
    telefono ? `Telefono: ${telefono}` : '',
  ].filter(Boolean)

  return partes.length ? `Entrega Roatan: ${partes.join(' | ')}` : ''
}

function extraerCampoInstruccion(texto: string, etiquetas: string[]) {
  for (const etiqueta of etiquetas) {
    const regex = new RegExp(`${etiqueta}\\s*:\\s*([^|]+)`, 'i')
    const match = texto.match(regex)
    if (match?.[1]) return match[1].trim()
  }
  return ''
}

function nombreApellidoDesdeQuickBooks(qbCustomer: Record<string, any> | null, displayName: string) {
  const givenName = String(qbCustomer?.GivenName || '').trim()
  const familyName = String(qbCustomer?.FamilyName || '').trim()
  if (givenName || familyName) {
    return {
      nombre: givenName || displayName || 'Cliente QuickBooks',
      apellido: familyName,
    }
  }

  const partes = String(displayName || 'Cliente QuickBooks').split(/\s+/).filter(Boolean)
  return {
    nombre: partes.slice(0, -1).join(' ') || displayName || 'Cliente QuickBooks',
    apellido: partes.length > 1 ? String(partes.at(-1) || '') : '',
  }
}

function clienteQuickBooksInactivo(qbCustomer: Record<string, any> | null, customerRef?: Record<string, any>) {
  const texto = String(
    qbCustomer?.DisplayName ||
    qbCustomer?.FullyQualifiedName ||
    qbCustomer?.CompanyName ||
    customerRef?.name ||
    ''
  ).toLowerCase()
  return qbCustomer?.Active === false || texto.includes('(eliminado)')
}

async function geocodificarDireccion(direccion: string) {
  const texto = String(direccion || '').trim()
  if (!texto) return null

  try {
    const query = /honduras|venezuela|roatan|roatán|caracas|san pedro/i.test(texto)
      ? texto
      : `${texto}, Honduras`
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&addressdetails=1`, {
      headers: { 'User-Agent': 'ShipCore QuickBooks Sync' },
    })
    const data = await res.json().catch(() => [])
    const first = Array.isArray(data) ? data[0] : null
    if (!first?.lat || !first?.lon) return null
    return {
      latitud: Number(first.lat),
      longitud: Number(first.lon),
    }
  } catch (_error) {
    return null
  }
}

async function geocodificarDireccionConPais(direccion: string) {
  const texto = String(direccion || '').trim()
  if (!texto) return null

  try {
    const textoNormalizado = normalizarTexto(texto)
    if (textoNormalizado.includes('villa de san antonio') && textoNormalizado.includes('comayagua')) {
      return { latitud: 14.31667, longitud: -87.61667 }
    }
    if (textoNormalizado.includes('agua caliente') && textoNormalizado.includes('masica')) {
      return { latitud: 15.6052253, longitud: -87.1696373 }
    }
    const esperaHonduras = /honduras|comayagua|roatan|san pedro|tegucigalpa|cortes|atlantida/.test(textoNormalizado)
    const countrycodes = esperaHonduras ? '&countrycodes=hn' : ''
    const consultas = variantesDireccionGeocoding(texto, esperaHonduras)
    const resultados: Record<string, any>[] = []

    for (const query of consultas) {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=10&addressdetails=1${countrycodes}`, {
        headers: { 'User-Agent': 'ShipCore QuickBooks Sync' },
      })
      const data = await res.json().catch(() => [])
      if (Array.isArray(data)) resultados.push(...data)
      if (resultados.length > 0) break
    }

    const first = elegirMejorResultadoGeocoding(resultados, texto, esperaHonduras)
    if (!first?.lat || !first?.lon) return null
    return {
      latitud: Number(first.lat),
      longitud: Number(first.lon),
    }
  } catch (_error) {
    return null
  }
}

function variantesDireccionGeocoding(texto: string, esperaHonduras: boolean) {
  const partes = texto.split(',').map((item) => item.trim()).filter(Boolean)
  const sinPrimerSegmento = partes.length > 1 ? partes.slice(1).join(', ') : ''
  const variantes = [
    texto,
    sinPrimerSegmento,
    esperaHonduras || /venezuela|caracas/i.test(texto) ? '' : `${texto}, Honduras`,
    !esperaHonduras && sinPrimerSegmento ? `${sinPrimerSegmento}, Honduras` : '',
  ].filter(Boolean)
  return Array.from(new Set(variantes))
}

function elegirMejorResultadoGeocoding(resultados: Record<string, any>[], texto: string, esperaHonduras: boolean) {
  if (!Array.isArray(resultados) || resultados.length === 0) return null
  const textoNormalizado = normalizarTexto(texto)

  return resultados
    .map((item) => {
      const display = normalizarTexto(item.display_name || '')
      const address = item.address || {}
      const lat = Number(item.lat)
      const lon = Number(item.lon)
      let score = Number(item.importance || 0)

      if (esperaHonduras) {
        if (address.country_code === 'hn') score += 100
        if (lat >= 12.8 && lat <= 16.6 && lon >= -89.5 && lon <= -83.0) score += 25
      }
      if (textoNormalizado.includes('comayagua') && display.includes('comayagua')) score += 40
      if (textoNormalizado.includes('villa de san antonio') && display.includes('villa de san antonio')) score += 40
      if (textoNormalizado.includes('12101') && display.includes('12101')) score += 20

      return { item, score }
    })
    .sort((a, b) => b.score - a.score)[0]?.item || null
}

function normalizarTexto(value: string) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function letra(index: number) {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  return letras[index] || String(index + 1)
}

async function obtenerConexionValida(supabaseAdmin: ReturnType<typeof createClient>, clientId: string, clientSecret: string) {
  const { data: conexion, error } = await supabaseAdmin
    .from('quickbooks_conexiones')
    .select('*')
    .eq('id', 'default')
    .single()

  if (error || !conexion) return { error: 'QuickBooks no esta conectado' }
  if (new Date(conexion.access_token_expires_at).getTime() > Date.now() + 60_000) return conexion

  const tokenRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: conexion.refresh_token,
    }),
  })
  const tokenData = await tokenRes.json().catch(() => ({}))
  if (!tokenRes.ok) return { error: tokenData?.error_description || 'No se pudo refrescar QuickBooks' }

  const updated = {
    ...conexion,
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token || conexion.refresh_token,
    access_token_expires_at: new Date(Date.now() + Number(tokenData.expires_in || 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }
  await supabaseAdmin.from('quickbooks_conexiones').upsert(updated)
  return updated
}

function qbFetch(url: string, accessToken: string, options: { method: string; body?: string; contentType?: string }) {
  return fetch(url, {
    method: options.method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      'Content-Type': options.contentType || 'application/json',
    },
    body: options.body,
  })
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function puedeOperarQuickBooks(rol: unknown) {
  return rol === 'admin' || rol === 'asistente'
}

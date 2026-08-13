import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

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

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Sesion invalida' }, 401)
    if (!puedeOperarQuickBooks(userData.user.user_metadata?.rol)) {
      return json({ error: 'Solo admin o asistente puede sincronizar QuickBooks' }, 403)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const conexion = await obtenerConexionValida(supabaseAdmin, clientId, clientSecret)
    if ('error' in conexion) return json({ error: conexion.error }, 400)

    const baseUrl = conexion.environment === 'production'
      ? 'https://quickbooks.api.intuit.com'
      : 'https://sandbox-quickbooks.api.intuit.com'
    const companyUrl = `${baseUrl}/v3/company/${conexion.realm_id}`
    const accessToken = conexion.access_token

    const customers = await obtenerClientesQuickBooks(companyUrl, accessToken)
    let creados = 0
    let actualizados = 0
    let sinDireccion = 0
    let sinCoordenadas = 0
    let sinNombre = 0
    const errores: string[] = []

    for (const customer of customers) {
      if (clienteQuickBooksInactivo(customer)) continue
      const mapped = mapCustomer(customer)
      if (!mapped.nombre) {
        sinNombre += 1
        continue
      }
      if (!mapped.direccion) sinDireccion += 1

      const existente = await buscarClienteExistente(supabaseAdmin, mapped)
      const coordenadas = mapped.direccion ? await geocodificarDireccionConPais(mapped.direccion) : null
      if (mapped.direccion && !coordenadas) sinCoordenadas += 1
      if (existente?.id) {
        const { error } = await supabaseAdmin
          .from('clientes')
          .update({
            nombre: mapped.nombre,
            apellido: mapped.apellido,
            quickbooks_customer_id: mapped.quickbooks_customer_id,
            quickbooks_company_name: mapped.quickbooks_company_name,
            quickbooks_display_name: mapped.quickbooks_display_name,
            quickbooks_open_balance: mapped.quickbooks_open_balance,
            quickbooks_bill_addr: mapped.quickbooks_bill_addr,
            quickbooks_ship_addr: mapped.quickbooks_ship_addr,
            quickbooks_sync_at: new Date().toISOString(),
            email: mapped.email || existente.email,
            telefono: mapped.telefono || existente.telefono,
            direccion: mapped.direccion || existente.direccion,
            latitud: coordenadas?.latitud || existente.latitud || null,
            longitud: coordenadas?.longitud || existente.longitud || null,
          })
          .eq('id', existente.id)
        if (!error) actualizados += 1
        else errores.push(`${mapped.quickbooks_display_name || mapped.nombre}: ${error.message}`)
      } else {
        const { error } = await supabaseAdmin
          .from('clientes')
          .insert({
            nombre: mapped.nombre,
            apellido: mapped.apellido,
            telefono: mapped.telefono,
            email: mapped.email,
            direccion: mapped.direccion,
            latitud: coordenadas?.latitud || null,
            longitud: coordenadas?.longitud || null,
            quickbooks_customer_id: mapped.quickbooks_customer_id,
            quickbooks_company_name: mapped.quickbooks_company_name,
            quickbooks_display_name: mapped.quickbooks_display_name,
            quickbooks_open_balance: mapped.quickbooks_open_balance,
            quickbooks_bill_addr: mapped.quickbooks_bill_addr,
            quickbooks_ship_addr: mapped.quickbooks_ship_addr,
            quickbooks_sync_at: mapped.quickbooks_sync_at,
          })
        if (!error) creados += 1
        else errores.push(`${mapped.quickbooks_display_name || mapped.nombre}: ${error.message}`)
      }
    }

    return json({
      ok: true,
      total_quickbooks: customers.length,
      creados,
      actualizados,
      sin_direccion: sinDireccion,
      sin_coordenadas: sinCoordenadas,
      sin_nombre: sinNombre,
      errores,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado sincronizando clientes'
    return json({ error: message }, 500)
  }
})

async function obtenerClientesQuickBooks(companyUrl: string, accessToken: string) {
  const todos: Record<string, any>[] = []
  const pageSize = 1000
  let start = 1

  while (true) {
    const query = `select * from Customer where Active = true startposition ${start} maxresults ${pageSize}`
    const qbRes = await fetch(`${companyUrl}/query?minorversion=75`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/text',
      },
      body: query,
    })
    const qbData = await qbRes.json().catch(() => ({}))
    if (!qbRes.ok) {
      throw new Error(qbData?.Fault?.Error?.[0]?.Message || 'No pude leer clientes de QuickBooks')
    }

    const page = qbData?.QueryResponse?.Customer || []
    todos.push(...page)
    if (page.length < pageSize) break
    start += pageSize
  }

  return todos
}

function mapCustomer(customer: Record<string, any>) {
  const givenName = String(customer.GivenName || '').trim()
  const familyName = String(customer.FamilyName || '').trim()
  const displayName = String(customer.DisplayName || customer.FullyQualifiedName || [givenName, familyName].filter(Boolean).join(' ') || '').trim()
  const companyName = String(customer.CompanyName || '').trim()
  const partes = displayName.split(/\s+/).filter(Boolean)
  const nombre = displayName || [givenName, familyName].filter(Boolean).join(' ')
  const apellido = String(familyName || (partes.length > 1 ? partes.at(-1) : '') || '').trim()
  const direccion = customer.BillAddr
    ? [customer.BillAddr.Line1, customer.BillAddr.City, customer.BillAddr.CountrySubDivisionCode, customer.BillAddr.Country].filter(Boolean).join(', ')
    : ''
  const shipping = customer.ShipAddr
    ? [customer.ShipAddr.Line1, customer.ShipAddr.City, customer.ShipAddr.CountrySubDivisionCode, customer.ShipAddr.Country].filter(Boolean).join(', ')
    : ''

  return {
    nombre: nombre || displayName,
    apellido,
    telefono: customer.PrimaryPhone?.FreeFormNumber || '',
    email: customer.PrimaryEmailAddr?.Address || '',
    direccion,
    notas: String(customer.Notes || '').trim(),
    quickbooks_customer_id: String(customer.Id || ''),
    quickbooks_company_name: companyName,
    quickbooks_display_name: displayName,
    quickbooks_open_balance: Number(customer.Balance || 0),
    quickbooks_bill_addr: direccion,
    quickbooks_ship_addr: shipping || direccion,
    quickbooks_sync_at: new Date().toISOString(),
  }
}

function clienteQuickBooksInactivo(customer: Record<string, any>) {
  const display = String(customer.DisplayName || customer.FullyQualifiedName || customer.CompanyName || '').toLowerCase()
  return customer.Active === false || display.includes('(eliminado)')
}

async function buscarClienteExistente(supabaseAdmin: ReturnType<typeof createClient>, cliente: Record<string, string>) {
  if (cliente.quickbooks_customer_id) {
    const { data } = await supabaseAdmin
      .from('clientes')
      .select('*')
      .eq('quickbooks_customer_id', cliente.quickbooks_customer_id)
      .maybeSingle()
    if (data) return data
  }

  if (cliente.email) {
    const { data } = await supabaseAdmin
      .from('clientes')
      .select('*')
      .ilike('email', cliente.email)
      .maybeSingle()
    if (data) return data
  }

  if (cliente.telefono) {
    const { data } = await supabaseAdmin
      .from('clientes')
      .select('*')
      .eq('telefono', cliente.telefono)
      .maybeSingle()
    if (data) return data
  }

  const { data } = await supabaseAdmin
    .from('clientes')
    .select('*')
    .ilike('nombre', cliente.nombre)
    .maybeSingle()
  return data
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

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function puedeOperarQuickBooks(rol: unknown) {
  return rol === 'admin' || rol === 'asistente'
}

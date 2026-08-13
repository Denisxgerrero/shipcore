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
      return json({ error: 'Solo admin o asistente puede crear facturas QuickBooks' }, 403)
    }

    const body = await req.json().catch(() => null)
    const pedidoId = String(body?.pedido_id || '').trim()
    const monto = Number(body?.monto || 0)
    const invoiceNumber = String(body?.invoice_number || '').trim()

    if (!pedidoId) return json({ error: 'Pedido es obligatorio' }, 400)
    if (!monto || monto <= 0) return json({ error: 'Monto de prueba es obligatorio' }, 400)

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: pedido, error: pedidoError } = await supabaseAdmin
      .from('pedidos')
      .select('*, clientes(nombre, email, telefono)')
      .eq('id', pedidoId)
      .single()

    if (pedidoError || !pedido) return json({ error: 'Pedido no encontrado' }, 404)

    const conexion = await obtenerConexionValida(supabaseAdmin, clientId, clientSecret)
    if ('error' in conexion) return json({ error: conexion.error }, 400)

    const baseUrl = conexion.environment === 'production'
      ? 'https://quickbooks.api.intuit.com'
      : 'https://sandbox-quickbooks.api.intuit.com'
    const companyUrl = `${baseUrl}/v3/company/${conexion.realm_id}`
    const accessToken = conexion.access_token
    const customer = await obtenerOCrearCliente(companyUrl, accessToken, pedido.clientes?.nombre || 'Cliente ShipCore')
    if ('error' in customer) return json({ error: customer.error }, 400)

    const invoiceBody = {
      DocNumber: invoiceNumber || pedido.tracking,
      PrivateNote: `ShipCore pedido ${pedido.tracking}`,
      Line: [{
        DetailType: 'SalesItemLineDetail',
        Amount: monto,
        Description: pedido.notas || `Pedido ShipCore ${pedido.tracking}`,
        SalesItemLineDetail: {
          ItemRef: { value: '1' },
          Qty: 1,
          UnitPrice: monto,
        },
      }],
      CustomerRef: { value: customer.id },
    }

    const invoiceRes = await qbFetch(`${companyUrl}/invoice?minorversion=75`, accessToken, {
      method: 'POST',
      body: JSON.stringify(invoiceBody),
    })
    const invoiceData = await invoiceRes.json().catch(() => ({}))
    if (!invoiceRes.ok) {
      return json({ error: invoiceData?.Fault?.Error?.[0]?.Message || 'No se pudo crear la factura en QuickBooks' }, 400)
    }

    const invoice = invoiceData.Invoice
    await supabaseAdmin.from('pedidos').update({
      estado: 'confirmado',
      total: monto,
      metodo_pago: 'QuickBooks Sandbox',
      quickbooks_invoice_id: invoice?.Id || null,
      quickbooks_invoice_number: invoice?.DocNumber || invoiceNumber || pedido.tracking,
      quickbooks_status: Number(invoice?.Balance || monto) <= 0 ? 'Pagado' : 'Facturado',
      fecha_pago: null,
    }).eq('id', pedidoId)

    await supabaseAdmin.from('historial_estados').insert({
      pedido_id: pedidoId,
      estado_anterior: pedido.estado,
      estado_nuevo: 'confirmado',
      notas: `Factura QuickBooks Sandbox creada: ${invoice?.DocNumber || invoice?.Id || ''}`,
    })

    return json({
      ok: true,
      invoice_id: invoice?.Id,
      invoice_number: invoice?.DocNumber,
      total: invoice?.TotalAmt,
      balance: invoice?.Balance,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado creando factura'
    return json({ error: message }, 500)
  }
})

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

async function obtenerOCrearCliente(companyUrl: string, accessToken: string, nombre: string) {
  const safeName = nombre.replace(/'/g, "\\'")
  const queryRes = await qbFetch(`${companyUrl}/query?minorversion=75`, accessToken, {
    method: 'POST',
    body: `select * from Customer where DisplayName = '${safeName}'`,
    contentType: 'application/text',
  })
  const queryData = await queryRes.json().catch(() => ({}))
  const found = queryData?.QueryResponse?.Customer?.[0]
  if (found?.Id) return { id: found.Id }

  const createRes = await qbFetch(`${companyUrl}/customer?minorversion=75`, accessToken, {
    method: 'POST',
    body: JSON.stringify({ DisplayName: nombre }),
  })
  const createData = await createRes.json().catch(() => ({}))
  if (!createRes.ok) return { error: createData?.Fault?.Error?.[0]?.Message || 'No se pudo crear cliente en QuickBooks' }
  return { id: createData.Customer?.Id }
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

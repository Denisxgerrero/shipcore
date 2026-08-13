import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: corsHeaders })
    }

    if (req.method !== 'POST') {
      return json({ error: 'Metodo no permitido' }, 405)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SERVICE_ROLE_KEY')
    const clientId = Deno.env.get('QB_CLIENT_ID')
    const clientSecret = Deno.env.get('QB_CLIENT_SECRET')
    const redirectUri = Deno.env.get('QB_REDIRECT_URI')
    const environment = Deno.env.get('QB_ENVIRONMENT') || 'sandbox'

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !clientId || !clientSecret || !redirectUri) {
      return json({ error: 'Faltan variables de entorno para QuickBooks' }, 500)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'No autorizado' }, 401)

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Sesion invalida' }, 401)
    if (!puedeOperarQuickBooks(userData.user.user_metadata?.rol)) {
      return json({ error: 'Solo admin o asistente puede conectar QuickBooks' }, 403)
    }

    const body = await req.json().catch(() => null)
    const code = String(body?.code || '').trim()
    const realmId = String(body?.realm_id || body?.realmId || '').trim()

    if (!code || !realmId) {
      return json({ error: 'Codigo y realmId son obligatorios' }, 400)
    }

    const tokenRes = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    })

    const tokenData = await tokenRes.json().catch(() => ({}))

    if (!tokenRes.ok) {
      return json({ error: tokenData?.error_description || tokenData?.error || 'No se pudo conectar QuickBooks' }, 400)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: conexionActual } = await supabaseAdmin
      .from('quickbooks_conexiones')
      .select('realm_id, sync_from_date, sync_from_at')
      .eq('id', 'default')
      .maybeSingle()

    // Si ya hay un company registrado y este es diferente, rechazar.
    // La app solo puede conectarse a una sola cuenta de QuickBooks.
    if (conexionActual?.realm_id && conexionActual.realm_id !== realmId) {
      return json({
        error: `Esta app ya está conectada a otra cuenta de QuickBooks (${conexionActual.realm_id}). No se puede conectar una cuenta diferente.`,
      }, 403)
    }

    const nowIso = new Date().toISOString()
    const syncFromDate = conexionActual?.sync_from_date ?? nowIso.slice(0, 10)
    const syncFromAt = conexionActual?.sync_from_at ?? nowIso

    const now = Date.now()
    const { error } = await supabaseAdmin.from('quickbooks_conexiones').upsert({
      id: 'default',
      realm_id: realmId,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      access_token_expires_at: new Date(now + Number(tokenData.expires_in || 3600) * 1000).toISOString(),
      refresh_token_expires_at: new Date(now + Number(tokenData.x_refresh_token_expires_in || 8726400) * 1000).toISOString(),
      environment,
      sync_from_date: syncFromDate,
      sync_from_at: syncFromAt,
      updated_at: new Date().toISOString(),
    })

    if (error) {
      return json({ error: error.message }, 400)
    }

    return json({ ok: true, realm_id: realmId, environment })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado conectando QuickBooks'
    return json({ error: message }, 500)
  }
})

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function puedeOperarQuickBooks(rol: unknown) {
  return rol === 'admin' || rol === 'asistente'
}


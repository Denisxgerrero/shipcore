import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Metodo no permitido' }, 405)
  }

  const clientId = Deno.env.get('QB_CLIENT_ID')
  const redirectUri = Deno.env.get('QB_REDIRECT_URI')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

  if (!clientId || !redirectUri || !supabaseUrl || !anonKey) {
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

  const state = crypto.randomUUID()
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    scope: 'com.intuit.quickbooks.accounting',
    redirect_uri: redirectUri,
    state,
  })

  return json({
    url: `https://appcenter.intuit.com/connect/oauth2?${params.toString()}`,
    state,
  })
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

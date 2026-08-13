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
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: 'Faltan variables de entorno' }, 500)

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'No autorizado' }, 401)

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Sesion invalida' }, 401)
    if (userData.user.user_metadata?.rol !== 'admin') {
      return json({ error: 'Solo admin puede eliminar clientes' }, 403)
    }

    const body = await req.json().catch(() => null)
    const clienteId = String(body?.cliente_id || '').trim()
    if (!clienteId) return json({ error: 'cliente_id es obligatorio' }, 400)

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { count, error: countError } = await supabaseAdmin
      .from('pedidos')
      .select('id', { count: 'exact', head: true })
      .eq('cliente_id', clienteId)

    if (countError) return json({ error: countError.message }, 400)
    if ((count || 0) > 0) {
      return json({ error: 'No se puede borrar un cliente que tiene pedidos. Borra o mueve esos pedidos primero.' }, 400)
    }

    const { error } = await supabaseAdmin.from('clientes').delete().eq('id', clienteId)
    if (error) return json({ error: error.message }, 400)

    return json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado eliminando cliente'
    return json({ error: message }, 500)
  }
})

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

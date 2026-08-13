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
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'Faltan variables de entorno' }, 500)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'No autorizado' }, 401)

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Sesion invalida' }, 401)
    if (userData.user.user_metadata?.rol !== 'admin') {
      return json({ error: 'Solo admin puede reiniciar pedidos QuickBooks' }, 403)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: pedidos, error: pedidosError } = await supabaseAdmin
      .from('pedidos')
      .select('id')
      .or('quickbooks_invoice_id.not.is.null,quickbooks_customer_id.not.is.null')

    if (pedidosError) return json({ error: pedidosError.message }, 400)

    const pedidoIds = (pedidos || []).map((pedido: { id: string }) => pedido.id)
    let pedidosEliminados = 0

    if (pedidoIds.length > 0) {
      const tablasPorPedido = ['lista_entrega_pedidos', 'historial_estados', 'comprobantes_entrega']
      for (const tabla of tablasPorPedido) {
        const { error } = await supabaseAdmin.from(tabla).delete().in('pedido_id', pedidoIds)
        if (error) return json({ error: error.message }, 400)
      }

      const { error } = await supabaseAdmin.from('pedidos').delete().in('id', pedidoIds)
      if (error) return json({ error: error.message }, 400)
      pedidosEliminados = pedidoIds.length
    }

    await supabaseAdmin
      .from('quickbooks_paquetes_ignorados')
      .delete()
      .not('id', 'is', null)

    const ahora = new Date().toISOString()
    const { error: conexionError } = await supabaseAdmin
      .from('quickbooks_conexiones')
      .update({
        sync_from_date: ahora.slice(0, 10),
        sync_from_at: ahora,
        updated_at: ahora,
      })
      .eq('id', 'default')

    if (conexionError) return json({ error: conexionError.message }, 400)

    return json({
      ok: true,
      pedidos_eliminados: pedidosEliminados,
      sync_from_date: ahora.slice(0, 10),
      sync_from_at: ahora,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado reiniciando pedidos QuickBooks'
    return json({ error: message }, 500)
  }
})

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

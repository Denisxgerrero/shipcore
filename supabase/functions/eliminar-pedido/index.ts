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
      return json({ error: 'Solo admin puede eliminar pedidos' }, 403)
    }

    const body = await req.json().catch(() => null)
    const pedidoId = String(body?.pedido_id || '').trim()
    if (!pedidoId) return json({ error: 'pedido_id es obligatorio' }, 400)

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: pedido } = await supabaseAdmin
      .from('pedidos')
      .select('id, tracking, quickbooks_invoice_id, quickbooks_line_id')
      .eq('id', pedidoId)
      .maybeSingle()

    if (pedido?.quickbooks_invoice_id) {
      await supabaseAdmin.from('quickbooks_paquetes_ignorados').upsert({
        quickbooks_invoice_id: String(pedido.quickbooks_invoice_id),
        quickbooks_line_id: String(pedido.quickbooks_line_id || ''),
        tracking: pedido.tracking || null,
        motivo: 'Eliminado manualmente en ShipCore',
      }, { onConflict: 'quickbooks_invoice_id,quickbooks_line_id' })
    }

    await supabaseAdmin.from('comprobantes_entrega').delete().eq('pedido_id', pedidoId)
    await supabaseAdmin.from('lista_entrega_pedidos').delete().eq('pedido_id', pedidoId)
    await supabaseAdmin.from('historial_estados').delete().eq('pedido_id', pedidoId)

    const { error } = await supabaseAdmin.from('pedidos').delete().eq('id', pedidoId)
    if (error) return json({ error: error.message }, 400)

    return json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado eliminando pedido'
    return json({ error: message }, 500)
  }
})

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

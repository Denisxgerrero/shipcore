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

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'Faltan variables de entorno de Supabase' }, 500)
    }

    const authHeader = req.headers.get('Authorization')

    if (!authHeader) {
      return json({ error: 'No autorizado' }, 401)
    }

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()

    if (userError || !userData.user) {
      return json({ error: 'Sesion invalida' }, 401)
    }

    const body = await req.json().catch(() => null)
    const pedidoId = String(body?.pedido_id || '').trim()

    if (!pedidoId) {
      return json({ error: 'Pedido es obligatorio' }, 400)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const rol = String(userData.user.user_metadata?.rol || '').toLowerCase()
    const puedeVerTodo = rol === 'admin' || rol === 'asistente' || rol === 'bodega'

    const { data: pedido, error: pedidoError } = await supabaseAdmin
      .from('pedidos')
      .select('id, estado, recibido_por, fecha_entrega')
      .eq('id', pedidoId)
      .single()

    if (pedidoError || !pedido) {
      return json({ error: 'Pedido no encontrado' }, 404)
    }

    if (!puedeVerTodo) {
      if (rol !== 'repartidor') {
        return json({ error: 'No autorizado para ver este comprobante' }, 403)
      }

      const { data: repartidor, error: repartidorError } = await supabaseAdmin
        .from('repartidores')
        .select('id')
        .or(`auth_user_id.eq.${userData.user.id},email.eq.${userData.user.email || ''}`)
        .maybeSingle()

      if (repartidorError || !repartidor) {
        return json({ error: 'No encontre el repartidor de esta sesion' }, 403)
      }

      const { data: asignacion, error: asignacionError } = await supabaseAdmin
        .from('lista_entrega_pedidos')
        .select('id, listas_entrega!inner(repartidor_id)')
        .eq('pedido_id', pedidoId)
        .eq('listas_entrega.repartidor_id', repartidor.id)
        .limit(1)

      if (asignacionError || !asignacion?.length) {
        return json({ error: 'Este comprobante no pertenece a tu ruta' }, 403)
      }
    }

    const { data: historial, error: historialError } = await supabaseAdmin
      .from('historial_estados')
      .select('notas, fecha')
      .eq('pedido_id', pedidoId)
      .order('fecha', { ascending: false })
      .limit(30)

    if (historialError) {
      return json({ error: historialError.message }, 400)
    }

    const comprobante = extraerComprobante(historial || [], pedido)

    return json({ comprobante }, 200)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado al obtener comprobante'
    return json({ error: message }, 500)
  }
})

function extraerComprobante(registros: Array<{ notas: string | null; fecha: string }>, pedido: Record<string, unknown>) {
  const comprobante = registros.map((item) => {
    try {
      const parsed = JSON.parse(item.notas || '{}')
      return parsed.tipo === 'entrega_repartidor' ? { ...parsed, historial_at: item.fecha } : null
    } catch (_error) {
      return null
    }
  }).find(Boolean)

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

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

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
  const recibidoPor = String(body?.recibido_por || '').trim()
  const telefonoRecibe = String(body?.telefono_recibe || '').trim()
  const firma = String(body?.firma || '').trim()
  const fotosBody = Array.isArray(body?.fotos)
    ? body.fotos
    : body?.foto_data
      ? [{ nombre: body?.foto_nombre || null, data: body.foto_data }]
      : []
  const bucket = 'comprobantes-entrega'

  if (!pedidoId || !recibidoPor || !firma) {
    return json({ error: 'Pedido, recibido por y firma son obligatorios' }, 400)
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  const { data: repartidor, error: repError } = await supabaseAdmin
    .from('repartidores')
    .select('*')
    .or(`auth_user_id.eq.${userData.user.id},email.eq.${userData.user.email}`)
    .maybeSingle()

  if (repError || !repartidor) {
    return json({ error: 'No encontre el repartidor de esta sesion' }, 403)
  }

  const { data: pedido, error: pedidoError } = await supabaseAdmin
    .from('pedidos')
    .select('id, estado')
    .eq('id', pedidoId)
    .single()

  if (pedidoError || !pedido) {
    return json({ error: 'Pedido no encontrado' }, 404)
  }

  const { data: asignaciones, error: asignacionError } = await supabaseAdmin
    .from('lista_entrega_pedidos')
    .select('id, lista_id, listas_entrega!inner(repartidor_id)')
    .eq('pedido_id', pedidoId)
    .eq('listas_entrega.repartidor_id', repartidor.id)

  if (asignacionError) {
    return json({ error: asignacionError.message }, 400)
  }

  // Si no tiene lista asignada, se permite la entrega igual (entrega ad-hoc sin lista)

  const entregadoAt = new Date().toISOString()
  await ensureBucket(supabaseAdmin, bucket)

  const firmaPath = firma.startsWith('data:image')
    ? `firmas/${pedidoId}-${Date.now()}.png`
    : null
  let firmaUrl = null
  const fotos: Array<{ nombre: string | null; url: string; path: string }> = []

  if (firmaPath) {
    const upload = await subirDataUrl(supabaseAdmin, bucket, firmaPath, firma)
    if (upload.error) return json({ error: upload.error }, 400)
    firmaUrl = publicUrl(supabaseAdmin, bucket, firmaPath)
  }

  for (let index = 0; index < fotosBody.length; index += 1) {
    const fotoItem = fotosBody[index]
    const nombre = fotoItem?.nombre ? String(fotoItem.nombre).trim() : null
    const data = fotoItem?.data ? String(fotoItem.data) : null

    if (!data?.startsWith('data:image')) continue

    const fotoPath = `fotos/${pedidoId}-${Date.now()}-${index + 1}.jpg`
    const upload = await subirDataUrl(supabaseAdmin, bucket, fotoPath, data)
    if (upload.error) return json({ error: upload.error }, 400)
    fotos.push({
      nombre,
      url: publicUrl(supabaseAdmin, bucket, fotoPath),
      path: fotoPath,
    })
  }

  const comprobante = {
    tipo: 'entrega_repartidor',
    repartidor: repartidor.nombre || 'Repartidor',
    repartidor_id: repartidor.id,
    recibido_por: recibidoPor,
    telefono_recibe: telefonoRecibe,
    firma_url: firmaUrl,
    firma_path: firmaPath,
    fotos,
    foto_nombre: fotos[0]?.nombre || null,
    foto_url: fotos[0]?.url || null,
    foto_path: fotos[0]?.path || null,
    entregado_at: entregadoAt,
  }

  const { error: updateError } = await supabaseAdmin
    .from('pedidos')
    .update({
      estado: 'Entregado',
      fecha_entrega: entregadoAt,
      recibido_por: recibidoPor,
    })
    .eq('id', pedidoId)

  if (updateError) {
    return json({ error: updateError.message }, 400)
  }

  const { error: historialError } = await supabaseAdmin.from('historial_estados').insert({
    pedido_id: pedidoId,
    estado_anterior: pedido.estado,
    estado_nuevo: 'Entregado',
    notas: JSON.stringify(comprobante),
  })

  if (historialError) {
    return json({ error: historialError.message }, 400)
  }

  const { error: detalleError } = await supabaseAdmin
    .from('lista_entrega_pedidos')
    .update({ estado: 'entregado' })
    .eq('pedido_id', pedidoId)

  if (detalleError) {
    return json({ error: detalleError.message }, 400)
  }

  const listaIds = [...new Set(asignaciones.map((item) => item.lista_id).filter(Boolean))]

  for (const listaId of listaIds) {
    const { data: itemsLista } = await supabaseAdmin
      .from('lista_entrega_pedidos')
      .select('estado, pedidos(estado)')
      .eq('lista_id', listaId)

    const quedanPendientes = (itemsLista || []).some((item) =>
      item.estado !== 'entregado' && item.pedidos?.estado !== 'Entregado'
    )

    if (!quedanPendientes) {
      await supabaseAdmin
        .from('listas_entrega')
        .update({ estado: 'completada' })
        .eq('id', listaId)
    }
  }

  return json({ ok: true, comprobante }, 200)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado al confirmar entrega'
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

async function ensureBucket(supabaseAdmin: ReturnType<typeof createClient>, bucket: string) {
  const { data } = await supabaseAdmin.storage.getBucket(bucket)
  if (data) return
  await supabaseAdmin.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  })
}

async function subirDataUrl(
  supabaseAdmin: ReturnType<typeof createClient>,
  bucket: string,
  path: string,
  dataUrl: string,
) {
  const match = dataUrl.match(/^data:(.+);base64,(.*)$/)
  if (!match) return { error: 'Imagen invalida' }

  const mimeType = match[1]
  const bytes = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0))
  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(path, bytes, {
      contentType: mimeType,
      upsert: true,
    })

  return { error: error?.message || null }
}

function publicUrl(supabaseAdmin: ReturnType<typeof createClient>, bucket: string, path: string) {
  return supabaseAdmin.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

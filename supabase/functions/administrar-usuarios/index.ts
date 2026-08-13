import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const rolesPermitidos = new Set(['admin', 'asistente', 'bodega', 'repartidor'])

Deno.serve(async (req) => {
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

  if (userData.user.user_metadata?.rol !== 'admin') {
    return json({ error: 'Solo admin puede administrar usuarios' }, 403)
  }

  const body = await req.json().catch(() => null)
  const action = String(body?.action || 'guardar').trim().toLowerCase()

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  if (action === 'listar') {
    const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (listError) {
      return json({ error: listError.message }, 400)
    }

    const usuarios = usersData.users
      .map((user) => {
        const metadata = user.user_metadata || {}
        const rol = String(metadata.rol || '').toLowerCase()
        if (!rolesPermitidos.has(rol)) return null
        return {
          id: user.id,
          email: user.email,
          nombre: metadata.nombre || user.email,
          telefono: metadata.telefono || '',
          rol,
          ubicacion: metadata.ubicacion || '',
          activo: metadata.activo !== false,
          creado: user.created_at,
          ultimo_ingreso: user.last_sign_in_at,
        }
      })
      .filter(Boolean)
      .sort((a, b) =>
        String(a?.rol || '').localeCompare(String(b?.rol || '')) ||
        String(a?.nombre || '').localeCompare(String(b?.nombre || '')),
      )

    return json({ usuarios }, 200)
  }

  if (action === 'eliminar') {
    const id = String(body?.id || '').trim()
    if (!id) return json({ error: 'Falta el usuario a eliminar' }, 400)
    if (id === userData.user.id) return json({ error: 'No puedes eliminar tu propio login activo' }, 400)

    const { data: targetData, error: targetError } = await supabaseAdmin.auth.admin.getUserById(id)
    if (targetError || !targetData.user) {
      return json({ error: targetError?.message || 'Usuario no encontrado' }, 404)
    }

    const targetEmail = targetData.user.email || ''
    await supabaseAdmin.from('repartidores').delete().eq('auth_user_id', id)
    if (targetEmail) {
      await supabaseAdmin.from('repartidores').delete().eq('email', targetEmail)
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(id)
    if (deleteError) {
      return json({ error: deleteError.message }, 400)
    }

    return json({ ok: true }, 200)
  }

  const id = String(body?.id || '').trim()
  const nombre = String(body?.nombre || '').trim()
  const telefono = String(body?.telefono || '').trim()
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '').trim()
  const rolSolicitado = String(body?.rol || 'asistente').trim().toLowerCase()
  const ubicacion = String(body?.ubicacion || '').trim()
  const activo = body?.activo !== false

  if (!rolesPermitidos.has(rolSolicitado)) {
    return json({ error: 'Rol no permitido' }, 400)
  }

  if (!nombre || !email || (!id && !password)) {
    return json({ error: 'Nombre, email y contrasena son obligatorios para crear usuario' }, 400)
  }

  if (password && password.length < 8) {
    return json({ error: 'La contrasena debe tener al menos 8 caracteres' }, 400)
  }

  const metadata = {
    rol: rolSolicitado,
    nombre,
    telefono,
    ubicacion: rolSolicitado === 'bodega' ? (ubicacion || 'Honduras') : '',
    activo,
  }

  let authUser: any = null

  if (id) {
    const cambios: Record<string, unknown> = {
      email,
      user_metadata: metadata,
    }
    if (password) cambios.password = password

    const { data: updated, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(id, cambios)
    if (updateError) return json({ error: updateError.message }, 400)
    authUser = updated.user
  } else {
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: metadata,
    })

    authUser = created?.user

    if (createError) {
      const existe = createError.message?.toLowerCase().includes('already') ||
        createError.message?.toLowerCase().includes('registered') ||
        createError.message?.toLowerCase().includes('exists')

      if (!existe) {
        return json({ error: createError.message || 'No se pudo crear el usuario' }, 400)
      }

      const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      })

      if (listError) {
        return json({ error: listError.message }, 400)
      }

      authUser = usersData.users.find((user) => user.email?.toLowerCase() === email)

      if (!authUser) {
        return json({ error: 'Ese correo ya existe, pero no pude encontrar el usuario' }, 400)
      }

      const { data: updated, error: updateUserError } = await supabaseAdmin.auth.admin.updateUserById(authUser.id, {
        ...(password ? { password } : {}),
        user_metadata: {
          ...authUser.user_metadata,
          ...metadata,
        },
      })

      if (updateUserError) {
        return json({ error: updateUserError.message }, 400)
      }

      authUser = updated.user
    }
  }

  if (!authUser) {
    return json({ error: 'No se pudo guardar el usuario' }, 400)
  }

  if (rolSolicitado === 'repartidor') {
    await supabaseAdmin.from('repartidores').upsert({
      auth_user_id: authUser.id,
      nombre,
      telefono,
      email,
      activo,
    }, { onConflict: 'email' })
  }

  return json({
    usuario: {
      id: authUser.id,
      email: authUser.email,
      nombre,
      telefono,
      rol: rolSolicitado,
      ubicacion: metadata.ubicacion,
      activo,
    },
  }, 200)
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

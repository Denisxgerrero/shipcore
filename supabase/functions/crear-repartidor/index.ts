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
    return json({ error: 'Solo admin puede crear repartidores' }, 403)
  }

  const body = await req.json().catch(() => null)
  const nombre = String(body?.nombre || '').trim()
  const telefono = String(body?.telefono || '').trim()
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '').trim()

  if (!nombre || !email || !password) {
    return json({ error: 'Nombre, email y contrasena son obligatorios' }, 400)
  }

  if (password.length < 8) {
    return json({ error: 'La contrasena debe tener al menos 8 caracteres' }, 400)
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      rol: 'repartidor',
      nombre,
      telefono,
    },
  })

  let authUser = created?.user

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
      password,
      user_metadata: {
        ...authUser.user_metadata,
        rol: 'repartidor',
        nombre,
        telefono,
      },
    })

    if (updateUserError) {
      return json({ error: updateUserError.message }, 400)
    }

    authUser = updated.user
  }

  if (!authUser) {
    return json({ error: 'No se pudo crear el usuario' }, 400)
  }

  const { data: repartidor, error: insertError } = await supabaseAdmin
    .from('repartidores')
    .upsert({
      auth_user_id: authUser.id,
      nombre,
      telefono: telefono || null,
      email,
      activo: true,
    }, { onConflict: 'email' })
    .select()
    .single()

  if (insertError) {
    return json({ error: insertError.message }, 400)
  }

  return json({ repartidor }, 200)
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

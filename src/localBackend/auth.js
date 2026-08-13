// Autenticacion local: reemplaza supabase.auth usando localStorage.
//
// IMPORTANTE: esto es un ambiente demo que corre entero en el navegador. La contrasena
// se guarda con un hash simple para no dejarla en texto plano, pero cualquiera con
// acceso al navegador puede leer el almacenamiento. No sirve como seguridad real:
// para eso hace falta un backend de verdad (por ejemplo el proyecto Supabase original).

import { leerClave, escribirClave, nuevoId } from './almacen'
import { USUARIOS_DEMO } from './datosDemo'

const CLAVE_USUARIOS = 'shipcore_local_usuarios_auth'
const CLAVE_SESION = 'shipcore_local_sesion'
const CLAVE_VERSION_USUARIOS = 'shipcore_local_usuarios_version'
const VERSION_USUARIOS = 1

const oyentes = new Set()

const hashContrasena = (contrasena) => {
  const texto = `shipcore-local::${String(contrasena)}`
  let hash = 5381
  for (let i = 0; i < texto.length; i += 1) {
    hash = ((hash << 5) + hash + texto.charCodeAt(i)) >>> 0
  }
  let hash2 = 52711
  for (let i = texto.length - 1; i >= 0; i -= 1) {
    hash2 = ((hash2 << 5) + hash2 + texto.charCodeAt(i)) >>> 0
  }
  return `${hash.toString(16)}${hash2.toString(16)}`
}

const usuarioBase = (datos) => ({
  id: datos.id || nuevoId(),
  aud: 'authenticated',
  role: 'authenticated',
  email: String(datos.email || '').toLowerCase(),
  email_confirmed_at: datos.email_confirmed_at || new Date().toISOString(),
  phone: '',
  confirmed_at: datos.confirmed_at || new Date().toISOString(),
  last_sign_in_at: datos.last_sign_in_at || null,
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: datos.user_metadata || {},
  identities: [],
  created_at: datos.created_at || new Date().toISOString(),
  updated_at: datos.updated_at || new Date().toISOString(),
  contrasena_hash: datos.contrasena_hash || null,
})

const sembrarUsuarios = () =>
  USUARIOS_DEMO.map((demo) =>
    usuarioBase({
      id: demo.id,
      email: demo.email,
      user_metadata: demo.user_metadata,
      contrasena_hash: hashContrasena(demo.password),
    }),
  )

const cargarUsuarios = () => {
  const guardados = leerClave(CLAVE_USUARIOS)
  const version = leerClave(CLAVE_VERSION_USUARIOS)
  if (Array.isArray(guardados) && guardados.length && version === VERSION_USUARIOS) return guardados

  const iniciales = sembrarUsuarios()
  escribirClave(CLAVE_USUARIOS, iniciales)
  escribirClave(CLAVE_VERSION_USUARIOS, VERSION_USUARIOS)
  return iniciales
}

let usuarios = null

const listaUsuarios = () => {
  if (!usuarios) usuarios = cargarUsuarios()
  return usuarios
}

const guardarUsuarios = () => escribirClave(CLAVE_USUARIOS, listaUsuarios())

export const reiniciarUsuariosDemo = () => {
  usuarios = sembrarUsuarios()
  escribirClave(CLAVE_USUARIOS, usuarios)
  escribirClave(CLAVE_VERSION_USUARIOS, VERSION_USUARIOS)
  escribirClave(CLAVE_SESION, null)
  return usuarios
}

// Se entrega al front una copia sin el hash de la contrasena.
const usuarioPublico = (usuario) => {
  if (!usuario) return null
  const { contrasena_hash: _oculto, ...resto } = usuario
  return { ...resto, user_metadata: { ...(usuario.user_metadata || {}) } }
}

const leerSesion = () => {
  const sesion = leerClave(CLAVE_SESION)
  if (!sesion?.user?.id) return null

  // Se refresca el usuario por si un admin le cambio rol o lo desactivo.
  const actual = listaUsuarios().find((usuario) => usuario.id === sesion.user.id)
  if (!actual) return null
  return { ...sesion, user: usuarioPublico(actual) }
}

const guardarSesion = (sesion) => escribirClave(CLAVE_SESION, sesion)

const avisar = (evento, sesion) => {
  oyentes.forEach((callback) => {
    try {
      callback(evento, sesion)
    } catch (e) {
      console.error('[shipcore-local] error en oyente de auth', e)
    }
  })
}

const crearSesion = (usuario) => ({
  access_token: `local.${usuario.id}.${nuevoId()}`,
  refresh_token: nuevoId(),
  token_type: 'bearer',
  expires_in: 60 * 60 * 24 * 30,
  expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
  user: usuarioPublico(usuario),
})

// Permite a las "funciones" locales saber quien hace la llamada a partir del token.
export const usuarioDesdeToken = (token) => {
  const partes = String(token || '').split('.')
  if (partes[0] !== 'local' || !partes[1]) return null
  const usuario = listaUsuarios().find((item) => item.id === partes[1])
  return usuarioPublico(usuario)
}

export const usuarioActual = () => leerSesion()?.user || null

// ------------------------------------------------------- API tipo supabase.auth

export const crearAuthLocal = () => ({
  async getSession() {
    return { data: { session: leerSesion() }, error: null }
  },

  async getUser() {
    const sesion = leerSesion()
    if (!sesion) return { data: { user: null }, error: { message: 'No hay sesion activa', status: 401 } }
    return { data: { user: sesion.user }, error: null }
  },

  async signInWithPassword({ email, password }) {
    const correo = String(email || '').trim().toLowerCase()
    const usuario = listaUsuarios().find((item) => item.email === correo)

    if (!usuario || usuario.contrasena_hash !== hashContrasena(password)) {
      return {
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials', status: 400 },
      }
    }

    usuario.last_sign_in_at = new Date().toISOString()
    guardarUsuarios()

    const sesion = crearSesion(usuario)
    guardarSesion(sesion)
    avisar('SIGNED_IN', sesion)

    return { data: { user: sesion.user, session: sesion }, error: null }
  },

  async signOut() {
    guardarSesion(null)
    avisar('SIGNED_OUT', null)
    return { error: null }
  },

  async updateUser(cambios = {}) {
    const sesion = leerSesion()
    if (!sesion) return { data: { user: null }, error: { message: 'No hay sesion activa' } }

    const usuario = listaUsuarios().find((item) => item.id === sesion.user.id)
    if (cambios.password) usuario.contrasena_hash = hashContrasena(cambios.password)
    if (cambios.email) usuario.email = String(cambios.email).toLowerCase()
    if (cambios.data) usuario.user_metadata = { ...usuario.user_metadata, ...cambios.data }
    usuario.updated_at = new Date().toISOString()
    guardarUsuarios()

    const nueva = { ...sesion, user: usuarioPublico(usuario) }
    guardarSesion(nueva)
    avisar('USER_UPDATED', nueva)
    return { data: { user: nueva.user }, error: null }
  },

  onAuthStateChange(callback) {
    oyentes.add(callback)
    // supabase-js dispara INITIAL_SESSION en cuanto se suscribe.
    setTimeout(() => callback('INITIAL_SESSION', leerSesion()), 0)

    return {
      data: {
        subscription: {
          id: nuevoId(),
          callback,
          unsubscribe: () => oyentes.delete(callback),
        },
      },
      error: null,
    }
  },

  // Operaciones que en Supabase corren con service role dentro de las Edge Functions.
  admin: {
    async listUsers() {
      return { data: { users: listaUsuarios().map(usuarioPublico) }, error: null }
    },

    async getUserById(id) {
      const usuario = listaUsuarios().find((item) => item.id === id)
      if (!usuario) return { data: { user: null }, error: { message: 'Usuario no encontrado' } }
      return { data: { user: usuarioPublico(usuario) }, error: null }
    },

    async createUser({ email, password, user_metadata: metadata }) {
      const correo = String(email || '').trim().toLowerCase()
      if (listaUsuarios().some((item) => item.email === correo)) {
        return { data: { user: null }, error: { message: 'A user with this email address has already been registered' } }
      }

      const usuario = usuarioBase({
        email: correo,
        user_metadata: metadata || {},
        contrasena_hash: hashContrasena(password),
      })

      listaUsuarios().push(usuario)
      guardarUsuarios()
      return { data: { user: usuarioPublico(usuario) }, error: null }
    },

    async updateUserById(id, cambios = {}) {
      const usuario = listaUsuarios().find((item) => item.id === id)
      if (!usuario) return { data: { user: null }, error: { message: 'Usuario no encontrado' } }

      if (cambios.email) usuario.email = String(cambios.email).toLowerCase()
      if (cambios.password) usuario.contrasena_hash = hashContrasena(cambios.password)
      if (cambios.user_metadata) usuario.user_metadata = { ...cambios.user_metadata }
      usuario.updated_at = new Date().toISOString()
      guardarUsuarios()

      // Si el usuario editado es el de la sesion, se refresca para que el rol cambie al vuelo.
      const sesion = leerSesion()
      if (sesion?.user?.id === id) {
        const actualizada = { ...sesion, user: usuarioPublico(usuario) }
        guardarSesion(actualizada)
        avisar('USER_UPDATED', actualizada)
      }

      return { data: { user: usuarioPublico(usuario) }, error: null }
    },

    async deleteUser(id) {
      const lista = listaUsuarios()
      const indice = lista.findIndex((item) => item.id === id)
      if (indice === -1) return { data: null, error: { message: 'Usuario no encontrado' } }
      lista.splice(indice, 1)
      guardarUsuarios()
      return { data: null, error: null }
    },
  },
})

import { createClient } from '@supabase/supabase-js'
import { crearClienteLocal, instalarHerramientasConsola, URL_LOCAL, CLAVE_LOCAL } from './localBackend'

// ShipCore puede funcionar de dos formas:
//
//  1. Modo local (por defecto en Vercel si no hay variables): todos los datos viven en
//     localStorage del navegador. No hace falta base de datos ni Supabase.
//  2. Modo Supabase: se activa solo cuando existen REACT_APP_SUPABASE_URL y
//     REACT_APP_SUPABASE_ANON_KEY. Tambien se puede forzar con REACT_APP_BACKEND=supabase.
//
// Para forzar el modo local aunque haya variables de Supabase: REACT_APP_BACKEND=local

const urlSupabase = process.env.REACT_APP_SUPABASE_URL
const claveSupabase = process.env.REACT_APP_SUPABASE_ANON_KEY
const backendPedido = String(process.env.REACT_APP_BACKEND || '').trim().toLowerCase()

const hayCredenciales = Boolean(urlSupabase && claveSupabase)
export const modoLocal = backendPedido === 'local' || (backendPedido !== 'supabase' && !hayCredenciales)

let supabase
let supabaseUrl
let supabaseKey

if (modoLocal) {
  supabase = crearClienteLocal()
  supabaseUrl = URL_LOCAL
  supabaseKey = CLAVE_LOCAL
  instalarHerramientasConsola()
  console.info(
    '[ShipCore] Modo local activo: los datos se guardan en este navegador (localStorage). ' +
      'Usa window.shipcoreLocal.reiniciar() para volver a los datos demo.',
  )
} else {
  supabaseUrl = urlSupabase
  supabaseKey = claveSupabase
  supabase = createClient(urlSupabase, claveSupabase, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

export { supabaseUrl, supabaseKey }
export default supabase

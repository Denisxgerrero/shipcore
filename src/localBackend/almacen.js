// Almacen de datos del backend local: guarda todas las tablas en localStorage
// y avisa de cada cambio para emular el realtime de Supabase.

import { TABLAS } from './esquema'
import { construirDatosDemo } from './datosDemo'

export const CLAVE_DATOS = 'shipcore_local_db'
export const CLAVE_VERSION = 'shipcore_local_db_version'
export const VERSION_DATOS = 1

const oyentes = new Set()

// Si el navegador bloquea localStorage (modo privado estricto) se trabaja en memoria.
const memoria = new Map()

const almacenamiento = (() => {
  try {
    const prueba = '__shipcore_prueba__'
    window.localStorage.setItem(prueba, '1')
    window.localStorage.removeItem(prueba)
    return window.localStorage
  } catch (e) {
    return {
      getItem: (clave) => (memoria.has(clave) ? memoria.get(clave) : null),
      setItem: (clave, valor) => memoria.set(clave, valor),
      removeItem: (clave) => memoria.delete(clave),
    }
  }
})()

export const leerClave = (clave) => {
  try {
    const crudo = almacenamiento.getItem(clave)
    return crudo ? JSON.parse(crudo) : null
  } catch (e) {
    return null
  }
}

export const escribirClave = (clave, valor) => {
  try {
    almacenamiento.setItem(clave, JSON.stringify(valor))
  } catch (e) {
    throw new Error(
      'El almacenamiento del navegador esta lleno. Borra fotos o comprobantes viejos, ' +
        'o reinicia los datos demo desde la consola con window.shipcoreLocal.reiniciar().',
    )
  }
}

export const nuevoId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

const baseVacia = () => TABLAS.reduce((acc, tabla) => ({ ...acc, [tabla]: [] }), {})

let baseDatos = null

const cargarBase = () => {
  const guardada = leerClave(CLAVE_DATOS)
  const version = leerClave(CLAVE_VERSION)

  if (guardada && version === VERSION_DATOS) {
    // Se completan tablas nuevas que no existian cuando se guardo la base.
    return { ...baseVacia(), ...guardada }
  }

  const demo = { ...baseVacia(), ...construirDatosDemo() }
  escribirClave(CLAVE_DATOS, demo)
  escribirClave(CLAVE_VERSION, VERSION_DATOS)
  return demo
}

export const obtenerBase = () => {
  if (!baseDatos) baseDatos = cargarBase()
  return baseDatos
}

export const filasDe = (tabla) => {
  const base = obtenerBase()
  if (!base[tabla]) base[tabla] = []
  return base[tabla]
}

export const persistir = () => {
  escribirClave(CLAVE_DATOS, obtenerBase())
}

export const reiniciarDatosDemo = () => {
  baseDatos = { ...baseVacia(), ...construirDatosDemo() }
  escribirClave(CLAVE_DATOS, baseDatos)
  escribirClave(CLAVE_VERSION, VERSION_DATOS)
  emitirCambio({ table: '*', eventType: 'RESET', new: null, old: null })
  return baseDatos
}

export const exportarBase = () => JSON.parse(JSON.stringify(obtenerBase()))

export const importarBase = (datos) => {
  if (!datos || typeof datos !== 'object') throw new Error('Los datos a importar no son validos')
  baseDatos = { ...baseVacia(), ...datos }
  escribirClave(CLAVE_DATOS, baseDatos)
  escribirClave(CLAVE_VERSION, VERSION_DATOS)
  emitirCambio({ table: '*', eventType: 'RESET', new: null, old: null })
  return baseDatos
}

// ---------- Notificacion de cambios (base del realtime local) ----------

export const suscribirCambios = (callback) => {
  oyentes.add(callback)
  return () => oyentes.delete(callback)
}

export const emitirCambio = (evento) => {
  const payload = { schema: 'public', ...evento }
  oyentes.forEach((callback) => {
    try {
      callback(payload)
    } catch (e) {
      console.error('[shipcore-local] error en oyente de cambios', e)
    }
  })
}

// Sincroniza entre pestanas: si otra pestana escribe, se recarga y se avisa.
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (evento) => {
    if (evento.key !== CLAVE_DATOS) return
    baseDatos = null
    obtenerBase()
    emitirCambio({ table: '*', eventType: 'SYNC', new: null, old: null })
  })
}

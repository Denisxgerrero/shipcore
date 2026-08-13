// Cliente local compatible con la API de supabase-js que usa ShipCore.
// Todo se resuelve contra localStorage: no hay red ni base de datos.

import { crearConsulta } from './consultas'
import { crearAuthLocal, reiniciarUsuariosDemo } from './auth'
import { crearCanal, quitarCanal, quitarTodosLosCanales } from './realtime'
import { ejecutarRpc } from './rpc'
import { instalarFuncionesLocales, invocarFuncionLocal, URL_LOCAL } from './funciones'
import { reiniciarDatosDemo, exportarBase, importarBase, obtenerBase } from './almacen'

export { URL_LOCAL }

export const CLAVE_LOCAL = 'shipcore-local-anon-key'

export const crearClienteLocal = () => {
  instalarFuncionesLocales()

  const cliente = {
    from: (tabla) => crearConsulta(tabla),

    rpc: (nombre, parametros) => ejecutarRpc(nombre, parametros),

    auth: crearAuthLocal(),

    channel: (nombre) => crearCanal(nombre),
    removeChannel: (canal) => quitarCanal(canal),
    removeAllChannels: () => quitarTodosLosCanales(),
    getChannels: () => [],

    functions: {
      invoke: async (nombre, opciones = {}) => {
        const sesion = await cliente.auth.getSession()
        const token = sesion.data.session?.access_token
        const { estado, cuerpo } = await invocarFuncionLocal(nombre, opciones.body || {}, token)
        if (estado >= 400) return { data: null, error: { message: cuerpo.error, status: estado } }
        return { data: cuerpo, error: null }
      },
    },

    // Sin Storage: las imagenes se guardan como data URL dentro de los propios registros.
    storage: {
      from: () => ({
        upload: async () => ({ data: null, error: { message: 'Storage no disponible en modo local' } }),
        download: async () => ({ data: null, error: { message: 'Storage no disponible en modo local' } }),
        remove: async () => ({ data: null, error: { message: 'Storage no disponible en modo local' } }),
        getPublicUrl: (ruta) => ({ data: { publicUrl: ruta } }),
      }),
      getBucket: async () => ({ data: null, error: { message: 'Storage no disponible en modo local' } }),
      createBucket: async () => ({ data: null, error: { message: 'Storage no disponible en modo local' } }),
    },
  }

  return cliente
}

// Utilidades de mantenimiento, expuestas en la consola del navegador.
export const instalarHerramientasConsola = () => {
  if (typeof window === 'undefined') return

  window.shipcoreLocal = {
    reiniciar() {
      reiniciarDatosDemo()
      reiniciarUsuariosDemo()
      window.location.reload()
    },
    exportar() {
      return exportarBase()
    },
    descargar() {
      const blob = new Blob([JSON.stringify(exportarBase(), null, 2)], { type: 'application/json' })
      const enlace = document.createElement('a')
      enlace.href = URL.createObjectURL(blob)
      enlace.download = `shipcore-datos-${new Date().toISOString().slice(0, 10)}.json`
      enlace.click()
      URL.revokeObjectURL(enlace.href)
    },
    importar(datos) {
      importarBase(typeof datos === 'string' ? JSON.parse(datos) : datos)
      window.location.reload()
    },
    datos() {
      return obtenerBase()
    },
  }
}

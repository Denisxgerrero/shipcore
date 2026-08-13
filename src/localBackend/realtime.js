// Realtime local: emula supabase.channel(...).on('postgres_changes', ...).subscribe()
// escuchando los cambios que emite el almacen (misma pestana y entre pestanas).

import { suscribirCambios } from './almacen'

const canalesActivos = new Set()

export const crearCanal = (nombre) => {
  const escuchas = []
  let cancelarSuscripcion = null
  let suscrito = false

  const canal = {
    topic: `realtime:${nombre}`,
    nombre,

    on(tipo, filtro, callback) {
      // Solo se manejan cambios de tablas; 'system', 'presence' y demas se ignoran sin romper la cadena.
      if (tipo === 'postgres_changes') {
        escuchas.push({ tabla: filtro?.table || '*', evento: String(filtro?.event || '*').toUpperCase(), callback })
      }
      return canal
    },

    subscribe(callback) {
      if (!suscrito) {
        suscrito = true
        cancelarSuscripcion = suscribirCambios((cambio) => {
          escuchas.forEach((escucha) => {
            const coincideTabla =
              escucha.tabla === '*' || cambio.table === '*' || escucha.tabla === cambio.table
            const coincideEvento =
              escucha.evento === '*' || cambio.eventType === 'SYNC' || cambio.eventType === 'RESET' ||
              escucha.evento === cambio.eventType

            if (!coincideTabla || !coincideEvento) return

            escucha.callback({
              schema: 'public',
              table: cambio.table,
              eventType: cambio.eventType,
              new: cambio.new || {},
              old: cambio.old || {},
              commit_timestamp: new Date().toISOString(),
            })
          })
        })
        canalesActivos.add(canal)
      }

      if (typeof callback === 'function') setTimeout(() => callback('SUBSCRIBED'), 0)
      return canal
    },

    unsubscribe() {
      if (cancelarSuscripcion) cancelarSuscripcion()
      cancelarSuscripcion = null
      suscrito = false
      canalesActivos.delete(canal)
      return Promise.resolve('ok')
    },

    send: () => Promise.resolve('ok'),
  }

  return canal
}

export const quitarCanal = (canal) => {
  if (canal?.unsubscribe) return canal.unsubscribe()
  return Promise.resolve('ok')
}

export const quitarTodosLosCanales = () => {
  const canales = [...canalesActivos]
  canales.forEach((canal) => canal.unsubscribe())
  return Promise.resolve(canales.map(() => 'ok'))
}

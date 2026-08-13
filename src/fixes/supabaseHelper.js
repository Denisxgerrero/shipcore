/**
 * FIX 4: HELPER SEGURO PARA SUPABASE
 * Sin modificar App.js - Se importa donde sea necesario
 * 
 * Importar en ViajesModulo.js línea 1:
 * import { actualizarMultiplesPedidosSeguro } from '../fixes/supabaseHelper'
 */

import supabase from '../supabase'

// Actualizar pedido con validaciones
export const actualizarPedidoSeguro = async (pedidoId, cambios, contexto = 'Actualizar pedido') => {
  try {
    // 1. Obtener pedido actual
    const { data: pedidoActual, error: errorObtener } = await supabase
      .from('pedidos')
      .select('*')
      .eq('id', pedidoId)
      .single()
    
    if (errorObtener || !pedidoActual) {
      throw new Error('Pedido no encontrado')
    }
    
    // 2. Preparar timestamp
    const ahora = new Date().toISOString()
    const cambiosConTimestamp = {
      ...cambios,
      updated_at: ahora
    }
    
    // 3. Actualizar pedido
    const { data, error: errorActualizar } = await supabase
      .from('pedidos')
      .update(cambiosConTimestamp)
      .eq('id', pedidoId)
      .select()
      .single()
    
    if (errorActualizar) {
      throw errorActualizar
    }
    
    // 4. Registrar en historial_estados
    if (cambios.estado && cambios.estado !== pedidoActual.estado) {
      await supabase.from('historial_estados').insert({
        pedido_id: pedidoId,
        estado_anterior: pedidoActual.estado,
        estado_nuevo: cambios.estado,
        notas: cambios.notas_estado || `Actualizado: ${contexto}`,
        created_at: ahora
      })
    }
    
    return { success: true, data, error: null }
  } catch (error) {
    console.error(`[${contexto}]`, error)
    return { success: false, data: null, error: error.message }
  }
}

// Actualizar múltiples pedidos de forma segura (SIN RACE CONDITIONS)
export const actualizarMultiplesPedidosSeguro = async (pedidoIds, cambios, contexto = 'Actualizar múltiples') => {
  try {
    if (!pedidoIds || pedidoIds.length === 0) {
      throw new Error('No hay pedidos para actualizar')
    }
    
    const ahora = new Date().toISOString()
    const cambiosConTimestamp = {
      ...cambios,
      updated_at: ahora
    }
    
    // 1. Actualizar todos los pedidos
    const { error: errorActualizar } = await supabase
      .from('pedidos')
      .update(cambiosConTimestamp)
      .in('id', pedidoIds)
    
    if (errorActualizar) {
      throw errorActualizar
    }
    
    // 2. Registrar en historial para cada pedido (si cambió estado)
    if (cambios.estado) {
      const historialsInsert = await Promise.all(
        pedidoIds.map(pedidoId =>
          supabase.from('historial_estados').insert({
            pedido_id: pedidoId,
            estado_anterior: cambios.estado_anterior || 'desconocido',
            estado_nuevo: cambios.estado,
            notas: `Actualización masiva: ${contexto}`,
            created_at: ahora
          })
        )
      )
      
      const conErrores = historialsInsert.some(r => r.error)
      if (conErrores) {
        console.warn('Algunos registros de historial fallaron', historialsInsert)
      }
    }
    
    return { success: true, actualizado: pedidoIds.length, error: null }
  } catch (error) {
    console.error(`[${contexto}]`, error)
    return { success: false, actualizado: 0, error: error.message }
  }
}

// Buscar pedido con reintentos
export const buscarPedidoSeguro = async (tracking, contexto = 'Buscar pedido') => {
  try {
    const trackingUpper = String(tracking || '').trim().toUpperCase()
    
    if (!trackingUpper) {
      throw new Error('Tracking es requerido')
    }
    
    // Buscar con match exacto
    let { data, error } = await supabase
      .from('pedidos')
      .select('*, clientes(*)')
      .eq('tracking', trackingUpper)
      .maybeSingle()
    
    // Si no encuentra, buscar con ilike
    if (!data && !error) {
      const resultado = await supabase
        .from('pedidos')
        .select('*, clientes(*)')
        .ilike('tracking', trackingUpper)
        .maybeSingle()
      
      data = resultado.data
      error = resultado.error
    }
    
    if (error) {
      throw error
    }
    
    if (!data) {
      throw new Error(`Pedido ${trackingUpper} no encontrado`)
    }
    
    return { success: true, data, error: null }
  } catch (error) {
    console.error(`[${contexto}]`, error)
    return { success: false, data: null, error: error.message }
  }
}

// Crear pedido con validaciones
export const crearPedidoSeguro = async (pedidoData, contexto = 'Crear pedido') => {
  try {
    if (!pedidoData.cliente_id && !pedidoData.clientes) {
      throw new Error('Cliente es requerido')
    }
    
    if (!pedidoData.tracking) {
      throw new Error('Tracking es requerido')
    }
    
    const ahora = new Date().toISOString()
    const pedidoNuevo = {
      ...pedidoData,
      estado: pedidoData.estado || 'nuevo',
      created_at: ahora,
      updated_at: ahora
    }
    
    const { data, error } = await supabase
      .from('pedidos')
      .insert([pedidoNuevo])
      .select()
      .single()
    
    if (error) {
      throw error
    }
    
    // Registrar en historial
    await supabase.from('historial_estados').insert({
      pedido_id: data.id,
      estado_anterior: null,
      estado_nuevo: data.estado,
      notas: `Creado: ${contexto}`,
      created_at: ahora
    })
    
    return { success: true, data, error: null }
  } catch (error) {
    console.error(`[${contexto}]`, error)
    return { success: false, data: null, error: error.message }
  }
}

// Escuchar cambios en tiempo real con reconexión automática
export const escucharPedidosEnTiempoReal = (onCambio, onError) => {
  let canal = null
  let timeoutReconectar = null
  
  const conectar = () => {
    try {
      canal = supabase.channel('pedidos-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'pedidos' },
          (payload) => {
            try {
              onCambio(payload)
            } catch (e) {
              console.error('Error en callback de cambio:', e)
            }
          }
        )
        .on('system', { event: 'join' }, () => {
          console.log('Canal de tiempo real conectado')
          if (timeoutReconectar) clearTimeout(timeoutReconectar)
        })
        .on('system', { event: 'leave' }, () => {
          console.log('Canal desconectado, reconectando...')
          timeoutReconectar = setTimeout(conectar, 5000)
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log('Suscrito a cambios de pedidos')
          } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
            console.warn('Error en canal, reconectando...')
            setTimeout(conectar, 5000)
          }
        })
    } catch (error) {
      console.error('Error en escuchar tiempo real:', error)
      onError?.(error)
      timeoutReconectar = setTimeout(conectar, 5000)
    }
  }
  
  conectar()
  
  // Retornar función para desuscribirse
  return () => {
    if (timeoutReconectar) clearTimeout(timeoutReconectar)
    if (canal) supabase.removeChannel(canal)
  }
}

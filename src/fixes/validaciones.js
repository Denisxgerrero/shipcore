/**
 * FIX 1: VALIDACIONES ROBUSTAS
 * Sin modificar App.js - Se importa donde sea necesario
 * 
 * Importar en VistaBodega.js línea 1:
 * import { validarPeso, validarEmail, validarTelefono } from '../fixes/validaciones'
 */

// Validar peso con límites realistas
export const validarPeso = (peso) => {
  const pesoNum = parseFloat(peso)
  
  if (isNaN(pesoNum)) {
    return { valido: false, error: 'Peso debe ser un número' }
  }
  
  if (pesoNum <= 0) {
    return { valido: false, error: 'Peso debe ser mayor a 0 lbs' }
  }
  
  if (pesoNum > 200) {
    return { valido: false, error: 'Peso no puede exceder 200 lbs' }
  }
  
  return { valido: true, valor: pesoNum }
}

// Validar email con regex
export const validarEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  
  if (!email || !String(email).trim()) {
    return { valido: false, error: 'Email es requerido' }
  }
  
  if (!regex.test(email)) {
    return { valido: false, error: 'Email inválido' }
  }
  
  return { valido: true, valor: email.trim() }
}

// Validar teléfono
export const validarTelefono = (telefono) => {
  const limpio = String(telefono || '').replace(/\D/g, '')
  
  if (limpio.length === 0) {
    return { valido: false, error: 'Teléfono es requerido' }
  }
  
  if (limpio.length < 7) {
    return { valido: false, error: 'Teléfono debe tener al menos 7 dígitos' }
  }
  
  if (limpio.length > 15) {
    return { valido: false, error: 'Teléfono no puede exceder 15 dígitos' }
  }
  
  return { valido: true, valor: limpio }
}

// Validar nombre
export const validarNombre = (nombre) => {
  const limpio = String(nombre || '').trim()
  
  if (!limpio) {
    return { valido: false, error: 'Nombre es requerido' }
  }
  
  if (limpio.length < 2) {
    return { valido: false, error: 'Nombre debe tener al menos 2 caracteres' }
  }
  
  if (limpio.length > 100) {
    return { valido: false, error: 'Nombre no puede exceder 100 caracteres' }
  }
  
  return { valido: true, valor: limpio }
}

// Validar tracking
export const validarTracking = (tracking) => {
  const limpio = String(tracking || '').trim().toUpperCase()
  
  if (!limpio) {
    return { valido: false, error: 'Tracking es requerido' }
  }
  
  if (limpio.length < 3) {
    return { valido: false, error: 'Tracking muy corto' }
  }
  
  return { valido: true, valor: limpio }
}

// Validar cantidad
export const validarCantidad = (cantidad, min = 1, max = 1000) => {
  const num = parseInt(cantidad, 10)
  
  if (isNaN(num)) {
    return { valido: false, error: 'Cantidad debe ser un número' }
  }
  
  if (num < min) {
    return { valido: false, error: `Cantidad mínima: ${min}` }
  }
  
  if (num > max) {
    return { valido: false, error: `Cantidad máxima: ${max}` }
  }
  
  return { valido: true, valor: num }
}

// Validar archivo (foto/comprobante)
export const validarArchivo = (file, maxMB = 10, tiposPermitidos = ['image/jpeg', 'image/png']) => {
  if (!file) {
    return { valido: false, error: 'Archivo es requerido' }
  }
  
  const maxBytes = maxMB * 1024 * 1024
  
  if (file.size > maxBytes) {
    return { valido: false, error: `Archivo no puede exceder ${maxMB}MB` }
  }
  
  if (!tiposPermitidos.includes(file.type)) {
    return { valido: false, error: `Tipos permitidos: ${tiposPermitidos.join(', ')}` }
  }
  
  return { valido: true, valor: file }
}

// Validar rango de fechas
export const validarFechas = (fechaInicio, fechaFin) => {
  const inicio = new Date(fechaInicio)
  const fin = new Date(fechaFin)
  
  if (isNaN(inicio.getTime())) {
    return { valido: false, error: 'Fecha inicio inválida' }
  }
  
  if (isNaN(fin.getTime())) {
    return { valido: false, error: 'Fecha fin inválida' }
  }
  
  if (inicio > fin) {
    return { valido: false, error: 'Fecha inicio no puede ser posterior a fecha fin' }
  }
  
  return { valido: true, valor: { inicio, fin } }
}

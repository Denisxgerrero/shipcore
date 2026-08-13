// Constructor de consultas compatible con PostgREST / supabase-js, resuelto en memoria
// sobre las tablas guardadas en localStorage.

import { filasDe, persistir, emitirCambio, nuevoId } from './almacen'
import { TABLAS_ID_MANUAL, TABLAS_CON_CREATED_AT, obtenerRelacion } from './esquema'

// ---------------------------------------------------------------- utilidades

const esVacio = (valor) => valor === null || valor === undefined

const igual = (a, b) => {
  if (a === b) return true
  if (esVacio(a) || esVacio(b)) return false
  if (typeof a === 'boolean' || typeof b === 'boolean') return Boolean(a) === Boolean(b)
  if (typeof a === 'number' || typeof b === 'number') {
    const na = Number(a)
    const nb = Number(b)
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na === nb
  }
  return String(a) === String(b)
}

const comparar = (a, b) => {
  if (esVacio(a) && esVacio(b)) return 0
  if (esVacio(a)) return 1 // los nulos van al final
  if (esVacio(b)) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  const na = Number(a)
  const nb = Number(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && typeof a !== 'boolean' && typeof b !== 'boolean') return na - nb
  return String(a).localeCompare(String(b))
}

const patronALike = (patron, sensible) => {
  const escapado = String(patron)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/%/g, '.*')
    .replace(/_/g, '.')
  return new RegExp(`^${escapado}$`, sensible ? '' : 'i')
}

const convertirValorTexto = (texto) => {
  const limpio = String(texto).trim()
  if (limpio === 'null') return null
  if (limpio === 'true') return true
  if (limpio === 'false') return false
  if (limpio.startsWith('"') && limpio.endsWith('"')) return limpio.slice(1, -1)
  return limpio
}

// ------------------------------------------------- parseo del texto de select

const dividirNivelSuperior = (texto) => {
  const partes = []
  let profundidad = 0
  let actual = ''
  for (const caracter of String(texto)) {
    if (caracter === '(') {
      profundidad += 1
      actual += caracter
    } else if (caracter === ')') {
      profundidad -= 1
      actual += caracter
    } else if (caracter === ',' && profundidad === 0) {
      partes.push(actual)
      actual = ''
    } else {
      actual += caracter
    }
  }
  partes.push(actual)
  return partes.map((parte) => parte.trim()).filter(Boolean)
}

const parsearSeleccion = (texto) =>
  dividirNivelSuperior(texto || '*').map((parte) => {
    const abre = parte.indexOf('(')

    if (abre === -1) {
      if (parte === '*') return { comodin: true }
      const [alias, columna] = parte.includes(':') ? parte.split(':') : [parte, parte]
      return { nombre: columna.trim(), alias: alias.trim() }
    }

    const cierra = parte.lastIndexOf(')')
    let encabezado = parte.slice(0, abre).trim()
    const interior = parte.slice(abre + 1, cierra)

    const interno = encabezado.includes('!inner')
    encabezado = encabezado.replace('!inner', '').replace(/!left/g, '').trim()
    // Un modificador tipo relacion!fk se reduce al nombre de la relacion.
    encabezado = encabezado.split('!')[0].trim()

    const [alias, relacion] = encabezado.includes(':') ? encabezado.split(':') : [encabezado, encabezado]

    return {
      nombre: relacion.trim(),
      alias: alias.trim(),
      interno,
      hijos: parsearSeleccion(interior),
    }
  })

// --------------------------------------------------- resolucion de relaciones

const relacionadasDe = (tabla, nombreRelacion, fila) => {
  const relacion = obtenerRelacion(tabla, nombreRelacion)
  if (!relacion) return { relacion: null, filas: [] }

  const valor = fila[relacion.columnaLocal]
  if (esVacio(valor)) return { relacion, filas: [] }

  const filas = filasDe(relacion.tabla).filter((candidata) => igual(candidata[relacion.columnaForanea], valor))
  return { relacion, filas }
}

const materializar = (fila, nodos, tabla) => {
  const salida = {}

  for (const nodo of nodos) {
    if (nodo.comodin) {
      Object.assign(salida, fila)
      continue
    }

    if (!nodo.hijos) {
      salida[nodo.alias] = nodo.nombre in fila ? fila[nodo.nombre] : null
      continue
    }

    const { relacion, filas } = relacionadasDe(tabla, nodo.nombre, fila)

    if (!relacion) {
      salida[nodo.alias] = nodo.interno ? null : null
      if (nodo.interno) return null
      continue
    }

    if (relacion.tipo === 'uno') {
      const relacionada = filas[0] || null
      if (!relacionada) {
        if (nodo.interno) return null
        salida[nodo.alias] = null
        continue
      }
      const hija = materializar(relacionada, nodo.hijos, relacion.tabla)
      if (!hija && nodo.interno) return null
      salida[nodo.alias] = hija
    } else {
      const hijas = filas
        .map((relacionada) => materializar(relacionada, nodo.hijos, relacion.tabla))
        .filter(Boolean)
      if (nodo.interno && hijas.length === 0) return null
      salida[nodo.alias] = hijas
    }
  }

  return salida
}

// ------------------------------------------------------------------- filtros

const valorEnRuta = (fila, tabla, ruta) => {
  // Devuelve { valores: [...] }. Para relaciones "muchos" puede haber varios valores.
  const partes = ruta.split('.')
  if (partes.length === 1) return { valores: [fila[ruta]] }

  const [nombreRelacion, ...resto] = partes
  const { relacion, filas } = relacionadasDe(tabla, nombreRelacion, fila)
  if (!relacion) return { valores: [] }

  const valores = []
  filas.forEach((relacionada) => {
    valores.push(...valorEnRuta(relacionada, relacion.tabla, resto.join('.')).valores)
  })
  return { valores }
}

const evaluarOperador = (valor, operador, esperado) => {
  switch (operador) {
    case 'eq':
      return igual(valor, esperado)
    case 'neq':
      return !igual(valor, esperado)
    case 'gt':
      return !esVacio(valor) && comparar(valor, esperado) > 0
    case 'gte':
      return !esVacio(valor) && comparar(valor, esperado) >= 0
    case 'lt':
      return !esVacio(valor) && comparar(valor, esperado) < 0
    case 'lte':
      return !esVacio(valor) && comparar(valor, esperado) <= 0
    case 'is':
      if (esperado === null) return esVacio(valor)
      return igual(valor, esperado)
    case 'like':
      return !esVacio(valor) && patronALike(esperado, true).test(String(valor))
    case 'ilike':
      return !esVacio(valor) && patronALike(esperado, false).test(String(valor))
    case 'in':
      return (Array.isArray(esperado) ? esperado : []).some((item) => igual(valor, item))
    case 'contains':
      if (Array.isArray(valor)) return (Array.isArray(esperado) ? esperado : [esperado]).every((item) => valor.some((v) => igual(v, item)))
      return !esVacio(valor) && String(valor).includes(String(esperado))
    default:
      return true
  }
}

const cumpleFiltro = (fila, tabla, filtro) => {
  if (filtro.tipo === 'or') {
    return filtro.condiciones.some((condicion) => cumpleFiltro(fila, tabla, condicion))
  }

  const { valores } = valorEnRuta(fila, tabla, filtro.columna)
  const resultado = valores.some((valor) => evaluarOperador(valor, filtro.operador, filtro.valor))
  const conRelacion = filtro.columna.includes('.')

  // Sobre una relacion vacia PostgREST no devuelve fila cuando el filtro es de igualdad.
  if (conRelacion && valores.length === 0) return filtro.negado ? true : false

  return filtro.negado ? !resultado : resultado
}

const parsearCondicionesOr = (texto) =>
  dividirNivelSuperior(texto).map((condicion) => {
    const [columna, operador, ...resto] = condicion.split('.')
    const crudo = resto.join('.')
    if (operador === 'in') {
      const lista = crudo.replace(/^\(/, '').replace(/\)$/, '').split(',').map(convertirValorTexto)
      return { tipo: 'filtro', columna, operador: 'in', valor: lista }
    }
    return { tipo: 'filtro', columna, operador, valor: convertirValorTexto(crudo) }
  })

// ------------------------------------------------------ constructor principal

const errorPg = (mensaje, codigo = 'PGRST000') => ({ message: mensaje, details: '', hint: '', code: codigo })

export function crearConsulta(tabla) {
  const estado = {
    operacion: 'select',
    columnas: '*',
    filtros: [],
    ordenes: [],
    limite: null,
    rango: null,
    unico: null,
    contar: null,
    soloConteo: false,
    valores: null,
    opcionesUpsert: null,
    devolverFilas: false,
  }

  const agregarFiltro = (columna, operador, valor, negado = false) => {
    estado.filtros.push({ tipo: 'filtro', columna, operador, valor, negado })
    return constructor
  }

  const filasFiltradas = () =>
    filasDe(tabla).filter((fila) => estado.filtros.every((filtro) => cumpleFiltro(fila, tabla, filtro)))

  const aplicarOrdenYCorte = (filas) => {
    let resultado = [...filas]

    estado.ordenes.forEach((orden) => {
      resultado.sort((a, b) => {
        const signo = orden.ascendente ? 1 : -1
        return comparar(a[orden.columna], b[orden.columna]) * signo
      })
    })

    if (estado.rango) resultado = resultado.slice(estado.rango.desde, estado.rango.hasta + 1)
    if (estado.limite !== null) resultado = resultado.slice(0, estado.limite)

    return resultado
  }

  const proyectar = (filas) => {
    const nodos = parsearSeleccion(estado.columnas)
    return filas.map((fila) => materializar(fila, nodos, tabla)).filter(Boolean)
  }

  const valoresConDefectos = (registro) => {
    const nuevo = { ...registro }
    if (!TABLAS_ID_MANUAL.has(tabla) && esVacio(nuevo.id)) nuevo.id = nuevoId()
    if (TABLAS_CON_CREATED_AT.has(tabla) && esVacio(nuevo.created_at)) nuevo.created_at = new Date().toISOString()
    if (tabla === 'historial_estados' && esVacio(nuevo.fecha)) nuevo.fecha = nuevo.created_at
    return nuevo
  }

  const ejecutarSelect = () => {
    const filtradas = filasFiltradas()

    if (estado.soloConteo) {
      return { data: null, error: null, count: filtradas.length, status: 200, statusText: 'OK' }
    }

    const finales = proyectar(aplicarOrdenYCorte(filtradas))
    const conteo = estado.contar ? filtradas.length : null

    if (estado.unico === 'single') {
      if (finales.length !== 1) {
        return {
          data: null,
          error: errorPg(
            finales.length === 0
              ? 'No se encontro ninguna fila con ese filtro'
              : 'Se encontro mas de una fila y se esperaba una sola',
            'PGRST116',
          ),
          count: conteo,
          status: 406,
          statusText: 'Not Acceptable',
        }
      }
      return { data: finales[0], error: null, count: conteo, status: 200, statusText: 'OK' }
    }

    if (estado.unico === 'maybeSingle') {
      if (finales.length > 1) {
        return {
          data: null,
          error: errorPg('Se encontro mas de una fila y se esperaba una sola', 'PGRST116'),
          count: conteo,
          status: 406,
          statusText: 'Not Acceptable',
        }
      }
      return { data: finales[0] || null, error: null, count: conteo, status: 200, statusText: 'OK' }
    }

    return { data: finales, error: null, count: conteo, status: 200, statusText: 'OK' }
  }

  const respuestaMutacion = (afectadas) => {
    if (!estado.devolverFilas) {
      return { data: null, error: null, count: afectadas.length, status: 201, statusText: 'Created' }
    }

    const proyectadas = proyectar(aplicarOrdenYCorte(afectadas))

    if (estado.unico === 'single') {
      if (proyectadas.length !== 1) {
        return {
          data: null,
          error: errorPg('Se esperaba exactamente una fila afectada', 'PGRST116'),
          count: afectadas.length,
          status: 406,
          statusText: 'Not Acceptable',
        }
      }
      return { data: proyectadas[0], error: null, count: afectadas.length, status: 200, statusText: 'OK' }
    }

    if (estado.unico === 'maybeSingle') {
      return { data: proyectadas[0] || null, error: null, count: afectadas.length, status: 200, statusText: 'OK' }
    }

    return { data: proyectadas, error: null, count: afectadas.length, status: 200, statusText: 'OK' }
  }

  const ejecutarInsert = () => {
    const registros = (Array.isArray(estado.valores) ? estado.valores : [estado.valores]).map(valoresConDefectos)
    const filas = filasDe(tabla)
    registros.forEach((registro) => filas.push(registro))
    persistir()
    registros.forEach((registro) => emitirCambio({ table: tabla, eventType: 'INSERT', new: registro, old: null }))
    return respuestaMutacion(registros)
  }

  const ejecutarUpdate = () => {
    const filas = filasDe(tabla)
    const afectadas = []

    filas.forEach((fila, indice) => {
      if (!estado.filtros.every((filtro) => cumpleFiltro(fila, tabla, filtro))) return
      const anterior = { ...fila }
      const actualizada = { ...fila, ...estado.valores }
      filas[indice] = actualizada
      afectadas.push({ anterior, actualizada })
    })

    persistir()
    afectadas.forEach(({ anterior, actualizada }) =>
      emitirCambio({ table: tabla, eventType: 'UPDATE', new: actualizada, old: anterior }),
    )
    return respuestaMutacion(afectadas.map((item) => item.actualizada))
  }

  const ejecutarUpsert = () => {
    const registros = Array.isArray(estado.valores) ? estado.valores : [estado.valores]
    const columnasConflicto = String(estado.opcionesUpsert?.onConflict || 'id')
      .split(',')
      .map((columna) => columna.trim())
      .filter(Boolean)

    const filas = filasDe(tabla)
    const resultado = []

    registros.forEach((registro) => {
      const indice = filas.findIndex((fila) =>
        columnasConflicto.every((columna) => !esVacio(registro[columna]) && igual(fila[columna], registro[columna])),
      )

      if (indice >= 0) {
        const anterior = { ...filas[indice] }
        const actualizada = { ...filas[indice], ...registro }
        filas[indice] = actualizada
        resultado.push(actualizada)
        emitirCambio({ table: tabla, eventType: 'UPDATE', new: actualizada, old: anterior })
      } else {
        const nueva = valoresConDefectos(registro)
        filas.push(nueva)
        resultado.push(nueva)
        emitirCambio({ table: tabla, eventType: 'INSERT', new: nueva, old: null })
      }
    })

    persistir()
    return respuestaMutacion(resultado)
  }

  const ejecutarDelete = () => {
    const filas = filasDe(tabla)
    const eliminadas = []

    for (let indice = filas.length - 1; indice >= 0; indice -= 1) {
      if (!estado.filtros.every((filtro) => cumpleFiltro(filas[indice], tabla, filtro))) continue
      eliminadas.push(filas[indice])
      filas.splice(indice, 1)
    }

    persistir()
    eliminadas.forEach((fila) => emitirCambio({ table: tabla, eventType: 'DELETE', new: null, old: fila }))
    return respuestaMutacion(eliminadas)
  }

  const ejecutar = async () => {
    try {
      switch (estado.operacion) {
        case 'insert':
          return ejecutarInsert()
        case 'update':
          return ejecutarUpdate()
        case 'upsert':
          return ejecutarUpsert()
        case 'delete':
          return ejecutarDelete()
        default:
          return ejecutarSelect()
      }
    } catch (error) {
      return {
        data: null,
        error: errorPg(error?.message || 'Error inesperado en el backend local'),
        count: null,
        status: 500,
        statusText: 'Internal Server Error',
      }
    }
  }

  const constructor = {
    select(columnas = '*', opciones = {}) {
      estado.columnas = columnas || '*'
      if (estado.operacion === 'select') {
        estado.contar = opciones.count || null
        estado.soloConteo = Boolean(opciones.head)
      } else {
        estado.devolverFilas = true
      }
      return constructor
    },

    insert(valores) {
      estado.operacion = 'insert'
      estado.valores = valores
      return constructor
    },

    update(valores) {
      estado.operacion = 'update'
      estado.valores = valores
      return constructor
    },

    upsert(valores, opciones = {}) {
      estado.operacion = 'upsert'
      estado.valores = valores
      estado.opcionesUpsert = opciones
      return constructor
    },

    delete() {
      estado.operacion = 'delete'
      return constructor
    },

    eq: (columna, valor) => agregarFiltro(columna, 'eq', valor),
    neq: (columna, valor) => agregarFiltro(columna, 'neq', valor),
    gt: (columna, valor) => agregarFiltro(columna, 'gt', valor),
    gte: (columna, valor) => agregarFiltro(columna, 'gte', valor),
    lt: (columna, valor) => agregarFiltro(columna, 'lt', valor),
    lte: (columna, valor) => agregarFiltro(columna, 'lte', valor),
    like: (columna, patron) => agregarFiltro(columna, 'like', patron),
    ilike: (columna, patron) => agregarFiltro(columna, 'ilike', patron),
    is: (columna, valor) => agregarFiltro(columna, 'is', valor),
    in: (columna, lista) => agregarFiltro(columna, 'in', lista),
    contains: (columna, valor) => agregarFiltro(columna, 'contains', valor),
    filter: (columna, operador, valor) => agregarFiltro(columna, operador, valor),
    not: (columna, operador, valor) => agregarFiltro(columna, operador, valor, true),

    match(condiciones) {
      Object.entries(condiciones || {}).forEach(([columna, valor]) => agregarFiltro(columna, 'eq', valor))
      return constructor
    },

    or(texto) {
      estado.filtros.push({ tipo: 'or', condiciones: parsearCondicionesOr(texto) })
      return constructor
    },

    order(columna, opciones = {}) {
      estado.ordenes.push({ columna, ascendente: opciones.ascending !== false })
      return constructor
    },

    limit(cantidad) {
      estado.limite = cantidad
      return constructor
    },

    range(desde, hasta) {
      estado.rango = { desde, hasta }
      return constructor
    },

    single() {
      estado.unico = 'single'
      return constructor
    },

    maybeSingle() {
      estado.unico = 'maybeSingle'
      return constructor
    },

    // Estos existen solo para no romper cadenas que los usen.
    abortSignal: () => constructor,
    throwOnError: () => constructor,
    csv: () => constructor,

    then(alResolver, alRechazar) {
      return ejecutar().then(alResolver, alRechazar)
    },

    catch(alRechazar) {
      return ejecutar().catch(alRechazar)
    },

    finally(alFinalizar) {
      return ejecutar().finally(alFinalizar)
    },
  }

  return constructor
}

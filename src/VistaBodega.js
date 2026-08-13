import { useState, useRef, useEffect, useCallback } from 'react'
import supabase from './supabase'
import { textoNormalizado, nombreCompletoCliente, lineaOperacionPedido } from './utilsPedidos'

const IDIOMA_KEY = 'shipcore_lang'
const IDIOMA_APP_KEY = 'shipcore_idioma'

const traduccionesBodegaEn = {
  'ShipCore': 'ShipCore',
  'Bodega': 'Warehouse',
  'Salir': 'Log Out',
  'Volver': 'Back',
  'Escaneando QR': 'Scanning QR',
  'Apunta la camara al QR del paquete': 'Point the camera at the package QR',
  'Apunta la cÃ¡mara al QR del paquete': 'Point the camera at the package QR',
  'Escanear Paquete': 'Scan Package',
  'Como quieres escanear?': 'How do you want to scan?',
  'Â¿CÃ³mo quieres escanear?': 'How do you want to scan?',
  'Camara': 'Camera',
  'CÃ¡mara': 'Camera',
  'Escanear QR con el telefono': 'Scan QR with the phone',
  'Escanear QR con el telÃ©fono': 'Scan QR with the phone',
  'Codigo Manual': 'Manual Code',
  'CÃ³digo Manual': 'Manual Code',
  'Escribir el codigo del paquete': 'Enter the package code',
  'Escribir el cÃ³digo del paquete': 'Enter the package code',
  'Lector USB': 'USB Scanner',
  'Escaner fisico conectado': 'Physical scanner connected',
  'EscÃ¡ner fÃ­sico conectado': 'Physical scanner connected',
  'Historial de bodega': 'Warehouse History',
  'Actualizar': 'Refresh',
  'Recibidos': 'Received',
  'Clientes': 'Customers',
  'Entrega especial desde Roatan': 'Special delivery from Roatan',
  'Paquetes que llegaron aqui, pero se manejan por CM, yate, mandado u otra via.': 'Packages that arrived here but are handled by CM, boat, errand, or another route.',
  'Paquetes que llegaron aquÃ­, pero se manejan por CM, yate, mandado u otra vÃ­a.': 'Packages that arrived here but are handled by CM, boat, errand, or another route.',
  'Via:': 'Via:',
  'VÃ­a:': 'Via:',
  'Recibe:': 'Receiver:',
  'Tel:': 'Phone:',
  'Cargando historial...': 'Loading history...',
  'Todavia no hay paquetes recibidos aqui.': 'No packages received here yet.',
  'TodavÃ­a no hay paquetes recibidos aquÃ­.': 'No packages received here yet.',
  'Entregado': 'Delivered',
  'Destino:': 'Destination:',
  'Sin destino': 'No destination',
  'Sin detalle': 'No details',
  'Dir:': 'Address:',
  'Via entrega:': 'Delivery via:',
  'VÃ­a entrega:': 'Delivery via:',
  'Quitar': 'Remove',
  'Sin fecha': 'No date',
  'Escribe el codigo del paquete': 'Enter the package code',
  'Escribe el cÃ³digo del paquete': 'Enter the package code',
  'Escribe el cÃ³digo del paquete (ej: SC-861653)': 'Enter the package code (ex: SC-861653)',
  'Ingresar codigo manual': 'Enter manual code',
  'Ingresar cÃ³digo manual': 'Enter manual code',
  'Buscando...': 'Searching...',
  'Buscar Paquete': 'Search Package',
  'Paquete entregado': 'Package Delivered',
  'Paquete Encontrado': 'Package Found',
  'Puedes ver que trae, destino y cliente. No se puede volver a recibir ni mover de bodega.': 'You can review content, destination, and customer. It cannot be received again or moved between warehouses.',
  'Instrucciones de factura': 'Invoice Instructions',
  'Cliente': 'Customer',
  'Telefono': 'Phone',
  'TelÃ©fono': 'Phone',
  'Categoria': 'Category',
  'CategorÃ­a': 'Category',
  'Tienda': 'Store',
  'Tipo envio': 'Shipping Type',
  'Tipo envÃ­o': 'Shipping Type',
  'Contenido': 'Content',
  'Estado': 'Status',
  'Destino final': 'Final Destination',
  'Via desde Roatan:': 'Via from Roatan:',
  'VÃ­a desde Roatan:': 'Via from Roatan:',
  'Datos de quien recibe': 'Receiver Details',
  'Nombre:': 'Name:',
  'Identidad:': 'ID:',
  'Telefono:': 'Phone:',
  'Direccion QuickBooks / cliente': 'QuickBooks / Customer Address',
  'DirecciÃ³n QuickBooks / cliente': 'QuickBooks / Customer Address',
  'Total': 'Total',
  'Destino final del cliente': 'Customer Final Destination',
  'Direccion final': 'Final address',
  'Abrir Maps': 'Open Maps',
  'Entrega por': 'Delivery by',
  'Ingresar Peso del Paquete': 'Enter Package Weight',
  'Guardando...': 'Saving...',
  'Confirmar Recepcion en': 'Confirm Receiving in',
  'Confirmar RecepciÃ³n en': 'Confirm Receiving in',
  'Marcar empacado': 'Mark Packed',
  'Recibido!': 'Received!',
  'Â¡Recibido!': 'Received!',
  'Volviendo al inicio...': 'Returning to start...',
  'Paquete no encontrado. Verifica el codigo.': 'Package not found. Check the code.',
  'Paquete no encontrado. Verifica el cÃ³digo.': 'Package not found. Check the code.',
  'Este paquete ya fue entregado. No se puede volver a recibir.': 'This package was already delivered. It cannot be received again.',
  'Ingresa el peso del paquete': 'Enter the package weight',
  'Este paquete ya fue entregado. No se puede cambiar a empacado.': 'This package was already delivered. It cannot be changed to packed.',
  'No pude abrir la camara. Usa Codigo Manual.': 'I could not open the camera. Use Manual Code.',
  'No pude abrir la cÃ¡mara. Usa CÃ³digo Manual.': 'I could not open the camera. Use Manual Code.',
}

function idiomaBodegaInicial() {
  if (typeof window === 'undefined') return 'es'
  const guardado = window.localStorage.getItem(IDIOMA_APP_KEY) || window.localStorage.getItem(IDIOMA_KEY)
  if (guardado === 'en' || guardado === 'es') return guardado
  return (window.navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'es'
}

function useIdiomaBodega() {
  const [idioma, setIdiomaState] = useState(idiomaBodegaInicial)
  const setIdioma = useCallback((nuevoIdioma) => {
    const idiomaSeguro = nuevoIdioma === 'en' ? 'en' : 'es'
    setIdiomaState(idiomaSeguro)
    window.localStorage.setItem(IDIOMA_KEY, idiomaSeguro)
    window.localStorage.setItem(IDIOMA_APP_KEY, idiomaSeguro)
    window.dispatchEvent(new CustomEvent('shipcore-language-change', { detail: idiomaSeguro }))
  }, [])
  return { idioma, setIdioma }
}

function SelectorIdiomaBodega({ idioma, setIdioma }) {
  return (
    <div className="shrink-0 flex items-center rounded-lg border border-slate-700 bg-slate-900/80 p-1">
      {['es', 'en'].map((opcion) => (
        <button
          key={opcion}
          type="button"
          onClick={() => setIdioma(opcion)}
          className={`px-2 py-1 rounded-md text-xs font-bold transition-all ${idioma === opcion ? 'bg-green-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
        >
          {opcion.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

const atributosBodegaTraducibles = ['placeholder', 'title', 'aria-label']
const textosBodegaOriginales = new WeakMap()
const atributosBodegaOriginales = new WeakMap()

function traducirTextoBodega(texto, idioma) {
  const limpio = String(texto || '').trim()
  if (!limpio) return texto
  const traducido = idioma === 'en' ? (traduccionesBodegaEn[limpio] || limpio) : limpio
  return String(texto).replace(limpio, traducido)
}

function traducirNodoBodega(nodo, idioma) {
  if (typeof document === 'undefined' || !nodo) return
  const debeSaltar = (elemento) => {
    if (!elemento) return false
    const tag = elemento.tagName?.toLowerCase()
    return ['script', 'style', 'svg', 'canvas', 'iframe', 'select', 'option'].includes(tag) || elemento.closest?.('[data-no-translate]')
  }

  const walker = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT, {
    acceptNode(textNode) {
      if (debeSaltar(textNode.parentElement)) return NodeFilter.FILTER_REJECT
      return textNode.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })

  const textos = []
  while (walker.nextNode()) textos.push(walker.currentNode)
  textos.forEach((textNode) => {
    if (!textosBodegaOriginales.has(textNode)) textosBodegaOriginales.set(textNode, textNode.nodeValue)
    textNode.nodeValue = traducirTextoBodega(textosBodegaOriginales.get(textNode), idioma)
  })

  nodo.querySelectorAll?.('*').forEach((elemento) => {
    if (debeSaltar(elemento)) return
    atributosBodegaTraducibles.forEach((attr) => {
      if (!elemento.hasAttribute(attr)) return
      let originales = atributosBodegaOriginales.get(elemento)
      if (!originales) {
        originales = {}
        atributosBodegaOriginales.set(elemento, originales)
      }
      if (!(attr in originales)) originales[attr] = elemento.getAttribute(attr)
      elemento.setAttribute(attr, traducirTextoBodega(originales[attr], idioma))
    })
  })
}

function useTraduccionBodega(rootRef, idioma, marcaCambio) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let cancelado = false
    let rafId = null
    const aplicar = () => {
      if (!cancelado) traducirNodoBodega(rootRef.current, idioma)
    }
    const programar = () => {
      if (cancelado) return
      if (rafId) window.cancelAnimationFrame?.(rafId)
      rafId = window.requestAnimationFrame(aplicar)
    }
    const observer = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(programar)
      : null
    if (observer && rootRef.current) {
      observer.observe(rootRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: atributosBodegaTraducibles,
      })
    }
    programar()
    const t1 = window.setTimeout(aplicar, 80)
    const t2 = window.setTimeout(aplicar, 300)
    window.addEventListener('shipcore-language-change', programar)
    return () => {
      cancelado = true
      if (rafId) window.cancelAnimationFrame?.(rafId)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      observer?.disconnect()
      window.removeEventListener('shipcore-language-change', programar)
    }
  }, [rootRef, idioma, marcaCambio])
}

const extraerTrackingDesdeQR = (valor) => {
  const texto = String(valor || '').trim()
  if (!texto) return ''
  try {
    const url = new URL(texto)
    return (url.searchParams.get('code') || url.searchParams.get('tracking') || '').trim() || texto
  } catch (_error) {
    return texto
  }
}

const normalizarTexto = (valor) => textoNormalizado(valor)

const estadoEsEntregado = (paquete) => normalizarTexto(paquete?.estado) === 'entregado'

const textoDestinoPedido = (paquete) => normalizarTexto([
  paquete?.destino,
  paquete?.viaje_notas,
  direccionEntregaCliente(paquete),
  paquete?.clientes?.direccion,
  paquete?.clientes?.quickbooks_ship_addr,
  paquete?.clientes?.quickbooks_bill_addr,
].filter(Boolean).join(' '))

const pedidoPerteneceABodega = (paquete, { esMiami, esHonduras, estadoRecepcionActual }) => {
  const estado = normalizarTexto(paquete?.estado)
  const destino = textoDestinoPedido(paquete)
  if (esMiami) return estado === 'recibido miami' || estado === 'empacado'
  if (esHonduras) {
    return estado.includes('roat') ||
      estado.includes('honduras') ||
      (estado === 'entregado' && /honduras|roatan|ceiba|olanchito|san pedro|cortes|atlantida|colon|yoro|tela|masica/.test(destino))
  }
  return estado.includes('venezuela') ||
    (estado === 'entregado' && /venezuela|caracas/.test(destino))
}

// jsQR funciona en Safari/iPhone - se carga desde CDN
let jsQRLib = null
const loadJsQR = () => new Promise((resolve) => {
  if (jsQRLib) return resolve(jsQRLib)
  const existing = document.getElementById('jsqr-script')
  if (existing) {
    const wait = setInterval(() => {
      if (window.jsQR) { jsQRLib = window.jsQR; clearInterval(wait); resolve(jsQRLib) }
    }, 100)
    return
  }
  const script = document.createElement('script')
  script.id = 'jsqr-script'
  script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'
  script.onload = () => { jsQRLib = window.jsQR; resolve(jsQRLib) }
  document.head.appendChild(script)
})

const DESTINOS_MAP = {
  'Roatán': { lat: 16.3107, lng: -86.5517, label: '🇭🇳 Roatán, Honduras' },
  'San Pedro': { lat: 15.5003, lng: -88.0255, label: '🇭🇳 San Pedro Sula' },
  'Venezuela': { lat: 10.4806, lng: -66.9036, label: '🇻🇪 Caracas, Venezuela' },
  'Caracas': { lat: 10.4806, lng: -66.9036, label: '🇻🇪 Caracas, Venezuela' },
}

const entregaRoatanPedido = (paquete) => {
  const notas = String(paquete?.viaje_notas || '')
  const match = notas.match(/(?:Entrega Roatan|Traslado local):\s*(.+)/i)
  const raw = match ? match[1].trim() : ''
  const partes = raw.split('|').map((item) => item.trim()).filter(Boolean)
  const data = {
    via: partes[0] || '',
    recibe: '',
    identidad: '',
    telefono: '',
  }
  partes.slice(1).forEach((parte) => {
    const [key, ...rest] = parte.split(':')
    const valor = rest.join(':').trim()
    const normalizada = String(key || '').toLowerCase()
    if (normalizada.includes('recibe')) data.recibe = valor
    if (normalizada.includes('identidad')) data.identidad = valor
    if (normalizada.includes('telefono')) data.telefono = valor
  })
  return data
}

const opcionEntregaRoatanPedido = (paquete) => entregaRoatanPedido(paquete).via


const instruccionesFacturaPedido = (paquete) => lineaOperacionPedido(paquete, 'Instrucciones factura')

const direccionEntregaCliente = (paquete) =>
  lineaOperacionPedido(paquete, 'Direccion destino') ||
  paquete?.clientes?.quickbooks_ship_addr ||
  paquete?.clientes?.direccion ||
  paquete?.clientes?.quickbooks_bill_addr ||
  ''

function MapaDestino({ destino, direccion, etiqueta, idioma = 'es' }) {
  if (direccion) {
    const query = encodeURIComponent(direccion)
    return (
      <div className="rounded-xl overflow-hidden border border-slate-600 mt-3">
        <div className="bg-slate-700 px-3 py-2 flex items-center justify-between gap-3">
          <span className="text-white text-sm font-medium">📍 {etiqueta || (idioma === 'en' ? 'Final address' : 'Direccion final')}</span>
          <a href={`https://maps.google.com/?q=${query}`} target="_blank" rel="noreferrer"
            className="text-green-400 text-xs underline">{idioma === 'en' ? 'Open Maps' : 'Abrir Maps'}</a>
        </div>
        <iframe title="mapa-direccion"
          src={`https://maps.google.com/maps?q=${query}&z=14&output=embed`}
          width="100%" height="180" style={{ border: 0 }} allowFullScreen="" loading="lazy" />
      </div>
    )
  }

  const key = Object.keys(DESTINOS_MAP).find(k => destino?.includes(k))
  const info = DESTINOS_MAP[key]
  if (!info) return null
  return (
    <div className="rounded-xl overflow-hidden border border-slate-600 mt-3">
      <div className="bg-slate-700 px-3 py-2 flex items-center justify-between">
        <span className="text-white text-sm font-medium">📍 {info.label}</span>
        <a href={`https://maps.google.com/?q=${info.lat},${info.lng}`} target="_blank" rel="noreferrer"
          className="text-green-400 text-xs underline">{idioma === 'en' ? 'Open Maps' : 'Abrir Maps'}</a>
      </div>
      <iframe title="mapa"
        src={`https://maps.google.com/maps?q=${info.lat},${info.lng}&z=12&output=embed`}
        width="100%" height="180" style={{ border: 0 }} allowFullScreen="" loading="lazy" />
    </div>
  )
}

export function CamaraQR({ onResult, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [error, setError] = useState(null)
  const [scanning, setScanning] = useState(false)
  const streamRef = useRef(null)
  const intervalRef = useRef(null)

  const stopAll = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
  }, [])

  useEffect(() => {
    let active = true
    const start = async () => {
      try {
        const qr = await loadJsQR()
        if (!active) return
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!active) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setScanning(true)
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        intervalRef.current = setInterval(() => {
          const video = videoRef.current
          if (!video || video.readyState !== 4) return
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = qr(imageData.data, canvas.width, canvas.height)
          if (code) { stopAll(); onResult(code.data) }
        }, 250)
      } catch (e) {
        if (active) setError('No se pudo acceder a la cámara. Ve a Ajustes → Safari → Cámara → Permitir.')
      }
    }
    start()
    return () => { active = false; stopAll() }
  }, [onResult, stopAll])

  return (
    <div className="w-full max-w-sm">
      <button onClick={() => { stopAll(); onClose() }} className="text-slate-400 mb-4 flex items-center gap-1 text-sm">← Volver</button>
      <div className="text-center mb-4">
        <h2 className="text-white font-bold text-xl">Escaneando QR</h2>
        <p className="text-slate-400 text-sm mt-1">Apunta la cámara al código QR del paquete</p>
      </div>
      {error ? (
        <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-4 text-center mb-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      ) : (
        <div className="relative rounded-2xl overflow-hidden border-2 border-green-500 mb-4">
          <video ref={videoRef} className="w-full" playsInline muted />
          {scanning && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 border-4 border-green-400 rounded-2xl opacity-80 animate-pulse" />
            </div>
          )}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
      <button onClick={() => { stopAll(); onClose() }} className="w-full bg-slate-700 text-white py-3 rounded-xl text-sm">
        ⌨️ Ingresar código manual
      </button>
    </div>
  )
}

export default function VistaBodega({ onLogout, ubicacion = 'Honduras' }) {
  const { idioma, setIdioma } = useIdiomaBodega()
  const rootRef = useRef(null)
  const [modo, setModo] = useState(null)
  const [codigo, setCodigo] = useState('')
  const [paquete, setPaquete] = useState(null)
  const [peso, setPeso] = useState('')
  const [historialBodega, setHistorialBodega] = useState([])
  const [cargandoHistorial, setCargandoHistorial] = useState(false)
  const [loading, setLoading] = useState(false)
  const [confirmado, setConfirmado] = useState(false)
  const modoPreferidoRef = useRef('manual')
  const [error, setError] = useState('')
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null)
  const [ocultosHistorial, setOcultosHistorial] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('shipcore_bodega_historial_oculto') || '[]')
    } catch (_error) {
      return []
    }
  })
  const inputRef = useRef(null)
  const pesoRef = useRef(null)

  const ubicacionNormalizada = normalizarTexto(ubicacion || 'Honduras')
  const esMiami = ubicacionNormalizada === 'miami'
  const esHonduras = ubicacionNormalizada === 'honduras' || ubicacionNormalizada === 'roatán' || ubicacionNormalizada === 'roatan'
  const configUbicacion = esMiami
    ? { bandera: '🇺🇸', estado: 'Recibido Miami', recibidoPor: 'Miami' }
    : esHonduras
      ? { bandera: '🇭🇳', estado: 'Recibido en Roatán', recibidoPor: ubicacion || 'Honduras' }
      : { bandera: '🇻🇪', estado: 'Recibido en Venezuela', recibidoPor: ubicacion || 'Venezuela' }
  const bandera = configUbicacion.bandera
  const estadoRecepcionActual = configUbicacion.estado
  const historialVisible = historialBodega.filter((item) => !ocultosHistorial.includes(item.id))
  const pendientesEntregaEspecial = historialVisible.filter((item) => opcionEntregaRoatanPedido(item) && !estadoEsEntregado(item))
  const paqueteEntregado = paquete && estadoEsEntregado(paquete)
  useTraduccionBodega(
    rootRef,
    idioma,
    `${modo || 'inicio'}-${paquete?.id || 'sin-paquete'}-${confirmado ? 'ok' : 'pendiente'}-${error}-${historialVisible.length}-${loading ? 'cargando' : 'listo'}`
  )

  const cargarHistorialBodega = useCallback(async () => {
    setCargandoHistorial(true)
    const { data } = await supabase
      .from('pedidos')
      .select('*, clientes(nombre, apellido, telefono, email, direccion, quickbooks_bill_addr, quickbooks_ship_addr)')
      .not('fecha_recepcion_bodega', 'is', null)
      .order('fecha_recepcion_bodega', { ascending: false, nullsFirst: false })
      .limit(200)

    setHistorialBodega((data || []).filter((item) => pedidoPerteneceABodega(item, { esMiami, esHonduras, estadoRecepcionActual })))
    setUltimaActualizacion(new Date())
    setCargandoHistorial(false)
  }, [esMiami, esHonduras, estadoRecepcionActual])

  useEffect(() => {
    cargarHistorialBodega()
  }, [cargarHistorialBodega])

  useEffect(() => {
    let timeoutId = null
    const recargarSuave = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => cargarHistorialBodega(), 350)
    }

    const channel = supabase.channel(`bodega-${estadoRecepcionActual}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, recargarSuave)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'historial_estados' }, recargarSuave)
      .subscribe()

    const intervalId = setInterval(() => {
      if (!document.hidden) cargarHistorialBodega()
    }, 15000)

    const alVolver = () => {
      if (!document.hidden) cargarHistorialBodega()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', cargarHistorialBodega)

    return () => {
      clearTimeout(timeoutId)
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('focus', cargarHistorialBodega)
      supabase.removeChannel(channel)
    }
  }, [cargarHistorialBodega, estadoRecepcionActual])

  const buscarPaquete = async (cod) => {
    const tracking = extraerTrackingDesdeQR(cod).toUpperCase().trim()
    if (!tracking) return
    setLoading(true)
    setError('')
    const columnas = '*, clientes(nombre, apellido, telefono, email, direccion, quickbooks_bill_addr, quickbooks_ship_addr)'
    let { data, error: err } = await supabase
      .from('pedidos')
      .select(columnas)
      .eq('tracking', tracking)
      .maybeSingle()
    if (!data) {
      const respuesta = await supabase
        .from('pedidos')
        .select(columnas)
        .ilike('tracking', tracking)
        .maybeSingle()
      data = respuesta.data
      err = respuesta.error
    }
    setLoading(false)
    if (err || !data) { setError('Paquete no encontrado. Verifica el código.'); return }

    // Se muestra siempre la info del paquete para revisarla antes de confirmar
    setPaquete(data)
    setPeso(data.peso ? data.peso.toString() : '')
    if (estadoEsEntregado(data)) setError('')
  }

  // Limpia todo y deja el escaner listo al instante, en el modo que el usuario venia usando
  const volverAEscanear = () => {
    setCodigo(''); setPaquete(null); setPeso(''); setError(''); setConfirmado(false)
    const modoPrevio = modoPreferidoRef.current
    setModo(modoPrevio)
    if (modoPrevio === 'manual' || modoPrevio === 'usb') {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  // El destino del paquete corresponde a esta bodega?
  const destinoCoincideBodega = (paqueteObjetivo) => {
    if (esMiami) return true
    const destText = textoDestinoPedido(paqueteObjetivo)
    const esHondurasDestino = /roatan|honduras|ceiba|san pedro|cortes|yoro|tela|masica/.test(destText)
    const esVenezuelaDestino = /venezuela|caracas/.test(destText)
    return (esHonduras && esHondurasDestino) || (!esHonduras && esVenezuelaDestino) || (!esHondurasDestino && !esVenezuelaDestino)
  }

  // Guarda la recepcion y deja el escaner listo de inmediato
  const guardarRecepcion = async (paqueteObjetivo, pesoValor) => {
    setLoading(true)
    setError('')
    const fechaRecepcion = new Date().toISOString()
    const { error: err } = await supabase.from('pedidos').update({
      estado: estadoRecepcionActual,
      peso: pesoValor,
      recibido_por: configUbicacion.recibidoPor,
      fecha_recepcion_bodega: fechaRecepcion,
    }).eq('id', paqueteObjetivo.id)
    setLoading(false)
    if (err) { setError('Error al guardar. Intenta de nuevo.'); return false }

    // Escrituras secundarias en segundo plano: no bloquean el siguiente escaneo
    supabase.from('historial_estados').insert({
      pedido_id: paqueteObjetivo.id,
      estado_anterior: paqueteObjetivo.estado,
      estado_nuevo: estadoRecepcionActual,
      notas: `Recepcion en bodega ${configUbicacion.recibidoPor} - ${pesoValor ? `${pesoValor} lbs` : 'sin peso'} - ${fechaRecepcion}`,
    }).then(() => { cargarHistorialBodega() })

    volverAEscanear()
    return true
  }

  const confirmarRecepcion = async () => {
    if (!paquete) return
    if (estadoEsEntregado(paquete)) { setError('Este paquete ya fue entregado. No se puede volver a recibir.'); return }
    if (!destinoCoincideBodega(paquete)
      && !window.confirm(`Advertencia: el destino del paquete ("${paquete.destino || 'sin destino'}") no parece corresponder a esta bodega.\n\n¿Confirmar recepcion de todas formas?`)) return
    // El peso es opcional: si no lo pusieron, se conserva el que ya traia (o queda vacio)
    const pesoValido = peso && !isNaN(parseFloat(peso)) ? parseFloat(peso) : (paquete.peso ?? null)
    await guardarRecepcion(paquete, pesoValido)
  }

  const marcarEmpacado = async () => {
    if (!paquete) return
    if (estadoEsEntregado(paquete)) { setError('Este paquete ya fue entregado. No se puede cambiar a empacado.'); return }
    setLoading(true)
    setError('')
    const fechaRecepcion = paquete.fecha_recepcion_bodega || new Date().toISOString()
    const { error: err } = await supabase.from('pedidos').update({
      estado: 'Empacado',
      peso: peso ? parseFloat(peso) : paquete.peso || null,
      recibido_por: configUbicacion.recibidoPor,
      fecha_recepcion_bodega: fechaRecepcion,
    }).eq('id', paquete.id)
    setLoading(false)
    if (err) { setError('Error al guardar. Intenta de nuevo.'); return }

    supabase.from('historial_estados').insert({
      pedido_id: paquete.id,
      estado_anterior: paquete.estado,
      estado_nuevo: 'Empacado',
      notas: `Empacado en bodega ${configUbicacion.recibidoPor}`,
    }).then(() => { cargarHistorialBodega() })

    volverAEscanear()
  }

  const ocultarDelHistorial = (pedidoId) => {
    const nuevosOcultos = Array.from(new Set([...ocultosHistorial, pedidoId]))
    setOcultosHistorial(nuevosOcultos)
    localStorage.setItem('shipcore_bodega_historial_oculto', JSON.stringify(nuevosOcultos))
  }

  return (
    <div ref={rootRef} className="min-h-screen bg-gray-50 flex flex-col" data-shipcore-bodega="true">
      <div className="bg-slate-800 border-b border-slate-700 px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-24 sm:w-36 h-12 sm:h-14 bg-white border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-green-500/10 shrink-0">
            <img src="/brand-logo.svg" alt="Prime Value & Logistics" className="w-full h-full object-contain px-2 py-1" />
          </div>
          <div className="min-w-0">
            <p className="text-white font-bold text-sm leading-none">ShipCore</p>
            <p className="text-green-400 text-[11px] sm:text-xs truncate">{bandera} {idioma === 'en' ? 'Warehouse' : 'Bodega'} {ubicacion}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <SelectorIdiomaBodega idioma={idioma} setIdioma={setIdioma} />
          <button onClick={onLogout} className="text-slate-400 text-sm flex items-center gap-1">🚪 Salir</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center p-4 pt-6">

        {/* INICIO */}
        {!modo && !paquete && !confirmado && (
          <div className="w-full max-w-sm">
            <div className="text-center mb-8">
              <p className="text-5xl mb-3">📦</p>
              <h1 className="text-white font-bold text-2xl">Escanear Paquete</h1>
              <p className="text-slate-400 text-sm mt-1">¿Cómo quieres escanear?</p>
            </div>
            <div className="space-y-3">
              <button onClick={() => { modoPreferidoRef.current = 'camara'; setModo('camara') }}
                className="w-full bg-teal-50 border border-teal-200 rounded-2xl p-5 flex items-center gap-4 active:bg-teal-100 transition-all shadow-sm">
                <span className="text-4xl">📷</span>
                <div className="text-left">
                  <p className="text-gray-900 font-bold">Cámara</p>
                  <p className="text-teal-600 text-sm">Escanear QR con el teléfono</p>
                </div>
                <span className="ml-auto text-gray-400 text-xl">›</span>
              </button>
              <button onClick={() => { modoPreferidoRef.current = 'manual'; setModo('manual'); setTimeout(() => inputRef.current?.focus(), 100) }}
                className="w-full bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 active:bg-gray-50 transition-all shadow-sm">
                <span className="text-4xl">⌨️</span>
                <div className="text-left">
                  <p className="text-gray-900 font-bold">Código Manual</p>
                  <p className="text-gray-500 text-sm">Escribir el código del paquete</p>
                </div>
                <span className="ml-auto text-gray-400 text-xl">›</span>
              </button>
              <button onClick={() => { modoPreferidoRef.current = 'usb'; setModo('usb'); setTimeout(() => inputRef.current?.focus(), 100) }}
                className="w-full bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 active:bg-gray-50 transition-all shadow-sm">
                <span className="text-4xl">🔌</span>
                <div className="text-left">
                  <p className="text-gray-900 font-bold">Lector USB</p>
                  <p className="text-gray-500 text-sm">Escáner físico conectado</p>
                </div>
                <span className="ml-auto text-gray-400 text-xl">›</span>
              </button>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-4 mt-6 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-gray-900 font-bold text-sm">Historial de bodega</p>
                  <p className="text-gray-400 text-xs">
                    {estadoRecepcionActual}
                    {ultimaActualizacion ? ` · Auto ${ultimaActualizacion.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}` : ''}
                  </p>
                </div>
                <button onClick={cargarHistorialBodega} className="text-green-400 text-xs font-bold">
                  Actualizar
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="bg-slate-900 rounded-xl p-3">
                  <p className="text-slate-500 text-xs">Recibidos</p>
                  <p className="text-white font-black text-xl">{historialVisible.length}</p>
                </div>
                <div className="bg-slate-900 rounded-xl p-3">
                  <p className="text-slate-500 text-xs">Clientes</p>
                  <p className="text-green-400 font-black text-xl">{new Set(historialVisible.map(p => nombreCompletoCliente(p.clientes)).filter(Boolean)).size}</p>
                </div>
                <div className="bg-slate-900 rounded-xl p-3">
                  <p className="text-slate-500 text-xs">Lbs</p>
                  <p className="text-blue-400 font-black text-xl">{historialVisible.reduce((s, p) => s + Number(p.peso || 0), 0).toFixed(1)}</p>
                </div>
              </div>
              {pendientesEntregaEspecial.length > 0 && (
                <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-3 mb-3">
                  <p className="text-orange-300 font-bold text-sm">Entrega especial desde Roatan</p>
                  <p className="text-orange-200/70 text-xs mb-2">Paquetes que llegaron aqui, pero se manejan por CM, yate, mandado u otra via.</p>
                  <div className="space-y-2">
                    {pendientesEntregaEspecial.map((item) => (
                      <div key={item.id} className="bg-slate-950/70 rounded-lg p-2 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-white font-mono font-bold text-xs">{item.tracking}</p>
                          <p className="text-slate-300 text-xs">{nombreCompletoCliente(item.clientes)}</p>
                          <p className="text-orange-300 text-xs font-bold">Via: {opcionEntregaRoatanPedido(item)}</p>
                          {entregaRoatanPedido(item).recibe && <p className="text-slate-300 text-xs">Recibe: {entregaRoatanPedido(item).recibe}</p>}
                          {entregaRoatanPedido(item).identidad && <p className="text-slate-400 text-xs">ID: {entregaRoatanPedido(item).identidad}</p>}
                          {entregaRoatanPedido(item).telefono && <p className="text-slate-400 text-xs">Tel: {entregaRoatanPedido(item).telefono}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {cargandoHistorial ? (
                <p className="text-slate-500 text-sm text-center py-4">Cargando historial...</p>
              ) : historialVisible.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">Todavia no hay paquetes recibidos aqui.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {historialVisible.map((item) => (
                    <div key={item.id} className="bg-slate-900 rounded-xl p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-white font-mono font-bold text-sm">{item.tracking}</p>
                            {estadoEsEntregado(item) && (
                              <span className="bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full text-[10px] font-bold">Entregado</span>
                            )}
                          </div>
                          <p className="text-green-400 text-xs font-medium">{nombreCompletoCliente(item.clientes)}</p>
                          <p className="text-orange-300 text-xs font-bold mt-1">Destino: {item.destino || 'Sin destino'}</p>
                          <p className="text-slate-500 text-xs mt-1">{item.notas || item.categoria || 'Sin detalle'}</p>
                          {direccionEntregaCliente(item) && (
                            <p className="text-slate-400 text-xs mt-1 line-clamp-2">Dir: {direccionEntregaCliente(item)}</p>
                          )}
                          {opcionEntregaRoatanPedido(item) && (
                            <p className="text-orange-300 text-xs font-bold mt-1">Via entrega: {opcionEntregaRoatanPedido(item)}</p>
                          )}
                        </div>
                        {!estadoEsEntregado(item) && (
                          <button
                            onClick={() => ocultarDelHistorial(item.id)}
                            className="bg-red-500/10 text-red-300 px-2 py-1 rounded-lg text-xs font-bold"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      <p className="text-slate-600 text-[11px] mt-2">{item.fecha_recepcion_bodega ? new Date(item.fecha_recepcion_bodega).toLocaleString('es-HN') : 'Sin fecha'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CAMARA */}
        {modo === 'camara' && !paquete && (
          <CamaraQR
            onResult={(val) => { const tracking = extraerTrackingDesdeQR(val); setModo('manual'); setCodigo(tracking); buscarPaquete(tracking) }}
            onClose={() => { setModo('manual'); setTimeout(() => inputRef.current?.focus(), 100) }}
          />
        )}

        {/* MANUAL / USB */}
        {(modo === 'manual' || modo === 'usb') && !paquete && (
          <div className="w-full max-w-sm">
            <button onClick={() => { setModo(null); setCodigo(''); setError('') }}
              className="text-slate-400 mb-6 flex items-center gap-1 text-sm">← Volver</button>
            <div className="text-center mb-6">
              <p className="text-4xl mb-2">{modo === 'usb' ? '🔌' : '⌨️'}</p>
              <h2 className="text-white font-bold text-xl">{modo === 'usb' ? 'Lector USB' : 'Código Manual'}</h2>
              <p className="text-slate-400 text-sm mt-1">{idioma === 'en' ? 'Enter the package code (ex: SC-861653)' : 'Escribe el código del paquete (ej: SC-861653)'}</p>
            </div>
            {error && <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 mb-3 text-red-400 text-sm text-center">{error}</div>}
            <input ref={inputRef} type="text" value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && buscarPaquete(codigo)}
              placeholder="0014-B"
              className="w-full bg-slate-800 border border-slate-600 rounded-xl p-4 text-white text-2xl text-center focus:border-green-500 outline-none mb-3 font-mono tracking-widest"
              autoComplete="off" autoCapitalize="characters" />
            <button onClick={() => buscarPaquete(codigo)} disabled={loading}
              className="w-full bg-green-500 active:bg-green-600 text-white font-bold py-4 rounded-xl text-lg disabled:opacity-50">
              {loading ? (idioma === 'en' ? '⏳ Searching...' : '⏳ Buscando...') : (idioma === 'en' ? '🔍 Search Package' : '🔍 Buscar Paquete')}
            </button>
          </div>
        )}

        {/* INFO PAQUETE */}
        {paquete && !confirmado && (
          <div className="w-full max-w-sm">
            <button onClick={() => { setPaquete(null); setModo(null); setError('') }}
              className="text-slate-400 mb-4 flex items-center gap-1 text-sm">← Volver</button>
            <div className={`bg-slate-800 border-2 ${paqueteEntregado ? 'border-green-400' : 'border-green-500'} rounded-2xl p-5 mb-4`}>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-green-400 text-xl">✅</span>
                <p className="text-green-400 font-bold text-lg">{paqueteEntregado ? 'Paquete entregado' : 'Paquete Encontrado'}</p>
                <span className="ml-auto font-mono text-white font-bold">{paquete.tracking}</span>
              </div>
              {paqueteEntregado && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 mb-4">
                  <p className="text-green-400 font-black text-lg">Entregado</p>
                  <p className="text-slate-300 text-sm">Puedes ver que trae, destino y cliente. No se puede volver a recibir ni mover de bodega.</p>
                </div>
              )}
              <div className="space-y-3">
                {instruccionesFacturaPedido(paquete) && (
                  <div className="py-2 border-b border-slate-700">
                    <span className="text-slate-400 text-sm">Instrucciones de factura</span>
                    <p className="text-white text-sm mt-1 whitespace-pre-wrap">{instruccionesFacturaPedido(paquete)}</p>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-slate-700">
                  <span className="text-slate-400 text-sm">👤 Cliente</span>
                  <span className="text-white font-bold">{nombreCompletoCliente(paquete.clientes)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-700">
                  <span className="text-slate-400 text-sm">📱 Teléfono</span>
                  <a href={`tel:${paquete.clientes?.telefono}`} className="text-green-400 font-bold">
                    {paquete.clientes?.telefono || '—'}
                  </a>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-700">
                  <span className="text-slate-400 text-sm">📦 Categoría</span>
                  <span className="text-white font-medium">{paquete.categoria || '—'}</span>
                </div>
                {paquete.tienda && (
                  <div className="flex justify-between items-center py-2 border-b border-slate-700">
                    <span className="text-slate-400 text-sm">🛒 Tienda</span>
                    <span className="text-white font-medium">{paquete.tienda}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-slate-700">
                  <span className="text-slate-400 text-sm">✈️ Tipo envío</span>
                  <span className="text-white font-medium">{paquete.tipo_envio || '—'}</span>
                </div>
                {paquete.notas && (
                  <div className="py-2 border-b border-slate-700">
                    <span className="text-slate-400 text-sm">📝 Contenido</span>
                    <p className="text-white text-sm mt-1">{paquete.notas}</p>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-slate-700">
                  <span className="text-slate-400 text-sm">📊 Estado</span>
                  <span className={`${paqueteEntregado ? 'text-green-400' : 'text-yellow-400'} font-medium`}>{paquete.estado}</span>
                </div>
                <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-3">
                  <span className="text-orange-300 text-xs font-bold">Destino final</span>
                  <p className="text-white font-black text-lg">
                    {opcionEntregaRoatanPedido(paquete) || (String(paquete.destino || '').toLowerCase().includes('roa') ? 'Roatan' : paquete.destino || ubicacion)}
                  </p>
                  {opcionEntregaRoatanPedido(paquete) && (
                    <p className="text-orange-200/70 text-xs mt-1">Via desde Roatan: {opcionEntregaRoatanPedido(paquete)}</p>
                  )}
                  {(entregaRoatanPedido(paquete).recibe || entregaRoatanPedido(paquete).identidad || entregaRoatanPedido(paquete).telefono) && (
                    <div className="mt-3 bg-slate-900/70 rounded-lg p-3">
                      <p className="text-slate-500 text-xs font-bold mb-1">Datos de quien recibe</p>
                      {entregaRoatanPedido(paquete).recibe && <p className="text-white text-sm">Nombre: {entregaRoatanPedido(paquete).recibe}</p>}
                      {entregaRoatanPedido(paquete).identidad && <p className="text-white text-sm">Identidad: {entregaRoatanPedido(paquete).identidad}</p>}
                      {entregaRoatanPedido(paquete).telefono && <p className="text-white text-sm">Telefono: {entregaRoatanPedido(paquete).telefono}</p>}
                    </div>
                  )}
                  {direccionEntregaCliente(paquete) && (
                    <div className="mt-3 bg-slate-900/70 rounded-lg p-3">
                      <p className="text-slate-500 text-xs font-bold">Direccion QuickBooks / cliente</p>
                      <p className="text-white text-sm whitespace-pre-wrap">{direccionEntregaCliente(paquete)}</p>
                    </div>
                  )}
                </div>
                {paquete.total > 0 && (
                  <div className="flex justify-between items-center py-2">
                    <span className="text-slate-400 text-sm">💰 Total</span>
                    <span className="text-green-400 font-bold text-lg">${paquete.total}</span>
                  </div>
                )}
              </div>
              <MapaDestino
                destino={paquete.destino}
                direccion={direccionEntregaCliente(paquete)}
                etiqueta={opcionEntregaRoatanPedido(paquete) ? `${idioma === 'en' ? 'Delivery by' : 'Entrega por'} ${opcionEntregaRoatanPedido(paquete)}` : (idioma === 'en' ? 'Customer final destination' : 'Destino final del cliente')}
                idioma={idioma}
              />
            </div>

            {!paqueteEntregado && <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-4">
              <p className="text-white font-bold mb-1">⚖️ Peso del Paquete <span className="text-slate-400 font-normal text-sm">(opcional)</span></p>
              {!peso && <p className="text-yellow-400/80 text-xs mb-3">Sin peso registrado — podés confirmar igual</p>}
              <div className={`flex items-center gap-3 ${peso ? 'mt-3' : ''}`}>
                <input ref={pesoRef} type="number" value={peso} onChange={(e) => setPeso(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') confirmarRecepcion() }}
                  placeholder="0.0" step="0.1" min="0"
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-xl p-4 text-white text-2xl text-center focus:border-green-500 outline-none font-mono" />
                <span className="text-white font-bold text-lg">lbs</span>
              </div>
            </div>}

            {error && <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 mb-3 text-red-400 text-sm text-center">{error}</div>}

            {!paqueteEntregado && <button onClick={confirmarRecepcion} disabled={loading}
              className="w-full bg-green-500 active:bg-green-600 text-white font-bold py-5 rounded-2xl text-xl shadow-lg shadow-green-500/30 disabled:opacity-50">
              {loading ? (idioma === 'en' ? '⏳ Saving...' : '⏳ Guardando...') : `✅ ${idioma === 'en' ? 'Confirm Receiving in' : 'Confirmar Recepción en'} ${ubicacion}`}
            </button>}
          </div>
        )}

            {esMiami && paquete && !paqueteEntregado && !confirmado && (
              <button onClick={marcarEmpacado} disabled={loading}
                className="w-full max-w-sm mt-3 bg-blue-500 active:bg-blue-600 text-white font-bold py-4 rounded-2xl text-lg disabled:opacity-50">
                Marcar empacado
              </button>
            )}

      </div>
    </div>
  )
}

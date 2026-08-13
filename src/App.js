import React, { useState, useEffect, useCallback, useRef } from 'react'
import supabase, { supabaseUrl, supabaseKey } from './supabase'
import {
  textoNormalizado,
  nombreCompletoCliente,
  lineaOperacionPedido,
  direccionDestinoPedido,
  destinoVisiblePedido,
  estadoQuickBooksPedido,
  facturaQuickBooksPagada,
  saldoPendientePedido,
  escapeHtml,
  escapeAttr,
} from './utilsPedidos'
import { QRCodeSVG } from 'qrcode.react'
import RepartidoresSeccion from './RepartidoresSeccion'
import VistaBodega, { CamaraQR } from './VistaBodega'
import ViajesModulo from './ViajesModulo'

const IDIOMA_KEY = 'shipcore_idioma'
const IDIOMA_LEGACY_KEY = 'shipcore_lang'
const textosIdioma = {
  es: {
    nav_dashboard: 'Dashboard',
    nav_pedidos: 'Pedidos',
    nav_miami: 'Miami',
    nav_clientes: 'Clientes',
    nav_viajes: 'Viajes',
    nav_repartidores: 'Repartidores',
    nav_quickbooks: 'QuickBooks',
    nav_pagos: 'Pagos',
    nav_etiquetas: 'Etiquetas QR',
    nav_reportes: 'Reportes',
    nav_estadisticas: 'Estadísticas',
    nav_financiero: 'Financiero',
    nav_comunicaciones: 'Comunicaciones',
    nav_alertas: 'Alertas',
    nav_calendario: 'Calendario',
    nav_tablero: 'Tablero en Vivo',
    nav_configuracion: 'Configuracion',
    title_dashboard: 'Panel Principal',
    title_pedidos: 'Pedidos',
    title_miami: 'Recepcion Miami',
    title_clientes: 'Clientes',
    title_viajes: 'Viajes',
    title_repartidores: 'Repartidores',
    title_quickbooks: 'QuickBooks',
    title_pagos: 'Pagos',
    title_etiquetas: 'Etiquetas QR',
    title_reportes: 'Reportes',
    title_estadisticas: 'Estadísticas',
    title_financiero: 'Financiero',
    title_comunicaciones: 'Comunicaciones',
    title_alertas: 'Alertas',
    title_calendario: 'Calendario de Viajes',
    title_tablero: 'Tablero en Vivo',
    title_configuracion: 'Configuracion',
    quick_search: 'Buscar',
    quick_qr: 'QR',
    quick_deliver: 'Entregar',
    quick_whatsapp: 'WhatsApp',
    quick_map: 'Mapa',
    logout: 'Cerrar Sesion',
    sync_now: 'Sincronizar ahora',
    syncing: 'Sincronizando...',
    syncing_qb: 'Sincronizando QuickBooks',
    auto_qb_active: 'Auto QB activo',
    search_global: 'Buscar nombre, telefono, tracking, QuickBooks, direccion o email...',
    tracking_title: 'Rastreo de paquetes',
    tracking_public: 'Consulta publica',
    tracking_headline: 'Sigue tu paquete en tiempo real',
    tracking_subtitle: 'Escribe el codigo ShipCore discreto que recibiste para ver el estado y destino del paquete.',
    tracking_chip_code: 'Codigo ShipCore',
    tracking_chip_qr: 'QR discreto',
    tracking_chip_map: 'Mapa y estado',
    tracking_number_label: 'Numero de rastreo',
    tracking_button: 'Rastrear',
    tracking_helper: 'Ejemplo: 0014-B. Por seguridad no se busca por tracking externo ni factura.',
    tracking_loading: 'Cargando estado...',
    tracking_error_not_found: 'No encontramos ese paquete. Revisa el numero o escribe a Prime Value.',
    tracking_step1_title: 'Escribe tu codigo',
    tracking_step1_text: 'Usa el tracking que te enviamos por WhatsApp o factura.',
    tracking_step2_title: 'Revisa el progreso',
    tracking_step2_text: 'Veras si esta comprado, recibido, en camino o entregado.',
    tracking_step3_title: 'Consulta destino',
    tracking_step3_text: 'El mapa muestra el destino registrado para tu paquete.',
    tracking_client: 'Cliente',
    tracking_code: 'Codigo de paquete',
    tracking_status: 'Estado',
    tracking_destination: 'Destino',
    tracking_packages: 'Paquetes',
    tracking_progress: 'Progreso',
    tracking_related: 'Paquetes relacionados',
    tracking_content_pending: 'Contenido en proceso',
    tracking_map_title: 'Mapa de destino',
    tracking_destination_pending: 'Destino pendiente',
    tracking_client_view: 'Vista cliente',
    tracking_in_process: 'En proceso',
    status_purchased: 'Comprado',
    status_received_miami: 'Recibido Miami',
    status_packed: 'Empacado',
    status_in_transit: 'En camino',
    status_delivered: 'Entregado',
    dashboard_pending: 'Pendientes',
    dashboard_in_transit: 'En camino',
    dashboard_delivered: 'Entregados',
    dashboard_total_orders: 'Total pedidos',
    dashboard_needs_attention: 'Necesita atencion',
    dashboard_attention_subtitle: 'Pendientes operativos para resolver rapido',
    dashboard_view_orders: 'Ver pedidos',
    dashboard_packages_no_address: 'Paquetes sin direccion',
    dashboard_packages_no_coordinates: 'Paquetes sin coordenadas',
    dashboard_qb_no_attachments: 'Paquetes QB sin adjuntos',
    dashboard_customers_balance: 'Clientes con saldo',
    dashboard_late_packages: 'Paquetes atrasados',
    dashboard_deliveries_today: 'Entregas de hoy',
    dashboard_active_map: 'Mapa de pedidos activos',
    dashboard_by_status: 'Por estado',
    dashboard_by_destination: 'Por destino',
    dashboard_recent_activity: 'Actividad reciente',
    dashboard_no_recent_activity: 'Sin actividad reciente',
    dashboard_latest_orders: 'Ultimos pedidos',
    dashboard_view_all: 'Ver todos',
    dashboard_customer: 'Cliente',
    dashboard_category: 'Categoria',
    dashboard_destination: 'Destino',
    dashboard_status: 'Estado',
    dashboard_total: 'Total',
    dashboard_loading: 'Cargando...',
    dashboard_no_orders: 'No hay pedidos aun',
    dashboard_no_destination: 'Sin destino',
    dashboard_total_collected: 'Total cobrado',
    dashboard_to_collect: 'Por cobrar',
    dashboard_received_destination: 'Recibido destino',
    dashboard_search_map_placeholder: 'Buscar tracking o cliente',
    dashboard_search_button: 'Buscar',
  },
  en: {
    nav_dashboard: 'Dashboard',
    nav_pedidos: 'Orders',
    nav_miami: 'Miami',
    nav_clientes: 'Customers',
    nav_viajes: 'Trips',
    nav_repartidores: 'Drivers',
    nav_quickbooks: 'QuickBooks',
    nav_pagos: 'Payments',
    nav_etiquetas: 'QR Labels',
    nav_reportes: 'Reports',
    nav_estadisticas: 'Statistics',
    nav_financiero: 'Financial',
    nav_comunicaciones: 'Communications',
    nav_alertas: 'Alerts',
    nav_calendario: 'Calendar',
    nav_tablero: 'Live Board',
    nav_configuracion: 'Settings',
    title_dashboard: 'Main Dashboard',
    title_pedidos: 'Orders',
    title_miami: 'Miami Receiving',
    title_clientes: 'Customers',
    title_viajes: 'Trips',
    title_repartidores: 'Drivers',
    title_quickbooks: 'QuickBooks',
    title_pagos: 'Payments',
    title_etiquetas: 'QR Labels',
    title_reportes: 'Reports',
    title_estadisticas: 'Statistics',
    title_financiero: 'Financial',
    title_comunicaciones: 'Communications',
    title_alertas: 'Alerts',
    title_calendario: 'Trip Calendar',
    title_tablero: 'Live Board',
    title_configuracion: 'Settings',
    quick_search: 'Search',
    quick_qr: 'QR',
    quick_deliver: 'Deliver',
    quick_whatsapp: 'WhatsApp',
    quick_map: 'Map',
    logout: 'Log Out',
    sync_now: 'Sync now',
    syncing: 'Syncing...',
    syncing_qb: 'Syncing QuickBooks',
    auto_qb_active: 'Auto QB active',
    search_global: 'Search name, phone, tracking, QuickBooks, address or email...',
    tracking_title: 'Package tracking',
    tracking_public: 'Public lookup',
    tracking_headline: 'Track your package in real time',
    tracking_subtitle: 'Enter the discreet ShipCore code you received to see your package status and destination.',
    tracking_chip_code: 'ShipCore code',
    tracking_chip_qr: 'Discreet QR',
    tracking_chip_map: 'Map and status',
    tracking_number_label: 'Tracking number',
    tracking_button: 'Track',
    tracking_helper: 'Example: 0014-B. For security, external tracking numbers and invoices are not searchable.',
    tracking_loading: 'Loading status...',
    tracking_error_not_found: 'We could not find that package. Check the number or contact Prime Value.',
    tracking_step1_title: 'Enter your code',
    tracking_step1_text: 'Use the tracking code we sent by WhatsApp or invoice.',
    tracking_step2_title: 'Check progress',
    tracking_step2_text: 'See if it is purchased, received, in transit, or delivered.',
    tracking_step3_title: 'Check destination',
    tracking_step3_text: 'The map shows the destination registered for your package.',
    tracking_client: 'Customer',
    tracking_code: 'Package code',
    tracking_status: 'Status',
    tracking_destination: 'Destination',
    tracking_packages: 'Packages',
    tracking_progress: 'Progress',
    tracking_related: 'Related packages',
    tracking_content_pending: 'Content in progress',
    tracking_map_title: 'Destination map',
    tracking_destination_pending: 'Destination pending',
    tracking_client_view: 'Customer view',
    tracking_in_process: 'In progress',
    status_purchased: 'Purchased',
    status_received_miami: 'Received Miami',
    status_packed: 'Packed',
    status_in_transit: 'In transit',
    status_delivered: 'Delivered',
    dashboard_pending: 'Pending',
    dashboard_in_transit: 'In Transit',
    dashboard_delivered: 'Delivered',
    dashboard_total_orders: 'Total Orders',
    dashboard_needs_attention: 'Needs Attention',
    dashboard_attention_subtitle: 'Operational items to resolve quickly',
    dashboard_view_orders: 'View orders',
    dashboard_packages_no_address: 'Packages without address',
    dashboard_packages_no_coordinates: 'Packages without coordinates',
    dashboard_qb_no_attachments: 'QB packages without attachments',
    dashboard_customers_balance: 'Customers with balance',
    dashboard_late_packages: 'Late packages',
    dashboard_deliveries_today: 'Deliveries today',
    dashboard_active_map: 'Active Orders Map',
    dashboard_by_status: 'By Status',
    dashboard_by_destination: 'By Destination',
    dashboard_recent_activity: 'Recent Activity',
    dashboard_no_recent_activity: 'No recent activity',
    dashboard_latest_orders: 'Latest Orders',
    dashboard_view_all: 'View all',
    dashboard_customer: 'Customer',
    dashboard_category: 'Category',
    dashboard_destination: 'Destination',
    dashboard_status: 'Status',
    dashboard_total: 'Total',
    dashboard_loading: 'Loading...',
    dashboard_no_orders: 'No orders yet',
    dashboard_no_destination: 'No destination',
    dashboard_total_collected: 'Total collected',
    dashboard_to_collect: 'To collect',
    dashboard_received_destination: 'Received destination',
    dashboard_search_map_placeholder: 'Search tracking or customer',
    dashboard_search_button: 'Search',
  },
}

function idiomaInicial() {
  if (typeof window === 'undefined') return 'es'
  const guardado = window.localStorage.getItem(IDIOMA_KEY) || window.localStorage.getItem(IDIOMA_LEGACY_KEY)
  if (guardado === 'en' || guardado === 'es') return guardado
  return (window.navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'es'
}

function useIdioma() {
  const [idioma, setIdiomaState] = useState(idiomaInicial)
  const setIdioma = useCallback((nuevoIdioma) => {
    const idiomaSeguro = nuevoIdioma === 'en' ? 'en' : 'es'
    setIdiomaState(idiomaSeguro)
    window.localStorage.setItem(IDIOMA_KEY, idiomaSeguro)
    window.localStorage.setItem(IDIOMA_LEGACY_KEY, idiomaSeguro)
    window.dispatchEvent(new CustomEvent('shipcore-language-change', { detail: idiomaSeguro }))
  }, [])
  const t = useCallback((clave) => textosIdioma[idioma]?.[clave] || textosIdioma.es[clave] || clave, [idioma])
  return { idioma, setIdioma, t }
}

function SelectorIdioma({ idioma, setIdioma, compacto = false }) {
  const opciones = [
    { id: 'es', label: 'ES' },
    { id: 'en', label: 'EN' },
  ]
  return (
    <div className={`flex items-center rounded-lg border border-slate-700 bg-slate-900/80 p-1 ${compacto ? '' : 'shadow-sm'}`}>
      {opciones.map((opcion) => (
        <button
          key={opcion.id}
          type="button"
          onClick={() => setIdioma(opcion.id)}
          className={`${compacto ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'} rounded-md font-bold transition-all ${idioma === opcion.id ? 'bg-green-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
        >
          {opcion.label}
        </button>
      ))}
    </div>
  )
}

const traduccionesGlobalesEn = {
  'Actualizar': 'Refresh',
  'Actualizar sistema': 'Sync system',
  'Sincronizar ahora': 'Sync now',
  'Sincronizando...': 'Syncing...',
  'Sincronizando QuickBooks': 'Syncing QuickBooks',
  'Auto QB activo': 'Auto QB active',
  'Cerrar Sesion': 'Log Out',
  'Cerrar Sesión': 'Log Out',
  'Dashboard': 'Dashboard',
  'Panel Principal': 'Main Dashboard',
  'Pedidos': 'Orders',
  'Pendientes': 'Pending',
  'En Camino': 'In Transit',
  'Entregados': 'Delivered',
  'Total Pedidos': 'Total Orders',
  'Necesita atencion': 'Needs Attention',
  'Necesita atención': 'Needs Attention',
  'Pendientes operativos para resolver rapido': 'Operational items to resolve quickly',
  'Pendientes operativos para resolver rápido': 'Operational items to resolve quickly',
  'Ver pedidos': 'View Orders',
  'Paquetes sin direccion': 'Packages without address',
  'Paquetes sin dirección': 'Packages without address',
  'Paquetes sin coordenadas': 'Packages without coordinates',
  'Facturas QB sin adjuntos': 'QB invoices without attachments',
  'Clientes con saldo': 'Customers with balance',
  'Paquetes atrasados': 'Delayed packages',
  'Entregas de hoy': 'Today\'s deliveries',
  'Mapa de Pedidos Activos': 'Active Orders Map',
  'Por Estado': 'By Status',
  'Por Destino': 'By Destination',
  'Actividad Reciente': 'Recent Activity',
  'Últimos Pedidos': 'Latest Orders',
  'Ver todos': 'View All',
  'Ver todos →': 'View All →',
  'Total cobrado': 'Total Collected',
  'Por cobrar': 'To Collect',
  'No hay pedidos aun': 'No orders yet',
  'No hay pedidos aún': 'No orders yet',
  'Sin actividad reciente': 'No recent activity',
  'Todos los Pedidos': 'All Orders',
  'Gestiona y da seguimiento a cada pedido': 'Manage and track every order',
  'Los pedidos se crean desde facturas nuevas de QuickBooks.': 'Orders are created from new QuickBooks invoices.',
  'Nuevo Pedido': 'New Order',
  'Clientes': 'Customers',
  'Nuevo Cliente': 'New Customer',
  'Viajes': 'Trips',
  'Crear viaje': 'Create Trip',
  'Viajes en camino': 'Trips in Transit',
  'Repartidores': 'Drivers',
  'Nuevo Repartidor': 'New Driver',
  'Pagos': 'Payments',
  'Etiquetas QR': 'QR Labels',
  'Configuración': 'Settings',
  'Configuracion': 'Settings',
  'Recepcion Miami': 'Miami Receiving',
  'Recepción Miami': 'Miami Receiving',
  'Buscar': 'Search',
  'Buscar por cliente o ID...': 'Search by customer or ID...',
  'Buscar por nombre, email o teléfono...': 'Search by name, email or phone...',
  'Buscar por nombre, email o telefono...': 'Search by name, email or phone...',
  'Buscar por cliente, factura, contenido, destino o codigo ShipCore...': 'Search by customer, invoice, content, destination or ShipCore code...',
  'Buscar por cliente, factura, contenido, destino o código ShipCore...': 'Search by customer, invoice, content, destination or ShipCore code...',
  'Buscar factura, cliente, tracking, destino, contenido o estado...': 'Search invoice, customer, tracking, destination, content or status...',
  'Buscar cliente, ID, factura, destino, contenido o telefono...': 'Search customer, ID, invoice, destination, content or phone...',
  'Buscar nombre, telefono, tracking, QuickBooks, direccion o email...': 'Search name, phone, tracking, QuickBooks, address or email...',
  'Buscar nombre, teléfono, tracking, QuickBooks, dirección o email...': 'Search name, phone, tracking, QuickBooks, address or email...',
  'Buscar tracking o cliente': 'Search tracking or customer',
  'Buscar por tracking o cliente': 'Search by tracking or customer',
  'Ver': 'View',
  'Editar': 'Edit',
  'Eliminar': 'Delete',
  'Desactivar': 'Deactivate',
  'Activar': 'Activate',
  'Activo': 'Active',
  'Inactivo': 'Inactive',
  'Acciones': 'Actions',
  'Estado': 'Status',
  'Destino': 'Destination',
  'Cliente': 'Customer',
  'Categoría': 'Category',
  'Categoria': 'Category',
  'Productos / Contenido': 'Products / Content',
  'PRODUCTOS / CONTENIDO': 'PRODUCTS / CONTENT',
  'CLIENTE': 'CUSTOMER',
  'TIENDA': 'STORE',
  'CATEGORIA': 'CATEGORY',
  'CATEGORÍA': 'CATEGORY',
  'DESTINO': 'DESTINATION',
  'ESTADO': 'STATUS',
  'QUICKBOOKS': 'QUICKBOOKS',
  'TOTAL': 'TOTAL',
  'ACCIONES': 'ACTIONS',
  'Contenido': 'Content',
  'Total': 'Total',
  'QuickBooks': 'QuickBooks',
  'Comprado': 'Purchased',
  'Recibido Miami': 'Received Miami',
  'Empacado': 'Packed',
  'Pendiente': 'Pending',
  'Cotizado': 'Quoted',
  'Confirmado': 'Confirmed',
  'Pagado': 'Paid',
  'En proceso': 'In Process',
  'En camino': 'In Transit',
  'Entregado': 'Delivered',
  'Atrasado': 'Delayed',
  'Enviado a La Ceiba': 'Sent to La Ceiba',
  'En transito a su destino final': 'In transit to final destination',
  '🛥️ Enviado a La Ceiba': '🛥️ Sent to La Ceiba',
  '🚚 En transito a su destino final': '🚚 In transit to final destination',
  'Todos': 'All',
  'Fecha': 'Date',
  'Tipo': 'Type',
  'Notas': 'Notes',
  'Listos': 'Ready',
  'Seleccionados': 'Selected',
  'Libras': 'Pounds',
  'Agregar a la lista': 'Add to List',
  'Escanear QR': 'Scan QR',
  'Crear viaje y marcar En camino': 'Create Trip and Mark In Transit',
  'No hay paquetes listos para ese destino': 'No packages ready for that destination',
  'No hay paquetes en camino': 'No packages in transit',
  'Control de rastreo': 'Tracking Control',
  'Consulta lo que salio, lo que llego y lo pendiente por entregar': 'Check what left, what arrived, and what is pending delivery',
  'Mes': 'Month',
  'Ultimo Mov.': 'Last Move',
  'Último Mov.': 'Last Move',
  'Fecha salida': 'Departure Date',
  'Codigo': 'Code',
  'Código': 'Code',
  'Peso': 'Weight',
  'Control de Pagos QuickBooks': 'QuickBooks Payment Control',
  'Facturas, balance y paquetes vinculados': 'Invoices, balance, and linked packages',
  'Cobrado QuickBooks': 'Collected in QuickBooks',
  'Balance pendiente': 'Outstanding Balance',
  'Total facturado': 'Total Invoiced',
  'Facturas pendientes': 'Pending Invoices',
  'Facturas pagadas / cerradas': 'Paid / Closed Invoices',
  'WhatsApp cobro': 'Payment WhatsApp',
  'Imprimir reporte': 'Print Report',
  'Exportar CSV': 'Export CSV',
  'No hay facturas pendientes con esos filtros': 'No pending invoices for those filters',
  'No hay facturas cerradas con esos filtros': 'No closed invoices for those filters',
  'Generador de Etiquetas QR': 'QR Label Generator',
  'Genera stickers discretos para cada paquete sincronizado': 'Generate discreet stickers for each synced package',
  'Seleccionar Pedido': 'Select Order',
  'Vista Previa': 'Preview',
  'Selecciona un pedido': 'Select an order',
  'QR impresos': 'Printed QR',
  'QR pendientes': 'Pending QR',
  'Resultados': 'Results',
  'La etiqueta impresa solo muestra el codigo ShipCore. Al escanear abre el rastreo publico del paquete, sin datos internos del sistema.': 'The printed label only shows the ShipCore code. Scanning opens the public package tracking page, without internal system data.',
  'Reportes': 'Reports',
  'Control por fecha, mes, ano y rango personalizado': 'Control by date, month, year, and custom range',
  'Hoy': 'Today',
  'Ayer': 'Yesterday',
  'Este mes': 'This Month',
  'Este ano': 'This Year',
  'Este año': 'This Year',
  'Rango': 'Range',
  'Desde': 'From',
  'Hasta': 'To',
  'Control total': 'Total Control',
  'Operacion': 'Operations',
  'Operación': 'Operations',
  'Bodegas': 'Warehouses',
  'Alertas': 'Alerts',
  'Entraron hoy': 'Received Today',
  'Creados hoy': 'Created Today',
  'Entregados hoy/rango': 'Delivered Today/Range',
  'Entregados total': 'Total Delivered',
  'Listos en Miami': 'Ready in Miami',
  'Sin enviar': 'Not Shipped',
  'Login activo': 'Login Active',
  'Logins del sistema': 'System Logins',
  'Nombre completo': 'Full Name',
  'Telefono': 'Phone',
  'Teléfono': 'Phone',
  'Correo': 'Email',
  'Rol': 'Role',
  'Ubicacion': 'Location',
  'Ubicación': 'Location',
  'Admin': 'Admin',
  'Asistente': 'Assistant',
  'Bodega': 'Warehouse',
  'Repartidor': 'Driver',
  'Crear login': 'Create Login',
  'No hay entregas con esos filtros': 'No deliveries for those filters',
  'Reporte de entregas': 'Delivery Report',
  'Supervisa entregas por fecha, repartidor y pedido': 'Review deliveries by date, driver, and order',
  'Usuarios de entrega y control operativo': 'Delivery users and operational control',
  'Asignados': 'Assigned',
  'Entregas hoy': 'Deliveries Today',
  'Listas cerradas': 'Closed Lists',
  'Comprobantes': 'Proofs',
  'Pendientes por ruta': 'Pending by Route',
  'Lo que falta entregar agrupado por destino': 'Pending deliveries grouped by destination',
  'Rutas terminadas y listas para reporte': 'Finished routes and lists ready for reporting',
  'Listas de entrega': 'Delivery Lists',
  'Recibir grupo': 'Receive Group',
  'WhatsApp lista': 'WhatsApp List',
  'Imprimir QR': 'Print QR',
  'Imprimir QR y marcar recibido': 'Print QR and Mark Received',
  'No hay paquetes pendientes con esos filtros': 'No pending packages for those filters',
  'QR por imprimir': 'QR to Print',
  'seleccionados': 'selected',
  'pendientes': 'pending',
  'Factura QB': 'QB Invoice',
  'QR discreto': 'Discreet QR',
  'Busca por cliente, factura, contenido o destino. Imprime QR discreto y marca recibido.': 'Search by customer, invoice, content or destination. Print discreet QR and mark received.',
  'Al dia': 'Up to Date',
  'Al día': 'Up to Date',
  'Ver mapa': 'View Map',
  'Corregir ubicacion': 'Fix Location',
  'Corregir ubicación': 'Fix Location',
  'Editar cliente': 'Edit Customer',
  'Ver historial del cliente': 'View Customer History',
  'Estado paquetes WhatsApp': 'Package Status WhatsApp',
  'Recibir Miami + QR discretos': 'Receive Miami + Discreet QR',
  'No eliminable: tiene pedidos': 'Cannot delete: has orders',
  'Eliminar de ShipCore': 'Delete from ShipCore',
  'Procesando...': 'Processing...',
  'Guardando...': 'Saving...',
  'Guardando lista...': 'Saving list...',
  'Creando...': 'Creating...',
  'Cargando...': 'Loading...',
  'Guardar cambios': 'Save changes',
  'Cancelar': 'Cancel',
  'Cerrar': 'Close',
  '+ Nueva lista': '+ New list',
  'Quitar': 'Remove',
  'Quitar grupo': 'Remove group',
  'Seleccionar': 'Select',
  'QR impreso': 'QR printed',
  'QR pendiente': 'QR pending',
  'Sin descripcion': 'No description',
  'Sin descripciÃ³n': 'No description',
  'Sin destino': 'No destination',
  'Sin direccion': 'No address',
  'Sin direcciÃ³n': 'No address',
  'Sin cliente': 'No customer',
  'Sin repartidor': 'No driver',
  'Sin fecha': 'No date',
  'Recibir grupo en Miami': 'Receive group in Miami',
  'Cantidad': 'Quantity',
  'Destino general': 'General destination',
  'Accion': 'Action',
  'AcciÃ³n': 'Action',
  'QR discreto + Recibido Miami': 'Discreet QR + Received Miami',
  'Meghan revisa esta lista, pega cada QR discreto segun la descripcion que puso la asistente y confirma la recepcion del grupo.': 'Meghan reviews this list, attaches each discreet QR according to the assistant description, and confirms group receiving.',
  'Meghan revisa esta lista, pega cada QR discreto segÃºn la descripciÃ³n que puso la asistente y confirma la recepciÃ³n del grupo.': 'Meghan reviews this list, attaches each discreet QR according to the assistant description, and confirms group receiving.',
  'Enviar WhatsApp': 'Send WhatsApp',
  'Solo seleccionar': 'Select only',
  'Imprimir QR y recibir': 'Print QR and receive',
  'Al confirmar se imprimen': 'When confirming,',
  'QR discretos y esos paquetes pasan a Recibido Miami.': 'discreet QR labels are printed and those packages move to Received Miami.',
  'Reporte 24h': '24h report',
  'Todavia no hay listas cerradas con estos filtros': 'No closed lists with these filters yet',
  'TodavÃ­a no hay listas cerradas con estos filtros': 'No closed lists with these filters yet',
  'No hay listas creadas para resumir por repartidor': 'No lists created to summarize by driver',
  'No hay listas activas o entregadas recientes con esos filtros': 'No active or recently delivered lists with these filters',
  'Controla varias listas por repartidor, ruta y avance de cada pedido': 'Control multiple lists by driver, route, and order progress',
  'Selecciona repartidor': 'Select driver',
  'Notas de ruta': 'Route notes',
  'Pedidos para llevar': 'Orders to deliver',
  'No hay pedidos activos para asignar': 'No active orders to assign',
  'Crear lista y asignar pedidos': 'Create list and assign orders',
  'Esta lista no tiene pedidos asignados': 'This list has no assigned orders',
  'Eliminar lista': 'Delete list',
  'Creada': 'Created',
  'Actualizada': 'Updated',
  'Asignado': 'Assigned',
  'Estado pedido': 'Order status',
  'Entrega': 'Delivery',
  'Ver comprobante': 'View proof',
  'Ver pedido': 'View order',
  'Crear repartidor': 'Create driver',
  'Se creara usuario de login y registro operativo': 'A login user and operational record will be created',
  'Se crearÃ¡ usuario de login y registro operativo': 'A login user and operational record will be created',
  'Email de acceso': 'Access email',
  'Email de acceso *': 'Access email *',
  'Contrasena temporal': 'Temporary password',
  'Contrasena temporal *': 'Temporary password *',
  'ContraseÃ±a temporal *': 'Temporary password *',
  'Minimo 8 caracteres': 'Minimum 8 characters',
  'MÃ­nimo 8 caracteres': 'Minimum 8 characters',
  'No hay repartidores registrados': 'No drivers registered',
  'Editar repartidor': 'Edit driver',
  'Repartidor activo': 'Driver active',
  'Ej: Juan Perez': 'Example: John Doe',
  'Ej: ruta Roatan centro, entregar antes de las 4pm': 'Example: downtown Roatan route, deliver before 4pm',
  'Factura / tel.': 'Invoice / phone',
  'Pend.': 'Pend.',
  'pedido(s)': 'order(s)',
  'entregado(s)': 'delivered',
  'abierta(s)': 'open',
  'ruta(s)': 'route(s)',
  'Repartidor:': 'Driver:',
  'Clientes:': 'Customers:',
  'Vista Repartidor': 'Driver View',
  'Entregar Pedido': 'Deliver Order',
  'Escanea o escribe el codigo del paquete': 'Scan or enter the package code',
  'Escanea o escribe el cÃ³digo del paquete': 'Scan or enter the package code',
  'Mi lista de entrega': 'My delivery list',
  'No tienes pedidos asignados': 'You have no assigned orders',
  'Historial entregado': 'Delivered history',
  'Comprobantes de tus entregas': 'Proofs for your deliveries',
  'Todavia no tienes entregas completadas': 'You do not have completed deliveries yet',
  'TodavÃ­a no tienes entregas completadas': 'You do not have completed deliveries yet',
  'Comprobante': 'Proof',
  'Escanear QR con camara': 'Scan QR with camera',
  'Escanear QR con cÃ¡mara': 'Scan QR with camera',
  'Buscar Pedido': 'Search Order',
  'Buscar otro': 'Search another',
  'Pedido entregado': 'Order delivered',
  'Ya no se puede volver a entregar, pero puedes revisar el contenido y el comprobante.': 'It cannot be delivered again, but you can review the content and proof.',
  'Recibido por *': 'Received by *',
  'Nombre de quien recibe': 'Name of receiver',
  'Telefono de quien recibe': 'Receiver phone',
  'TelÃ©fono de quien recibe': 'Receiver phone',
  'Fotos de entrega': 'Delivery photos',
  'Firma / confirmacion *': 'Signature / confirmation *',
  'Firma / confirmaciÃ³n *': 'Signature / confirmation *',
  'Confirmar Entrega': 'Confirm Delivery',
  'Comprobante guardado correctamente': 'Proof saved successfully',
  'Entregar otro pedido': 'Deliver another order',
  'Entregado por': 'Delivered by',
  'Recibido por': 'Received by',
  'Telefono recibe': 'Receiver phone',
  'TelÃ©fono recibe': 'Receiver phone',
  'Imprimir comprobante': 'Print proof',
  'Ubicacion actual': 'Current Location',
  'UbicaciÃ³n actual': 'Current Location',
  'Completado': 'Completed',
  'Proxima parada': 'Next Stop',
  'PrÃ³xima parada': 'Next Stop',
  'Destino pendiente de ubicar': 'Destination pending location',
  'Ej: 0014-B': 'Ex: 0014-B',
}

const atributosTraducibles = ['placeholder', 'title', 'aria-label']
const textosOriginalesTraducidos = new WeakMap()
const atributosOriginalesTraducidos = new WeakMap()

// eslint-disable-next-line no-unused-vars
function traducirNodoSistema(nodo, idioma) {
  if (!nodo || typeof document === 'undefined' || typeof NodeFilter === 'undefined') return

  const etiquetaBloqueada = (elemento) => {
    const tag = elemento?.tagName?.toLowerCase()
    return !elemento ||
      ['script', 'style', 'svg', 'canvas', 'iframe', 'select', 'option'].includes(tag) ||
      elemento.closest?.('[data-no-translate]')
  }

  const traducirTexto = (original) => {
    const texto = String(original || '')
    const limpio = texto.trim()
    if (!limpio) return texto
    const traducido = idioma === 'en' ? (traduccionesGlobalesEn[limpio] || limpio) : limpio
    return texto.replace(limpio, traducido)
  }

  const walker = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT, {
    acceptNode(textNode) {
      const parent = textNode.parentElement
      if (etiquetaBloqueada(parent)) return NodeFilter.FILTER_REJECT
      return textNode.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })

  const textos = []
  while (walker.nextNode()) textos.push(walker.currentNode)
  textos.forEach((textNode) => {
    const memo = textosOriginalesTraducidos.get(textNode)
    // Si el texto actual no es el que dejamos nosotros, entonces React lo acaba de
    // cambiar (un contador, un total) y ese valor nuevo es el original a traducir.
    // Sin esto el traductor reescribia su copia vieja encima y los numeros que
    // cambian quedaban congelados en el primer valor que tuvieron.
    const original = memo && memo.traducido === textNode.nodeValue ? memo.original : textNode.nodeValue
    const traducido = traducirTexto(original)
    textosOriginalesTraducidos.set(textNode, { original, traducido })
    // Solo escribir si hace falta: evita disparar el MutationObserver de nuevo.
    if (textNode.nodeValue !== traducido) textNode.nodeValue = traducido
  })

  nodo.querySelectorAll?.('input, textarea, [title], [aria-label]').forEach((elemento) => {
    if (etiquetaBloqueada(elemento)) return
    const originales = atributosOriginalesTraducidos.get(elemento) || {}
    atributosTraducibles.forEach((atributo) => {
      const valor = elemento.getAttribute?.(atributo)
      if (!valor) return
      const memo = originales[atributo]
      const original = memo && memo.traducido === valor ? memo.original : valor
      const traducido = traducirTexto(original)
      originales[atributo] = { original, traducido }
      if (valor !== traducido) elemento.setAttribute(atributo, traducido)
    })
    atributosOriginalesTraducidos.set(elemento, originales)
  })
}

function useTraduccionGlobal(idioma, seccionActiva) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
    let cancelado = false
    let rafId = null
    const aplicar = () => {
      if (cancelado) return
      try {
        const raiz = document.querySelector('[data-shipcore-app]') || document.body
        traducirNodoSistema(raiz, idioma)
      } catch (error) {
        console.warn('ShipCore language switch skipped safely', error)
      }
    }
    const programar = () => {
      if (cancelado) return
      if (rafId) window.cancelAnimationFrame?.(rafId)
      rafId = window.requestAnimationFrame(aplicar)
    }
    const observer = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(programar)
      : null
    const raiz = document.querySelector('[data-shipcore-app]') || document.body
    if (observer && raiz) {
      observer.observe(raiz, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: atributosTraducibles,
      })
    }
    programar()
    const timers = [
      window.setTimeout(aplicar, 150),
      window.setTimeout(aplicar, 600),
    ]
    window.addEventListener('shipcore-language-change', programar)
    return () => {
      cancelado = true
      if (rafId) window.cancelAnimationFrame?.(rafId)
      timers.forEach((timerId) => window.clearTimeout(timerId))
      observer?.disconnect()
      window.removeEventListener('shipcore-language-change', programar)
    }
  }, [idioma, seccionActiva])
}

// Utilidad de destinos para mapa

async function llamarFuncionShipCore(nombre, body = {}) {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token
  if (!token) throw new Error('Sesion vencida. Cierra sesion y vuelve a entrar.')
  const res = await fetch(`${supabaseUrl}/functions/v1/${nombre}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.error) throw new Error(data.error || 'Error en la funcion')
  return data
}

const extraerComprobanteEntrega = (registros = [], pedido = null) => {
  const comprobante = registros.map((item) => {
    try {
      const parsed = JSON.parse(item.notas || '{}')
      return parsed.tipo === 'entrega_repartidor' ? { ...parsed, historial_at: item.created_at } : null
    } catch (e) {
      return null
    }
  }).find(Boolean)

  if (comprobante) return comprobante

  if (pedido?.recibido_por || pedido?.fecha_entrega) {
    return {
      tipo: 'entrega_respaldo',
      recibido_por: pedido.recibido_por || '',
      telefono_recibe: '',
      entregado_at: pedido.fecha_entrega || pedido.updated_at || null,
      historial_at: pedido.fecha_entrega || pedido.updated_at || null,
      sin_detalle_completo: true,
    }
  }

  return null
}

const fotosDelComprobante = (comprobante) => {
  if (!comprobante) return []

  if (Array.isArray(comprobante.fotos) && comprobante.fotos.length > 0) {
    return comprobante.fotos
      .map((foto, index) => ({
        url: foto.url || foto.foto_url || foto.data || foto.foto_data,
        nombre: foto.nombre || foto.foto_nombre || `Foto ${index + 1}`,
      }))
      .filter((foto) => foto.url)
  }

  if (comprobante.foto_url || comprobante.foto_data) {
    return [{
      url: comprobante.foto_url || comprobante.foto_data,
      nombre: comprobante.foto_nombre || 'Foto de entrega',
    }]
  }

  return []
}


const badgeQuickBooks = (estado) => {
  if (estado === 'Pagado') return 'bg-green-500/20 text-green-400'
  if (estado === 'Facturado') return 'bg-blue-500/20 text-blue-400'
  if (estado === 'Pendiente') return 'bg-yellow-500/20 text-yellow-400'
  return 'bg-slate-700 text-slate-300'
}

const dineroApp = (valor) => '$' + Number(valor || 0).toFixed(2)
const telefonoWhatsApp = (telefono) => String(telefono || '').replace(/\D/g, '')
const brandLogoSrc = '/brand-logo.svg'
const BrandLogo = ({ size = 'md', rounded = 'rounded-xl', className = '' }) => {
  const sizes = {
    sm: 'w-28 h-11',
    md: 'w-36 h-14',
    lg: 'w-44 h-16',
    xl: 'w-72 h-28',
  }
  return (
    <div className={`${sizes[size] || sizes.md} ${rounded} bg-white border border-slate-200 shadow-lg shadow-green-500/10 overflow-hidden flex items-center justify-center ${className}`}>
      <img src={brandLogoSrc} alt="Prime Value & Logistics" className="w-full h-full object-contain px-2 py-1" />
    </div>
  )
}
const urlPublicaTracking = (tracking) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}/track?code=${encodeURIComponent(tracking || '')}`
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

const coordenadasDestinoConocido = (textoDestino) => {
  const texto = textoNormalizado(textoDestino)
  if (texto.includes('olanchito')) return { lat: 15.4813, lng: -86.5742, fuente: 'zona' }
  if (texto.includes('ceiba') || texto.includes('atlantida')) return { lat: 15.7833743, lng: -86.7917749, fuente: 'zona' }
  if (texto.includes('agua caliente') && texto.includes('masica')) return { lat: 15.6052253, lng: -87.1696373, fuente: 'zona' }
  if (texto.includes('roatan') || texto.includes('islas de la bahia')) return { lat: 16.329761, lng: -86.529967, fuente: 'zona' }
  if (texto.includes('san pedro')) return { lat: 15.50417, lng: -88.025, fuente: 'zona' }
  return null
}

const puntosOperativos = {
  miami: { lat: 25.7617, lng: -80.1918, label: 'Miami', detalle: 'Recepcion en bodega USA' },
  roatan: { lat: 16.329761, lng: -86.529967, label: 'Bodega Roatan', detalle: 'Recibido en Honduras' },
  venezuela: { lat: 10.4806, lng: -66.9036, label: 'Bodega Venezuela', detalle: 'Recibido en Venezuela' },
}

const rutaPublicaPedido = (pedido) => {
  const destinoTexto = destinoVisiblePedido(pedido)
  const destinoNorm = textoNormalizado(destinoTexto)
  const destinoCoords = coordenadasMapaPedido(pedido, pedido?.clientes)
  const estado = String(pedido?.estado || '').toLowerCase()
  const usaRoatan = destinoNorm.includes('honduras') || destinoNorm.includes('roatan') || destinoNorm.includes('ceiba') || destinoNorm.includes('san pedro') || destinoNorm.includes('masica') || destinoNorm.includes('cortes') || destinoNorm.includes('colon') || destinoNorm.includes('yoro') || destinoNorm.includes('tela')
  const usaVenezuela = destinoNorm.includes('venezuela') || destinoNorm.includes('caracas')
  const hub = usaVenezuela ? puntosOperativos.venezuela : (usaRoatan ? puntosOperativos.roatan : null)
  const puntos = [
    { ...puntosOperativos.miami, tipo: 'origen', estadoClave: 'Recibido Miami' },
  ]

  if (hub) {
    puntos.push({
      ...hub,
      tipo: 'bodega',
      estadoClave: usaVenezuela ? 'Recibido en Venezuela' : 'Recibido en Roatan',
    })
  }

  if (destinoCoords) {
    const ultimo = puntos[puntos.length - 1]
    const esZonaGenerica = destinoCoords.fuente === 'zona'
    const mismoLugar = esZonaGenerica && ultimo && Math.abs(ultimo.lat - destinoCoords.lat) < 0.02 && Math.abs(ultimo.lng - destinoCoords.lng) < 0.02
    if (!mismoLugar) {
      puntos.push({
        lat: destinoCoords.lat,
        lng: destinoCoords.lng,
        label: 'Destino final',
        detalle: destinoTexto || 'Direccion registrada',
        tipo: 'destino',
        estadoClave: 'Entregado',
      })
    } else if (ultimo) {
      ultimo.detalle = destinoTexto || ultimo.detalle
    }
  }

  let actual = 0
  if (estado.includes('entregado')) actual = puntos.length - 1
  else if (estado.includes('recibido en roat') || estado.includes('recibido en venezuela')) actual = Math.min(1, puntos.length - 1)
  else if (estado.includes('camino')) actual = Math.min(1, puntos.length - 1)
  else if (estado.includes('miami') || estado.includes('empacado')) actual = 0
  else actual = 0

  return puntos.map((punto, index) => ({
    ...punto,
    numero: index + 1,
    completado: index < actual || estado.includes('entregado'),
    actual: index === actual && !estado.includes('entregado'),
    pendiente: index > actual && !estado.includes('entregado'),
  }))
}

const clienteEliminadoQuickBooks = (cliente) => {
  const texto = [
    cliente?.quickbooks_display_name,
    cliente?.quickbooks_company_name,
    cliente?.nombre,
    cliente?.apellido,
  ].filter(Boolean).join(' ').toLowerCase()
  return texto.includes('(eliminado)') || texto.includes(' eliminado')
}


const mensajeCobroFactura = (factura) => {
  const lineasPedido = factura.paquetes.map((pedido, index) => {
    const tracking = pedido.tracking || `pedido ${index + 1}`
    const categoria = pedido.categoria || pedido.quickbooks_line_item_name || 'Servicio'
    const contenido = pedido.notas || 'Sin contenido detallado'
    const destino = destinoVisiblePedido(pedido) || pedido.destino || 'Destino pendiente'
    const link = pedido.tracking ? `\n   Ver estado: ${urlPublicaTracking(pedido.tracking)}` : ''
    return `${index + 1}. ${tracking}\n   Categoria: ${categoria}\n   Contenido: ${contenido}\n   Destino: ${destino}${link}`
  }).join('\n\n')

  return `Hola ${factura.cliente}, feliz dia. Te escribimos de Prime Value & Logistics sobre tu factura QuickBooks.\n\nFactura QB: ${factura.numero}\nTotal factura: ${dineroApp(factura.total)}\nAbonado/Cobrado: ${dineroApp(factura.cobrado)}\nSaldo pendiente: ${dineroApp(factura.balance)}\n\nPaquetes vinculados:\n${lineasPedido || '-'}\n\nCuando puedas, por favor confirma el pago o envia el comprobante por aqui. Si ya pagaste, QuickBooks lo actualiza y ShipCore lo reflejara automaticamente.\n\nGracias por confiar en Prime Value & Logistics.`
}

const agruparFacturasQuickBooks = (pedidos = []) => {
  const grupos = new Map()
  pedidos.forEach((pedido) => {
    const numeroFactura = pedido.quickbooks_invoice_number || pedido.quickbooks_invoice_id || pedido.tracking || `pedido-${pedido.id}`
    const key = `${pedido.quickbooks_invoice_id || numeroFactura}`
    const actual = grupos.get(key) || {
      key,
      numero: numeroFactura,
      cliente: nombreCompletoCliente(pedido.clientes),
      telefono: pedido.clientes?.telefono || '',
      quickbooks_customer_id: pedido.quickbooks_customer_id || null,
      estado: estadoQuickBooksPedido(pedido),
      balance: 0,
      total: 0,
      paquetes: [],
    }
    actual.paquetes.push(pedido)
    if (pedido.quickbooks_invoice_id || pedido.quickbooks_invoice_number) {
      actual.balance = facturaQuickBooksPagada(pedido) ? 0 : Math.max(actual.balance, Number(pedido.quickbooks_balance ?? 0))
      actual.total = Math.max(actual.total, Number(pedido.quickbooks_invoice_total ?? pedido.total ?? 0))
    } else {
      actual.balance += saldoPendientePedido(pedido)
      actual.total += Number(pedido.total ?? 0)
    }
    if (facturaQuickBooksPagada(pedido)) actual.estado = 'Pagado'
    else if (pedido.quickbooks_status) actual.estado = pedido.quickbooks_status
    actual.cobrado = Math.max(Number(actual.total || 0) - Number(actual.balance || 0), 0)
    grupos.set(key, actual)
  })
  return Array.from(grupos.values()).sort((a, b) => String(a.cliente).localeCompare(String(b.cliente)))
}

const badgeOperacion = (estado) => {
  const estadoNorm = textoNormalizado(estado)
  if (!estado) return 'bg-slate-500/20 text-slate-400'
  if (estadoNorm === 'entregado') return 'bg-green-500/20 text-green-400'
  if (estadoNorm === 'en camino') return 'bg-blue-500/20 text-blue-400'
  if (estadoNorm === 'recibido miami' || estadoNorm === 'empacado') return 'bg-cyan-500/20 text-cyan-400'
  if (estadoNorm === 'atrasado') return 'bg-red-500/20 text-red-400'
  return 'bg-yellow-500/20 text-yellow-400'
}

const lineasQuickBooksPedido = (pedido) => {
  const lineas = pedido?.quickbooks_invoice_lines
  if (Array.isArray(lineas)) return lineas
  if (typeof lineas === 'string') {
    try {
      const parsed = JSON.parse(lineas)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }
  return []
}

const adjuntosQuickBooksPedido = (pedido) => {
  const adjuntos = pedido?.quickbooks_attachments
  if (Array.isArray(adjuntos)) return adjuntos
  if (typeof adjuntos === 'string') {
    try {
      const parsed = JSON.parse(adjuntos)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }
  return []
}

const nombreAdjuntoQuickBooks = (adjunto, index) =>
  adjunto.file_name || adjunto.FileName || adjunto.name || adjunto.Name || `Adjunto ${index + 1}`

const notaAdjuntoQuickBooks = (adjunto) =>
  adjunto.note || adjunto.Note || ''

const urlAdjuntoQuickBooks = (adjunto) =>
  adjunto.thumbnail_temp_download_uri ||
  adjunto.ThumbnailTempDownloadUri ||
  adjunto.temp_download_uri ||
  adjunto.TempDownloadUri ||
  adjunto.thumbnail_file_access_uri ||
  adjunto.ThumbnailFileAccessUri ||
  adjunto.file_access_uri ||
  adjunto.FileAccessUri ||
  ''

const urlAbrirAdjuntoQuickBooks = (adjunto) =>
  adjunto.temp_download_uri ||
  adjunto.TempDownloadUri ||
  adjunto.file_access_uri ||
  adjunto.FileAccessUri ||
  urlAdjuntoQuickBooks(adjunto)

const esImagenAdjuntoQuickBooks = (adjunto, nombreArchivo) => {
  const contentType = String(adjunto.content_type || adjunto.ContentType || '').toLowerCase()
  return contentType.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i.test(nombreArchivo || '')
}

function QuickBooksDetallePedido({ pedido }) {
  const tieneFactura = pedido?.quickbooks_invoice_id || pedido?.quickbooks_invoice_number
  if (!tieneFactura) return null

  const estado = estadoQuickBooksPedido(pedido)
  const lineas = lineasQuickBooksPedido(pedido)
  const adjuntos = adjuntosQuickBooksPedido(pedido)
  const cliente = pedido?.clientes || {}
  const direccionFacturacion = cliente.quickbooks_bill_addr || cliente.direccion || ''
  const direccionEnvio = cliente.quickbooks_ship_addr || cliente.quickbooks_bill_addr || cliente.direccion || ''
  const nombreQuickBooks = cliente.quickbooks_display_name || cliente.quickbooks_company_name || cliente.nombre || '-'

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <p className="text-white font-bold text-sm">QuickBooks</p>
          <p className="text-slate-400 text-xs">Factura y pago de este pedido</p>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-bold ${badgeQuickBooks(estado)}`}>
          {estado}
        </span>
      </div>

      <div className="bg-slate-900 rounded-lg p-3 mb-3">
        <p className="text-slate-400 text-xs font-bold mb-2">Cliente QuickBooks</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-500 text-xs">Nombre</p>
            <p className="text-white font-bold">{nombreQuickBooks}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Email</p>
            <p className="text-white font-bold">{cliente.email || '-'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Direccion facturacion</p>
            <p className="text-white font-medium whitespace-pre-wrap">{direccionFacturacion || '-'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Direccion envio</p>
            <p className="text-white font-medium whitespace-pre-wrap">{direccionEnvio || '-'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Coordenadas mapa</p>
            <p className={cliente.latitud && cliente.longitud ? 'text-green-400 font-bold' : 'text-yellow-400 font-bold'}>
              {cliente.latitud && cliente.longitud ? `${cliente.latitud}, ${cliente.longitud}` : 'Pendiente de ubicar'}
            </p>
          </div>
          {cliente.notas && (
            <div className="md:col-span-2">
              <p className="text-slate-500 text-xs">Notas QuickBooks / cliente</p>
              <p className="text-white font-medium whitespace-pre-wrap">{cliente.notas}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-slate-400 text-xs">Factura</p>
          <p className="text-white font-bold">{pedido.quickbooks_invoice_number || pedido.quickbooks_invoice_id || '-'}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Saldo</p>
          <p className="text-yellow-400 font-bold">${Number(pedido.quickbooks_balance || 0).toFixed(2)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Total factura</p>
          <p className="text-green-400 font-bold">${Number(pedido.quickbooks_invoice_total || pedido.total || 0).toFixed(2)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Fecha</p>
          <p className="text-white font-bold">{pedido.quickbooks_invoice_date || '-'}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Vence</p>
          <p className="text-white font-bold">{pedido.quickbooks_due_date || '-'}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Ultima sync</p>
          <p className="text-white font-bold">
            {pedido.quickbooks_sync_at ? new Date(pedido.quickbooks_sync_at).toLocaleDateString('es-HN') : '-'}
          </p>
        </div>
      </div>

      {lineas.length > 0 && (
        <div className="mt-3 border-t border-slate-700 pt-3 space-y-2">
          <p className="text-slate-400 text-xs font-bold">Productos / lineas</p>
          {lineas.map((linea, index) => (
            <div key={`${linea.line_id || index}`} className="bg-slate-900 rounded-lg p-3">
              <div className="flex justify-between gap-3">
                <p className="text-white text-sm font-medium">{linea.item_name || linea.description || `Linea ${index + 1}`}</p>
                <p className="text-green-400 text-sm font-bold">${Number(linea.amount || 0).toFixed(2)}</p>
              </div>
              {linea.description && linea.description !== linea.item_name && (
                <p className="text-slate-400 text-xs mt-1">{linea.description}</p>
              )}
              <p className="text-slate-500 text-xs mt-1">Cant. {linea.qty || 1} x ${Number(linea.unit_price || linea.amount || 0).toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}

      {adjuntos.length > 0 && (
        <div className="mt-3 border-t border-slate-700 pt-3">
          <p className="text-slate-400 text-xs font-bold mb-2">Fotos / adjuntos QuickBooks</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {adjuntos.map((adjunto, index) => {
              const nombreArchivo = nombreAdjuntoQuickBooks(adjunto, index)
              const nota = notaAdjuntoQuickBooks(adjunto)
              const url = urlAdjuntoQuickBooks(adjunto)
              const abrirUrl = urlAbrirAdjuntoQuickBooks(adjunto)
              const esImagen = esImagenAdjuntoQuickBooks(adjunto, nombreArchivo)
              return (
                <div key={adjunto.id || index} className="bg-slate-900 rounded-lg p-3">
                  {esImagen && url ? (
                    <img src={url} alt={nombreArchivo} className="w-full h-36 object-cover rounded-lg border border-slate-700 mb-2" />
                  ) : (
                    <div className="h-20 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 text-xs mb-2">
                      Archivo QuickBooks
                    </div>
                  )}
                  <p className="text-white text-sm font-bold truncate">{nombreArchivo}</p>
                  {nota && <p className="text-slate-400 text-xs mt-1">{nota}</p>}
                  {abrirUrl && (
                    <a href={abrirUrl} target="_blank" rel="noreferrer" className="block mt-2 text-center bg-blue-500 hover:bg-blue-600 text-white rounded-lg py-2 text-xs font-bold">
                      Abrir adjunto
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

const geocodificarDireccionCliente = async (direccion) => {
  const texto = String(direccion || '').trim()
  if (!texto) return null

  const normalizada = textoNormalizado(texto)
  if (normalizada.includes('villa de san antonio') && normalizada.includes('comayagua')) {
    return { latitud: 14.31667, longitud: -87.61667 }
  }

  const esHonduras = /honduras|comayagua|roatan|san pedro|tegucigalpa|cortes|atlantida/.test(normalizada)
  const query = esHonduras ? texto : `${texto}, Honduras`
  const countrycodes = esHonduras ? '&countrycodes=hn' : ''
  const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1${countrycodes}`)
  const data = await res.json()
  const resultados = Array.isArray(data) ? data : []
  const primero = resultados
    .map((item) => {
      const display = textoNormalizado(item.display_name || '')
      const lat = Number(item.lat)
      const lon = Number(item.lon)
      let score = Number(item.importance || 0)
      if (esHonduras && item.address?.country_code === 'hn') score += 100
      if (normalizada.includes('comayagua') && display.includes('comayagua')) score += 40
      if (normalizada.includes('villa de san antonio') && display.includes('villa de san antonio')) score += 40
      if (lat >= 12.8 && lat <= 16.6 && lon >= -89.5 && lon <= -83.0) score += 20
      return { item, score }
    })
    .sort((a, b) => b.score - a.score)[0]?.item

  if (!primero?.lat || !primero?.lon) return null
  return { latitud: Number(primero.lat), longitud: Number(primero.lon) }
}

function ProgresoPedido({ estado }) {
  const pasos = ['Comprado', 'Recibido Miami', 'Empacado', 'En camino', 'En bodega', 'Entregado']
  const mapa = {
    comprado: 0,
    pendiente: 0,
    cotizado: 0,
    confirmado: 0,
    pagado: 0,
    'recibido miami': 1,
    empacado: 2,
    en_proceso: 2,
    'en camino': 3,
    'recibido en roatan': 4,
    'recibido en venezuela': 4,
    entregado: 5,
  }
  const actual = mapa[textoNormalizado(estado)] ?? 0

  return (
    <div className="bg-slate-800 rounded-xl p-3">
      <p className="text-slate-400 text-xs font-bold mb-3">Progreso del paquete</p>
      <div className="grid grid-cols-6 gap-2">
        {pasos.map((paso, index) => (
          <div key={paso} className="min-w-0">
            <div className={`h-2 rounded-full ${index <= actual ? 'bg-green-400' : 'bg-slate-700'}`} />
            <p className={`mt-2 text-[10px] leading-tight ${index <= actual ? 'text-green-400 font-bold' : 'text-slate-500'}`}>{paso}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const mensajeWhatsAppPedido = (pedido, tipo) => {
  const nombre = nombreCompletoCliente(pedido?.clientes) || 'cliente'
  const tracking = pedido?.tracking || 'tu paquete'
  const saldo = Number(saldoPendientePedido(pedido) || 0).toFixed(2)
  const destino = destinoVisiblePedido(pedido) || pedido?.destino || 'destino'
  const estado = pedido?.estado || 'En proceso'
  const contenido = pedido?.notas || pedido?.quickbooks_line_item_name || pedido?.categoria || 'Paquete registrado'
  const fecha = new Date().toLocaleDateString('es-HN')
  const linkEstado = pedido?.tracking ? urlPublicaTracking(pedido.tracking) : ''
  const lineaLink = linkEstado ? `\n\nVer estado y mapa: ${linkEstado}` : ''
  const destinoNormalizado = String(destino).toLowerCase()
  const puntoEntrega = destinoNormalizado.includes('roa')
    ? 'nuestra bodega de Roatan'
    : destinoNormalizado.includes('venezuela') || destinoNormalizado.includes('caracas')
      ? 'nuestra bodega de Venezuela'
      : destinoNormalizado.includes('san pedro')
        ? 'nuestra bodega de San Pedro Sula'
        : 'la bodega indicada'
  const mensajes = {
    recibido: `Hola ${nombre}, te escribimos de Prime Value & Logistics.\n\nTracking ShipCore: ${tracking}\nEstado: ${estado}\nDestino: ${destino}\nDetalle: ${contenido}\nFecha de actualizacion: ${fecha}${lineaLink}\n\nTu paquete fue recibido y ya esta en proceso. Te avisamos el siguiente movimiento.`,
    camino: `Hola ${nombre}, te escribimos de Prime Value & Logistics.\n\nTracking ShipCore: ${tracking}\nEstado: En camino\nDestino: ${destino}\nDetalle: ${contenido}\nFecha de salida/actualizacion: ${fecha}${lineaLink}\n\nTu paquete ya va en camino hacia ${destino}. Te avisamos cuando este listo para retirar o entregar.`,
    listo: `Hola ${nombre}, te escribimos de Prime Value & Logistics.\n\nTracking ShipCore: ${tracking}\nEstado: Listo para retirar\nDestino: ${destino}\nPunto de entrega: ${puntoEntrega}\nDetalle: ${contenido}\nFecha de llegada: ${fecha}${lineaLink}\n\nTu paquete ya llego y esta listo para retirar. Puedes pasar en horario de atencion. Por favor presenta este tracking al llegar: ${tracking}.`,
    entregado: `Hola ${nombre}, confirmamos la entrega de tu paquete.\n\nTracking ShipCore: ${tracking}\nDestino: ${destino}\nDetalle: ${contenido}\nFecha de confirmacion: ${fecha}${lineaLink}\n\nGracias por usar Prime Value & Logistics.`,
    saldo: `Hola ${nombre}, te escribimos de Prime Value & Logistics.\n\nTracking ShipCore: ${tracking}\nEstado: ${estado}\nDestino: ${destino}\nSaldo pendiente: $${saldo}\nDetalle: ${contenido}${lineaLink}\n\nPuedes escribirnos para coordinar el pago o retiro.`,
    direccion: `Hola ${nombre}, necesitamos confirmar la direccion de entrega.\n\nTracking ShipCore: ${tracking}\nEstado: ${estado}\nDestino: ${destino}\nDetalle: ${contenido}${lineaLink}\n\nPor favor enviamos tu direccion completa y una referencia para coordinar correctamente.`,
  }
  return mensajes[tipo] || `Hola ${nombre}, te escribimos de Prime Value & Logistics.\n\nTracking ShipCore: ${tracking}\nEstado: ${estado}\nDestino: ${destino}\nDetalle: ${contenido}${lineaLink}\n\nTe avisamos cualquier nuevo movimiento.`
}

const estadoClienteWhatsApp = (cliente, pedidosCliente = []) => {
  const nombre = nombreCompletoCliente(cliente) || 'cliente'
  const pedidosActivos = pedidosCliente
    .filter((pedido) => textoNormalizado(pedido.estado) !== 'entregado')
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
  const pedidosParaMensaje = pedidosActivos.length > 0 ? pedidosActivos : pedidosCliente
  const total = pedidosParaMensaje.length

  if (total === 0) {
    return `Hola ${nombre}, en este momento no tengo paquetes registrados a tu nombre en ShipCore.`
  }

  const resumen = pedidosParaMensaje.map((pedido, index) => {
    const tracking = pedido.tracking || `Paquete ${index + 1}`
    const estado = pedido.estado || 'En proceso'
    const destino = destinoVisiblePedido(pedido) ? ` - ${destinoVisiblePedido(pedido)}` : ''
    const detalle = pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || ''
    const saldo = saldoPendientePedido(pedido)
    const saldoLinea = saldo > 0 ? `\n   Saldo pendiente: $${saldo.toFixed(2)}` : ''
    return `${index + 1}. ${tracking}: ${estado}${destino}${detalle ? ` (${detalle})` : ''}${saldoLinea}\n   Ver estado: ${urlPublicaTracking(pedido.tracking)}`
  }).join('\n')

  const intro = total === 1
    ? `Hola ${nombre}, este es el estado de tu paquete:`
    : `Hola ${nombre}, tienes ${total} paquetes registrados. Este es el estado:`

  return `${intro}\n\n${resumen}\n\nTe avisamos cuando tengamos el siguiente movimiento.`
}

const pedidoYaSalio = (pedido) => {
  const estado = textoNormalizado(pedido?.estado)
  return estado === 'en camino' ||
    estado === 'recibido en roatan' ||
    estado === 'recibido en venezuela' ||
    estado === 'entregado' ||
    Boolean(pedido?.viaje_fecha || pedido?.viaje_nombre)
}

const pedidoPendienteDeEnviar = (pedido) =>
  textoNormalizado(pedido?.estado) !== 'entregado' && !pedidoYaSalio(pedido)

const entregaRoatanPedido = (pedido) => {
  const notas = String(pedido?.viaje_notas || '')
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
    const normalizada = textoNormalizado(key)
    if (normalizada.includes('recibe')) data.recibe = valor
    if (normalizada.includes('identidad')) data.identidad = valor
    if (normalizada.includes('telefono')) data.telefono = valor
  })
  return data
}

const opcionEntregaRoatanPedido = (pedido) => entregaRoatanPedido(pedido).via

const notaEntregaRoatan = ({ via = '', recibe = '', identidad = '', telefono = '' }) => {
  const partes = [
    via.trim(),
    recibe.trim() ? `Recibe: ${recibe.trim()}` : '',
    identidad.trim() ? `Identidad: ${identidad.trim()}` : '',
    telefono.trim() ? `Telefono: ${telefono.trim()}` : '',
  ].filter(Boolean)
  return partes.length ? `Entrega Roatan: ${partes.join(' | ')}` : ''
}

function BotonesWhatsAppPedido({ pedido }) {
  if (!pedido?.clientes?.telefono) return null
  const telefono = pedido.clientes.telefono.replace(/\D/g, '')
  const opciones = [
    ['recibido', 'Recibido'],
    ['camino', 'En camino'],
    ['listo', 'Listo retirar'],
    ['entregado', 'Entregado'],
    ['saldo', 'Saldo'],
    ['direccion', 'Direccion'],
  ]
  return (
    <div className="bg-slate-800 rounded-xl p-3">
      <p className="text-slate-400 text-xs font-bold mb-2">WhatsApp rapido</p>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {opciones.map(([tipo, label]) => (
          <a
            key={tipo}
            href={`https://wa.me/${telefono}?text=${encodeURIComponent(mensajeWhatsAppPedido(pedido, tipo))}`}
            target="_blank"
            rel="noreferrer"
            className="bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg py-2 text-xs font-bold text-center"
          >
            {label}
          </a>
        ))}
      </div>
    </div>
  )
}

function ControlOperativoPedido({ pedido }) {
  const tieneViaje = pedido?.viaje_fecha || pedido?.viaje_nombre
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <p className="text-white font-bold text-sm">Control operativo ShipCore</p>
          <p className="text-slate-400 text-xs">Bodega, viaje, rastreo y entrega</p>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-bold ${badgeOperacion(pedido.estado)}`}>
          {pedido.estado || '-'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">Tracking ShipCore</p>
          <p className="text-white font-mono font-bold">{pedido.tracking || '-'}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">Destino</p>
          <p className="text-white font-bold">{destinoVisiblePedido(pedido) || '-'}</p>
          {lineaOperacionPedido(pedido, 'Direccion destino') && <p className="text-slate-500 text-xs mt-1">Zona: {pedido.destino || '-'}</p>}
        </div>
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">Viaje / metodo</p>
          <p className="text-white font-bold">{tieneViaje ? (pedido.tipo_envio || '-') : 'Pendiente de viaje'}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">Peso</p>
          <p className="text-white font-bold">{pedido.peso ? `${pedido.peso} lbs` : 'Sin pesar'}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">QR discreto</p>
          <p className="text-white font-mono font-bold">{pedido.tracking || '-'}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-3">
          <p className="text-slate-500 text-xs">Fecha estimada</p>
          <p className="text-white font-bold">{tieneViaje ? (pedido.fecha_estimada_entrega || '-') : 'Pendiente'}</p>
        </div>
      </div>

      {tieneViaje && (
        <div className="mt-3 bg-slate-900 rounded-lg p-3">
          <p className="text-slate-400 text-xs font-bold mb-2">Viaje asignado</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-slate-500 text-xs">Lista</p>
              <p className="text-white font-bold">{pedido.viaje_nombre || '-'}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Fecha salida</p>
              <p className="text-white font-bold">{pedido.viaje_fecha || '-'}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Notas</p>
              <p className="text-white font-bold">{pedido.viaje_notas || '-'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const obtenerComprobanteEntrega = async (pedido) => {
  if (!pedido?.id) return null

  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token

  if (!token) return extraerComprobanteEntrega([], pedido)

  const res = await fetch(`${supabaseUrl}/functions/v1/obtener-comprobante`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pedido_id: pedido.id }),
  })

  const respuesta = await res.json().catch(() => ({}))

  if (!res.ok || respuesta?.error) {
    return extraerComprobanteEntrega([], pedido)
  }

  return respuesta.comprobante || null
}

// eslint-disable-next-line no-unused-vars
function ConfiguracionModuloAnterior() {
  const [config, setConfig] = useState({})
  const [categorias, setCategorias] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [nuevaCat, setNuevaCat] = useState({ nombre: '', comision_pct: 15, comision_min: 45 })
  const [mostrarFormCat, setMostrarFormCat] = useState(false)
  const [precioAereo, setPrecioAereo] = useState('')
  const [precioBarco, setPrecioBarco] = useState('')
  const [asistenteForm, setAsistenteForm] = useState({ nombre: '', telefono: '', email: '', password: '' })
  const [asistenteError, setAsistenteError] = useState('')
  const [asistenteOk, setAsistenteOk] = useState('')

  const cargar = async () => {
    const { data: cfg } = await supabase.from('configuracion').select('*')
    const { data: cats } = await supabase.from('categorias').select('*').eq('activo', true).order('nombre')
    if (cfg) {
      const obj = {}
      cfg.forEach(c => obj[c.id] = c.valor)
      setConfig(obj)
      setPrecioAereo(obj['precio_libra_aereo'] || '')
      setPrecioBarco(obj['precio_libra_barco'] || '')
    }
    if (cats) setCategorias(cats)
    setLoading(false)
  }

  useEffect(() => { cargar() }, [])

  const guardarConfig = async (id, valor) => {
    await supabase.from('configuracion').upsert({ id, valor: parseFloat(valor), descripcion: id })
    setConfig({ ...config, [id]: parseFloat(valor) })
    alert('✅ Guardado')
  }

  const agregarCategoria = async () => {
    if (!nuevaCat.nombre.trim()) { alert('Escribe el nombre de la categoría'); return }
    setGuardando(true)
    const { error } = await supabase.from('categorias').insert({
      nombre: nuevaCat.nombre.trim(),
      comision_pct: nuevaCat.comision_pct || 0,
      comision_min: nuevaCat.comision_min || 0,
      activo: true,
    })
    setGuardando(false)
    if (error) { alert('Error: ' + error.message); return }
    setNuevaCat({ nombre: '', comision_pct: 15, comision_min: 45 })
    setMostrarFormCat(false)
    cargar()
  }

  const eliminarCategoria = async (id) => {
    if (!window.confirm('¿Eliminar esta categoría?')) return
    await supabase.from('categorias').update({ activo: false }).eq('id', id)
    cargar()
  }

  const crearAsistente = async () => {
    if (!asistenteForm.nombre.trim() || !asistenteForm.email.trim() || !asistenteForm.password.trim()) {
      setAsistenteError('Nombre, email y contrasena son obligatorios')
      setAsistenteOk('')
      return
    }

    setGuardando(true)
    setAsistenteError('')
    setAsistenteOk('')

    try {
      await llamarFuncionShipCore('crear-asistente', {
        nombre: asistenteForm.nombre.trim(),
        telefono: asistenteForm.telefono.trim(),
        email: asistenteForm.email.trim(),
        password: asistenteForm.password.trim(),
      })
      setAsistenteOk('Login de asistente creado. Ya puede entrar con ese correo y contrasena.')
      setAsistenteForm({ nombre: '', telefono: '', email: '', password: '' })
    } catch (error) {
      setAsistenteError(error.message || 'No se pudo crear la asistente')
    }

    setGuardando(false)
  }

  if (loading) return <div className="text-center py-16 text-slate-400">⏳ Cargando...</div>

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-white font-bold text-lg">⚙️ Configuración</h3>
        <p className="text-slate-500 text-sm">Precios y categorías del sistema</p>
      </div>

      {/* PRECIOS */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-6">
        <h4 className="text-white font-bold mb-4">💰 Precios por Libra</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-slate-400 text-sm">✈️ Precio libra Aéreo ($)</label>
            <div className="flex gap-2 mt-1 items-center">
              <input type="number" step="0.50" value={precioAereo}
                onChange={(e) => setPrecioAereo(e.target.value)}
                placeholder="Ej: 8.50"
                className="flex-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
              <span className="text-slate-400 text-sm">por lb</span>
              <button onClick={() => guardarConfig('precio_libra_aereo', precioAereo)}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-3 rounded-lg text-sm font-bold">
                Guardar
              </button>
            </div>
            {config['precio_libra_aereo'] > 0 && (
              <p className="text-green-400 text-xs mt-1">✅ Precio actual: ${config['precio_libra_aereo']} por lb</p>
            )}
          </div>
          <div>
            <label className="text-slate-400 text-sm">🚢 Precio libra Barco ($)</label>
            <div className="flex gap-2 mt-1 items-center">
              <input type="number" step="0.50" value={precioBarco}
                onChange={(e) => setPrecioBarco(e.target.value)}
                placeholder="Ej: 5.00"
                className="flex-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
              <span className="text-slate-400 text-sm">por lb</span>
              <button onClick={() => guardarConfig('precio_libra_barco', precioBarco)}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-3 rounded-lg text-sm font-bold">
                Guardar
              </button>
            </div>
            {config['precio_libra_barco'] > 0 && (
              <p className="text-green-400 text-xs mt-1">✅ Precio actual: ${config['precio_libra_barco']} por lb</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-6">
        <h4 className="text-white font-bold mb-1">Login de asistente</h4>
        <p className="text-slate-500 text-sm mb-4">Crea el acceso para la persona que maneja facturas, WhatsApp, mapa y operacion.</p>
        {asistenteError && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm mb-4">{asistenteError}</div>}
        {asistenteOk && <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-sm mb-4">{asistenteOk}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Nombre de la asistente"
            value={asistenteForm.nombre}
            onChange={(e) => setAsistenteForm({ ...asistenteForm, nombre: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
          />
          <input
            type="tel"
            placeholder="Telefono"
            value={asistenteForm.telefono}
            onChange={(e) => setAsistenteForm({ ...asistenteForm, telefono: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
          />
          <input
            type="email"
            placeholder="correo@ejemplo.com"
            value={asistenteForm.email}
            onChange={(e) => setAsistenteForm({ ...asistenteForm, email: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
          />
          <input
            type="password"
            placeholder="Contrasena temporal"
            value={asistenteForm.password}
            onChange={(e) => setAsistenteForm({ ...asistenteForm, password: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
          />
        </div>
        <button
          onClick={crearAsistente}
          disabled={guardando}
          className="mt-4 bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-xl text-sm font-bold disabled:opacity-50"
        >
          {guardando ? 'Creando...' : 'Crear login de asistente'}
        </button>
      </div>

      {/* CATEGORIAS */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-white font-bold">📦 Categorías ({categorias.length})</h4>
          <button onClick={() => setMostrarFormCat(!mostrarFormCat)}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">
            + Nueva
          </button>
        </div>

        {mostrarFormCat && (
          <div className="mb-4 bg-slate-800 rounded-xl p-4 border border-green-500/30">
            <p className="text-white font-bold mb-3">Nueva Categoría</p>
            <div className="space-y-3">
              <input type="text" placeholder="Nombre (ej: Ropa, Electrónicos)" value={nuevaCat.nombre}
                onChange={(e) => setNuevaCat({...nuevaCat, nombre: e.target.value})}
                className="w-full p-3 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-green-400 focus:outline-none" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-xs">Comisión %</label>
                  <input type="number" value={nuevaCat.comision_pct}
                    onChange={(e) => setNuevaCat({...nuevaCat, comision_pct: parseFloat(e.target.value)})}
                    className="w-full mt-1 p-3 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-green-400 focus:outline-none" />
                </div>
                <div>
                  <label className="text-slate-400 text-xs">Mínimo $</label>
                  <input type="number" value={nuevaCat.comision_min}
                    onChange={(e) => setNuevaCat({...nuevaCat, comision_min: parseFloat(e.target.value)})}
                    className="w-full mt-1 p-3 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-green-400 focus:outline-none" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setMostrarFormCat(false)} className="flex-1 bg-slate-700 text-slate-400 py-2 rounded-lg text-sm">Cancelar</button>
                <button onClick={agregarCategoria} disabled={guardando} className="flex-1 bg-green-500 text-white py-2 rounded-lg text-sm font-bold disabled:opacity-50">
                  {guardando ? '⏳ Guardando...' : '✅ Agregar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {categorias.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-6">No hay categorías aún. Agrega la primera.</p>
        ) : (
          <div className="space-y-2">
            {categorias.map(cat => (
              <div key={cat.id} className="bg-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{cat.nombre}</p>
                  <p className="text-slate-400 text-sm">Comisión: {cat.comision_pct}% — Mínimo: ${cat.comision_min}</p>
                </div>
                <button onClick={() => eliminarCategoria(cat.id)}
                  className="text-red-400 hover:text-red-300 text-sm px-3 py-1 rounded-lg hover:bg-red-500/10 transition-all">
                  🗑️ Eliminar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ConfiguracionModulo() {
  const formVacio = { id: '', nombre: '', telefono: '', email: '', password: '', rol: 'asistente', ubicacion: 'Miami', activo: true }
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [form, setForm] = useState(formVacio)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await llamarFuncionShipCore('administrar-usuarios', { action: 'listar' })
      setUsuarios(data.usuarios || [])
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los usuarios')
    }
    setLoading(false)
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const limpiarForm = () => {
    setForm(formVacio)
    setMensaje('')
    setError('')
  }

  const editarUsuario = (usuario) => {
    setForm({
      id: usuario.id || '',
      nombre: usuario.nombre || '',
      telefono: usuario.telefono || '',
      email: usuario.email || '',
      password: '',
      rol: usuario.rol || 'asistente',
      ubicacion: usuario.ubicacion || 'Miami',
      activo: usuario.activo !== false,
    })
    setMensaje('')
    setError('')
  }

  const guardarUsuario = async () => {
    if (!form.nombre.trim() || !form.email.trim()) {
      setError('Nombre y correo son obligatorios')
      setMensaje('')
      return
    }
    if (!form.id && !form.password.trim()) {
      setError('Para crear un login nuevo escribe una contrasena temporal')
      setMensaje('')
      return
    }

    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await llamarFuncionShipCore('administrar-usuarios', {
        action: 'guardar',
        id: form.id || undefined,
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        password: form.password.trim(),
        rol: form.rol,
        ubicacion: form.rol === 'bodega' ? form.ubicacion : '',
        activo: form.activo,
      })
      setMensaje(form.id ? 'Login actualizado. Si escribiste contrasena nueva, ya puede entrar con esa.' : 'Login creado correctamente.')
      setForm(formVacio)
      await cargar()
    } catch (e) {
      setError(e.message || 'No se pudo guardar el login')
    }
    setGuardando(false)
  }

  const cambiarEstadoUsuario = async (usuario) => {
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await llamarFuncionShipCore('administrar-usuarios', {
        action: 'guardar',
        id: usuario.id,
        nombre: usuario.nombre || usuario.email,
        telefono: usuario.telefono || '',
        email: usuario.email,
        rol: usuario.rol || 'asistente',
        ubicacion: usuario.ubicacion || '',
        activo: usuario.activo === false,
      })
      setMensaje(usuario.activo === false ? 'Login activado.' : 'Login desactivado.')
      await cargar()
    } catch (e) {
      setError(e.message || 'No se pudo cambiar el estado')
    }
    setGuardando(false)
  }

  const eliminarUsuario = async (usuario) => {
    const nombre = usuario.nombre || usuario.email || 'este login'
    if (!window.confirm(`Eliminar ${nombre}? Esta accion borra el acceso del sistema.`)) return
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      await llamarFuncionShipCore('administrar-usuarios', {
        action: 'eliminar',
        id: usuario.id,
      })
      setMensaje('Login eliminado.')
      if (form.id === usuario.id) setForm(formVacio)
      await cargar()
    } catch (e) {
      setError(e.message || 'No se pudo eliminar el login')
    }
    setGuardando(false)
  }

  const roles = [
    { id: 'asistente', label: 'Asistente' },
    { id: 'bodega', label: 'Bodega' },
    { id: 'repartidor', label: 'Repartidor' },
    { id: 'admin', label: 'Admin' },
  ]
  const ubicaciones = ['Miami', 'Roatan', 'Honduras', 'Venezuela', 'San Pedro']

  if (loading) return <div className="text-center py-16 text-slate-400">Cargando accesos...</div>

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-white font-bold text-lg">Configuracion</h3>
        <p className="text-slate-500 text-sm">Usuarios, roles y accesos del sistema</p>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 mb-6">
        <p className="text-blue-300 text-sm font-bold">QuickBooks controla precios y categorias.</p>
        <p className="text-slate-400 text-xs mt-1">Por seguridad, las contrasenas existentes no se muestran. Desde aqui puedes asignar una contrasena nueva cuando haga falta.</p>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h4 className="text-white font-bold">{form.id ? 'Editar login' : 'Crear login'}</h4>
            <p className="text-slate-500 text-sm mt-1">Asistente, bodega, repartidor o admin.</p>
          </div>
          {form.id && (
            <button onClick={limpiarForm} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold">
              Nuevo
            </button>
          )}
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm mb-4">{error}</div>}
        {mensaje && <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-sm mb-4">{mensaje}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input type="text" placeholder="Nombre completo" value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          <input type="tel" placeholder="Telefono" value={form.telefono}
            onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          <input type="email" placeholder="correo@empresa.com" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          <input type="password" placeholder={form.id ? 'Nueva contrasena (opcional)' : 'Contrasena temporal'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
          <select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}
            className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
            {roles.map((rol) => <option key={rol.id} value={rol.id}>{rol.label}</option>)}
          </select>
          {form.rol === 'bodega' ? (
            <select value={form.ubicacion} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
              className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
              {ubicaciones.map((ubicacion) => <option key={ubicacion} value={ubicacion}>{ubicacion}</option>)}
            </select>
          ) : (
            <label className="flex items-center gap-2 p-3 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">
              <input type="checkbox" checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                className="w-4 h-4 accent-green-500" />
              Login activo
            </label>
          )}
        </div>

        {form.rol === 'bodega' && (
          <label className="flex items-center gap-2 mt-3 p-3 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">
            <input type="checkbox" checked={form.activo}
              onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              className="w-4 h-4 accent-green-500" />
            Login activo
          </label>
        )}

        <button onClick={guardarUsuario} disabled={guardando}
          className="mt-4 bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-xl text-sm font-bold disabled:opacity-50">
          {guardando ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear login'}
        </button>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h4 className="text-white font-bold">Logins del sistema</h4>
            <p className="text-slate-500 text-xs mt-1">{usuarios.length} usuario(s) configurados</p>
          </div>
          <button onClick={cargar} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold">
            Actualizar
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-xs uppercase">
                <th className="text-left p-4">Nombre</th>
                <th className="text-left p-4">Correo</th>
                <th className="text-left p-4">Rol</th>
                <th className="text-left p-4">Ubicacion</th>
                <th className="text-left p-4">Estado</th>
                <th className="text-left p-4">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-400">No hay usuarios para mostrar</td></tr>
              ) : usuarios.map((usuario) => (
                <tr key={usuario.id || usuario.email} className="border-b border-slate-800">
                  <td className="p-4 text-white font-bold">{usuario.nombre || '-'}</td>
                  <td className="p-4 text-slate-300">{usuario.email}</td>
                  <td className="p-4 text-slate-300 capitalize">{usuario.rol || '-'}</td>
                  <td className="p-4 text-slate-400">{usuario.ubicacion || '-'}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${usuario.activo === false ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                      {usuario.activo === false ? 'Inactivo' : 'Activo'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button onClick={() => editarUsuario(usuario)} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold">
                        Editar
                      </button>
                      <button onClick={() => cambiarEstadoUsuario(usuario)} disabled={guardando}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold ${usuario.activo === false ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                        {usuario.activo === false ? 'Activar' : 'Desactivar'}
                      </button>
                      <button onClick={() => eliminarUsuario(usuario)} disabled={guardando}
                        className="bg-red-900/40 hover:bg-red-500/20 text-red-300 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function EtiquetasModulo({ pedidos: pedidosSistema = [] }) {
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [imprimiendo, setImprimiendo] = useState(false)

  const pedidos = [...pedidosSistema].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
  const contenidoPedido = (pedido) => pedido?.notas || pedido?.quickbooks_line_item_name || pedido?.categoria || '-'
  const facturaPedido = (pedido) => pedido?.quickbooks_invoice_number || pedido?.quickbooks_invoice_id || '-'

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const filtro = textoNormalizado(busqueda)
    if (!filtro) return true
    return [
      pedido.tracking,
      nombreCompletoCliente(pedido.clientes),
      pedido.categoria,
      pedido.quickbooks_line_item_name,
      pedido.notas,
      pedido.estado,
      pedido.quickbooks_invoice_number,
      destinoVisiblePedido(pedido),
      pedido.destino,
    ].map((valor) => textoNormalizado(valor)).join(' ').includes(filtro)
  })

  const qrImpresos = pedidos.filter((pedido) => pedido.qr_generado_at).length
  const qrPendientes = pedidos.filter((pedido) => !pedido.qr_generado_at).length

  const imprimir = async () => {
    if (!pedidoSeleccionado?.id) return
    setImprimiendo(true)
    // Abrir ventana ANTES de cualquier await para mantener el contexto del click en iOS Safari
    const svgEl = document.getElementById('qr-svg-print')?.querySelector('svg')
    const svgHTML = svgEl ? svgEl.outerHTML : ''
    const w = window.open('', '_blank')
    if (!w) {
      alert('El navegador bloqueo la ventana de impresion. Permite popups para ShipCore e intenta de nuevo.')
      setImprimiendo(false)
      return
    }
    const ahora = new Date().toISOString()
    const { error } = await supabase
      .from('pedidos')
      .update({ qr_generado_at: pedidoSeleccionado.qr_generado_at || ahora })
      .eq('id', pedidoSeleccionado.id)

    if (!error) {
      await supabase.from('historial_estados').insert({
        pedido_id: pedidoSeleccionado.id,
        estado_anterior: pedidoSeleccionado.estado,
        estado_nuevo: pedidoSeleccionado.estado,
        notas: 'Etiqueta QR discreta impresa',
      })
    }
    w.document.write(`
      <html><head><title>QR ${escapeHtml(pedidoSeleccionado.tracking)}</title>
      <style>
        @page { size: 50mm 30mm; margin: 0; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #f1f5f9; font-family: Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
        .btn-volver { display: block; margin: 16px auto 12px; padding: 10px 24px; background: #22c55e; color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 800; cursor: pointer; }
        .label { width: 48mm; height: 28mm; border: 1px solid #111827; border-radius: 2mm; display: flex; align-items: center; justify-content: center; gap: 2mm; padding: 2mm; background: white; }
        svg { width: 22mm; height: 22mm; flex: 0 0 auto; }
        .code { font-family: monospace; font-size: 10px; font-weight: 900; color: #111827; line-height: 1.1; word-break: break-word; }
        .brand { font-size: 7px; font-weight: 800; color: #334155; margin-top: 2mm; }
        @media print { .btn-volver { display: none; } body { margin:0; background: white; min-height: 0; display: block; } }
      </style>
      </head><body>
      <button class="btn-volver" onclick="window.close()">← Volver a ShipCore</button>
      <div class="label">
      <div>${svgHTML}</div>
      <div><div class="code">${escapeHtml(pedidoSeleccionado.tracking)}</div><div class="brand">PRIME VALUE</div></div>
      </div>
      <script>window.onload=()=>{ window.print(); }</script>
      </body></html>
    `)
    w.document.close()
    setPedidoSeleccionado({ ...pedidoSeleccionado, qr_generado_at: pedidoSeleccionado.qr_generado_at || ahora })
    setImprimiendo(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-white font-bold text-lg">Generador de Etiquetas QR</h3>
          <p className="text-slate-500 text-sm">Genera stickers discretos para cada paquete sincronizado</p>
        </div>
      </div>
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 flex items-center gap-3">
        <span className="text-2xl">🔒</span>
        <p className="text-yellow-400/70 text-sm">La etiqueta impresa solo muestra el codigo ShipCore. Al escanear abre el rastreo publico del paquete, sin datos internos del sistema.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-slate-800 rounded-xl p-4"><p className="text-slate-400 text-xs">Paquetes</p><p className="text-white text-2xl font-black">{pedidos.length}</p></div>
        <div className="bg-slate-800 rounded-xl p-4"><p className="text-slate-400 text-xs">QR impresos</p><p className="text-green-400 text-2xl font-black">{qrImpresos}</p></div>
        <div className="bg-slate-800 rounded-xl p-4"><p className="text-slate-400 text-xs">QR pendientes</p><p className="text-yellow-400 text-2xl font-black">{qrPendientes}</p></div>
        <div className="bg-slate-800 rounded-xl p-4"><p className="text-slate-400 text-xs">Resultados</p><p className="text-blue-400 text-2xl font-black">{pedidosFiltrados.length}</p></div>
      </div>

      <div className="relative mb-4">
        <span className="absolute left-4 top-3.5 text-slate-500">🔍</span>
        <input type="text" placeholder="Buscar por cliente, factura, codigo, contenido o destino..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-900 text-white rounded-xl border border-slate-700 focus:border-green-400 focus:outline-none" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-2xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-white font-bold">Seleccionar Pedido</h3>
            <p className="text-slate-500 text-xs mt-1">{pedidosFiltrados.length} pedidos encontrados</p>
          </div>
          <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
            {pedidosFiltrados.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">No hay pedidos con esa busqueda</p>
            ) : pedidosFiltrados.map((pedido) => (
              <button key={pedido.id} onClick={() => setPedidoSeleccionado(pedido)}
                className={`w-full text-left p-4 rounded-xl transition-all flex items-center justify-between gap-3 ${
                  pedidoSeleccionado?.id === pedido.id ? 'bg-green-500/20 border border-green-500/50' : 'bg-slate-800 hover:bg-slate-700 border border-transparent'
                }`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-white font-mono font-bold">{pedido.tracking}</p>
                    <span className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-200">{pedido.estado || 'Sin estado'}</span>
                    {pedido.qr_generado_at && <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300">QR impreso</span>}
                  </div>
                  <p className="text-green-400 text-sm font-medium">{nombreCompletoCliente(pedido.clientes) || '-'}</p>
                  <p className="text-slate-500 text-xs">{destinoVisiblePedido(pedido)} · Factura QB {facturaPedido(pedido)}</p>
                  <p className="text-slate-400 text-xs mt-1 truncate">📦 {contenidoPedido(pedido)}</p>
                </div>
                {pedidoSeleccionado?.id === pedido.id && <span className="text-green-400 text-xl">✓</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-slate-900 rounded-2xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-white font-bold">Vista Previa</h3>
          </div>
          <div className="p-6 flex flex-col items-center justify-center min-h-64">
            {!pedidoSeleccionado ? (
              <div className="text-center"><p className="text-4xl mb-3">👆</p><p className="text-slate-400">Selecciona un pedido</p></div>
            ) : (
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="bg-white p-3 rounded-xl flex flex-col items-center shadow-2xl" id="qr-svg-print">
                  <QRCodeSVG value={urlPublicaTracking(pedidoSeleccionado.tracking)} size={120} level="H" />
                  <p className="font-mono font-black text-gray-900 mt-1 text-sm">{pedidoSeleccionado.tracking}</p>
                </div>
                <div className="bg-slate-800 rounded-xl p-4 w-full text-sm space-y-2">
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Cliente</span><span className="text-white font-medium text-right">{nombreCompletoCliente(pedidoSeleccionado.clientes) || '-'}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Factura</span><span className="text-white font-medium">QB {facturaPedido(pedidoSeleccionado)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Destino</span><span className="text-white font-medium text-right">{destinoVisiblePedido(pedidoSeleccionado)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Estado</span><span className="text-white font-medium text-right">{pedidoSeleccionado.estado || '-'}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Contenido</span><span className="text-white font-medium text-right max-w-56">{contenidoPedido(pedidoSeleccionado)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Peso</span><span className="text-white font-medium">{pedidoSeleccionado.peso ? `${pedidoSeleccionado.peso} lbs` : 'Sin pesar'}</span></div>
                  {pedidoSeleccionado.qr_generado_at && <div className="text-blue-300 text-xs pt-2">QR impreso: {new Date(pedidoSeleccionado.qr_generado_at).toLocaleString('es-HN')}</div>}
                </div>
                <button onClick={imprimir} disabled={imprimiendo} className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl">
                  {imprimiendo ? 'Preparando etiqueta...' : 'Imprimir etiqueta discreta'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// eslint-disable-next-line no-unused-vars
function EtiquetasModuloAnterior({ pedidos: pedidosSistema = [] }) {
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [imprimiendo, setImprimiendo] = useState(false)

  const pedidos = [...pedidosSistema].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const filtro = textoNormalizado(busqueda)
    if (!filtro) return true
    return [
      pedido.tracking,
      nombreCompletoCliente(pedido.clientes),
      pedido.categoria,
      pedido.quickbooks_line_item_name,
      pedido.notas,
      pedido.estado,
      pedido.quickbooks_invoice_number,
      destinoVisiblePedido(pedido),
      pedido.destino,
    ].map((valor) => textoNormalizado(valor)).join(' ').includes(filtro)
  })
  const qrImpresos = pedidos.filter((pedido) => pedido.qr_generado_at).length
  const qrPendientes = pedidos.filter((pedido) => !pedido.qr_generado_at).length
  const contenidoPedido = (pedido) => pedido?.notas || pedido?.quickbooks_line_item_name || pedido?.categoria || '-'
  const facturaPedido = (pedido) => pedido?.quickbooks_invoice_number || pedido?.quickbooks_invoice_id || '-'
  void imprimiendo
  void qrImpresos
  void qrPendientes
  void contenidoPedido
  void facturaPedido

  const imprimir = async () => {
    if (!pedidoSeleccionado?.id) return
    setImprimiendo(true)
    const svgEl = document.getElementById('qr-svg-print')?.querySelector('svg')
    const svgHTML = svgEl ? svgEl.outerHTML : ''
    const w = window.open('', '_blank')
    if (!w) {
      alert('El navegador bloqueo la ventana de impresion. Permite popups para ShipCore e intenta de nuevo.')
      setImprimiendo(false)
      return
    }
    const ahora = new Date().toISOString()
    await supabase
      .from('pedidos')
      .update({ qr_generado_at: pedidoSeleccionado.qr_generado_at || ahora })
      .eq('id', pedidoSeleccionado.id)
    await supabase.from('historial_estados').insert({
      pedido_id: pedidoSeleccionado.id,
      estado_anterior: pedidoSeleccionado.estado,
      estado_nuevo: pedidoSeleccionado.estado,
      notas: 'Etiqueta QR discreta impresa',
    })
    w.document.write(`
      <html><head><title>QR</title>
      <style>
        @page { size: 50mm 30mm; margin: 0; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #f1f5f9; font-family: Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
        .btn-volver { display: block; margin: 16px auto 12px; padding: 10px 24px; background: #22c55e; color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: 800; cursor: pointer; }
        .label { width: 48mm; height: 28mm; border: 1px solid #111827; border-radius: 2mm; display: flex; align-items: center; justify-content: center; gap: 2mm; padding: 2mm; background: white; }
        svg { width: 22mm; height: 22mm; flex: 0 0 auto; }
        .code { font-family: monospace; font-size: 10px; font-weight: 900; color: #111827; line-height: 1.1; word-break: break-word; }
        .brand { font-size: 7px; font-weight: 800; color: #334155; margin-top: 2mm; }
        @media print { .btn-volver { display: none; } body { margin:0; background: white; min-height: 0; display: block; } }
      </style>
      </head><body>
      <button class="btn-volver" onclick="window.close()">← Volver a ShipCore</button>
      <div class="label">
      <div>${svgHTML}</div>
      <div><div class="code">${escapeHtml(pedidoSeleccionado.tracking)}</div><div class="brand">PRIME VALUE</div></div>
      </div>
      <script>window.onload=()=>{ window.print(); }</script>
      </body></html>
    `)
    w.document.close()
    setPedidoSeleccionado({ ...pedidoSeleccionado, qr_generado_at: pedidoSeleccionado.qr_generado_at || ahora })
    setImprimiendo(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-white font-bold text-lg">Generador de Etiquetas QR</h3>
          <p className="text-slate-500 text-sm">Genera stickers discretos para cada paquete</p>
        </div>
      </div>
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 flex items-center gap-3">
        <span className="text-2xl">🔒</span>
        <p className="text-yellow-400/70 text-sm">Los QR solo muestran el código interno. Si alguien externo los escanea no ven info del cliente.</p>
      </div>

      {/* BUSCADOR */}
      <div className="relative mb-4">
        <span className="absolute left-4 top-3.5 text-slate-500">🔍</span>
        <input type="text" placeholder="Buscar por cliente, tracking o destino..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-900 text-white rounded-xl border border-slate-700 focus:border-green-400 focus:outline-none" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-2xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-white font-bold">Seleccionar Pedido</h3>
            <p className="text-slate-500 text-xs mt-1">{pedidosFiltrados.length} pedidos</p>
          </div>
          <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
            {pedidosFiltrados.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-8">No hay pedidos</p>
            ) : pedidosFiltrados.map((pedido) => (
              <button key={pedido.id} onClick={() => setPedidoSeleccionado(pedido)}
                className={`w-full text-left p-4 rounded-xl transition-all flex items-center justify-between ${
                  pedidoSeleccionado?.id === pedido.id ? 'bg-green-500/20 border border-green-500/50' : 'bg-slate-800 hover:bg-slate-700 border border-transparent'
                }`}>
                <div>
                  <p className="text-white font-mono font-bold">{pedido.tracking}</p>
                  <p className="text-green-400 text-sm font-medium">{pedido.clientes?.nombre || '—'}</p>
                  <p className="text-slate-500 text-xs">{pedido.destino} · {pedido.tipo_envio}</p>
                  {pedido.notas && <p className="text-slate-400 text-xs mt-1">📦 {pedido.notas}</p>}
                </div>
                {pedidoSeleccionado?.id === pedido.id && <span className="text-green-400 text-xl">✅</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-slate-900 rounded-2xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-white font-bold">Vista Previa</h3>
          </div>
          <div className="p-6 flex flex-col items-center justify-center min-h-64">
            {!pedidoSeleccionado ? (
              <div className="text-center"><p className="text-4xl mb-3">👆</p><p className="text-slate-400">Selecciona un pedido</p></div>
            ) : (
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="bg-white p-3 rounded-xl flex flex-col items-center shadow-2xl" id="qr-svg-print">
                  <QRCodeSVG value={urlPublicaTracking(pedidoSeleccionado.tracking)} size={120} level="H" />
                  <p className="font-mono font-black text-gray-900 mt-1 text-sm">{pedidoSeleccionado.tracking}</p>
                </div>
                <div className="bg-slate-800 rounded-xl p-4 w-full text-sm space-y-2">
                  <div className="flex justify-between"><span className="text-slate-500">👤 Cliente</span><span className="text-white font-medium">{pedidoSeleccionado.clientes?.nombre || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">📍 Destino</span><span className="text-white font-medium">{pedidoSeleccionado.destino}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">✈️ Envío</span><span className="text-white font-medium">{pedidoSeleccionado.tipo_envio}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">📊 Estado</span><span className="text-white font-medium">{pedidoSeleccionado.estado}</span></div>
                  {pedidoSeleccionado.notas && <div className="flex justify-between"><span className="text-slate-500">📦 Contenido</span><span className="text-white font-medium text-right max-w-48">{pedidoSeleccionado.notas}</span></div>}
                  {pedidoSeleccionado.peso && <div className="flex justify-between"><span className="text-slate-500">⚖️ Peso</span><span className="text-white font-medium">{pedidoSeleccionado.peso} lbs</span></div>}
                </div>
                <button onClick={imprimir} className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl">
                  🖨️ Imprimir Solo QR
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// eslint-disable-next-line no-unused-vars
function ReportesModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('pedidos').select('*, clientes(nombre, apellido)')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setPedidos(data); setLoading(false) })
  }, [])

  const totalIngresos = pedidos.reduce((s, p) => s + (p.total || 0), 0)
  const totalComisiones = pedidos.reduce((s, p) => s + (p.comision || 0), 0)
  const totalEnvios = pedidos.reduce((s, p) => s + (p.costo_envio || 0), 0)
  const hn = pedidos.filter(p => p.destino?.includes('🇭🇳'))
  const ve = pedidos.filter(p => p.destino?.includes('🇻🇪'))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h3 className="text-white font-bold text-lg">Reportes</h3><p className="text-slate-500 text-sm">Resumen real de tu negocio</p></div>
        <button onClick={() => window.print()} className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all">🖨️ Imprimir</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Pedidos', value: pedidos.length, color: 'text-blue-400' },
          { label: 'Ingresos Totales', value: '$' + totalIngresos.toFixed(2), color: 'text-green-400' },
          { label: 'Comisiones', value: '$' + totalComisiones.toFixed(2), color: 'text-emerald-400' },
          { label: 'Envíos Cobrados', value: '$' + totalEnvios.toFixed(2), color: 'text-yellow-400' },
        ].map((m) => (
          <div key={m.label} className="bg-slate-900 rounded-xl border border-slate-800 p-4">
            <p className="text-slate-400 text-xs mb-1">{m.label}</p>
            <p className={`text-2xl font-bold ${m.color}`}>{loading ? '...' : m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
          <h4 className="text-white font-bold mb-3">🇭🇳 Honduras</h4>
          <div className="space-y-2">
            <div className="flex justify-between"><span className="text-slate-400 text-sm">Pedidos</span><span className="text-white font-bold">{hn.length}</span></div>
            <div className="flex justify-between"><span className="text-slate-400 text-sm">Total</span><span className="text-green-400 font-bold">${hn.reduce((s,p) => s+(p.total||0),0).toFixed(2)}</span></div>
          </div>
        </div>
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
          <h4 className="text-white font-bold mb-3">🇻🇪 Venezuela</h4>
          <div className="space-y-2">
            <div className="flex justify-between"><span className="text-slate-400 text-sm">Pedidos</span><span className="text-white font-bold">{ve.length}</span></div>
            <div className="flex justify-between"><span className="text-slate-400 text-sm">Total</span><span className="text-green-400 font-bold">${ve.reduce((s,p) => s+(p.total||0),0).toFixed(2)}</span></div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
        <div className="p-4 border-b border-slate-800"><h4 className="text-white font-bold">📦 Todos los Pedidos</h4></div>
        <table className="w-full min-w-max">
          <thead>
            <tr className="text-slate-500 text-xs uppercase border-b border-slate-800">
              <th className="text-left p-4">Tracking</th><th className="text-left p-4">Cliente</th>
              <th className="text-left p-4">Tienda</th><th className="text-left p-4">Destino</th>
              <th className="text-left p-4">Estado</th><th className="text-left p-4">Total</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="p-8 text-center text-slate-400">⏳ Cargando...</td></tr>
            ) : pedidos.length === 0 ? (
              <tr><td colSpan="7" className="p-8 text-center text-slate-400">No hay pedidos aún</td></tr>
            ) : pedidos.map((p) => (
              <tr key={p.id} className="border-b border-slate-800">
                <td className="p-4 text-slate-400 font-mono text-sm">{p.tracking}</td>
                <td className="p-4 text-white text-sm">{p.clientes?.nombre || '—'}</td>
                <td className="p-4 text-slate-400 text-sm">{p.tienda || '—'}</td>
                <td className="p-4 text-slate-400 text-sm">{p.destino}</td>
                <td className="p-4 text-slate-400 text-sm">{p.estado}</td>
                <td className="p-4 text-white text-sm font-bold">${p.total || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EstadisticasModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState('6meses')
  const [fechaDesde, setFechaDesde] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
  })
  const [fechaHasta, setFechaHasta] = useState(() => new Date().toISOString().split('T')[0])

  const cargar = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('pedidos')
      .select('id, tracking, estado, total, created_at, fecha_entrega, quickbooks_invoice_total, quickbooks_balance, quickbooks_invoice_id, quickbooks_invoice_number, clientes(nombre, apellido)')
      .order('created_at', { ascending: false })
    if (periodo === 'personalizado') {
      if (fechaDesde) q = q.gte('created_at', fechaDesde + 'T00:00:00')
      if (fechaHasta) q = q.lte('created_at', fechaHasta + 'T23:59:59')
    } else if (periodo !== 'todo') {
      const meses = periodo === '1mes' ? 1 : periodo === '3meses' ? 3 : 6
      const limite = new Date()
      limite.setMonth(limite.getMonth() - meses)
      q = q.gte('created_at', limite.toISOString())
    }
    const { data } = await q
    setPedidos(data || [])
    setLoading(false)
  }, [periodo, fechaDesde, fechaHasta])

  useEffect(() => { cargar() }, [cargar])

  const ahora = new Date()
  const pedidosFiltrados = pedidos

  const totalPaquetes = pedidosFiltrados.length
  const entregados = pedidosFiltrados.filter((p) => /entregad/i.test(p.estado)).length
  const enCamino = pedidosFiltrados.filter((p) => /camino|transit/i.test(p.estado)).length
  const pendientes = totalPaquetes - entregados - enCamino
  const ingresoTotal = (() => {
    const vistas = new Set()
    let suma = 0
    pedidosFiltrados.forEach(p => {
      if (p.quickbooks_invoice_id) {
        if (!vistas.has(p.quickbooks_invoice_id)) {
          vistas.add(p.quickbooks_invoice_id)
          suma += parseFloat(p.quickbooks_invoice_total) || 0
        }
      } else {
        suma += parseFloat(p.total) || 0
      }
    })
    return suma
  })()

  const mesesLabels = []
  const mesesData = []
  const rangoMeses = periodo === '1mes' ? 1 : periodo === '3meses' ? 3 : 6
  const numMeses = periodo === 'personalizado' || periodo === 'todo' ? 6 : rangoMeses
  for (let i = numMeses - 1; i >= 0; i--) {
    const d = new Date(ahora)
    d.setMonth(d.getMonth() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    mesesLabels.push(d.toLocaleString('es', { month: 'short' }))
    mesesData.push(pedidosFiltrados.filter((p) => (p.created_at || '').startsWith(key)).length)
  }
  const maxMes = Math.max(...mesesData, 1)

  const clienteConteo = {}
  pedidosFiltrados.forEach((p) => {
    const nombre = p.clientes ? `${p.clientes.nombre || ''} ${p.clientes.apellido || ''}`.trim() : 'Desconocido'
    clienteConteo[nombre] = (clienteConteo[nombre] || 0) + 1
  })
  const topClientes = Object.entries(clienteConteo).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxCliente = topClientes[0]?.[1] || 1

  const estadosData = [
    { label: 'Entregados', count: entregados, color: 'bg-green-500' },
    { label: 'En camino', count: enCamino, color: 'bg-blue-500' },
    { label: 'Pendientes', count: Math.max(pendientes, 0), color: 'bg-yellow-500' },
  ]

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-slate-400 text-lg animate-pulse">Cargando estadísticas...</div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 items-center">
        {[['1mes', 'Este mes'], ['3meses', '3 meses'], ['6meses', '6 meses'], ['todo', 'Todo'], ['personalizado', '📅 Fechas']].map(([val, label]) => (
          <button key={val} onClick={() => setPeriodo(val)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === val ? 'bg-green-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}>
            {label}
          </button>
        ))}
        {periodo === 'personalizado' && (
          <div className="flex items-center gap-2 ml-2 flex-wrap">
            <input type="date" value={fechaDesde} onChange={e => setFechaDesde(e.target.value)}
              className="bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-green-500" />
            <span className="text-slate-500 text-sm">hasta</span>
            <input type="date" value={fechaHasta} onChange={e => setFechaHasta(e.target.value)}
              className="bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-green-500" />
            <span className="bg-slate-700 text-slate-300 text-xs px-3 py-1.5 rounded-lg font-mono">
              {pedidosFiltrados.length} paq.
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: '📦', val: totalPaquetes, label: 'Total paquetes', color: 'text-white' },
          { icon: '✅', val: entregados, label: 'Entregados', color: 'text-green-400' },
          { icon: '🚚', val: enCamino, label: 'En camino', color: 'text-blue-400' },
          { icon: '💰', val: `$${ingresoTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, label: 'Total facturado', color: 'text-yellow-400' },
        ].map(({ icon, val, label, color }) => (
          <div key={label} className="bg-slate-800 rounded-2xl p-5 border border-slate-700">
            <div className="text-2xl mb-2">{icon}</div>
            <p className={`text-3xl font-bold ${color}`}>{val}</p>
            <p className="text-slate-400 text-sm mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
          <h3 className="text-white font-bold mb-5">Paquetes por mes (últimos 6 meses)</h3>
          <div className="flex items-end gap-2 h-36">
            {mesesData.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-white text-xs font-bold">{val > 0 ? val : ''}</span>
                <div className="w-full rounded-t-lg bg-green-500 transition-all duration-500"
                  style={{ height: `${(val / maxMes) * 112}px`, minHeight: val > 0 ? '4px' : '2px', opacity: val > 0 ? 1 : 0.2, background: val > 0 ? undefined : '#334155' }} />
                <span className="text-slate-500 text-xs capitalize">{mesesLabels[i]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
          <h3 className="text-white font-bold mb-5">Top clientes</h3>
          {topClientes.length === 0
            ? <p className="text-slate-500 text-sm">Sin datos en este periodo</p>
            : <div className="space-y-4">
                {topClientes.map(([nombre, count], i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-white truncate max-w-[180px]">{nombre}</span>
                      <span className="text-slate-400 font-bold ml-2">{count} paq.</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(count / maxCliente) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <h3 className="text-white font-bold mb-5">Distribución por estado</h3>
        <div className="space-y-4">
          {estadosData.map(({ label, count, color }) => (
            <div key={label} className="flex items-center gap-4">
              <span className="text-slate-400 text-sm w-28 shrink-0">{label}</span>
              <div className="flex-1 h-4 bg-slate-700 rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full transition-all duration-700`}
                  style={{ width: totalPaquetes > 0 ? `${(count / totalPaquetes) * 100}%` : '0%' }} />
              </div>
              <span className="text-white font-bold text-sm w-6 text-right">{count}</span>
              <span className="text-slate-500 text-xs w-12">({totalPaquetes > 0 ? Math.round((count / totalPaquetes) * 100) : 0}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TableroEnVivoModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [horaActual, setHoraActual] = useState(new Date())

  const cargar = () => {
    supabase.from('pedidos')
      .select('*, clientes(nombre, apellido, latitud, longitud)')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (data) setPedidos(data)
        setLoading(false)
      })
  }

  useEffect(() => {
    cargar()
    const refresh = setInterval(() => cargar(), 30000)
    return () => clearInterval(refresh)
  }, [])

  useEffect(() => {
    const tick = setInterval(() => setHoraActual(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])

  const clientesMapa = pedidos.reduce((acc, p) => {
    if (p.clientes && p.cliente_id && !acc.find(c => c.id === p.cliente_id))
      acc.push({ id: p.cliente_id, ...p.clientes })
    return acc
  }, [])

  const enCamino = pedidos.filter(p => /camino|transit/i.test(p.estado || ''))
  const entregados = pedidos.filter(p => /entregad/i.test(p.estado || ''))
  const pendientes = pedidos.filter(p => !/camino|transit|entregad/i.test(p.estado || ''))

  const estadoCfg = (estado) => {
    const e = String(estado || '').toLowerCase()
    if (e.includes('camino'))   return { bg: 'bg-blue-500',   text: 'text-white',     label: 'EN CAMINO' }
    if (e.includes('empacado')) return { bg: 'bg-purple-500', text: 'text-white',     label: 'EMPACADO' }
    if (e.includes('miami'))    return { bg: 'bg-yellow-400', text: 'text-slate-900', label: 'EN MIAMI' }
    if (e.includes('comprado')) return { bg: 'bg-slate-500',  text: 'text-white',     label: 'COMPRADO' }
    if (e.includes('atrasado')) return { bg: 'bg-red-500',    text: 'text-white',     label: 'ATRASADO' }
    return { bg: 'bg-slate-600', text: 'text-white', label: (estado || '—').toUpperCase().slice(0, 12) }
  }

  const tiempoRelativo = (fecha) => {
    if (!fecha) return '—'
    const h = Math.floor((Date.now() - new Date(fecha).getTime()) / 3600000)
    const d = Math.floor(h / 24)
    if (d > 0) return `${d}d`
    if (h > 0) return `${h}h`
    return 'Ahora'
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-slate-400 animate-pulse text-lg">Cargando tablero...</div>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Header en vivo */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-5 border border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
            </span>
            <span className="text-green-400 font-bold text-sm tracking-widest">EN VIVO</span>
          </div>
          <div>
            <h2 className="text-white font-black text-xl">Tablero de Operaciones</h2>
            <p className="text-slate-500 text-xs">Actualización automática cada 30 segundos</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-white font-mono text-3xl font-black tabular-nums">
            {horaActual.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
          <p className="text-slate-400 text-xs capitalize">
            {horaActual.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { valor: pendientes.length, label: 'Pendientes',  from: 'from-yellow-500/20', border: 'border-yellow-500/30', color: 'text-yellow-400' },
          { valor: enCamino.length,   label: 'En camino',  from: 'from-blue-500/20',   border: 'border-blue-500/30',   color: 'text-blue-400' },
          { valor: entregados.length, label: 'Entregados', from: 'from-green-500/20',  border: 'border-green-500/30',  color: 'text-green-400' },
          { valor: pedidos.length,    label: 'Total',      from: 'from-purple-500/20', border: 'border-purple-500/30', color: 'text-purple-400' },
        ].map(({ valor, label, from, border, color }) => (
          <div key={label} className={`bg-gradient-to-br ${from} to-transparent rounded-2xl p-5 border ${border} text-center`}>
            <p className={`text-5xl font-black ${color} tabular-nums`}>{valor}</p>
            <p className="text-slate-400 text-sm mt-1 font-medium">{label}</p>
          </div>
        ))}
      </div>

      {/* Board + Mapa */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tabla estilo aeropuerto */}
        <div className="bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden flex flex-col">
          <div className="bg-slate-800 px-5 py-3 border-b border-slate-700 flex items-center justify-between shrink-0">
            <h3 className="text-white font-bold">📋 Paquetes Activos</h3>
            <span className="text-slate-400 text-xs">{pedidos.length} paquetes</span>
          </div>
          <div className="overflow-auto" style={{ maxHeight: '520px' }}>
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-800 z-10">
                <tr className="text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-4 py-2 text-left">Tracking</th>
                  <th className="px-4 py-2 text-left">Cliente</th>
                  <th className="px-4 py-2 text-left">Estado</th>
                  <th className="px-4 py-2 text-right">Upd.</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((p, i) => {
                  const cfg = estadoCfg(p.estado)
                  const nombre = `${p.clientes?.nombre || ''} ${p.clientes?.apellido || ''}`.trim()
                  const esEntregado = /entregad/i.test(p.estado || '')
                  return (
                    <tr key={p.id} className={`border-b border-slate-800 hover:bg-slate-700/40 transition-colors ${esEntregado ? 'opacity-40' : ''} ${i % 2 === 0 ? '' : 'bg-slate-800/20'}`}>
                      <td className="px-4 py-2.5 font-mono text-green-400 font-bold text-xs whitespace-nowrap">{p.tracking}</td>
                      <td className="px-4 py-2.5 text-white text-sm max-w-[130px] truncate">{nombre || '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs px-2 py-0.5 rounded font-bold ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs text-right">{tiempoRelativo(p.created_at)}</td>
                    </tr>
                  )
                })}
                {pedidos.length === 0 && (
                  <tr><td colSpan={4} className="text-center py-16 text-slate-500">No hay paquetes activos ahora mismo</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mapa */}
        <div className="bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden flex flex-col">
          <div className="bg-slate-800 px-5 py-3 border-b border-slate-700 shrink-0">
            <h3 className="text-white font-bold">🗺️ Mapa de Paquetes Activos</h3>
          </div>
          <div className="flex-1" style={{ minHeight: '520px' }}>
            <MapaLeaflet pedidos={pedidos} clientes={clientesMapa} onPedidoClick={() => {}} />
          </div>
        </div>
      </div>
    </div>
  )
}

function CalendarioModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [mesActual, setMesActual] = useState(new Date())
  const [viajeSeleccionado, setViajeSeleccionado] = useState(null)
  const [autoNavDone, setAutoNavDone] = useState(false)

  useEffect(() => {
    setLoading(true)
    supabase.from('pedidos')
      .select('id, tracking, estado, viaje_fecha, viaje_nombre, tipo_envio, destino, viaje_notas, clientes(nombre, apellido)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setPedidos(data.filter(p => p.viaje_fecha || p.viaje_nombre))
        setLoading(false)
      })
  }, [])

  const year = mesActual.getFullYear()
  const month = mesActual.getMonth()

  const grupos = Object.values(pedidos.reduce((acc, p) => {
    const key = p.viaje_nombre || `viaje-${p.viaje_fecha}-${p.destino}`
    if (!acc[key]) acc[key] = { key, nombre: p.viaje_nombre || 'Viaje', fecha: p.viaje_fecha || null, destino: p.destino || '', tipo_envio: p.tipo_envio || '', paquetes: [] }
    acc[key].paquetes.push(p)
    return acc
  }, {})).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))

  // Auto-navegar al mes más reciente con viajes si el mes actual está vacío
  useEffect(() => {
    if (autoNavDone || loading || grupos.length === 0) return
    const keyMesActual = `${year}-${String(month + 1).padStart(2, '0')}`
    const hayEnMesActual = grupos.some(g => (g.fecha || '').startsWith(keyMesActual))
    if (!hayEnMesActual) {
      const conFecha = grupos.filter(g => g.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha))
      if (conFecha.length > 0) {
        const [y, m] = conFecha[0].fecha.split('-').map(Number)
        setMesActual(new Date(y, m - 1, 1))
      }
    }
    setAutoNavDone(true)
  }, [loading, grupos, year, month, autoNavDone])

  const colorViaje = (destino) => {
    const d = String(destino || '').toLowerCase()
    if (d.includes('roatan')) return 'bg-blue-500/20 text-blue-300 border-blue-500/40'
    if (d.includes('ceiba') || d.includes('san pedro') || d.includes('hn')) return 'bg-green-500/20 text-green-300 border-green-500/40'
    if (d.includes('venezu') || d.includes('ve ') || d.includes('caracas')) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40'
    return 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  }

  const primerDia = new Date(year, month, 1).getDay()
  const diasEnMes = new Date(year, month + 1, 0).getDate()
  const celdas = [...Array(primerDia).fill(null), ...Array.from({ length: diasEnMes }, (_, i) => i + 1)]
  const hoy = new Date()
  const esHoy = (d) => hoy.getFullYear() === year && hoy.getMonth() === month && hoy.getDate() === d
  const keyMes = `${year}-${String(month + 1).padStart(2, '0')}`
  const viajesEnDia = (d) => grupos.filter(g => g.fecha === `${keyMes}-${String(d).padStart(2, '0')}`)
  const viajesMes = grupos.filter(g => (g.fecha || '').startsWith(keyMes))

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400 animate-pulse">Cargando calendario...</div></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => setMesActual(new Date(year, month - 1, 1))} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-all">← Anterior</button>
        <h2 className="text-white font-bold text-xl capitalize">{mesActual.toLocaleString('es', { month: 'long', year: 'numeric' })}</h2>
        <button onClick={() => setMesActual(new Date(year, month + 1, 1))} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-all">Siguiente →</button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
          <p className="text-2xl font-bold text-white">{viajesMes.length}</p>
          <p className="text-slate-400 text-sm">Viajes este mes</p>
        </div>
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
          <p className="text-2xl font-bold text-blue-400">{viajesMes.reduce((s, g) => s + g.paquetes.length, 0)}</p>
          <p className="text-slate-400 text-sm">Paquetes totales</p>
        </div>
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
          <p className="text-2xl font-bold text-green-400">
            {viajesMes.filter(g => g.paquetes.length > 0 && g.paquetes.every(p => /entregad/i.test(p.estado))).length}
          </p>
          <p className="text-slate-400 text-sm">Viajes completados</p>
        </div>
      </div>

      <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
        <div className="grid grid-cols-7 mb-1">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
            <div key={d} className="text-center text-slate-500 text-xs font-medium py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {celdas.map((dia, i) => {
            if (!dia) return <div key={`e-${i}`} className="min-h-[70px] md:min-h-[90px]" />
            const viajes = viajesEnDia(dia)
            return (
              <div key={dia} className={`min-h-[70px] md:min-h-[90px] rounded-xl p-1 border transition-all ${esHoy(dia) ? 'border-green-500 bg-green-500/5' : viajes.length > 0 ? 'border-slate-600 bg-slate-700/50' : 'border-slate-700/50 bg-slate-700/20'}`}>
                <p className={`text-xs font-bold text-right mb-0.5 ${esHoy(dia) ? 'text-green-400' : 'text-slate-500'}`}>{dia}</p>
                {viajes.map(v => (
                  <button key={v.key} onClick={() => setViajeSeleccionado(v)}
                    className={`w-full text-left text-xs px-1 py-0.5 rounded mb-0.5 border truncate transition-all hover:opacity-80 ${colorViaje(v.destino)}`}>
                    {v.paquetes.length}📦 {v.nombre?.replace('Viaje ShipCore: ', '') || v.destino}
                  </button>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {/* Viajes de este mes */}
      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold">Viajes — {mesActual.toLocaleString('es', { month: 'long', year: 'numeric' })}</h3>
          <span className="text-slate-500 text-sm">{viajesMes.length} viaje{viajesMes.length !== 1 ? 's' : ''}</span>
        </div>
        {viajesMes.length === 0
          ? <p className="text-slate-500 text-sm text-center py-8">Sin viajes en este mes — usa ← Anterior para ver otros meses</p>
          : <div className="space-y-3">
              {[...viajesMes].sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map(g => {
                const entregados = g.paquetes.filter(p => /entregad/i.test(p.estado)).length
                const pct = g.paquetes.length > 0 ? Math.round((entregados / g.paquetes.length) * 100) : 0
                return (
                  <button key={g.key} onClick={() => setViajeSeleccionado(g)}
                    className="w-full text-left bg-slate-700 hover:bg-slate-600 rounded-xl p-4 transition-all">
                    <div className="flex items-start justify-between mb-2 gap-2">
                      <div>
                        <p className="text-white font-medium text-sm">{g.nombre?.replace('Viaje ShipCore: ', '') || 'Viaje'}</p>
                        <p className="text-slate-400 text-xs">{g.fecha || 'Sin fecha'} · {g.tipo_envio || 'Sin tipo'} · {g.destino || 'Sin destino'}</p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full border shrink-0 ${colorViaje(g.destino)}`}>{g.paquetes.length} paq.</span>
                    </div>
                    <div className="h-1.5 bg-slate-600 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-slate-500 text-xs mt-1">{entregados}/{g.paquetes.length} entregados · {pct}%</p>
                  </button>
                )
              })}
            </div>
        }
      </div>

      {/* Todos los viajes históricos */}
      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold">📋 Todos los Viajes</h3>
          <span className="text-slate-500 text-sm">{grupos.length} viajes totales</span>
        </div>
        {grupos.length === 0
          ? <p className="text-slate-500 text-sm text-center py-8">Sin viajes registrados</p>
          : <div className="space-y-2">
              {grupos.map(g => {
                const entregados = g.paquetes.filter(p => /entregad/i.test(p.estado)).length
                const pct = g.paquetes.length > 0 ? Math.round((entregados / g.paquetes.length) * 100) : 0
                const esMesActual = (g.fecha || '').startsWith(keyMes)
                return (
                  <button key={g.key} onClick={() => {
                    setViajeSeleccionado(g)
                    if (g.fecha) {
                      const [y, m] = g.fecha.split('-').map(Number)
                      setMesActual(new Date(y, m - 1, 1))
                    }
                  }}
                    className={`w-full text-left rounded-xl p-4 transition-all flex items-center gap-4 ${esMesActual ? 'bg-green-500/10 border border-green-500/30 hover:bg-green-500/15' : 'bg-slate-700/50 hover:bg-slate-700'}`}>
                    <div className="text-center min-w-[52px]">
                      <p className="text-white font-black text-lg tabular-nums">{g.paquetes.length}</p>
                      <p className="text-slate-500 text-xs">paq.</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium text-sm truncate">{g.nombre?.replace('Viaje ShipCore: ', '') || 'Viaje'}</p>
                      <p className="text-slate-400 text-xs">{g.fecha || 'Sin fecha'} · {g.destino || 'Sin destino'}</p>
                      <div className="h-1 bg-slate-600 rounded-full overflow-hidden mt-1.5">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full border shrink-0 ${colorViaje(g.destino)}`}>{pct}%</span>
                  </button>
                )
              })}
            </div>
        }
      </div>

      {viajeSeleccionado && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setViajeSeleccionado(null)}>
          <div className="bg-slate-900 rounded-2xl border border-slate-700 w-full max-w-lg max-h-[80vh] overflow-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-slate-900 flex items-center justify-between p-5 border-b border-slate-800">
              <div>
                <h3 className="text-white font-bold">{viajeSeleccionado.nombre?.replace('Viaje ShipCore: ', '') || 'Viaje'}</h3>
                <p className="text-slate-400 text-sm">{viajeSeleccionado.fecha || 'Sin fecha'} · {viajeSeleccionado.tipo_envio || ''} · {viajeSeleccionado.destino || ''}</p>
              </div>
              <button onClick={() => setViajeSeleccionado(null)} className="text-slate-400 hover:text-white text-2xl">×</button>
            </div>
            <div className="p-5 space-y-2">
              {viajeSeleccionado.paquetes.map(p => {
                const nombre = `${p.clientes?.nombre || ''} ${p.clientes?.apellido || ''}`.trim()
                return (
                  <div key={p.id} className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-white text-sm font-medium">{nombre || 'Sin nombre'}</p>
                      <p className="text-slate-400 text-xs">{p.tracking}</p>
                    </div>
                    <span className="text-slate-400 text-xs">{p.estado}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FinancieroModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [gastos, setGastos] = useState([])
  const [formGasto, setFormGasto] = useState({ mes: '', descripcion: '', monto: '' })
  const [mostrarForm, setMostrarForm] = useState(false)
  const [errorGasto, setErrorGasto] = useState('')

  const cargarGastos = useCallback(async () => {
    const { data } = await supabase.from('gastos').select('*').order('mes', { ascending: false })
    if (data) setGastos(data)
    return data || []
  }, [])

  // Rescate: los gastos vivian en localStorage, distintos en cada computadora.
  // Cada navegador sube los suyos una sola vez (marcado con la bandera), asi no
  // importa desde donde se hayan cargado ni cual se abra primero.
  const rescatarGastosLocales = useCallback(async () => {
    if (localStorage.getItem('shipcore_gastos_migrados') === 'si') return

    let guardadosLocal = []
    try { guardadosLocal = JSON.parse(localStorage.getItem('shipcore_gastos') || '[]') } catch { return }
    if (!Array.isArray(guardadosLocal) || guardadosLocal.length === 0) {
      localStorage.setItem('shipcore_gastos_migrados', 'si')
      return
    }

    const filas = guardadosLocal
      .filter((g) => g && g.mes)
      .map((g) => ({
        mes: String(g.mes),
        descripcion: g.descripcion || null,
        monto: parseFloat(g.monto) || 0,
      }))
    if (filas.length === 0) return

    const { error } = await supabase.from('gastos').insert(filas)
    if (!error) {
      // Se conserva una copia local por si acaso; solo se marca como migrado.
      localStorage.setItem('shipcore_gastos_respaldo', localStorage.getItem('shipcore_gastos') || '[]')
      localStorage.setItem('shipcore_gastos_migrados', 'si')
      await cargarGastos()
    }
  }, [cargarGastos])

  useEffect(() => {
    setLoading(true)
    supabase.from('pedidos').select('id, total, created_at, estado, quickbooks_balance, quickbooks_invoice_id, quickbooks_invoice_number, pagado, quickbooks_status')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setPedidos(data); setLoading(false) })
    cargarGastos().then(() => rescatarGastosLocales())
  }, [cargarGastos, rescatarGastosLocales])

  const guardarGasto = async () => {
    if (!formGasto.mes || !formGasto.monto) return
    setErrorGasto('')
    const { error } = await supabase.from('gastos').insert({
      mes: formGasto.mes,
      descripcion: formGasto.descripcion || null,
      monto: parseFloat(formGasto.monto) || 0,
    })
    if (error) { setErrorGasto('No se pudo guardar el gasto. Intenta de nuevo.'); return }
    await cargarGastos()
    setFormGasto({ mes: '', descripcion: '', monto: '' })
    setMostrarForm(false)
  }

  const eliminarGasto = async (id) => {
    setErrorGasto('')
    const { error } = await supabase.from('gastos').delete().eq('id', id)
    if (error) { setErrorGasto('No se pudo eliminar el gasto.'); return }
    await cargarGastos()
  }

  const ahora = new Date()
  const meses = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(ahora)
    d.setMonth(d.getMonth() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleString('es', { month: 'short', year: '2-digit' })
    const ingresos = pedidos.filter(p => (p.created_at || '').startsWith(key)).reduce((s, p) => s + (parseFloat(p.total) || 0), 0)
    const gastosM = gastos.filter(g => g.mes === key).reduce((s, g) => s + (g.monto || 0), 0)
    meses.push({ key, label, ingresos, gastos: gastosM, neta: ingresos - gastosM })
  }

  const totalIngresos = meses.reduce((s, m) => s + m.ingresos, 0)
  const totalGastos = meses.reduce((s, m) => s + m.gastos, 0)
  const totalNeta = totalIngresos - totalGastos
  const maxVal = Math.max(...meses.map(m => Math.max(m.ingresos, m.gastos)), 1)
  const fmt = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 })}`

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400 animate-pulse">Cargando datos financieros...</div></div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-2xl p-5 border border-green-500/30">
          <div className="text-2xl mb-2">💵</div>
          <p className="text-3xl font-bold text-green-400">{fmt(totalIngresos)}</p>
          <p className="text-slate-400 text-sm mt-1">Ingresos (6 meses)</p>
        </div>
        <div className="bg-slate-800 rounded-2xl p-5 border border-red-500/30">
          <div className="text-2xl mb-2">💸</div>
          <p className="text-3xl font-bold text-red-400">{fmt(totalGastos)}</p>
          <p className="text-slate-400 text-sm mt-1">Gastos registrados</p>
        </div>
        <div className={`bg-slate-800 rounded-2xl p-5 border ${totalNeta >= 0 ? 'border-green-500/30' : 'border-red-500/30'}`}>
          <div className="text-2xl mb-2">📊</div>
          <p className={`text-3xl font-bold ${totalNeta >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(totalNeta)}</p>
          <p className="text-slate-400 text-sm mt-1">Ganancia neta</p>
        </div>
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <h3 className="text-white font-bold mb-5">Ingresos vs Gastos (últimos 6 meses)</h3>
        <div className="flex items-end gap-4 h-40">
          {meses.map((m, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex gap-1 items-end" style={{ height: '112px' }}>
                <div className="flex-1 rounded-t-md bg-green-500 transition-all duration-500" style={{ height: `${(m.ingresos / maxVal) * 112}px`, minHeight: m.ingresos > 0 ? '3px' : '0' }} />
                <div className="flex-1 rounded-t-md bg-red-400/80 transition-all duration-500" style={{ height: `${(m.gastos / maxVal) * 112}px`, minHeight: m.gastos > 0 ? '3px' : '0' }} />
              </div>
              <span className="text-slate-500 text-xs capitalize">{m.label}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded" /><span className="text-slate-400 text-xs">Ingresos</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400/80 rounded" /><span className="text-slate-400 text-xs">Gastos</span></div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <h3 className="text-white font-bold mb-4">Resumen mensual</h3>
        <div className="grid grid-cols-4 gap-2 text-xs text-slate-500 mb-2 px-1">
          <span>Mes</span><span className="text-right">Ingresos</span><span className="text-right">Gastos</span><span className="text-right">Neta</span>
        </div>
        <div className="space-y-1">
          {[...meses].reverse().map((m, i) => (
            <div key={i} className="grid grid-cols-4 gap-2 text-sm py-2 border-b border-slate-700/50 px-1">
              <span className="text-slate-400 capitalize">{m.label}</span>
              <span className="text-green-400 text-right">{fmt(m.ingresos)}</span>
              <span className="text-red-400 text-right">{m.gastos > 0 ? fmt(m.gastos) : '—'}</span>
              <span className={`font-bold text-right ${m.neta >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(m.neta)}</span>
            </div>
          ))}
          <div className="grid grid-cols-4 gap-2 text-sm pt-2 font-bold px-1">
            <span className="text-white">Total</span>
            <span className="text-green-400 text-right">{fmt(totalIngresos)}</span>
            <span className="text-red-400 text-right">{fmt(totalGastos)}</span>
            <span className={`text-right ${totalNeta >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(totalNeta)}</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold">Registro de gastos operativos</h3>
          <button onClick={() => setMostrarForm(!mostrarForm)} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all">+ Agregar gasto</button>
        </div>
        {mostrarForm && (
          <div className="bg-slate-700 rounded-xl p-4 mb-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input type="month" value={formGasto.mes} onChange={e => setFormGasto({...formGasto, mes: e.target.value})}
              className="bg-slate-600 text-white rounded-lg px-3 py-2 text-sm border border-slate-500 focus:outline-none focus:border-green-500" />
            <input type="text" placeholder="Descripción del gasto" value={formGasto.descripcion} onChange={e => setFormGasto({...formGasto, descripcion: e.target.value})}
              className="bg-slate-600 text-white rounded-lg px-3 py-2 text-sm border border-slate-500 focus:outline-none focus:border-green-500 md:col-span-2" />
            <div className="flex gap-2">
              <input type="number" placeholder="Monto $" value={formGasto.monto} onChange={e => setFormGasto({...formGasto, monto: e.target.value})}
                className="flex-1 bg-slate-600 text-white rounded-lg px-3 py-2 text-sm border border-slate-500 focus:outline-none focus:border-green-500" />
              <button onClick={guardarGasto} className="bg-green-500 hover:bg-green-600 text-white px-3 rounded-lg text-sm font-bold">✓</button>
            </div>
          </div>
        )}
        {errorGasto && <div className="bg-red-100 border border-red-300 text-red-800 rounded-lg p-3 mb-3 text-sm">{errorGasto}</div>}
        {gastos.length === 0
          ? <p className="text-slate-500 text-sm text-center py-6">Sin gastos registrados. Agrégalos para ver la ganancia neta real.</p>
          : <div className="space-y-2">
              {[...gastos].sort((a, b) => b.mes.localeCompare(a.mes)).map(g => (
                <div key={g.id} className="flex items-center justify-between bg-slate-700 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-4">
                    <span className="text-slate-400 text-xs">{g.mes}</span>
                    <span className="text-white text-sm">{g.descripcion || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-red-400 font-bold">{fmt(g.monto)}</span>
                    <button onClick={() => eliminarGasto(g.id)} className="text-slate-500 hover:text-red-400 text-xl leading-none">×</button>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  )
}

function ComunicacionesModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtro, setFiltro] = useState('activos')
  const [seleccionados, setSeleccionados] = useState(new Set())
  const [mensaje, setMensaje] = useState('Hola {nombre}, te escribimos de Prime Value & Logistics. Tu paquete {tracking} está {estado}. Para más info escríbenos.')
  const [enviados, setEnviados] = useState(new Set())

  useEffect(() => {
    setLoading(true)
    supabase.from('pedidos')
      .select('id, tracking, estado, total, created_at, quickbooks_balance, quickbooks_invoice_id, quickbooks_invoice_number, pagado, quickbooks_status, clientes(id, nombre, apellido, telefono)')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setPedidos(data); setLoading(false) })
  }, [])

  const esEntregadoC = (p) => /entregad/i.test(p.estado)
  const estaEnCaminoC = (p) => /camino|transit/i.test(p.estado)

  const pedidosFiltrados = pedidos.filter(p => {
    if (filtro === 'activos') return !esEntregadoC(p)
    if (filtro === 'encamino') return estaEnCaminoC(p)
    if (filtro === 'saldo') return saldoPendientePedido(p) > 0
    return true
  }).filter(p => p.clientes?.telefono)

  const toggleSeleccionado = (id) => {
    const nuevo = new Set(seleccionados)
    if (nuevo.has(id)) nuevo.delete(id); else nuevo.add(id)
    setSeleccionados(nuevo)
  }
  const seleccionarTodos = () => {
    if (seleccionados.size === pedidosFiltrados.length) setSeleccionados(new Set())
    else setSeleccionados(new Set(pedidosFiltrados.map(p => p.id)))
  }

  const generarMensaje = (pedido) => {
    const nombre = `${pedido.clientes?.nombre || ''} ${pedido.clientes?.apellido || ''}`.trim()
    return mensaje
      .replace(/\{nombre\}/g, nombre || 'Cliente')
      .replace(/\{tracking\}/g, pedido.tracking || '')
      .replace(/\{estado\}/g, pedido.estado || '')
      .replace(/\{saldo\}/g, `$${saldoPendientePedido(pedido).toFixed(2)}`)
  }

  const abrirWhatsApp = (pedido) => {
    const tel = telefonoWhatsApp(pedido.clientes?.telefono)
    if (!tel) return
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(generarMensaje(pedido))}`, '_blank')
    setEnviados(prev => new Set([...prev, pedido.id]))
  }

  const enviarATodos = () => {
    const destinos = pedidosFiltrados.filter(p => seleccionados.has(p.id))
    destinos.forEach((p, i) => setTimeout(() => abrirWhatsApp(p), i * 700))
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400 animate-pulse">Cargando clientes...</div></div>

  return (
    <div className="space-y-6">
      <div className="flex gap-2 flex-wrap">
        {[['activos', 'Paquetes activos'], ['encamino', 'En camino'], ['saldo', 'Con saldo pendiente'], ['todos', 'Todos']].map(([val, label]) => (
          <button key={val} onClick={() => { setFiltro(val); setSeleccionados(new Set()) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filtro === val ? 'bg-green-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <h3 className="text-white font-bold mb-3">Plantilla de mensaje</h3>
        <textarea value={mensaje} onChange={e => setMensaje(e.target.value)} rows={4}
          className="w-full bg-slate-700 text-white rounded-xl p-4 text-sm border border-slate-600 focus:outline-none focus:border-green-500 resize-none" />
        <p className="text-slate-500 text-xs mt-2">Variables disponibles: {'{nombre}'} {'{tracking}'} {'{estado}'} {'{saldo}'}</p>
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <h3 className="text-white font-bold">Destinatarios</h3>
            <span className="bg-slate-700 text-slate-400 text-xs px-2 py-1 rounded-full">{pedidosFiltrados.length} con teléfono</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={seleccionarTodos} className="text-slate-400 hover:text-white text-sm transition-colors">
              {seleccionados.size === pedidosFiltrados.length && pedidosFiltrados.length > 0 ? 'Deseleccionar todos' : 'Seleccionar todos'}
            </button>
            {seleccionados.size > 0 && (
              <button onClick={enviarATodos} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all">
                💬 Enviar a {seleccionados.size} {seleccionados.size === 1 ? 'cliente' : 'clientes'}
              </button>
            )}
          </div>
        </div>
        {pedidosFiltrados.length === 0
          ? <p className="text-slate-500 text-sm text-center py-8">No hay clientes con teléfono registrado en este filtro</p>
          : <div className="space-y-2 max-h-96 overflow-y-auto">
              {pedidosFiltrados.map(p => (
                <div key={p.id}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 cursor-pointer transition-all ${seleccionados.has(p.id) ? 'bg-green-500/10 border border-green-500/30' : 'bg-slate-700 hover:bg-slate-600'}`}
                  onClick={() => toggleSeleccionado(p.id)}>
                  <input type="checkbox" checked={seleccionados.has(p.id)} onChange={() => {}} className="accent-green-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{`${p.clientes?.nombre || ''} ${p.clientes?.apellido || ''}`.trim()}</p>
                    <p className="text-slate-400 text-xs">{p.tracking} · {p.estado}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {enviados.has(p.id) && <span className="text-green-400 text-xs">✓ Enviado</span>}
                    <button onClick={e => { e.stopPropagation(); abrirWhatsApp(p) }}
                      className="bg-green-500/20 hover:bg-green-500 text-green-400 hover:text-white px-3 py-1 rounded-lg text-xs font-medium transition-all">
                      WhatsApp
                    </button>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  )
}

function AlertasModulo() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [seccion, setSeccion] = useState('todas')

  useEffect(() => {
    setLoading(true)
    supabase.from('pedidos')
      .select('id, tracking, estado, total, created_at, updated_at, fecha_estimada_entrega, qr_generado_at, destino, viaje_notas, quickbooks_invoice_id, quickbooks_invoice_number, quickbooks_balance, pagado, quickbooks_status, clientes(nombre, apellido, telefono, latitud, longitud, direccion, quickbooks_ship_addr, quickbooks_bill_addr)')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setPedidos(data); setLoading(false) })
  }, [])

  const hoy = new Date().toISOString().slice(0, 10)
  const esEntregadoA = (p) => /entregad/i.test(p.estado)
  const esAtrasadoA = (p) => !esEntregadoA(p) && (/atrasad/i.test(p.estado) || (p.fecha_estimada_entrega && p.fecha_estimada_entrega < hoy))

  const activos = pedidos.filter(p => !esEntregadoA(p))
  const sinDireccion = activos.filter(p => !destinoVisiblePedido(p))
  const sinCoordenadas = activos.filter(p => !p.clientes?.latitud || !p.clientes?.longitud)
  const sinQr = activos.filter(p => !p.qr_generado_at)
  const conSaldo = pedidos.filter(p => saldoPendientePedido(p) > 0)
  const atrasados = activos.filter(esAtrasadoA)

  const categorias = [
    { id: 'sin_direccion', label: 'Sin dirección', count: sinDireccion.length, color: 'text-red-400', lista: sinDireccion, tag: 'bg-red-500/20 text-red-400' },
    { id: 'sin_coordenadas', label: 'Sin coordenadas', count: sinCoordenadas.length, color: 'text-blue-400', lista: sinCoordenadas, tag: 'bg-blue-500/20 text-blue-400' },
    { id: 'sin_qr', label: 'Sin QR', count: sinQr.length, color: 'text-yellow-400', lista: sinQr, tag: 'bg-yellow-500/20 text-yellow-400' },
    { id: 'con_saldo', label: 'Con saldo', count: conSaldo.length, color: 'text-orange-400', lista: conSaldo, tag: 'bg-orange-500/20 text-orange-400' },
    { id: 'atrasados', label: 'Atrasados', count: atrasados.length, color: 'text-red-400', lista: atrasados, tag: 'bg-red-600/20 text-red-400' },
  ]

  const totalAlertas = categorias.reduce((s, c) => s + c.count, 0)
  const listaActual = seccion === 'todas'
    ? [...new Map([...sinDireccion, ...sinCoordenadas, ...sinQr, ...conSaldo, ...atrasados].map(p => [p.id, p])).values()]
    : categorias.find(c => c.id === seccion)?.lista || []

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400 animate-pulse">Cargando alertas...</div></div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {categorias.map(cat => (
          <button key={cat.id} onClick={() => setSeccion(cat.id)}
            className={`text-left bg-slate-800 rounded-2xl p-4 border transition-all ${seccion === cat.id ? 'border-green-500' : 'border-slate-700 hover:border-slate-600'}`}>
            <p className={`text-3xl font-bold ${cat.color}`}>{cat.count}</p>
            <p className="text-slate-400 text-xs mt-1">{cat.label}</p>
          </button>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setSeccion('todas')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${seccion === 'todas' ? 'bg-green-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
          Todas ({totalAlertas})
        </button>
        {categorias.map(cat => (
          <button key={cat.id} onClick={() => setSeccion(cat.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${seccion === cat.id ? 'bg-green-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
            {cat.label} {cat.count > 0 && <span className="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{cat.count}</span>}
          </button>
        ))}
      </div>

      <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
        <h3 className="text-white font-bold mb-4">
          {seccion === 'todas' ? `${listaActual.length} paquetes con alertas` : `${listaActual.length} — ${categorias.find(c => c.id === seccion)?.label}`}
        </h3>
        {listaActual.length === 0
          ? <div className="text-center py-10"><p className="text-4xl mb-3">✅</p><p className="text-slate-400">Sin alertas en esta categoría</p></div>
          : <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {listaActual.map(p => {
                const nombre = `${p.clientes?.nombre || ''} ${p.clientes?.apellido || ''}`.trim() || 'Sin nombre'
                const tags = []
                if (sinDireccion.find(x => x.id === p.id)) tags.push({ label: 'Sin dirección', cls: 'bg-red-500/20 text-red-400' })
                if (sinCoordenadas.find(x => x.id === p.id)) tags.push({ label: 'Sin coords', cls: 'bg-blue-500/20 text-blue-400' })
                if (sinQr.find(x => x.id === p.id)) tags.push({ label: 'Sin QR', cls: 'bg-yellow-500/20 text-yellow-400' })
                if (conSaldo.find(x => x.id === p.id)) tags.push({ label: `Saldo $${saldoPendientePedido(p).toFixed(0)}`, cls: 'bg-orange-500/20 text-orange-400' })
                if (atrasados.find(x => x.id === p.id)) tags.push({ label: 'Atrasado', cls: 'bg-red-600/20 text-red-300' })
                return (
                  <div key={p.id} className="bg-slate-700 rounded-xl px-4 py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-white font-medium text-sm">{nombre}</p>
                      <p className="text-slate-400 text-xs">{p.tracking} · {p.estado}</p>
                    </div>
                    <div className="flex flex-wrap gap-1 justify-end">
                      {tags.map((tag, i) => <span key={i} className={`text-xs px-2 py-0.5 rounded-full ${tag.cls}`}>{tag.label}</span>)}
                    </div>
                  </div>
                )
              })}
            </div>
        }
      </div>
    </div>
  )
}

function ReportesAvanzadosModulo({ pedidos = [], loading = false }) {
  const fechaHoyLocal = () => {
    const d = new Date()
    const mes = String(d.getMonth() + 1).padStart(2, '0')
    const dia = String(d.getDate()).padStart(2, '0')
    return `${d.getFullYear()}-${mes}-${dia}`
  }
  const hoy = fechaHoyLocal()
  const inicioMes = hoy.slice(0, 8) + '01'
  const inicioAno = hoy.slice(0, 4) + '-01-01'
  const [modoSeleccionado, setModoSeleccionado] = useState('todo')
  const [rangoPersonalizado, setRangoPersonalizado] = useState({ desde: inicioMes, hasta: hoy })
  const [vistaControl] = useState('operacion')

  const calcularRango = (modo) => {
    if (modo === 'hoy') return { desde: hoy, hasta: hoy }
    if (modo === 'ayer') {
      const a = new Date()
      a.setDate(a.getDate() - 1)
      const ayer = `${a.getFullYear()}-${String(a.getMonth()+1).padStart(2,'0')}-${String(a.getDate()).padStart(2,'0')}`
      return { desde: ayer, hasta: ayer }
    }
    if (modo === 'mes') return { desde: inicioMes, hasta: hoy }
    if (modo === 'mesant') {
      const mmNum = parseInt(hoy.slice(5, 7), 10)
      const yyyyNum = parseInt(hoy.slice(0, 4), 10)
      const mesAnt = mmNum === 1 ? 12 : mmNum - 1
      const anoAnt = mmNum === 1 ? yyyyNum - 1 : yyyyNum
      const mesAntStr = mesAnt < 10 ? '0' + mesAnt : '' + mesAnt
      const diasPorMes = [0,31,28,31,30,31,30,31,31,30,31,30,31]
      const esBisiesto = (anoAnt % 4 === 0 && (anoAnt % 100 !== 0 || anoAnt % 400 === 0))
      const ultimoDia = mesAnt === 2 ? (esBisiesto ? 29 : 28) : diasPorMes[mesAnt]
      return { desde: `${anoAnt}-${mesAntStr}-01`, hasta: `${anoAnt}-${mesAntStr}-${ultimoDia}` }
    }
    if (modo === 'ano') return { desde: inicioAno, hasta: hoy }
    if (modo === 'todo') return { desde: '2000-01-01', hasta: hoy }
    return rangoPersonalizado
  }

  const filtros = modoSeleccionado === 'personalizado'
    ? { modo: 'personalizado', ...rangoPersonalizado }
    : { modo: modoSeleccionado, ...calcularRango(modoSeleccionado) }

  const fechaLocal = (valor) => valor ? String(valor).slice(0, 10) : ''
  const enRango = (valor) => {
    const fecha = fechaLocal(valor)
    return fecha && fecha >= filtros.desde && fecha <= filtros.hasta
  }
  const dinero = (valor) => '$' + Number(valor || 0).toFixed(2)
  const aplicarModo = (modo) => {
    if (modo === 'personalizado') setModoSeleccionado('personalizado')
    else setModoSeleccionado(modo)
  }

  const estadoNormal = (estado) => textoNormalizado(estado)
  const esEntregado = (p) => estadoNormal(p?.estado) === 'entregado'
  const estaEnCamino = (p) => estadoNormal(p?.estado) === 'en camino' || estadoNormal(p?.estado) === 'en_camino'
  const fechaEntrega = (p) => p?.fecha_entrega || (esEntregado(p) ? p?.updated_at || p?.created_at : null)
  const pedidosPeriodo = pedidos.filter(p => enRango(p.created_at))
  const entregadosPeriodo = pedidos.filter(p => esEntregado(p) && enRango(fechaEntrega(p)))
  const filasPeriodo = [...pedidosPeriodo].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  const entregadosPeriodoOrdenados = [...entregadosPeriodo].sort((a, b) => String(fechaEntrega(b) || '').localeCompare(String(fechaEntrega(a) || '')))
  const sumarPor = (lista, obtenerClave) => Object.entries(lista.reduce((acc, item) => {
    const clave = obtenerClave(item) || 'Sin dato'
    acc[clave] = (acc[clave] || 0) + 1
    return acc
  }, {})).sort((a, b) => b[1] - a[1])
  const valorPaquetePedido = (p) => Number(p?.quickbooks_line_amount || p?.total || p?.quickbooks_invoice_total || 0)
  const cobradoPaquetePedido = (p) => {
    const valorPaquete = valorPaquetePedido(p)
    const totalFactura = Number(p?.quickbooks_invoice_total || p?.total || 0)
    const balanceFactura = Math.max(Number(saldoPendientePedido(p) || 0), 0)
    const cobradoFactura = Math.max(totalFactura - balanceFactura, 0)
    if (totalFactura > 0) return Math.min(valorPaquete, valorPaquete * (cobradoFactura / totalFactura))
    return estadoQuickBooksPedido(p) === 'Pagado' ? valorPaquete : 0
  }
  const pendientePaquetePedido = (p) => Math.max(valorPaquetePedido(p) - cobradoPaquetePedido(p), 0)
  const totalEntregadoValor = entregadosPeriodo.reduce((s, p) => s + valorPaquetePedido(p), 0)
  const totalEntregadoPendiente = entregadosPeriodo.reduce((s, p) => s + pendientePaquetePedido(p), 0)
  void new Set(entregadosPeriodo.map((p) => p.cliente_id || nombreCompletoCliente(p.clientes)).filter(Boolean)).size
  const resumenDineroPor = (lista, obtenerClave) => Object.values(lista.reduce((acc, item) => {
    const clave = obtenerClave(item) || 'Sin dato'
    if (!acc[clave]) acc[clave] = { clave, paquetes: 0, valor: 0, cobrado: 0, pendiente: 0 }
    acc[clave].paquetes += 1
    acc[clave].valor += valorPaquetePedido(item)
    acc[clave].cobrado += cobradoPaquetePedido(item)
    acc[clave].pendiente += pendientePaquetePedido(item)
    return acc
  }, {})).sort((a, b) => b.paquetes - a.paquetes || b.valor - a.valor)
  const estadoResumen = [
    ['Comprado', pedidosPeriodo.filter((p) => estadoNormal(p.estado) === 'comprado').length],
    ['Recibido Miami', pedidosPeriodo.filter((p) => p.estado === 'Recibido Miami').length],
    ['Empacado', pedidosPeriodo.filter((p) => estadoNormal(p.estado) === 'empacado').length],
    ['En camino', pedidosPeriodo.filter(estaEnCamino).length],
    ['Entregado', entregadosPeriodo.length],
  ]
  const destinosTop = sumarPor(pedidosPeriodo, (p) => destinoVisiblePedido(p) || p.destino).slice(0, 6)
  const entregadosPorCliente = resumenDineroPor(entregadosPeriodo, (p) => nombreCompletoCliente(p.clientes)).slice(0, 6)
  const exportarCSV = () => {
    const limpiar = (valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`
    if (vistaControl === 'entregas') {
      const encabezadosEntregas = ['Tracking', 'Cliente', 'Destino', 'Contenido', 'Fecha entrega', 'Pago QB', 'Valor paquete', 'Cobrado asociado', 'Pendiente asociado']
      const filasEntregas = entregadosPeriodoOrdenados.map((p) => [
        p.tracking,
        nombreCompletoCliente(p.clientes),
        destinoVisiblePedido(p) || p.destino || '',
        p.notas || p.quickbooks_line_item_name || p.categoria || '',
        fechaLocal(fechaEntrega(p)),
        estadoQuickBooksPedido(p),
        Number(valorPaquetePedido(p) || 0).toFixed(2),
        Number(cobradoPaquetePedido(p) || 0).toFixed(2),
        Number(pendientePaquetePedido(p) || 0).toFixed(2),
      ])
      const csvEntregas = [encabezadosEntregas, ...filasEntregas].map((fila) => fila.map(limpiar).join(',')).join('\n')
      const blobEntregas = new Blob([csvEntregas], { type: 'text/csv;charset=utf-8;' })
      const urlEntregas = URL.createObjectURL(blobEntregas)
      const aEntregas = document.createElement('a')
      aEntregas.href = urlEntregas
      aEntregas.download = `shipcore-entregas-ganancias-${filtros.desde}-${filtros.hasta}.csv`
      aEntregas.click()
      URL.revokeObjectURL(urlEntregas)
      return
    }
    const encabezados = ['Tracking', 'Cliente', 'Factura QB', 'Creado', 'Destino', 'Estado', 'Pago', 'Total', 'Saldo']
    const filas = filasPeriodo.map((p) => [
      p.tracking,
      nombreCompletoCliente(p.clientes),
      p.quickbooks_invoice_number || p.quickbooks_invoice_id || '',
      fechaLocal(p.created_at),
      destinoVisiblePedido(p) || p.destino || '',
      p.estado || '',
      estadoQuickBooksPedido(p),
      Number(p.quickbooks_invoice_total || p.total || 0).toFixed(2),
      Number(saldoPendientePedido(p) || 0).toFixed(2),
    ])
    const csv = [encabezados, ...filas].map((fila) => fila.map(limpiar).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shipcore-reporte-${filtros.desde}-${filtros.hasta}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }
  const imprimirReporte = () => {
    const tituloVista = {
      operacion: 'Control operativo',
      bodegas: 'Bodegas',
      clientes: 'Clientes',
      quickbooks: 'QuickBooks',
      repartidores: 'Repartidores',
      alertas: 'Alertas',
      entregas: 'Entregas y ganancias',
    }[vistaControl] || 'Reporte'
    const filasEntregasHtml = entregadosPeriodoOrdenados.length
      ? entregadosPeriodoOrdenados.map((p) => `
          <tr>
            <td>${escapeHtml(p.tracking)}</td>
            <td>${escapeHtml(nombreCompletoCliente(p.clientes) || '-')}</td>
            <td>${escapeHtml(destinoVisiblePedido(p) || p.destino || '-')}</td>
            <td>${escapeHtml(p.notas || p.quickbooks_line_item_name || p.categoria || '-')}</td>
            <td>${escapeHtml(fechaLocal(fechaEntrega(p)) || '-')}</td>
            <td>${escapeHtml(estadoQuickBooksPedido(p))}</td>
            <td class="money">${escapeHtml(dinero(valorPaquetePedido(p)))}</td>
            <td class="money good">${escapeHtml(dinero(cobradoPaquetePedido(p)))}</td>
            <td class="money bad">${escapeHtml(dinero(pendientePaquetePedido(p)))}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="9" class="empty">No hay paquetes entregados en este rango</td></tr>'
    const w = window.open('', '_blank')
    if (!w) {
      alert('El navegador bloqueo la ventana de impresion. Permite popups para ShipCore e intenta de nuevo.')
      return
    }
    w.document.write(`
      <html>
        <head>
          <title>Reporte ShipCore</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: Arial, sans-serif; margin: 24px; color: #0f172a; }
            .header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
            h1 { margin: 0; font-size: 24px; }
            .muted { color: #64748b; font-size: 12px; margin: 4px 0; }
            .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
            .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; }
            .label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; }
            .value { font-size: 20px; font-weight: 800; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border-bottom: 1px solid #e2e8f0; padding: 9px; text-align: left; vertical-align: top; }
            th { background: #f1f5f9; color: #334155; text-transform: uppercase; font-size: 10px; }
            .money { font-weight: 800; white-space: nowrap; }
            .good { color: #047857; }
            .bad { color: #dc2626; }
            .empty { text-align: center; color: #64748b; padding: 24px; }
            .no-print { float: right; padding: 10px 14px; margin-bottom: 12px; }
            @media print {
              .no-print { display: none; }
              body { margin: 12px; }
              .cards { grid-template-columns: repeat(4, 1fr); }
            }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()">Imprimir</button>
          <div class="header">
            <div>
              <h1>Reporte ShipCore - ${escapeHtml(tituloVista)}</h1>
              <p class="muted">Prime Value & Logistics</p>
              <p class="muted">Rango: ${escapeHtml(filtros.desde)} a ${escapeHtml(filtros.hasta)} | Generado: ${escapeHtml(new Date().toLocaleString('es-HN'))}</p>
            </div>
            <div>
              <p class="muted">Fuente de cobro: QuickBooks</p>
            </div>
          </div>
          <div class="cards">
            <div class="card"><div class="label">Pedidos creados</div><div class="value">${pedidosPeriodo.length}</div></div>
            <div class="card"><div class="label">Entregados</div><div class="value">${entregadosPeriodo.length}</div></div>
            <div class="card"><div class="label">Valor entregado</div><div class="value">${escapeHtml(dinero(totalEntregadoValor))}</div></div>
            <div class="card"><div class="label">Pendiente asociado</div><div class="value">${escapeHtml(dinero(totalEntregadoPendiente))}</div></div>
          </div>
          <h2>Entregas y ganancias</h2>
          <table>
            <thead>
              <tr>
                <th>Tracking</th>
                <th>Cliente</th>
                <th>Destino</th>
                <th>Contenido</th>
                <th>Entrega</th>
                <th>Pago QB</th>
                <th>Valor</th>
                <th>Cobrado</th>
                <th>Pendiente</th>
              </tr>
            </thead>
            <tbody>${filasEntregasHtml}</tbody>
          </table>
          <script>setTimeout(() => window.print(), 300)</script>
        </body>
      </html>
    `)
    w.document.close()
  }

  const totalFacturadoPeriodo = (() => {
    const vistas = new Set()
    let suma = 0
    pedidosPeriodo.forEach(p => {
      if (p.quickbooks_invoice_id) {
        if (!vistas.has(p.quickbooks_invoice_id)) {
          vistas.add(p.quickbooks_invoice_id)
          suma += parseFloat(p.quickbooks_invoice_total) || 0
        }
      } else {
        suma += parseFloat(p.total) || 0
      }
    })
    return suma
  })()

  const todosEntregados = [...pedidos].filter(p => esEntregado(p)).sort((a, b) => String(fechaEntrega(b) || '').localeCompare(String(fechaEntrega(a) || '')))
  const todosPendientes = [...pedidos].filter(p => !esEntregado(p)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))

  const labelPeriodo = { hoy: 'hoy', ayer: 'ayer', mes: 'este mes', mesant: 'mes anterior', ano: 'este año', todo: 'total', personalizado: 'en el rango' }[filtros.modo] || 'en el período'

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-white font-bold text-2xl">Reportes</h3>
          <p className="text-slate-500 text-sm">Resumen de paquetes, entregas y facturación</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportarCSV} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-all border border-slate-700">⬇ Exportar CSV</button>
          <button onClick={imprimirReporte} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-all">🖨 Imprimir</button>
        </div>
      </div>

      {/* Selector de período — estilo tabs */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-1 flex flex-wrap gap-1 mb-6">
        {[['hoy','Hoy'],['ayer','Ayer'],['mes','Este mes'],['mesant','Mes anterior'],['ano','Este año'],['todo','Todo el tiempo'],['personalizado','📅 Rango']].map(([modo, label]) => (
          <button key={modo} onClick={() => aplicarModo(modo)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex-shrink-0 ${filtros.modo === modo ? 'bg-green-500 text-white shadow-lg shadow-green-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            {label}
          </button>
        ))}
        {filtros.modo === 'personalizado' && (
          <div className="flex items-center gap-2 ml-2">
            <input type="date" value={filtros.desde} onChange={(e) => setRangoPersonalizado(r => ({ ...r, desde: e.target.value }))}
              className="p-2 bg-slate-800 text-white rounded-lg border border-slate-700 text-sm" />
            <span className="text-slate-500 text-sm">–</span>
            <input type="date" value={filtros.hasta} onChange={(e) => setRangoPersonalizado(r => ({ ...r, hasta: e.target.value }))}
              className="p-2 bg-slate-800 text-white rounded-lg border border-slate-700 text-sm" />
          </div>
        )}
      </div>

      {/* 4 stat cards — estilo Magno */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'TOTAL PAQUETES',
            val: loading ? '—' : pedidos.length,
            sub: 'Total histórico',
            color: 'text-white',
            accent: 'border-t-slate-500',
          },
          {
            label: 'ENTREGADOS',
            val: loading ? '—' : entregadosPeriodo.length,
            sub: `Entregas ${labelPeriodo}`,
            color: 'text-green-400',
            accent: 'border-t-green-500',
          },
          {
            label: 'SIN ENTREGAR',
            val: loading ? '—' : todosPendientes.length,
            sub: 'Pendientes activos',
            color: 'text-yellow-400',
            accent: 'border-t-yellow-500',
          },
          {
            label: 'FACTURADO QB',
            val: loading ? '—' : '$' + totalFacturadoPeriodo.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
            sub: `Facturado ${labelPeriodo}`,
            color: 'text-emerald-400',
            accent: 'border-t-emerald-500',
          },
        ].map((c) => (
          <div key={c.label} className={`bg-slate-900 border border-slate-800 rounded-2xl p-6 border-t-2 ${c.accent}`}>
            <p className="text-slate-500 text-xs font-bold tracking-widest uppercase mb-3">{c.label}</p>
            <p className={`text-4xl font-black ${c.color} mb-2`}>{c.val}</p>
            <p className="text-slate-500 text-xs">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Estado de paquetes (periodo) — estilo Magno "Facturas por estado" */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
        <p className="text-slate-400 text-sm font-semibold mb-4">Estado de paquetes {labelPeriodo} — {pedidosPeriodo.length} en total</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {estadoResumen.map(([label, count]) => {
            const colores = {
              'Comprado': 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
              'Recibido Miami': 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400',
              'Empacado': 'bg-purple-500/10 border-purple-500/30 text-purple-400',
              'En camino': 'bg-blue-500/10 border-blue-500/30 text-blue-400',
              'Entregado': 'bg-green-500/10 border-green-500/30 text-green-400',
            }[label] || 'bg-slate-800 border-slate-700 text-slate-400'
            return (
              <div key={label} className={`border rounded-xl p-4 text-center ${colores}`}>
                <p className="text-2xl font-black mb-1">{count}</p>
                <p className="text-xs font-semibold">{label}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Dos columnas: Entregados | Sin entregar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h4 className="text-white font-bold">Entregados</h4>
              <p className="text-slate-500 text-xs">{todosEntregados.length} paquetes en total</p>
            </div>
            <span className="text-2xl font-black text-green-400">{todosEntregados.length}</span>
          </div>
          <div className="divide-y divide-slate-800 max-h-[480px] overflow-y-auto">
            {loading ? (
              <p className="text-center text-slate-500 py-8 text-sm">Cargando...</p>
            ) : todosEntregados.length === 0 ? (
              <p className="text-center text-slate-500 py-8 text-sm">Sin paquetes entregados</p>
            ) : todosEntregados.map(p => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-800/50 transition-colors">
                <div className="min-w-0">
                  <p className="text-white font-mono font-bold text-sm">{p.tracking}</p>
                  <p className="text-slate-400 text-xs truncate">{nombreCompletoCliente(p.clientes)} · {destinoVisiblePedido(p) || p.destino || '—'}</p>
                </div>
                <div className="text-right ml-3 shrink-0">
                  <p className="text-green-400 text-xs font-bold">{fechaLocal(fechaEntrega(p)) || '—'}</p>
                  <p className="text-slate-500 text-xs">{dinero(valorPaquetePedido(p))}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h4 className="text-white font-bold">Sin entregar</h4>
              <p className="text-slate-500 text-xs">{todosPendientes.length} paquetes activos</p>
            </div>
            <span className="text-2xl font-black text-yellow-400">{todosPendientes.length}</span>
          </div>
          <div className="divide-y divide-slate-800 max-h-[480px] overflow-y-auto">
            {loading ? (
              <p className="text-center text-slate-500 py-8 text-sm">Cargando...</p>
            ) : todosPendientes.length === 0 ? (
              <p className="text-center text-slate-500 py-8 text-sm">¡Todo entregado!</p>
            ) : todosPendientes.map(p => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-800/50 transition-colors">
                <div className="min-w-0">
                  <p className="text-white font-mono font-bold text-sm">{p.tracking}</p>
                  <p className="text-slate-400 text-xs truncate">{nombreCompletoCliente(p.clientes)} · {destinoVisiblePedido(p) || p.destino || '—'}</p>
                </div>
                <div className="text-right ml-3 shrink-0">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${estaEnCamino(p) ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                    {p.estado || 'Pendiente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fila inferior: destinos + top clientes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h4 className="text-white font-bold mb-4">Top destinos <span className="text-slate-500 font-normal text-sm">({labelPeriodo})</span></h4>
          <div className="space-y-3">
            {destinosTop.length === 0 ? <p className="text-slate-500 text-sm">Sin datos en el período</p> : destinosTop.map(([label, count]) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 truncate pr-2">{label}</span>
                  <span className="text-white font-bold">{count}</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                    style={{ width: `${Math.max((count / (destinosTop[0]?.[1] || 1)) * 100, 4)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h4 className="text-white font-bold mb-4">Top clientes <span className="text-slate-500 font-normal text-sm">({labelPeriodo})</span></h4>
          <div className="space-y-3">
            {entregadosPorCliente.length === 0 ? <p className="text-slate-500 text-sm">Sin datos en el período</p> : entregadosPorCliente.map(c => (
              <div key={c.clave} className="flex items-center justify-between gap-2">
                <p className="text-slate-300 text-sm truncate">{c.clave}</p>
                <div className="text-right shrink-0">
                  <p className="text-white font-bold text-sm">{c.paquetes} paq.</p>
                  <p className="text-green-400 text-xs">{dinero(c.cobrado)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function esErrorConexionQB(msg) {
  const m = String(msg || '').toLowerCase()
  return m.includes('token') || m.includes('conexion') || m.includes('conectar') ||
    m.includes('realm') || m.includes('oauth') || m.includes('unauthorized') ||
    m.includes('expired') || m.includes('invalid_grant') || m.includes('no hay')
}

function QuickBooksModulo({ pedidos, onDatosActualizados, onVerPedido, modo = 'admin' }) {
  const [operacionQB, setOperacionQB] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [qbConectado, setQbConectado] = useState(true)
  const [busquedaQB, setBusquedaQB] = useState('')
  const [fechaDesdeFacturas, setFechaDesdeFacturas] = useState(
    () => localStorage.getItem('shipcore_qb_facturas_desde') || new Date().toISOString().slice(0, 10)
  )

  const llamarFuncion = async (nombre, body = {}) => {
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token
    const res = await fetch(`${supabaseUrl}/functions/v1/${nombre}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data?.error) throw new Error(data?.error || `Error ${res.status}`)
    return data
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const realmId = params.get('realmId')

    if (!code || !realmId) return

    const completarConexion = async () => {
      window.history.replaceState({}, document.title, window.location.pathname)
      setOperacionQB('callback')
      setError('')
      try {
        await llamarFuncion('quickbooks-callback', { code, realm_id: realmId })
        setMensaje('QuickBooks conectado correctamente.')
      } catch (e) {
        setError(e.message)
      } finally {
        setOperacionQB('')
      }
    }

    completarConexion()
  }, [])

  const sincronizarClientes = async () => {
    setOperacionQB('clientes')
    setError('')
    setMensaje('')
    try {
      const data = await llamarFuncion('quickbooks-sincronizar-clientes')
      const errores = Array.isArray(data.errores) && data.errores.length > 0
        ? ` Errores: ${data.errores.slice(0, 3).join(' | ')}`
        : ''
      setMensaje(`Clientes QuickBooks sincronizados. Creados: ${data.creados}. Actualizados: ${data.actualizados}. Leidos: ${data.total_quickbooks}. Sin nombre: ${data.sin_nombre || 0}. Sin direccion: ${data.sin_direccion || 0}. Sin coordenadas: ${data.sin_coordenadas || 0}.${errores}`)
      onDatosActualizados()
    } catch (e) {
      setError(e.message)
    } finally {
      setOperacionQB('')
    }
  }

  const sincronizarFacturas = async () => {
    setOperacionQB('facturas')
    setError('')
    setMensaje('')
    try {
      const fechaDesde = fechaDesdeFacturas || null
      if (fechaDesde) localStorage.setItem('shipcore_qb_facturas_desde', fechaDesde)
      else localStorage.removeItem('shipcore_qb_facturas_desde')
      const data = await llamarFuncion('quickbooks-sincronizar-facturas', { fecha_desde: fechaDesde })
      const errores = Array.isArray(data.errores) && data.errores.length > 0
        ? ` Errores: ${data.errores.slice(0, 3).join(' | ')}`
        : ''
      if (data.sync_inicializado) {
        setMensaje(data.mensaje || 'QuickBooks quedo listo. Las facturas viejas no se importaron.')
      } else {
        const ignoradas = data.facturas_ignoradas_por_fecha ? ` Ignoradas por fecha: ${data.facturas_ignoradas_por_fecha}.` : ''
        setMensaje(`Facturas QuickBooks sincronizadas. Leidas: ${data.total_quickbooks}. Conectadas: ${data.facturas_conectadas}. Paquetes creados: ${data.paquetes_creados}. Paquetes actualizados: ${data.paquetes_actualizados}. Clientes nuevos: ${data.clientes_creados}. Sin cliente: ${data.facturas_sin_cliente || 0}. Sin direccion: ${data.clientes_sin_direccion || 0}. Sin coordenadas: ${data.clientes_sin_coordenadas || 0}. Adjuntos: ${data.adjuntos_encontrados || 0}. Adjuntos sin imagen: ${data.adjuntos_sin_imagen || 0}.${ignoradas}${errores}`)
      }
      onDatosActualizados()
    } catch (e) {
      setError(e.message)
      if (esErrorConexionQB(e.message)) setQbConectado(false)
    } finally {
      setOperacionQB('')
    }
  }

  const reconectarQuickBooks = async () => {
    setOperacionQB('reconectar')
    setError('')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('Sesion expirada.')
      const res = await fetch(`${supabaseUrl}/functions/v1/quickbooks-auth-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.error) throw new Error(data?.error || 'No se pudo obtener la URL de QuickBooks')
      window.location.href = data.url
    } catch (e) {
      setError(e.message)
      setOperacionQB('')
    }
  }

  // NOTA: se quito el boton "Limpiar pedidos QB" y su funcion. Borraba TODOS los
  // pedidos venidos de QuickBooks junto con su historial y comprobantes de entrega,
  // protegido solo por un window.confirm. Sin respaldos, un clic no tenia vuelta atras.
  // La Edge Function quickbooks-reiniciar-pedidos sigue existiendo para uso manual.

  const pendientes = pedidos.filter((p) => estadoQuickBooksPedido(p) === 'Sin factura')
  const conectados = pedidos.filter((p) => estadoQuickBooksPedido(p) !== 'Sin factura')
  const facturasConectadas = agruparFacturasQuickBooks(conectados)
  const pagados = conectados.filter((p) => estadoQuickBooksPedido(p) === 'Pagado')
  const pendientesQB = conectados.filter((p) => estadoQuickBooksPedido(p) === 'Pendiente')
  const conAdjuntos = conectados.filter((p) => adjuntosQuickBooksPedido(p).length > 0)
  const filtroQB = textoNormalizado(busquedaQB)
  const pedidosQuickBooks = pedidos.filter((pedido) => {
    if (!filtroQB) return true
    return [
      pedido.tracking,
      pedido.quickbooks_invoice_number,
      pedido.quickbooks_invoice_id,
      nombreCompletoCliente(pedido.clientes),
      pedido.categoria,
      pedido.quickbooks_line_item_name,
      pedido.notas,
      destinoVisiblePedido(pedido),
      pedido.estado,
      estadoQuickBooksPedido(pedido),
    ].map((valor) => textoNormalizado(valor)).join(' ').includes(filtroQB)
  })

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-white font-bold text-lg">QuickBooks Production</h3>
          <p className="text-slate-500 text-sm">
            {modo === 'asistente'
              ? 'Panel operativo para cotizar, sincronizar facturas, revisar pedidos y mandar WhatsApp'
              : 'Sincroniza clientes, facturas y paquetes desde QuickBooks real'}
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-3">
          <button onClick={sincronizarClientes} disabled={operacionQB === 'clientes'}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50">
            {operacionQB === 'clientes' ? 'Sincronizando clientes...' : 'Sincronizar clientes'}
          </button>
          <button onClick={sincronizarFacturas} disabled={operacionQB === 'facturas'}
            className="bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50">
            {operacionQB === 'facturas' ? 'Sincronizando facturas...' : 'Sincronizar facturas'}
          </button>
          {modo === 'admin' && (
            <>
              {!qbConectado && (
                <button onClick={reconectarQuickBooks} disabled={!!operacionQB}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50">
                  {operacionQB === 'reconectar' ? 'Redirigiendo...' : '⚠ Conectar QuickBooks'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {mensaje && <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4 mb-4 text-sm">{mensaje}</div>}
      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-4 text-sm">{error}</div>}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="text-slate-400 text-xs font-bold uppercase">Traer facturas desde</label>
            <input
              type="date"
              value={fechaDesdeFacturas}
              onChange={(e) => setFechaDesdeFacturas(e.target.value)}
              className="w-full mt-1 p-3 bg-slate-950 text-white rounded-xl border border-slate-700 focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <p className="text-slate-500 text-xs md:max-w-xl">
            Normalmente el sync es automatico. Si se perdio el historial, pon una fecha antigua (ej. 01/01/2026) y sincroniza — recupera todo: estados, reportes y paquetes entregados. Los datos de ShipCore nunca se borran.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Facturas conectadas', value: facturasConectadas.length, color: 'text-blue-400' },
          { label: 'Paquetes QB', value: conectados.length, color: 'text-cyan-400' },
          { label: 'Pendientes QB', value: pendientesQB.length, color: 'text-yellow-400' },
          { label: 'Pagados QB', value: pagados.length, color: 'text-green-400' },
          { label: 'Con adjuntos', value: conAdjuntos.length, color: 'text-purple-400' },
          { label: 'Sin factura', value: pendientes.length, color: 'text-slate-200' },
        ].map((card) => (
          <div key={card.label} className="bg-slate-900 rounded-xl border border-slate-800 p-4">
            <p className="text-slate-400 text-xs">{card.label}</p>
            <p className={`${card.color} text-2xl font-black`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 mb-6">
        <p className="text-blue-300 font-bold text-sm mb-2">Formato para traer instrucciones desde QuickBooks</p>
        <p className="text-slate-300 text-sm font-mono bg-slate-950/70 rounded-xl p-3 overflow-x-auto">
          ENTREGA ROATAN: Yate | RECIBE: Juan Perez | IDENTIDAD: 0801... | TELEFONO: 9999-9999
        </p>
        <p className="text-blue-200/70 text-xs mt-2">Producto/Servicio se guarda como categoria o servicio. Descripcion se guarda como productos/contenido del paquete. Mensaje de factura y notas se usan para instrucciones operativas.</p>
      </div>

      {modo === 'asistente' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6">
          <p className="text-white font-bold text-sm mb-2">Trabajo diario de asistente</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-950/70 rounded-xl p-3 text-slate-300">1. Crear o revisar la factura en QuickBooks.</div>
            <div className="bg-slate-950/70 rounded-xl p-3 text-slate-300">2. Sincronizar facturas en ShipCore.</div>
            <div className="bg-slate-950/70 rounded-xl p-3 text-slate-300">3. Abrir el pedido y confirmar destino, QR y detalle.</div>
            <div className="bg-slate-950/70 rounded-xl p-3 text-slate-300">4. Enviar WhatsApp con tracking y estado.</div>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h4 className="text-white font-bold">Pedidos sincronizados desde QuickBooks</h4>
          <p className="text-slate-500 text-xs mt-1">Cada linea de QuickBooks se convierte en paquete; si cantidad es mayor a 1, se crean codigos consecutivos.</p>
          <input
            type="text"
            value={busquedaQB}
            onChange={(e) => setBusquedaQB(e.target.value)}
            placeholder="Buscar factura, cliente, tracking, destino, categoria o contenido..."
            className="w-full mt-4 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-400"
          />
        </div>
        <div className="overflow-x-auto">
        <table className="w-full min-w-max">
          <thead>
            <tr className="text-slate-500 text-xs uppercase border-b border-slate-800">
              <th className="text-left p-4">Codigo</th>
              <th className="text-left p-4">Cliente</th>
              <th className="text-left p-4">Factura QB</th>
              <th className="text-left p-4">Categoria QB</th>
              <th className="text-left p-4">Productos / contenido</th>
              <th className="text-left p-4">Destino</th>
              <th className="text-left p-4">Estado QB</th>
              <th className="text-left p-4">Total</th>
              <th className="text-left p-4">Saldo QB</th>
              <th className="text-left p-4">Accion</th>
            </tr>
          </thead>
          <tbody>
            {pedidosQuickBooks.length === 0 ? (
              <tr><td colSpan="10" className="p-8 text-center text-slate-400">No hay pedidos con esos filtros</td></tr>
            ) : pedidosQuickBooks.slice(0, 80).map((pedido) => {
              const estado = estadoQuickBooksPedido(pedido)
              return (
                <tr key={pedido.id} className="border-b border-slate-800">
                  <td className="p-4 text-white font-mono font-bold text-sm">{pedido.tracking}</td>
                  <td className="p-4 text-white text-sm">{nombreCompletoCliente(pedido.clientes)}</td>
                  <td className="p-4 text-slate-400 text-sm">QB {pedido.quickbooks_invoice_number || '-'}</td>
                  <td className="p-4 text-slate-300 text-sm font-bold">{pedido.categoria || pedido.quickbooks_line_item_name || '-'}</td>
                  <td className="p-4 text-slate-400 text-sm">{pedido.notas || '-'}</td>
                  <td className="p-4 text-blue-300 text-sm max-w-xs">
                    <p className="truncate" title={destinoVisiblePedido(pedido)}>{destinoVisiblePedido(pedido) || '-'}</p>
                  </td>
                  <td className="p-4"><span className={`px-2 py-1 rounded-full text-xs font-bold ${badgeQuickBooks(estado)}`}>{estado}</span></td>
                  <td className="p-4 text-white text-sm font-bold">${Number(pedido.total || 0).toFixed(2)}</td>
                  <td className="p-4 text-yellow-400 text-sm font-bold">${Number(pedido.quickbooks_balance || 0).toFixed(2)}</td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button onClick={() => onVerPedido?.(pedido)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-bold">
                        Ver pedido
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}

function PagosQuickBooksView({ pedidos }) {
  const [busquedaPago, setBusquedaPago] = useState('')
  const facturasBase = agruparFacturasQuickBooks(pedidos.filter((p) =>
    p.quickbooks_invoice_id || p.quickbooks_invoice_number || Number(p.quickbooks_balance ?? p.total ?? 0) > 0
  ))
  const filtroPago = textoNormalizado(busquedaPago)
  const facturas = facturasBase.filter((factura) => {
    if (!filtroPago) return true
    const textoFactura = [
      factura.numero,
      factura.cliente,
      factura.telefono,
      factura.estado,
      ...factura.paquetes.flatMap((pedido) => [
        pedido.tracking,
        pedido.estado,
        pedido.categoria,
        pedido.quickbooks_line_item_name,
        pedido.notas,
        destinoVisiblePedido(pedido),
        pedido.destino,
        pedido.quickbooks_invoice_number,
      ]),
    ].map((valor) => textoNormalizado(valor)).join(' ')
    return textoFactura.includes(filtroPago)
  })
  const pendientes = facturas.filter((factura) => factura.balance > 0)
  const cerradas = facturas.filter((factura) => factura.balance <= 0 && factura.total > 0)
  const totalPendiente = pendientes.reduce((s, factura) => s + factura.balance, 0)
  const totalCobrado = facturas.reduce((s, factura) => s + Number(factura.cobrado || 0), 0)
  const totalFacturado = facturas.reduce((s, factura) => s + factura.total, 0)
  const facturasConAbono = pendientes.filter((factura) => factura.cobrado > 0)
  const clientesConSaldo = new Set(pendientes.map((factura) => factura.quickbooks_customer_id || factura.cliente)).size
  const paquetesVinculados = facturas.reduce((s, factura) => s + factura.paquetes.length, 0)

  const imprimirReportePagos = () => {
    const filas = (lista) => lista.map((factura) => `
      <tr>
        <td>QB ${escapeHtml(factura.numero)}</td>
        <td>${escapeHtml(factura.cliente || '-')}</td>
        <td>${factura.paquetes.length}</td>
        <td>${dineroApp(factura.total)}</td>
        <td>${dineroApp(factura.cobrado)}</td>
        <td>${dineroApp(factura.balance)}</td>
        <td>${escapeHtml(factura.estado || '-')}</td>
      </tr>
    `).join('')
    const ventana = window.open('', '_blank', 'width=980,height=720')
    if (!ventana) return
    ventana.document.write(`
      <html>
        <head>
          <title>Reporte de pagos QuickBooks</title>
          <style>
            body{font-family:Arial,sans-serif;color:#0f172a;margin:28px}
            h1{margin:0 0 4px;font-size:24px}
            h2{margin:28px 0 10px;font-size:16px}
            .muted{color:#64748b}
            .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:20px 0}
            .card{border:1px solid #cbd5e1;border-radius:10px;padding:12px}
            .label{font-size:11px;color:#64748b;text-transform:uppercase}
            .value{font-size:20px;font-weight:800;margin-top:4px}
            table{width:100%;border-collapse:collapse;font-size:12px}
            th,td{border-bottom:1px solid #e2e8f0;text-align:left;padding:9px}
            th{background:#f1f5f9;color:#334155}
            @media print{button{display:none}}
          </style>
        </head>
        <body>
          <button onclick="window.print()">Imprimir</button>
          <h1>Reporte de pagos QuickBooks</h1>
          <p class="muted">Prime Value & Logistics - ${new Date().toLocaleString('es-HN')}</p>
          <div class="grid">
            <div class="card"><div class="label">Total facturado</div><div class="value">${dineroApp(totalFacturado)}</div></div>
            <div class="card"><div class="label">Cobrado QuickBooks</div><div class="value">${dineroApp(totalCobrado)}</div></div>
            <div class="card"><div class="label">Balance pendiente</div><div class="value">${dineroApp(totalPendiente)}</div></div>
            <div class="card"><div class="label">Paquetes vinculados</div><div class="value">${paquetesVinculados}</div></div>
          </div>
          <h2>Facturas pendientes</h2>
          <table><thead><tr><th>Factura</th><th>Cliente</th><th>Paquetes</th><th>Total</th><th>Cobrado</th><th>Saldo</th><th>QB</th></tr></thead><tbody>${filas(pendientes) || '<tr><td colspan="7">Sin pendientes</td></tr>'}</tbody></table>
          <h2>Facturas pagadas / cerradas</h2>
          <table><thead><tr><th>Factura</th><th>Cliente</th><th>Paquetes</th><th>Total</th><th>Cobrado</th><th>Saldo</th><th>QB</th></tr></thead><tbody>${filas(cerradas) || '<tr><td colspan="7">Sin cerradas</td></tr>'}</tbody></table>
        </body>
      </html>
    `)
    ventana.document.close()
    ventana.focus()
  }

  const facturaCard = (factura, color = 'red') => (
    <div key={factura.key} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${color === 'green' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {factura.cliente?.charAt(0) || '?'}
          </div>
          <div>
            <p className="text-white font-bold">{factura.cliente}</p>
            <p className="text-slate-400 text-sm">Factura QB {factura.numero}</p>
            <p className="text-slate-500 text-xs">{factura.paquetes.length} paquete(s) vinculados</p>
          </div>
        </div>
        <div className="text-left md:text-right">
          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${color === 'green' ? 'bg-green-500/20 text-green-400' : factura.cobrado > 0 ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
            {color === 'green' ? 'Pagada / cerrada' : factura.cobrado > 0 ? 'Con abono' : 'Pendiente'}
          </span>
          <p className={`font-black text-lg mt-2 ${color === 'green' ? 'text-green-400' : 'text-red-400'}`}>{dineroApp(factura.balance)}</p>
          <p className="text-slate-500 text-xs">Saldo pendiente</p>
        </div>
      </div>
      {factura.balance > 0 && factura.cobrado > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">
            <p className="text-green-300 text-xs font-bold">Abonado</p>
            <p className="text-green-400 font-black">{dineroApp(factura.cobrado)}</p>
          </div>
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            <p className="text-red-300 text-xs font-bold">Falta</p>
            <p className="text-red-400 font-black">{dineroApp(factura.balance)}</p>
          </div>
        </div>
      )}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="bg-slate-900 rounded-lg px-3 py-2">
          <p className="text-slate-500 text-xs">Total factura</p>
          <p className="text-white font-black">{dineroApp(factura.total)}</p>
        </div>
        <div className="bg-slate-900 rounded-lg px-3 py-2">
          <p className="text-slate-500 text-xs">Cobrado QB</p>
          <p className="text-green-400 font-black">{dineroApp(factura.cobrado)}</p>
        </div>
        <div className="bg-slate-900 rounded-lg px-3 py-2">
          <p className="text-slate-500 text-xs">Estado QB</p>
          <p className="text-yellow-400 font-bold">{factura.estado || 'Pendiente'}</p>
        </div>
      </div>
      {color !== 'green' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {telefonoWhatsApp(factura.telefono) ? (
            <a
              href={`https://wa.me/${telefonoWhatsApp(factura.telefono)}?text=${encodeURIComponent(mensajeCobroFactura(factura))}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all"
            >
              WhatsApp cobro
            </a>
          ) : (
            <span className="inline-flex bg-slate-700 text-slate-400 px-4 py-2 rounded-lg text-sm font-bold">Sin telefono</span>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
        {factura.paquetes.map((pedido) => (
          <div key={pedido.id} className="bg-slate-900 rounded-lg px-3 py-2">
            <p className="text-white font-mono font-bold text-xs">{pedido.tracking}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className={`px-2 py-1 rounded-full text-[11px] font-bold ${badgeOperacion(pedido.estado)}`}>{pedido.estado}</span>
              <span className="text-slate-400 text-xs">{pedido.categoria || pedido.quickbooks_line_item_name || 'Categoria'}</span>
            </div>
            <p className="text-blue-300 text-xs mt-1 truncate">{destinoVisiblePedido(pedido) || pedido.destino || 'Sin destino'}</p>
            <p className="text-slate-500 text-xs">{pedido.estado} · {pedido.notas || pedido.quickbooks_line_item_name || 'Sin contenido'}</p>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div><h3 className="text-white font-bold text-lg">Control de Pagos QuickBooks</h3><p className="text-slate-500 text-sm">Facturas, balance y paquetes vinculados</p></div>
        <button onClick={imprimirReportePagos} className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-xl font-semibold transition-all">Imprimir reporte</button>
      </div>

      <div className="bg-slate-900 rounded-xl border border-slate-700 p-4 mb-6">
        <input
          type="text"
          value={busquedaPago}
          onChange={(e) => setBusquedaPago(e.target.value)}
          placeholder="Buscar factura, cliente, tracking, destino, contenido o estado..."
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Cobrado QuickBooks', value: dineroApp(totalCobrado), color: 'text-green-400' },
          { label: 'Balance pendiente', value: dineroApp(totalPendiente), color: 'text-red-400' },
          { label: 'Total facturado', value: dineroApp(totalFacturado), color: 'text-blue-400' },
          { label: 'Facturas pendientes', value: pendientes.length, color: 'text-yellow-400' },
          { label: 'Con abono', value: facturasConAbono.length, color: 'text-cyan-400' },
          { label: 'Clientes con saldo', value: clientesConSaldo, color: 'text-orange-400' },
        ].map((card) => (
          <div key={card.label} className="bg-slate-900 rounded-xl border border-slate-800 p-5">
            <p className="text-slate-400 text-sm">{card.label}</p>
            <p className={`text-3xl font-black mt-2 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 mb-6">
        <div className="p-5 border-b border-slate-800"><h3 className="text-red-400 font-bold">Facturas pendientes</h3></div>
        <div className="p-5 space-y-3">
          {pendientes.length === 0 ? <p className="text-slate-400 text-sm text-center py-6">No hay facturas pendientes con esos filtros</p> : pendientes.map((factura) => facturaCard(factura, 'red'))}
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800">
        <div className="p-5 border-b border-slate-800"><h3 className="text-green-400 font-bold">Facturas pagadas / cerradas</h3></div>
        <div className="p-5 space-y-3">
          {cerradas.length === 0 ? <p className="text-slate-400 text-sm text-center py-6">No hay facturas cerradas con esos filtros</p> : cerradas.map((factura) => facturaCard(factura, 'green'))}
        </div>
      </div>
    </div>
  )
}

function ClientesSeccion({ clientes, onClienteCreado, busquedaCliente, setBusquedaCliente, pedidos, onLoteQR, onVerPedido }) {
  const [mostrarForm, setMostrarForm] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [form, setForm] = useState({ nombre: '', apellido: '', telefono: '', email: '', direccion: '' })
  const [clienteEditando, setClienteEditando] = useState(null)
  const [clienteHistorial, setClienteHistorial] = useState(null)
  const [ubicacionEditando, setUbicacionEditando] = useState(null)
  const [recepcionCliente, setRecepcionCliente] = useState(null)
  const [recepcionSeleccionados, setRecepcionSeleccionados] = useState([])
  const [ubicacionForm, setUbicacionForm] = useState({ direccion: '', latitud: '', longitud: '' })
  const [editForm, setEditForm] = useState({ nombre: '', telefono: '', email: '', direccion: '' })

  const generarCodigo = (nombre, apellido) => {
    const ini = (nombre.charAt(0) + apellido.charAt(0)).toUpperCase()
    const num = (clientes.length + 1).toString().padStart(3, '0')
    return `${ini}-${num}`
  }
const guardarCliente = async () => {
  if (!form.nombre.trim() || !form.apellido.trim()) {
    alert('Nombre y apellido son obligatorios')
    return
  }

  setGuardando(true)

  let latitud = null
  let longitud = null

  try {
    if (form.direccion.trim()) {
      const coords = await geocodificarDireccionCliente(form.direccion.trim())

      if (!coords) {
        alert('No encontré esa dirección. Escríbela igual como sale en el mapa.')
        setGuardando(false)
        return
      }

      latitud = coords.latitud
      longitud = coords.longitud
    }

    const { error } = await supabase.from('clientes').insert({
      nombre: `${form.nombre.trim()} ${form.apellido.trim()}`,
      telefono: form.telefono.trim(),
      email: form.email.trim(),
      direccion: form.direccion.trim(),
      latitud,
      longitud,
    })

    if (error) {
      alert('Error: ' + error.message)
      setGuardando(false)
      return
    }

    setForm({
      nombre: '',
      apellido: '',
      telefono: '',
      email: '',
      direccion: '',
    })

    onClienteCreado()
  } catch (error) {
    alert('No pude guardar el cliente. Revisa internet e intenta de nuevo.')
  }

  setGuardando(false)
}






  const clientesFiltrados = clientes.filter((cliente) => {
    const busqueda = textoNormalizado(busquedaCliente)
    const pedidosCliente = pedidos.filter((pedido) => pedido.cliente_id === cliente.id)
    const texto = [
      nombreCompletoCliente(cliente),
      cliente.nombre,
      cliente.apellido,
      cliente.email,
      cliente.telefono,
      cliente.direccion,
      cliente.quickbooks_display_name,
      cliente.quickbooks_company_name,
      ...pedidosCliente.flatMap((pedido) => [
        pedido.tracking,
        pedido.quickbooks_invoice_number,
        pedido.quickbooks_invoice_id,
        pedido.notas,
        pedido.categoria,
        pedido.quickbooks_line_item_name,
        destinoVisiblePedido(pedido),
      ]),
    ].map((valor) => textoNormalizado(valor)).join(' ')
    return !busqueda || texto.includes(busqueda)
  })

  const eliminarCliente = async (cliente, pedidosCliente) => {
    if (pedidosCliente.length > 0) {
      alert('Este cliente tiene pedidos. Borra o mueve esos pedidos antes de eliminar el cliente.')
      return
    }

    if (!window.confirm(`Eliminar a ${cliente.nombre}? Esto solo lo borra de ShipCore, no de QuickBooks.`)) return

    try {
      await llamarFuncionShipCore('eliminar-cliente', { cliente_id: cliente.id })
      onClienteCreado()
    } catch (error) {
      alert(error.message)
    }
  }

  const abrirEditarCliente = (cliente) => {
    setClienteEditando(cliente)
    setEditForm({
      nombre: cliente.nombre || '',
      telefono: cliente.telefono || '',
      email: cliente.email || '',
      direccion: cliente.direccion || '',
    })
  }

  const guardarEdicionCliente = async () => {
    if (!clienteEditando?.id) return
    setGuardando(true)
    let coords = null
    try {
      if (editForm.direccion.trim()) coords = await geocodificarDireccionCliente(editForm.direccion.trim())
      const { error } = await supabase.from('clientes').update({
        nombre: editForm.nombre.trim(),
        telefono: editForm.telefono.trim(),
        email: editForm.email.trim(),
        direccion: editForm.direccion.trim(),
        ...(coords ? { latitud: coords.latitud, longitud: coords.longitud } : {}),
      }).eq('id', clienteEditando.id)
      if (error) throw error
      setClienteEditando(null)
      onClienteCreado()
    } catch (error) {
      alert(error.message || 'No pude guardar los cambios.')
    }
    setGuardando(false)
  }

  const abrirUbicacion = (cliente) => {
    setUbicacionEditando(cliente)
    setUbicacionForm({
      direccion: cliente.direccion || '',
      latitud: cliente.latitud || '',
      longitud: cliente.longitud || '',
    })
  }

  const buscarUbicacion = async () => {
    if (!ubicacionForm.direccion.trim()) return
    setGuardando(true)
    try {
      const coords = await geocodificarDireccionCliente(ubicacionForm.direccion.trim())
      if (!coords) alert('No encontre coordenadas para esa direccion.')
      else setUbicacionForm((actual) => ({ ...actual, latitud: coords.latitud, longitud: coords.longitud }))
    } catch (error) {
      alert('No pude buscar esa ubicacion.')
    }
    setGuardando(false)
  }

  const guardarUbicacion = async () => {
    if (!ubicacionEditando?.id) return
    const latitud = Number(ubicacionForm.latitud)
    const longitud = Number(ubicacionForm.longitud)
    if (Number.isNaN(latitud) || Number.isNaN(longitud)) {
      alert('Coordenadas invalidas.')
      return
    }
    setGuardando(true)
    const { error } = await supabase.from('clientes').update({
      direccion: ubicacionForm.direccion.trim(),
      latitud,
      longitud,
    }).eq('id', ubicacionEditando.id)
    setGuardando(false)
    if (error) {
      alert(error.message)
      return
    }
    setUbicacionEditando(null)
    onClienteCreado()
  }

  const abrirRecepcionMiami = (cliente, pedidosSinEnviar) => {
    setRecepcionCliente({ ...cliente, pedidosSinEnviar })
    setRecepcionSeleccionados(pedidosSinEnviar.filter((pedido) => !pedido.qr_generado_at).map((pedido) => pedido.id))
  }

  const toggleRecepcion = (pedidoId) => {
    setRecepcionSeleccionados((actuales) =>
      actuales.includes(pedidoId)
        ? actuales.filter((id) => id !== pedidoId)
        : [...actuales, pedidoId]
    )
  }

  const confirmarRecepcionMiami = async () => {
    if (!recepcionCliente || recepcionSeleccionados.length === 0) return

    setGuardando(true)
    const seleccionados = recepcionCliente.pedidosSinEnviar.filter((pedido) => recepcionSeleccionados.includes(pedido.id))
    const qrGeneradoAt = new Date().toISOString()
    const { error } = await supabase
      .from('pedidos')
      .update({ estado: 'Recibido Miami', qr_generado_at: qrGeneradoAt })
      .in('id', recepcionSeleccionados)

    if (!error) {
      await supabase.from('historial_estados').insert(seleccionados.map((pedido) => ({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: 'Recibido Miami',
        notas: 'Recepcion Miami rapida desde cliente',
      })))
    }

    setGuardando(false)
    if (error) {
      alert(error.message)
      return
    }

    setRecepcionCliente(null)
    setRecepcionSeleccionados([])
    onClienteCreado()
      onLoteQR({
      id: `${recepcionCliente.id}-miami-${Date.now()}`,
      nombre: `${recepcionCliente.nombre} - Recibido Miami`,
      pedidos: seleccionados.map((pedido) => ({ ...pedido, estado: 'Recibido Miami', qr_generado_at: qrGeneradoAt })),
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h3 className="text-white font-bold text-lg">Clientes</h3><p className="text-slate-500 text-sm">{clientes.length} clientes registrados</p></div>
        <button onClick={() => setMostrarForm(true)} className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg shadow-green-500/20"><span>+</span> Nuevo Cliente</button>
      </div>
      <div className="relative mb-6">
        <span className="absolute left-4 top-3.5 text-slate-500">🔍</span>
        <input type="text" placeholder="Buscar por nombre, email o teléfono..." value={busquedaCliente}
          onChange={(e) => setBusquedaCliente(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-slate-900 text-white rounded-xl border border-slate-700 focus:border-green-400 focus:outline-none" />
      </div>
      {clientesFiltrados.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-4">👥</p>
          <p className="text-white font-bold text-lg">No hay clientes aún</p>
          <button onClick={() => setMostrarForm(true)} className="mt-6 bg-green-500 text-white px-8 py-3 rounded-xl font-bold">+ Agregar Cliente</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {clientesFiltrados.map((cliente) => {
            const pedidosCliente = pedidos.filter(p => p.cliente_id === cliente.id)
            const pedidosSinEnviar = pedidosCliente.filter(pedidoPendienteDeEnviar)
            const pedidosEnViaje = pedidosCliente.filter((pedido) => pedidoYaSalio(pedido) && textoNormalizado(pedido.estado) !== 'entregado')
            const pedidosEntregados = pedidosCliente.filter((pedido) => textoNormalizado(pedido.estado) === 'entregado')
            const totalDebe = pedidosCliente
              .reduce((s, p) => s + saldoPendientePedido(p), 0)
            return (
              <div key={cliente.id} className="bg-slate-900 rounded-2xl border border-slate-800 p-5 hover:border-slate-700 transition-all">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 bg-green-500/20 rounded-full flex items-center justify-center text-green-400 font-bold text-lg">{nombreCompletoCliente(cliente)?.charAt(0).toUpperCase()}</div>
                  <div>
                    <p className="text-white font-semibold">{nombreCompletoCliente(cliente)}</p>
                    <p className="text-slate-500 text-xs">{cliente.email || 'Sin email'}</p>
                  </div>
                </div>
                <div className="space-y-2 mb-4 text-sm">
                  {cliente.telefono && <div className="flex justify-between"><span className="text-slate-500">📱</span><span className="text-white">{cliente.telefono}</span></div>}
                  {cliente.direccion && <div className="flex justify-between"><span className="text-slate-500">📍</span><span className="text-white text-right">{cliente.direccion}</span></div>}
                  <div className="flex justify-between"><span className="text-slate-500">📦 Pedidos</span><span className="text-white font-bold">{pedidosCliente.length}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Nuevos sin enviar</span><span className="text-yellow-400 font-bold">{pedidosSinEnviar.length}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">En viaje</span><span className="text-blue-400 font-bold">{pedidosEnViaje.length}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Entregados</span><span className="text-green-400 font-bold">{pedidosEntregados.length}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">💰 Pendiente</span><span className={`font-bold ${totalDebe > 0 ? 'text-red-400' : 'text-green-400'}`}>{totalDebe > 0 ? `$${totalDebe.toFixed(2)}` : 'Al día ✅'}</span></div>
                </div>
                <div className="space-y-1">
                  {cliente.latitud && cliente.longitud && (
                    <a href={`https://maps.google.com/?q=${cliente.latitud},${cliente.longitud}`} target="_blank" rel="noreferrer"
                      className="block w-full bg-slate-800 hover:bg-blue-500/20 text-slate-400 hover:text-blue-400 py-2 rounded-lg text-xs transition-all text-center">Ver mapa</a>
                  )}
                  <button onClick={() => abrirUbicacion(cliente)}
                    className="w-full bg-slate-800 hover:bg-yellow-500/20 text-slate-400 hover:text-yellow-400 py-2 rounded-lg text-xs transition-all">
                    Corregir ubicacion
                  </button>
                  <button onClick={() => abrirEditarCliente(cliente)}
                    className="w-full bg-slate-800 hover:bg-green-500/20 text-slate-400 hover:text-green-400 py-2 rounded-lg text-xs transition-all">
                    Editar cliente
                  </button>
                  <button onClick={() => setClienteHistorial(cliente)}
                    className="w-full bg-slate-800 hover:bg-indigo-500/20 text-slate-400 hover:text-indigo-400 py-2 rounded-lg text-xs transition-all">
                    Ver historial del cliente
                  </button>
                  {cliente.telefono && pedidosCliente.length > 0 && (
                    <a href={`https://wa.me/${cliente.telefono.replace(/\D/g,'')}?text=${encodeURIComponent(estadoClienteWhatsApp(cliente, pedidosCliente))}`} target="_blank" rel="noreferrer"
                      className="block w-full bg-green-500/10 hover:bg-green-500/20 text-green-400 py-2 rounded-lg text-xs font-bold transition-all text-center">
                      Estado paquetes WhatsApp
                    </a>
                  )}
                  {pedidosSinEnviar.length > 0 && (
                    <button onClick={() => abrirRecepcionMiami(cliente, pedidosSinEnviar)}
                      className="w-full bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-2 rounded-lg text-xs font-bold transition-all">
                      Recibir Miami + QR discretos ({pedidosSinEnviar.length})
                    </button>
                  )}
                  {cliente.telefono && (
                    <a href={`https://wa.me/${cliente.telefono.replace(/\D/g,'')}`} target="_blank" rel="noreferrer"
                      className="block w-full bg-slate-800 hover:bg-green-500/20 text-slate-400 hover:text-green-400 py-2 rounded-lg text-xs transition-all text-center">📱 WhatsApp</a>
                  )}
                  <button onClick={() => eliminarCliente(cliente, pedidosCliente)}
                    disabled={pedidosCliente.length > 0}
                    title={pedidosCliente.length > 0 ? 'No se puede eliminar un cliente con pedidos activos o historicos.' : 'Eliminar cliente de ShipCore'}
                    className={`w-full py-2 rounded-lg text-xs transition-all ${
                      pedidosCliente.length > 0
                        ? 'bg-slate-800/60 text-slate-600 cursor-not-allowed'
                        : 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                    }`}>
                    {pedidosCliente.length > 0 ? 'No eliminable: tiene pedidos' : 'Eliminar de ShipCore'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {mostrarForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-white font-bold text-lg">👤 Nuevo Cliente</h3>
              <button onClick={() => setMostrarForm(false)} className="text-slate-400 text-2xl">×</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-slate-400 text-sm">Nombre *</label>
                  <input type="text" placeholder="Denis" value={form.nombre} onChange={(e) => setForm({...form, nombre: e.target.value})}
                    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" /></div>
                <div><label className="text-slate-400 text-sm">Apellido *</label>
                  <input type="text" placeholder="Colón" value={form.apellido} onChange={(e) => setForm({...form, apellido: e.target.value})}
                    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" /></div>
              </div>
              {form.nombre && form.apellido && (
                <div className="bg-slate-800 rounded-lg p-2 text-center">
                  <p className="text-slate-400 text-xs">Código del cliente</p>
                  <p className="text-green-400 font-bold font-mono">{generarCodigo(form.nombre, form.apellido)}</p>
                </div>
              )}
             <div><label className="text-slate-400 text-sm">Teléfono (con código de país)</label>
  <input type="text" placeholder="+50498765432" value={form.telefono} onChange={(e) => setForm({...form, telefono: e.target.value})}
    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" /></div>

<div><label className="text-slate-400 text-sm">Email</label>
  <input type="email" placeholder="cliente@email.com" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" /></div>

<div><label className="text-slate-400 text-sm">Dirección de entrega</label>
  <input type="text" placeholder="Escríbela igual como sale en el mapa" value={form.direccion} onChange={(e) => setForm({...form, direccion: e.target.value})}
    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
  <p className="text-slate-500 text-xs mt-1">Ej: Camp Bay, José Santos Guardiola, Islas de la Bahía, Honduras</p>
</div>


<div className="flex gap-3 pt-2">
  <button onClick={() => setMostrarForm(false)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl">Cancelar</button>
  <button onClick={guardarCliente} disabled={guardando} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl disabled:opacity-50">
    {guardando ? '⏳ Guardando...' : '✅ Guardar Cliente'}
  </button>
</div>

            </div>
          </div>
        </div>
      )}
      {clienteEditando && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white font-bold text-lg">Editar cliente</h3>
              <button onClick={() => setClienteEditando(null)} className="text-slate-400 text-2xl">x</button>
            </div>
            <div className="space-y-3">
              <input value={editForm.nombre} onChange={(e) => setEditForm({...editForm, nombre: e.target.value})} placeholder="Nombre" className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700" />
              <input value={editForm.telefono} onChange={(e) => setEditForm({...editForm, telefono: e.target.value})} placeholder="Telefono" className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700" />
              <input value={editForm.email} onChange={(e) => setEditForm({...editForm, email: e.target.value})} placeholder="Email" className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700" />
              <textarea value={editForm.direccion} onChange={(e) => setEditForm({...editForm, direccion: e.target.value})} placeholder="Direccion" className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700 min-h-24" />
              <div className="flex gap-3">
                <button onClick={() => setClienteEditando(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl">Cancelar</button>
                <button onClick={guardarEdicionCliente} disabled={guardando} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl disabled:opacity-50">Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {ubicacionEditando && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-white font-bold text-lg">Corregir ubicacion</h3>
                <p className="text-slate-500 text-xs">{ubicacionEditando.nombre}</p>
              </div>
              <button onClick={() => setUbicacionEditando(null)} className="text-slate-400 text-2xl">x</button>
            </div>
            <div className="space-y-3">
              <textarea value={ubicacionForm.direccion} onChange={(e) => setUbicacionForm({...ubicacionForm, direccion: e.target.value})} placeholder="Direccion" className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700 min-h-24" />
              <button onClick={buscarUbicacion} disabled={guardando} className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">Buscar coordenadas</button>
              <div className="grid grid-cols-2 gap-3">
                <input value={ubicacionForm.latitud} onChange={(e) => setUbicacionForm({...ubicacionForm, latitud: e.target.value})} placeholder="Latitud" className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700" />
                <input value={ubicacionForm.longitud} onChange={(e) => setUbicacionForm({...ubicacionForm, longitud: e.target.value})} placeholder="Longitud" className="p-3 bg-slate-800 text-white rounded-lg border border-slate-700" />
              </div>
              {ubicacionForm.latitud && ubicacionForm.longitud && (
                <a href={`https://maps.google.com/?q=${ubicacionForm.latitud},${ubicacionForm.longitud}`} target="_blank" rel="noreferrer" className="block text-center bg-slate-800 text-blue-400 py-3 rounded-xl">Ver mapa</a>
              )}
              <div className="flex gap-3">
                <button onClick={() => setUbicacionEditando(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl">Cancelar</button>
                <button onClick={guardarUbicacion} disabled={guardando} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl disabled:opacity-50">Guardar coordenadas</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {recepcionCliente && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4 overflow-auto py-8">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-white font-bold text-lg">Recibir Miami + QR discretos</h3>
                <p className="text-slate-500 text-sm">{recepcionCliente.nombre}</p>
              </div>
              <button onClick={() => setRecepcionCliente(null)} className="text-slate-400 text-2xl">x</button>
            </div>
            <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3 mb-4">
              <p className="text-cyan-400 text-sm">Selecciona los paquetes fisicos que llegaron. Los QR ya generados quedan deseleccionados por defecto, pero puedes marcarlos otra vez para reimprimir.</p>
            </div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-slate-400 text-sm">
                {recepcionSeleccionados.length} seleccionados de {recepcionCliente.pedidosSinEnviar.length}
                <span className="text-cyan-400 ml-2">
                  {recepcionCliente.pedidosSinEnviar.filter((pedido) => !pedido.qr_generado_at).length} faltan QR
                </span>
              </p>
              <button
                onClick={() => setRecepcionSeleccionados(
                  recepcionSeleccionados.length === recepcionCliente.pedidosSinEnviar.length
                    ? []
                    : recepcionCliente.pedidosSinEnviar
                        .filter((pedido) => !pedido.qr_generado_at)
                        .map((pedido) => pedido.id)
                )}
                className="bg-slate-800 text-slate-300 px-3 py-2 rounded-lg text-xs"
              >
                {recepcionSeleccionados.length === recepcionCliente.pedidosSinEnviar.length ? 'Quitar todos' : 'Seleccionar pendientes'}
              </button>
              <button
                onClick={() => setRecepcionSeleccionados(recepcionCliente.pedidosSinEnviar.map((pedido) => pedido.id))}
                className="bg-slate-800 text-slate-300 px-3 py-2 rounded-lg text-xs"
              >
                Seleccionar todos
              </button>
            </div>
            <div className="space-y-2 max-h-[50vh] overflow-y-auto mb-4">
              {recepcionCliente.pedidosSinEnviar.map((pedido) => (
                <label key={pedido.id} className="flex items-center gap-3 bg-slate-800 rounded-xl p-3 cursor-pointer">
                  <input type="checkbox" checked={recepcionSeleccionados.includes(pedido.id)} onChange={() => toggleRecepcion(pedido.id)} className="w-5 h-5 accent-green-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-mono font-bold">{pedido.tracking}</p>
                    <p className="text-slate-400 text-xs truncate">{pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Sin detalle'}</p>
                    {pedido.qr_generado_at && (
                      <p className="text-cyan-400 text-xs mt-1">QR ya generado</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold">${Number(pedido.total || 0).toFixed(2)}</p>
                    <p className="text-slate-500 text-xs">QB {pedido.quickbooks_invoice_number || '-'}</p>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setRecepcionCliente(null)} className="flex-1 bg-slate-800 text-slate-300 py-3 rounded-xl">Cancelar</button>
              <button onClick={confirmarRecepcionMiami} disabled={guardando || recepcionSeleccionados.length === 0} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl disabled:opacity-50">
                {guardando ? 'Guardando...' : 'Confirmar y abrir QR'}
              </button>
            </div>
          </div>
        </div>
      )}
      {clienteHistorial && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4 overflow-auto py-8">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-3xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-white font-bold text-lg">Historial del cliente</h3>
                <p className="text-slate-500 text-sm">{clienteHistorial.nombre}</p>
              </div>
              <button onClick={() => setClienteHistorial(null)} className="text-slate-400 text-2xl">x</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-400 text-xs">Pedidos</p><p className="text-white text-2xl font-bold">{pedidos.filter(p => p.cliente_id === clienteHistorial.id).length}</p></div>
              <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-400 text-xs">Saldo QuickBooks</p><p className="text-red-400 text-2xl font-bold">${pedidos.filter(p => p.cliente_id === clienteHistorial.id).reduce((s,p) => s + saldoPendientePedido(p), 0).toFixed(2)}</p></div>
              <div className="bg-slate-800 rounded-xl p-3"><p className="text-slate-400 text-xs">Telefono</p><p className="text-white font-bold">{clienteHistorial.telefono || '-'}</p></div>
            </div>
            <div className="space-y-2 max-h-[55vh] overflow-y-auto">
              {pedidos.filter(p => p.cliente_id === clienteHistorial.id).length === 0 ? (
                <p className="text-slate-400 text-center py-8">Este cliente no tiene pedidos.</p>
              ) : pedidos.filter(p => p.cliente_id === clienteHistorial.id).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).map((pedido) => (
                <button key={pedido.id} onClick={() => { setClienteHistorial(null); onVerPedido?.(pedido) }} className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl p-3 text-left">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-white font-mono font-bold">{pedido.tracking}</p>
                      <p className="text-slate-400 text-xs">{pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Sin detalle'}</p>
                      <p className="text-slate-500 text-xs">QB {pedido.quickbooks_invoice_number || '-'} - {destinoVisiblePedido(pedido) || '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-green-400 font-bold">${Number(pedido.quickbooks_invoice_total || pedido.total || 0).toFixed(2)}</p>
                      <p className="text-yellow-400 text-xs">Saldo ${saldoPendientePedido(pedido).toFixed(2)}</p>
                      <p className="text-slate-500 text-xs">{pedido.estado}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function MiamiSeccion({ pedidos, clientes = [], onDatosActualizados, onLoteQR, onVerPedido }) {
  const [busqueda, setBusqueda] = useState('')
  const [seleccionados, setSeleccionados] = useState([])
  const [guardando, setGuardando] = useState(false)
  const [grupoRevision, setGrupoRevision] = useState(null)
  // Escaneo en Miami. Las cajas que el cliente compra por su cuenta no existen en
  // el sistema, asi que escanearlas solo daba "no encontrado" y ahi se trababa.
  const [codigoEscaneo, setCodigoEscaneo] = useState('')
  const [mostrarCamara, setMostrarCamara] = useState(false)
  const [avisoEscaneo, setAvisoEscaneo] = useState('')
  const [codigoDesconocido, setCodigoDesconocido] = useState('')
  const [registro, setRegistro] = useState({ cliente_id: '', busquedaCliente: '', descripcion: '', peso: '' })

  const pedidosMiami = pedidos
    .filter((pedido) => {
      if (pedido.estado === 'Comprado') return true
      if (!pedido.qr_generado_at && pedidoPendienteDeEnviar(pedido)) return true
      if (pedido.estado === 'Recibido Miami' && pedido.qr_generado_at) {
        const horas = (Date.now() - new Date(pedido.qr_generado_at).getTime()) / 3600000
        return horas <= 36
      }
      return false
    })
    .filter((pedido) => {
      const texto = [
        pedido.tracking,
        pedido.quickbooks_invoice_number,
        pedido.quickbooks_invoice_id,
        pedido.notas,
        pedido.destino,
        destinoVisiblePedido(pedido),
        pedido.categoria,
        pedido.quickbooks_line_item_name,
        pedido.clientes?.telefono,
        pedido.clientes?.email,
        pedido.clientes?.direccion,
        nombreCompletoCliente(pedido.clientes),
      ].map((valor) => textoNormalizado(valor)).join(' ')
      return texto.includes(textoNormalizado(busqueda))
    })

  const grupos = pedidosMiami.reduce((acc, pedido) => {
    const key = `${pedido.cliente_id || 'sin-cliente'}-${pedido.quickbooks_invoice_number || pedido.destino || 'sin-factura'}`
    if (!acc[key]) acc[key] = []
    acc[key].push(pedido)
    return acc
  }, {})

  const toggleSeleccion = (pedidoId) => {
    setSeleccionados((actuales) =>
      actuales.includes(pedidoId)
        ? actuales.filter((id) => id !== pedidoId)
        : [...actuales, pedidoId]
    )
  }

  const seleccionarGrupo = (grupo) => {
    const idsGrupo = grupo.map((pedido) => pedido.id)
    const todosSeleccionados = idsGrupo.every((id) => seleccionados.includes(id))
    setSeleccionados((actuales) =>
      todosSeleccionados
        ? actuales.filter((id) => !idsGrupo.includes(id))
        : Array.from(new Set([...actuales, ...idsGrupo]))
    )
  }

  const mensajeListaRecepcion = (grupo) => {
    const primero = grupo[0] || {}
    const nombre = nombreCompletoCliente(primero.clientes)
    const destino = destinoVisiblePedido(primero)
    const lineas = grupo.map((pedido, index) => {
      const contenido = pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Sin descripcion'
      return `${index + 1}. ${pedido.tracking}\n   Contenido: ${contenido}\n   Destino: ${destinoVisiblePedido(pedido) || destino || '-'}\n   QR discreto: ${urlPublicaTracking(pedido.tracking)}`
    }).join('\n\n')

    return `Lista discreta para recepcion Miami\n\nCliente: ${nombre}\nFactura QB: ${primero.quickbooks_invoice_number || '-'}\nDestino general: ${destino || '-'}\nCantidad: ${grupo.length} paquete(s)\n\n${lineas}\n\nAl recibir fisicamente, pegar el QR ShipCore correcto y marcar Recibido Miami.`
  }

  const abrirWhatsAppLista = (grupo) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(mensajeListaRecepcion(grupo))}`, '_blank')
  }

  const imprimirQRIndividual = async (pedido) => {
    const ahora = new Date().toISOString()
    const debeMarcarRecibido = pedido.estado === 'Comprado'
    const actualizacion = debeMarcarRecibido
      ? { qr_generado_at: ahora, estado: 'Recibido Miami' }
      : { qr_generado_at: ahora }

    const { error } = await supabase
      .from('pedidos')
      .update(actualizacion)
      .eq('id', pedido.id)

    if (error) {
      alert(error.message)
      return
    }

    await supabase.from('historial_estados').insert({
      pedido_id: pedido.id,
      estado_anterior: pedido.estado,
      estado_nuevo: debeMarcarRecibido ? 'Recibido Miami' : pedido.estado,
      notas: debeMarcarRecibido ? 'QR impreso y marcado Recibido Miami' : 'QR discreto reimpreso en Recepcion Miami',
    })

    onLoteQR({
      id: `qr-${pedido.tracking}`,
      nombre: pedido.tracking,
      pedidos: [{ ...pedido, qr_generado_at: pedido.qr_generado_at || ahora }],
    })
    onDatosActualizados()
  }

  const limpiarEscaneo = () => {
    setCodigoEscaneo('')
    setCodigoDesconocido('')
    setRegistro({ cliente_id: '', busquedaCliente: '', descripcion: '', peso: '' })
  }

  const buscarCodigoEscaneado = (valorCrudo) => {
    const codigo = extraerTrackingDesdeQR(valorCrudo).trim()
    if (!codigo) return
    const encontrado = pedidos.find(
      (p) => String(p.tracking || '').toUpperCase() === codigo.toUpperCase()
    )
    setCodigoEscaneo('')
    if (encontrado) {
      setSeleccionados((actuales) =>
        actuales.includes(encontrado.id) ? actuales : [...actuales, encontrado.id]
      )
      setCodigoDesconocido('')
      setAvisoEscaneo(`${encontrado.tracking} seleccionado - ${nombreCompletoCliente(encontrado.clientes)}`)
      return
    }
    // No existe: en vez de un error sin salida, se ofrece crearlo aqui mismo.
    setAvisoEscaneo('')
    setCodigoDesconocido(codigo)
  }

  const registrarPaqueteEscaneado = async () => {
    if (!registro.cliente_id) { alert('Elegi de quien es el paquete'); return }
    setGuardando(true)
    const ahora = new Date().toISOString()
    const peso = parseFloat(registro.peso)
    const { data: creado, error } = await supabase
      .from('pedidos')
      .insert({
        cliente_id: registro.cliente_id,
        tracking: codigoDesconocido,
        estado: 'Recibido Miami',
        notas: registro.descripcion.trim() || 'Paquete recibido en Miami',
        categoria: 'Recibido de cliente',
        peso: isNaN(peso) ? null : peso,
        total: 0,
        qr_generado_at: ahora,
      })
      .select('id, tracking')
      .single()
    setGuardando(false)
    if (error) { alert(error.message); return }

    await supabase.from('historial_estados').insert({
      pedido_id: creado.id,
      estado_anterior: null,
      estado_nuevo: 'Recibido Miami',
      notas: 'Registrado al escanear en Recepcion Miami',
    })
    limpiarEscaneo()
    setAvisoEscaneo(`${creado.tracking} registrado y recibido`)
    onDatosActualizados()
  }

  const confirmarRecepcion = async (idsDirectos = null) => {
    // Solo aceptar un arreglo: si esto se engancha directo a un onClick llega el
    // evento del clic y sin este filtro se toma como si fuera la lista de ids.
    const idsPedidos = Array.isArray(idsDirectos) ? idsDirectos : null
    const idsAConfirmar = idsPedidos || (seleccionados.length > 0 ? seleccionados : pedidosMiami.map((p) => p.id))
    if (idsAConfirmar.length === 0) return
    const pedidosSeleccionados = pedidos.filter((pedido) => idsAConfirmar.includes(pedido.id))
    const ahora = new Date().toISOString()
    setGuardando(true)

    const { error } = await supabase
      .from('pedidos')
      .update({ estado: 'Recibido Miami', qr_generado_at: ahora })
      .in('id', idsAConfirmar)

    if (!error) {
      await supabase.from('historial_estados').insert(pedidosSeleccionados.map((pedido) => ({
        pedido_id: pedido.id,
        estado_anterior: pedido.estado,
        estado_nuevo: 'Recibido Miami',
        notas: 'Recepcion Miami por lote',
      })))
    }

    setGuardando(false)
    if (error) {
      alert(error.message)
      return
    }

    setSeleccionados([])
    setGrupoRevision(null)
    onLoteQR({
      id: `miami-${Date.now()}`,
      nombre: 'Miami - QR recibidos',
      pedidos: pedidosSeleccionados.map((pedido) => ({ ...pedido, estado: 'Recibido Miami', qr_generado_at: ahora })),
    })
    onDatosActualizados()
  }

  const seleccionadosData = pedidos.filter((pedido) => seleccionados.includes(pedido.id))
  const sinQR = pedidosMiami.filter((pedido) => !pedido.qr_generado_at).length

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-white font-bold text-lg">Recepcion Miami</h3>
            <p className="text-slate-500 text-sm">Busca por cliente, factura, contenido o destino. Imprime QR discreto y marca recibido.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="bg-yellow-500/10 text-yellow-400 px-3 py-2 rounded-lg text-sm font-bold">{pedidosMiami.length} pendientes</span>
            <span className="bg-blue-500/10 text-blue-300 px-3 py-2 rounded-lg text-sm font-bold">{sinQR} QR por imprimir</span>
            <span className="bg-green-500/10 text-green-400 px-3 py-2 rounded-lg text-sm font-bold">{seleccionados.length} seleccionados</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por cliente, factura, contenido, destino o codigo ShipCore..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-green-500"
          />
          <button
            onClick={() => confirmarRecepcion()}
            disabled={guardando || pedidosMiami.length === 0}
            className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-xl disabled:opacity-50"
          >
            {guardando ? 'Procesando...' : seleccionados.length > 0 ? `Imprimir QR (${seleccionados.length} sel.)` : 'Imprimir QR y marcar recibido'}
          </button>
        </div>

        {/* Escaneo: si el codigo existe lo selecciona, y si no, ofrece crearlo.
            Antes no habia escaner aca y las cajas que manda el cliente por su
            cuenta habia que cargarlas a mano desde Pedidos. */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
          <input
            value={codigoEscaneo}
            onChange={(e) => setCodigoEscaneo(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') buscarCodigoEscaneado(codigoEscaneo) }}
            placeholder="Escanea o escribe el codigo de la caja y presiona Enter..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-blue-500"
          />
          <button
            onClick={() => setMostrarCamara(true)}
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-5 py-3 rounded-xl whitespace-nowrap"
          >
            Escanear con camara
          </button>
        </div>

        {avisoEscaneo && (
          <div className="mt-3 bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-green-300 text-sm">
            {avisoEscaneo}
          </div>
        )}

        {codigoDesconocido && (
          <div className="mt-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
            <p className="text-yellow-300 font-bold">Este paquete no esta en el sistema</p>
            <p className="text-slate-400 text-sm mt-1">
              Codigo: <span className="font-mono text-white">{codigoDesconocido}</span>
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              <div className="md:col-span-1">
                <label className="text-slate-400 text-xs">De quien es</label>
                <input
                  value={registro.busquedaCliente}
                  onChange={(e) => setRegistro({ ...registro, busquedaCliente: e.target.value, cliente_id: '' })}
                  placeholder="Buscar cliente..."
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-yellow-500"
                />
                {registro.busquedaCliente && !registro.cliente_id && (
                  <div className="mt-1 max-h-40 overflow-auto bg-slate-950 border border-slate-800 rounded-lg">
                    {clientes
                      .filter((c) => textoNormalizado(`${nombreCompletoCliente(c)} ${c.codigo_cliente || ''}`)
                        .includes(textoNormalizado(registro.busquedaCliente)))
                      .slice(0, 8)
                      .map((c) => (
                        <button
                          key={c.id}
                          onClick={() => setRegistro({ ...registro, cliente_id: c.id, busquedaCliente: nombreCompletoCliente(c) })}
                          className="block w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
                        >
                          {nombreCompletoCliente(c)}
                          {c.codigo_cliente && <span className="text-slate-500 font-mono ml-2">{c.codigo_cliente}</span>}
                        </button>
                      ))}
                  </div>
                )}
              </div>
              <div>
                <label className="text-slate-400 text-xs">Que es</label>
                <input
                  value={registro.descripcion}
                  onChange={(e) => setRegistro({ ...registro, descripcion: e.target.value })}
                  placeholder="zapatos Nike"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-yellow-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs">Peso (lbs)</label>
                <input
                  type="number" min="0" step="0.1"
                  value={registro.peso}
                  onChange={(e) => setRegistro({ ...registro, peso: e.target.value })}
                  placeholder="0.0"
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-yellow-500"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={registrarPaqueteEscaneado}
                disabled={guardando || !registro.cliente_id}
                className="bg-yellow-500 hover:bg-yellow-600 text-slate-900 font-black px-5 py-2 rounded-lg disabled:opacity-50"
              >
                {guardando ? 'Guardando...' : 'Registrar y recibir'}
              </button>
              <button onClick={limpiarEscaneo} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-5 py-2 rounded-lg">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {seleccionadosData.length > 0 && (
          <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-green-300 text-sm">
            Al confirmar se imprimen {seleccionadosData.length} QR discretos y esos paquetes pasan a Recibido Miami.
          </div>
        )}
      </div>

      {mostrarCamara && (
        <CamaraQR
          onResult={(valor) => { setMostrarCamara(false); buscarCodigoEscaneado(valor) }}
          onClose={() => setMostrarCamara(false)}
        />
      )}

      {Object.keys(grupos).length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-slate-400">No hay paquetes pendientes con esos filtros</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grupos).map(([key, grupo]) => {
            const primero = grupo[0]
            const nombre = nombreCompletoCliente(primero.clientes)
            const idsGrupo = grupo.map((pedido) => pedido.id)
            const todosSeleccionados = idsGrupo.every((id) => seleccionados.includes(id))
            // Los paquetes de una factura llegan por partes. Meghan marca los que si
            // llegaron y solo esos se imprimen y pasan a Recibido Miami.
            const idsMarcadosDelGrupo = idsGrupo.filter((id) => seleccionados.includes(id))
            return (
              <div key={key} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <p className="text-white font-bold">{nombre}</p>
                    <p className="text-slate-500 text-sm">Factura QB {primero.quickbooks_invoice_number || '-'} - {destinoVisiblePedido(primero) || primero.destino || 'Sin destino'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {idsMarcadosDelGrupo.length > 0 && (
                      <button
                        onClick={() => confirmarRecepcion(idsMarcadosDelGrupo)}
                        disabled={guardando}
                        className="px-4 py-2 rounded-lg text-sm font-black bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
                      >
                        {guardando ? 'Procesando...' : `Imprimir seleccionados (${idsMarcadosDelGrupo.length})`}
                      </button>
                    )}
                    <button
                      onClick={() => setGrupoRevision(grupo)}
                      className="px-4 py-2 rounded-lg text-sm font-bold bg-green-500/20 text-green-300 hover:bg-green-500/30"
                    >
                      Recibir grupo
                    </button>
                    <button
                      onClick={() => abrirWhatsAppLista(grupo)}
                      className="px-4 py-2 rounded-lg text-sm font-bold bg-slate-800 text-slate-300 hover:bg-slate-700"
                    >
                      WhatsApp lista
                    </button>
                    <button
                      onClick={() => seleccionarGrupo(grupo)}
                      className={`px-4 py-2 rounded-lg text-sm font-bold ${todosSeleccionados ? 'bg-red-500/20 text-red-300' : 'bg-blue-500/20 text-blue-300'}`}
                    >
                      {todosSeleccionados ? 'Quitar grupo' : `Seleccionar (${grupo.length})`}
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-800">
                  {grupo.map((pedido) => (
                    <div
                      key={pedido.id}
                      onClick={() => toggleSeleccion(pedido.id)}
                      className="grid grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto_auto] gap-3 p-4 hover:bg-slate-800/50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={seleccionados.includes(pedido.id)}
                        onChange={() => {}}
                        className="mt-1 w-5 h-5 accent-green-500"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-white font-mono font-bold">{pedido.tracking}</span>
                          <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full">{pedido.estado}</span>
                          <span className={`text-xs px-2 py-1 rounded-full ${pedido.qr_generado_at ? 'bg-green-500/10 text-green-300' : 'bg-blue-500/10 text-blue-300'}`}>
                            {pedido.qr_generado_at ? 'QR impreso' : 'QR pendiente'}
                          </span>
                        </div>
                        <p className="text-slate-300 text-sm mt-1">{pedido.notas || pedido.quickbooks_line_item_name || 'Sin descripcion'}</p>
                        <p className="text-slate-500 text-xs mt-1">Factura QB {pedido.quickbooks_invoice_number || '-'} | Destino: {destinoVisiblePedido(pedido)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          imprimirQRIndividual(pedido)
                        }}
                        className="self-center bg-green-500/20 hover:bg-green-500/30 text-green-300 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap"
                      >
                        Imprimir QR
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onVerPedido(pedido)
                        }}
                        className="self-center bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-xs whitespace-nowrap"
                      >
                        Ver
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {grupoRevision && (
        <div className="fixed inset-0 bg-black/75 z-[1000] flex items-center justify-center px-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-white text-xl font-black">Recibir grupo en Miami</h3>
                <p className="text-slate-500 text-sm mt-1">
                  {nombreCompletoCliente(grupoRevision[0]?.clientes)} - Factura QB {grupoRevision[0]?.quickbooks_invoice_number || '-'}
                </p>
              </div>
              <button onClick={() => setGrupoRevision(null)} className="text-slate-400 hover:text-white text-2xl leading-none">x</button>
            </div>

            <div className="p-5 overflow-y-auto max-h-[62vh] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-slate-950 rounded-xl p-4">
                  <p className="text-slate-500 text-xs">Cantidad</p>
                  <p className="text-white text-2xl font-black">{grupoRevision.length}</p>
                </div>
                <div className="bg-slate-950 rounded-xl p-4">
                  <p className="text-slate-500 text-xs">Destino general</p>
                  <p className="text-white font-bold mt-1 line-clamp-2">{destinoVisiblePedido(grupoRevision[0]) || '-'}</p>
                </div>
                <div className="bg-slate-950 rounded-xl p-4">
                  <p className="text-slate-500 text-xs">Accion</p>
                  <p className="text-green-400 font-bold mt-1">QR discreto + Recibido Miami</p>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <p className="text-blue-200 text-sm">
                  Meghan revisa esta lista, pega cada QR discreto segun la descripcion que puso la asistente y confirma la recepcion del grupo.
                </p>
              </div>

              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                {grupoRevision.map((pedido) => (
                  <div key={pedido.id} className="p-4 bg-slate-950/60">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-green-300 font-mono font-black">{pedido.tracking}</p>
                      <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full">{pedido.estado}</span>
                    </div>
                    <p className="text-white font-bold mt-2">{pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Sin descripcion'}</p>
                    <p className="text-slate-500 text-xs mt-1">Destino: {destinoVisiblePedido(pedido) || '-'}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => abrirWhatsAppLista(grupoRevision)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-xl"
              >
                Enviar WhatsApp
              </button>
              <button
                onClick={() => {
                  const ids = grupoRevision.map((pedido) => pedido.id)
                  setSeleccionados((actuales) => Array.from(new Set([...actuales, ...ids])))
                }}
                className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 font-bold py-3 rounded-xl"
              >
                Solo seleccionar
              </button>
              <button
                onClick={() => confirmarRecepcion(grupoRevision.map((pedido) => pedido.id))}
                disabled={guardando}
                className="bg-green-500 hover:bg-green-600 text-white font-black py-3 rounded-xl disabled:opacity-50"
              >
                {guardando ? 'Procesando...' : 'Imprimir QR y recibir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ClienteBuscador({ clientes, onSelect }) {
  const [busqueda, setBusqueda] = useState('')
  const [abierto, setAbierto] = useState(false)

  const filtrados = clientes.filter(c =>
    c.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.telefono?.includes(busqueda) ||
    c.email?.toLowerCase().includes(busqueda.toLowerCase())
  ).slice(0, 8)

  return (
    <div className="relative mt-1">
      <input
        type="text"
        value={busqueda}
        onChange={(e) => { setBusqueda(e.target.value); setAbierto(true) }}
        onFocus={() => setAbierto(true)}
        placeholder="Buscar por nombre, teléfono o email..."
        className="w-full p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
      />
      {abierto && busqueda && filtrados.length > 0 && (
        <div className="absolute z-50 w-full bg-slate-800 border border-slate-700 rounded-lg mt-1 max-h-48 overflow-y-auto shadow-xl">
          {filtrados.map(c => (
            <button key={c.id} onClick={() => { onSelect(c); setBusqueda(c.nombre); setAbierto(false) }}
              className="w-full text-left px-4 py-3 hover:bg-slate-700 transition-all border-b border-slate-700 last:border-0">
              <p className="text-white text-sm font-medium">{c.nombre}</p>
              <p className="text-slate-400 text-xs">{c.telefono} · {c.email}</p>
            </button>
          ))}
        </div>
      )}
      {abierto && busqueda && filtrados.length === 0 && (
        <div className="absolute z-50 w-full bg-slate-800 border border-slate-700 rounded-lg mt-1 p-3 text-slate-400 text-sm">
          No se encontró ningún cliente
        </div>
      )}
    </div>
  )
}
const coordenadasMapaPedido = (pedido, cliente) => {
  const coordsTexto = lineaOperacionPedido(pedido, 'Mapa destino')
  const [latTexto, lngTexto] = coordsTexto.split(',').map((item) => item.trim())
  const latDestino = Number(latTexto)
  const lngDestino = Number(lngTexto)
  if (coordsTexto && Number.isFinite(latDestino) && Number.isFinite(lngDestino)) {
    return { lat: latDestino, lng: lngDestino, fuente: 'destino' }
  }

  const tieneLatCliente = cliente?.latitud !== null && cliente?.latitud !== undefined && cliente?.latitud !== ''
  const tieneLngCliente = cliente?.longitud !== null && cliente?.longitud !== undefined && cliente?.longitud !== ''
  const latCliente = Number(cliente?.latitud)
  const lngCliente = Number(cliente?.longitud)
  if (tieneLatCliente && tieneLngCliente && Number.isFinite(latCliente) && Number.isFinite(lngCliente)) {
    return { lat: latCliente, lng: lngCliente, fuente: 'cliente' }
  }

  const coordsZona = coordenadasDestinoConocido(`${pedido?.destino || ''} ${direccionDestinoPedido(pedido, null)}`)
  if (coordsZona) return coordsZona

  return null
}

function MapaLeaflet({ pedidos, clientes, onPedidoClick, idioma = 'es', t = (clave) => clave }) {
  const mapRef = React.useRef(null)
  const mapInstanceRef = React.useRef(null)
  const markerIndexRef = React.useRef(new Map())
  const [mapReady, setMapReady] = useState(false)
  const [trackingMapa, setTrackingMapa] = useState('')
  const [errorMapa, setErrorMapa] = useState('')
  const boundsAjustadosRef = React.useRef(false)

  useEffect(() => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link')
        link.id = 'leaflet-css'
        link.rel = 'stylesheet'
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
        document.head.appendChild(link)
      }
      if (!document.getElementById('shipcore-map-css')) {
        const style = document.createElement('style')
        style.id = 'shipcore-map-css'
        style.textContent = `
          .shipcore-map .leaflet-popup-pane { z-index: 1200; }
          .shipcore-map .leaflet-tooltip-pane { z-index: 900; }
          .shipcore-map .leaflet-top { z-index: 800; }
        `
        document.head.appendChild(style)
      }

    const loadLeaflet = () => new Promise((resolve) => {
      if (window.L) return resolve(window.L)

      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
      script.onload = () => resolve(window.L)
      document.head.appendChild(script)
    })

    loadLeaflet().then((L) => {
      if (!mapRef.current || mapInstanceRef.current) return

      const map = L.map(mapRef.current, {
        zoomControl: true,
        scrollWheelZoom: false,
        closePopupOnClick: false,
      })

      mapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map)

      map.setView([13, -80], 5)

      setTimeout(() => {
        map.invalidateSize()
      }, 0)

      setMapReady(true)
    })

    return () => {
      setMapReady(false)
      boundsAjustadosRef.current = false

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !window.L) return

    const L = window.L
    const map = mapInstanceRef.current
    markerIndexRef.current = new Map()

    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer)
      }
    })

    const bounds = []

    const gruposMapa = new Map()

    pedidos.forEach((pedido) => {
      const cliente = clientes.find((c) => c.id === pedido.cliente_id)

      const coords = coordenadasMapaPedido(pedido, cliente)
      if (!coords) return

      const { lat, lng } = coords

      const key = `${lat.toFixed(5)}-${lng.toFixed(5)}-${pedido.destino || cliente?.id || pedido.cliente_id}`
      const grupo = gruposMapa.get(key) || { cliente, lat, lng, pedidos: [], direccion: direccionDestinoPedido(pedido, cliente), destino: pedido.destino }
      grupo.pedidos.push(pedido)
      gruposMapa.set(key, grupo)
    })

    gruposMapa.forEach((grupo) => {
      const { cliente, lat, lng } = grupo
      const pedidosGrupo = grupo.pedidos
      const principal = pedidosGrupo[0]
      const totalGrupo = pedidosGrupo.reduce((s, pedido) => s + Number(pedido.total || pedido.quickbooks_balance || 0), 0)
      const sinEnviar = pedidosGrupo.filter(pedidoPendienteDeEnviar)
      const yaSalieron = pedidosGrupo.filter((pedido) => pedidoYaSalio(pedido) && textoNormalizado(pedido.estado) !== 'entregado')
      const entregadosGrupo = pedidosGrupo.filter((pedido) => textoNormalizado(pedido.estado) === 'entregado')
      const tieneAtrasado = pedidosGrupo.some((pedido) => textoNormalizado(pedido.estado) === 'atrasado')
      const tieneEnCamino = pedidosGrupo.some((pedido) => ['en camino', 'en_proceso', 'en proceso'].includes(textoNormalizado(pedido.estado)))
      const tieneEntregado = entregadosGrupo.length > 0
      const color =
        tieneAtrasado
            ? '#f87171'
            : tieneEntregado
              ? '#22c55e'
              : tieneEnCamino
                ? '#60a5fa'
                : '#facc15'
      const cantidad = pedidosGrupo.length
      const nombreCliente = nombreCompletoCliente(cliente)
      const nombreCorto = nombreCliente.length > 22 ? `${nombreCliente.slice(0, 21)}...` : nombreCliente
      const labelWidth = Math.min(Math.max(nombreCorto.length * 9 + (cantidad > 1 ? 54 : 36), 90), 220)

      const icon = L.divIcon({
        className: '',
        html: `<div style="width:${labelWidth}px;min-height:24px;background:white;border:2px solid ${color};border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,0.25);cursor:pointer;display:flex;align-items:center;gap:5px;padding:3px 7px;color:#0f172a;font-size:11px;font-weight:800;line-height:1.1;white-space:nowrap;"><span style="width:10px;height:10px;background:${color};border-radius:50%;display:inline-block;flex:0 0 auto;"></span><span style="overflow:hidden;text-overflow:ellipsis;">${nombreCorto}</span>${cantidad > 1 ? `<span style="background:${color};color:white;border-radius:999px;padding:1px 5px;font-size:10px;font-weight:900;flex:0 0 auto;">${cantidad}</span>` : ''}</div>`,
        iconSize: [labelWidth, 24],
        iconAnchor: [12, 12],
      })

      const marker = L.marker([lat, lng], { icon }).addTo(map)
      pedidosGrupo.forEach((pedido) => {
        const itemMapa = { marker, pedido, cliente, lat, lng }
        markerIndexRef.current.set(String(pedido.tracking || '').toUpperCase(), itemMapa)
        if (cliente?.nombre) markerIndexRef.current.set(nombreCompletoCliente(cliente).toUpperCase(), itemMapa)
      })

      marker.bindTooltip(`
        <div style="font-family: system-ui; min-width: 170px;">
          <p style="font-weight: 800; margin: 0 0 4px;">${nombreCompletoCliente(cliente)}</p>
          <p style="margin: 0; color: #334155;">${cantidad} paquete${cantidad === 1 ? '' : 's'}</p>
          <p style="margin: 2px 0 0; color: #64748b;">${grupo.destino || 'Destino'}</p>
          <p style="margin: 2px 0 0; color: #64748b;">Saldo $${totalGrupo.toFixed(2)}</p>
        </div>
      `, {
        direction: 'top',
        sticky: true,
        opacity: 0.95,
      })

      const listaPaquetes = pedidosGrupo.slice(0, 8).map((pedido) => `
        <button onclick="window.__shipcore_open_pedido('${pedido.id}')" style="width:100%;text-align:left;background:#f8fafc;border:1px solid #e2e8f0;margin-top:6px;padding:7px;border-radius:7px;cursor:pointer;">
          <strong style="color:#0f172a;">${pedido.tracking}</strong>
          <span style="float:right;color:#16a34a;font-weight:800;">$${Number(pedido.total || 0).toFixed(2)}</span>
          <br />
          <span style="color:#64748b;font-size:12px;">${pedido.estado || '-'} · QB ${pedido.quickbooks_invoice_number || '-'}</span>
        </button>
      `).join('')

      marker.bindPopup(`
        <div style="font-family: system-ui; min-width: 240px;">
          <p style="font-weight: 900; font-size: 15px; margin: 0 0 4px;">${nombreCompletoCliente(cliente)}</p>
          <p style="margin: 0; color: #334155; font-weight: 700;">${cantidad} paquete${cantidad === 1 ? '' : 's'} en esta ubicacion</p>
          <p style="margin: 6px 0 0; color: #64748b;"><strong>Destino:</strong> ${grupo.destino || '-'}</p>
          <p style="margin: 6px 0 0; color: #64748b;">${grupo.direccion || cliente?.direccion || 'Sin direccion'}</p>
          <p style="margin: 6px 0; font-weight: bold; color: #16a34a;">Total $${totalGrupo.toFixed(2)}</p>
          <div style="display:flex;gap:6px;margin:8px 0;flex-wrap:wrap;">
            <span style="background:#fef3c7;color:#92400e;padding:4px 7px;border-radius:999px;font-size:12px;font-weight:800;">${sinEnviar.length} sin enviar</span>
            <span style="background:#dbeafe;color:#1d4ed8;padding:4px 7px;border-radius:999px;font-size:12px;font-weight:800;">${yaSalieron.length} en viaje</span>
            <span style="background:#dcfce7;color:#15803d;padding:4px 7px;border-radius:999px;font-size:12px;font-weight:800;">${entregadosGrupo.length} entregado${entregadosGrupo.length === 1 ? '' : 's'}</span>
          </div>
          ${listaPaquetes}
          ${cantidad > 8 ? `<p style="color:#64748b;font-size:12px;margin-top:6px;">Y ${cantidad - 8} paquete(s) mas...</p>` : ''}
          <button onclick="window.__shipcore_open_pedido('${principal.id}')" style="margin-top: 10px; width: 100%; background: #22c55e; color: white; border: none; padding: 8px; border-radius: 6px; cursor: pointer; font-weight: bold;">
            Ver primer pedido
          </button>
        </div>
      `, {
        autoPan: true,
        autoPanPaddingTopLeft: [20, 105],
        autoPanPaddingBottomRight: [20, 20],
        keepInView: true,
        maxWidth: 320,
        autoClose: false,
        closeOnClick: false,
      })

      bounds.push([lat, lng])
    })

    /*
    pedidos.forEach((pedido) => {
      if (pedido.estado === 'Entregado') return

      const cliente = clientes.find((c) => c.id === pedido.cliente_id)

      if (!cliente?.latitud || !cliente?.longitud) return

      const lat = parseFloat(cliente.latitud)
      const lng = parseFloat(cliente.longitud)

      if (Number.isNaN(lat) || Number.isNaN(lng)) return

      const color =
        pedido.estado === 'En camino' || pedido.estado === 'en_proceso'
          ? '#60a5fa'
          : pedido.estado === 'Atrasado'
            ? '#f87171'
            : '#facc15'

      const icon = L.divIcon({
        className: '',
        html: `<div style="width:16px;height:16px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.4);cursor:pointer;"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      })

      const marker = L.marker([lat, lng], { icon }).addTo(map)

      marker.bindTooltip(`
        <div style="font-family: system-ui; min-width: 170px;">
          <p style="font-weight: 800; margin: 0 0 4px;">${pedido.tracking}</p>
          <p style="margin: 0; color: #334155;">${cliente.nombre}</p>
          <p style="margin: 2px 0 0; color: #64748b;">${pedido.estado}</p>
        </div>
      `, {
        direction: 'top',
        sticky: true,
        opacity: 0.95,
      })

      marker.bindPopup(`
        <div style="font-family: system-ui; min-width: 200px;">
          <p style="font-weight: 900; font-size: 14px; margin: 0 0 4px;">${pedido.tracking}</p>
          <p style="margin: 0; color: #334155; font-weight: 700;">${cliente.nombre}</p>
          <p style="margin: 6px 0 0; color: #64748b;">${cliente.direccion || 'Sin dirección'}</p>
          <p style="margin: 6px 0 0; color: #64748b;">Destino: ${pedido.destino || '-'}</p>
          <p style="margin: 6px 0 0; font-weight: bold; color: ${color};">${pedido.estado}</p>
          <button onclick="window.__shipcore_open_pedido('${pedido.id}')" style="margin-top: 10px; width: 100%; background: #22c55e; color: white; border: none; padding: 7px; border-radius: 6px; cursor: pointer; font-weight: bold;">
            Ver pedido
          </button>
        </div>
      `)

      marker.on('click', () => marker.openPopup())

      bounds.push([lat, lng])
    })
    */

    window.__shipcore_open_pedido = (id) => {
      const pedido = pedidos.find((p) => p.id === id)
      if (pedido) {
        mapInstanceRef.current?.closePopup()
        onPedidoClick(pedido)
      }
    }

    if (bounds.length > 0 && !boundsAjustadosRef.current) {
      map.fitBounds(bounds, {
        padding: [40, 40],
        maxZoom: 12,
      })
      boundsAjustadosRef.current = true
    }
  }, [mapReady, pedidos, clientes, onPedidoClick])

  const buscarTrackingEnMapa = () => {
    const busqueda = trackingMapa.trim().toUpperCase()
    if (!busqueda) {
      setErrorMapa('Escribe un tracking o nombre de cliente para buscarlo en el mapa')
      return
    }

    const resultado = markerIndexRef.current.get(busqueda) ||
      Array.from(markerIndexRef.current.entries()).find(([key]) => key.includes(busqueda))?.[1]

    if (!resultado) {
      const pedidoSinUbicacion = pedidos.find((pedido) => String(pedido.tracking || '').toUpperCase().includes(busqueda))
      const clienteSinUbicacion = clientes.find((cliente) => String(cliente.nombre || '').toUpperCase().includes(busqueda))
      if (pedidoSinUbicacion) {
        setErrorMapa(idioma === 'en' ? 'That tracking exists, but it has no saved destination coordinates' : 'Ese tracking existe, pero no tiene coordenadas de destino guardadas')
      } else if (clienteSinUbicacion) {
        setErrorMapa(idioma === 'en' ? 'That customer exists, but has no orders with destination coordinates' : 'Ese cliente existe, pero no tiene pedidos con coordenadas de destino')
      } else {
        setErrorMapa(idioma === 'en' ? 'I could not find that tracking or customer on the map' : 'No encontre ese tracking o cliente en el mapa')
      }
      return
    }

    setErrorMapa('')
    const map = mapInstanceRef.current
    if (map) {
      map.flyTo([resultado.lat, resultado.lng], 14, { duration: 0.8 })
      setTimeout(() => resultado.marker.openPopup(), 850)
    }
  }

  return (
    <div className="relative shipcore-map">
      <div className="absolute top-3 left-3 right-3 z-[700] bg-slate-950/95 border border-slate-700 rounded-xl p-3 shadow-xl">
        <div className="flex gap-2">
          <input
            type="text"
            value={trackingMapa}
            onChange={(e) => setTrackingMapa(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && buscarTrackingEnMapa()}
            placeholder={t('dashboard_search_map_placeholder')}
            className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm font-mono focus:border-green-500 outline-none"
          />
          <button
            onClick={buscarTrackingEnMapa}
            className="bg-green-500 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-lg text-sm shrink-0"
          >
            {t('dashboard_search_button')}
          </button>
        </div>
        {errorMapa && <p className="text-red-400 text-xs mt-2">{errorMapa}</p>}
      </div>
      <div
        ref={mapRef}
        className="rounded-xl overflow-hidden border border-slate-800"
        style={{ height: 'min(82vh, 920px)', minHeight: '650px', width: '100%', background: '#1e293b' }}
      />
    </div>
  )
}


function Dashboard({ onLogout, modo = 'admin' }) {
  const esAsistente = modo === 'asistente'
  const { idioma, setIdioma, t } = useIdioma()
  const [seccionActiva, setSeccionActiva] = useState('dashboard')
  useTraduccionGlobal(idioma, seccionActiva)
  const [busquedaCliente, setBusquedaCliente] = useState('')
  const [busquedaPedido, setBusquedaPedido] = useState('')
  const [busquedaGlobal, setBusquedaGlobal] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [mostrarFormPedido, setMostrarFormPedido] = useState(false)

  const [pedidoQR, setPedidoQR] = useState(null)
  const [pedidoDetalle, setPedidoDetalle] = useState(null)
  const [comprobanteEntrega, setComprobanteEntrega] = useState(null)
  const [loteQR, setLoteQR] = useState(null)
  const [pedidoEditando, setPedidoEditando] = useState(null)
  const [notificaciones, setNotificaciones] = useState([])
  const [mostrarNotif, setMostrarNotif] = useState(false)
  const [pedidos, setPedidos] = useState([])
  const [clientes, setClientes] = useState([])
  const [repartidores, setRepartidores] = useState([])
  const [listasEntrega, setListasEntrega] = useState([])
  const [loadingPedidos, setLoadingPedidos] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [autoSyncQuickBooks, setAutoSyncQuickBooks] = useState(false)
  const autoSyncActiveRef = useRef(false)
  const [ultimaSyncQuickBooks, setUltimaSyncQuickBooks] = useState(null)
  const recargaSuaveRef = useRef(null)
  const [nuevoP, setNuevoP] = useState({
    cliente_id: '', clienteNombre: '', categoria: 'wholesale', destino: '🇭🇳 Roatán',
    envio: '✈️ Avión', peso: '', valorProducto: 0,
    costoEnvio: 0, repacking: 0, comision: 0, monto: '', notas: '',
    cantidadPaquetes: 1, descripcionesPaquetes: ''
  })

  const estadoColor = (estado) => {
    const estadoNorm = textoNormalizado(estado)
    if (!estado) return 'bg-slate-500/20 text-slate-400'
    if (estadoNorm === 'entregado') return 'bg-green-500/20 text-green-400'
    if (estadoNorm === 'pagado') return 'bg-emerald-500/20 text-emerald-400'
    if (estadoNorm === 'confirmado') return 'bg-blue-500/20 text-blue-400'
    if (estadoNorm === 'cotizado') return 'bg-purple-500/20 text-purple-400'
    if (estadoNorm === 'en_proceso' || estadoNorm === 'en proceso') return 'bg-cyan-500/20 text-cyan-400'
    if (estadoNorm === 'comprado') return 'bg-indigo-500/20 text-indigo-400'
    if (estadoNorm === 'recibido miami' || estadoNorm === 'empacado') return 'bg-cyan-500/20 text-cyan-400'
    if (estadoNorm.includes('camino') || estadoNorm.includes('recibido')) return 'bg-yellow-500/20 text-yellow-400'
    if (estadoNorm === 'atrasado') return 'bg-red-500/20 text-red-400'
    return 'bg-slate-500/20 text-slate-400'
  }

  const cargarListasEntrega = async () => {
    const { data: listas, error } = await supabase
      .from('listas_entrega')
      .select('*, repartidores(nombre, email), lista_entrega_pedidos(id, pedido_id, estado, created_at, updated_at, pedidos(id, tracking, estado, destino, categoria, notas, total, pagado, quickbooks_invoice_id, quickbooks_invoice_number, quickbooks_balance, quickbooks_invoice_total, quickbooks_line_item_name, fecha_entrega, clientes(nombre, apellido, telefono, email, direccion)))')
      .order('fecha', { ascending: false })
      .limit(120)
    if (!error && listas) setListasEntrega(listas)
  }

  const cargarDatos = async ({ cargarListas = true, silencioso = false } = {}) => {
    if (!silencioso) setLoadingPedidos(true)
    try {
      const [pedidosRes, clientesRes, repartidoresRes] = await Promise.allSettled([
        supabase
          .from('pedidos')
          .select('*, clientes(*)')
          .order('created_at', { ascending: false }),
        supabase.from('clientes').select('*').order('nombre'),
        supabase.from('repartidores').select('*').order('nombre')
      ])

      const ped = pedidosRes.status === 'fulfilled' ? pedidosRes.value.data : null
      if (ped) {
        const entregadosSinFecha = ped.filter((pedido) =>
          String(pedido.estado || '').toLowerCase() === 'entregado' && !pedido.fecha_entrega
        )
        if (entregadosSinFecha.length > 0) {
          const updates = entregadosSinFecha.map((pedido) => ({
            id: pedido.id,
            fecha: pedido.updated_at || pedido.quickbooks_sync_at || new Date().toISOString(),
          }))
          setPedidos(ped.map((pedido) => {
            const u = updates.find((x) => x.id === pedido.id)
            return u ? { ...pedido, fecha_entrega: u.fecha } : pedido
          }))
          for (const u of updates) {
            supabase.from('pedidos').update({ fecha_entrega: u.fecha }).eq('id', u.id)
              .then(({ error }) => { if (error) console.warn('No se pudo guardar fecha_entrega', error) })
          }
        } else {
          setPedidos(ped)
        }
      }

      const cli = clientesRes.status === 'fulfilled' ? clientesRes.value.data : null
      if (cli) setClientes(cli.filter((cliente) => !clienteEliminadoQuickBooks(cliente)))

      const reps = repartidoresRes.status === 'fulfilled' ? repartidoresRes.value.data : null
      if (reps) setRepartidores(reps)
    } catch (error) {
      console.error('Error cargando datos', error)
    } finally {
      if (!silencioso) setLoadingPedidos(false)
    }

    if (cargarListas) cargarListasEntrega()
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { cargarDatos() }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    let cancelado = false
    let ejecutando = false
    const syncOwner = `${Date.now()}-${Math.random()}`

    window.__shipcore_sync_quickbooks = async ({ forzar = false } = {}) => {
      if (ejecutando || cancelado) return
      const lockActual = Number(localStorage.getItem('shipcore_qb_sync_lock') || 0)
      if (!forzar && lockActual && Date.now() - lockActual < 8_000) return
      localStorage.setItem('shipcore_qb_sync_lock', String(Date.now()))
      localStorage.setItem('shipcore_qb_sync_owner', syncOwner)
      ejecutando = true
      // Breve pausa para detectar si otro tab ganó el lock simultáneamente
      await new Promise((r) => setTimeout(r, 40 + Math.random() * 40))
      if (localStorage.getItem('shipcore_qb_sync_owner') !== syncOwner) {
        ejecutando = false
        return
      }
      autoSyncActiveRef.current = true

      try {
        const facturasData = await llamarFuncionShipCore('quickbooks-sincronizar-facturas')
        if (cancelado) return

        const paquetesMovidos = Number(facturasData.paquetes_creados || 0) + Number(facturasData.paquetes_actualizados || 0)
        const clientesMovidos = Number(facturasData.clientes_creados || 0) + Number(facturasData.clientes_actualizados || 0)
        const ahora = new Date()

        setUltimaSyncQuickBooks(ahora)
        if (paquetesMovidos > 0 || clientesMovidos > 0) {
          setNotificaciones(prev => [{
            id: Date.now(),
            msg: `QuickBooks actualizado: ${clientesMovidos} clientes y ${paquetesMovidos} paquetes`,
            tiempo: ahora.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })
          }, ...prev.slice(0, 9)])
          await cargarDatos({ silencioso: true })
        }
        // Sin cambios: no recargar el dashboard
      } catch (error) {
        if (!cancelado) {
          setNotificaciones(prev => [{
            id: Date.now(),
            msg: `QuickBooks no pudo sincronizar: ${error.message}`,
            tiempo: new Date().toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })
          }, ...prev.slice(0, 9)])
        }
      } finally {
        ejecutando = false
        if (localStorage.getItem('shipcore_qb_sync_owner') === syncOwner) {
          localStorage.removeItem('shipcore_qb_sync_lock')
          localStorage.removeItem('shipcore_qb_sync_owner')
        }
        autoSyncActiveRef.current = false
      }
    }

    const primeraSync = setTimeout(() => {
      window.__shipcore_sync_quickbooks?.()
    }, 3000)
    const intervaloSync = setInterval(() => {
      window.__shipcore_sync_quickbooks?.()
    }, 10000)

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        window.__shipcore_sync_quickbooks?.({ forzar: true })
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelado = true
      clearTimeout(primeraSync)
      clearInterval(intervaloSync)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      delete window.__shipcore_sync_quickbooks
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const actualizarSistema = async () => {
    if (autoSyncActiveRef.current) return
    setAutoSyncQuickBooks(true)
    try {
      if (window.__shipcore_sync_quickbooks) {
        await window.__shipcore_sync_quickbooks({ forzar: true })
      } else {
        await cargarDatos()
      }
    } finally {
      setAutoSyncQuickBooks(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const cargarComprobante = async () => {
      setComprobanteEntrega(null)
      if (!pedidoDetalle?.id) return

      const comprobante = await obtenerComprobanteEntrega(pedidoDetalle)
      if (comprobante) setComprobanteEntrega(comprobante)
    }

    cargarComprobante()
  }, [pedidoDetalle])

  // TIEMPO REAL - actualiza sin recargar
  useEffect(() => {
    const recargarSuave = (incluirListas = false) => {
      if (recargaSuaveRef.current) clearTimeout(recargaSuaveRef.current)
      recargaSuaveRef.current = setTimeout(() => {
        cargarDatos({ cargarListas: incluirListas, silencioso: true })
      }, 350)
    }

    const channel = supabase.channel('shipcore-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, (payload) => {
        recargarSuave(false)
        if (payload.eventType === 'INSERT') {
          setNotificaciones(prev => [{
            id: Date.now(),
            msg: `Nuevo pedido creado`,
            tiempo: new Date().toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })
          }, ...prev.slice(0, 9)])
        } else if (payload.eventType === 'UPDATE') {
          setNotificaciones(prev => [{
            id: Date.now(),
            msg: `Pedido actualizado — ${payload.new.estado}`,
            tiempo: new Date().toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })
          }, ...prev.slice(0, 9)])
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clientes' }, () => {
        recargarSuave(false)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listas_entrega' }, () => {
        recargarSuave(true)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lista_entrega_pedidos' }, () => {
        recargarSuave(true)
      })
      .subscribe()
    return () => {
      if (recargaSuaveRef.current) clearTimeout(recargaSuaveRef.current)
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const guardarPedido = async () => {
    if (!nuevoP.cliente_id) { alert('Selecciona un cliente'); return }
    setGuardando(true)
    const tracking = 'SC-' + Date.now().toString().slice(-6)
    const cantidadPaquetes = Math.max(1, Math.min(50, parseInt(nuevoP.cantidadPaquetes || 1, 10)))
    const descripcionesPaquetes = String(nuevoP.descripcionesPaquetes || '')
      .split('\n')
      .map((linea) => linea.trim())
      .filter(Boolean)
    // Sin fecha estimada: el pedido nace sin ella y no se marca atrasado por tiempo.
    // Si hace falta, se puede poner a mano desde Editar pedido.
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const paquetes = Array.from({ length: cantidadPaquetes }, (_, index) => ({
      cliente_id: nuevoP.cliente_id,
      tracking: cantidadPaquetes > 1 ? `${tracking}-${letras[index] || index + 1}` : tracking,
      categoria: nuevoP.categoria,
      destino: nuevoP.destino,
      tipo_envio: nuevoP.envio,
      estado: 'Comprado',
      total: 0,
      tienda: nuevoP.tienda || null,
      link_producto: cantidadPaquetes === 1 ? (nuevoP.link_producto || null) : null,
      notas: descripcionesPaquetes[index] || nuevoP.notas || `Paquete ${index + 1} de ${cantidadPaquetes}`,
    }))
    const { data, error } = await supabase.from('pedidos').insert(paquetes).select('*, clientes(nombre, apellido, telefono, email)')
    if (!error && data?.length) {
      await supabase.from('historial_estados').insert(data.map((pedido) => ({
        pedido_id: pedido.id,
        estado_anterior: null,
        estado_nuevo: 'Comprado',
        notas: cantidadPaquetes > 1 ? `Paquete generado del grupo ${tracking}` : 'Pedido creado'
      })))
    }
    setGuardando(false)
    if (error) { alert('Error al guardar: ' + error.message); return }
    setPedidos([...(data || []), ...pedidos])
    setMostrarFormPedido(false)
    setLoteQR({ id: tracking, nombre: nuevoP.clienteNombre || tracking, pedidos: data || [] })
    setNuevoP({ cliente_id: '', clienteNombre: '', categoria: 'wholesale', destino: '🇭🇳 Roatán', envio: '✈️ Avión', peso: '', valorProducto: 0, costoEnvio: 0, repacking: 0, comision: 0, monto: '', notas: '', tienda: '', link_producto: '', cantidadPaquetes: 1, descripcionesPaquetes: '' })
  }

  const actualizarEstado = async (pedidoId, nuevoEstado) => {
    const pedidoActual = pedidos.find(p => p.id === pedidoId)
    const ahora = new Date().toISOString()
    const cambios = { estado: nuevoEstado }
    const estadoAnteriorNorm = textoNormalizado(pedidoActual?.estado)
    const estadoNuevoNorm = textoNormalizado(nuevoEstado)
    if (estadoNuevoNorm === 'entregado') cambios.fecha_entrega = pedidoActual?.fecha_entrega || ahora
    if (estadoAnteriorNorm === 'entregado' && estadoNuevoNorm !== 'entregado') cambios.fecha_entrega = null
    await supabase.from('pedidos').update(cambios).eq('id', pedidoId)
    await supabase.from('historial_estados').insert({
      pedido_id: pedidoId,
      estado_anterior: pedidoActual?.estado,
      estado_nuevo: nuevoEstado,
    })
    setPedidos(pedidos.map(p => p.id === pedidoId ? { ...p, ...cambios, updated_at: ahora } : p))
  }

  const eliminarPedido = async (pedido) => {
    if (!window.confirm(`Eliminar el pedido ${pedido.tracking}? Esto solo lo borra de ShipCore, no de QuickBooks.`)) return

    try {
      await llamarFuncionShipCore('eliminar-pedido', { pedido_id: pedido.id })
      setPedidos(pedidos.filter(p => p.id !== pedido.id))
      if (pedidoDetalle?.id === pedido.id) setPedidoDetalle(null)
      if (pedidoEditando?.id === pedido.id) setPedidoEditando(null)
      if (pedidoQR?.id === pedido.id) setPedidoQR(null)
    } catch (error) {
      alert(error.message)
    }
  }

  const resultadosGlobales = busquedaGlobal.trim()
    ? pedidos.filter((pedido) => {
        const q = textoNormalizado(busquedaGlobal)
        return [
          pedido.tracking,
          pedido.quickbooks_invoice_number,
          pedido.clientes?.nombre,
          pedido.clientes?.telefono,
          pedido.clientes?.email,
          pedido.clientes?.direccion,
          pedido.notas,
        ].some((value) => textoNormalizado(value).includes(q))
      }).slice(0, 8)
    : []

  const estadoNormal = (estado) => textoNormalizado(estado)
  const esEntregado = (pedido) => estadoNormal(pedido?.estado) === 'entregado'
  const estaEnCamino = (pedido) => {
    const estado = estadoNormal(pedido?.estado)
    return estado === 'en camino' || estado === 'en_camino' || estado === 'en proceso' || estado === 'en_proceso'
  }
  const fechaEntregaDashboard = (pedido) => pedido?.fecha_entrega || null
  const entregadoVisibleDashboard = (pedido) => {
    if (!esEntregado(pedido)) return true
    const fecha = fechaEntregaDashboard(pedido)
    if (!fecha) return true
    const entregadoMs = new Date(fecha).getTime()
    if (Number.isNaN(entregadoMs)) return true
    return Date.now() - entregadoMs <= 24 * 60 * 60 * 1000
  }
  const pedidosOperativosDashboard = pedidos.filter(entregadoVisibleDashboard)
  const pedidosEntregadosDashboard = pedidos.filter((p) => esEntregado(p))
  const pedidosEntregadosOperativos = pedidosOperativosDashboard.filter((p) => esEntregado(p))
  const pedidosEnCaminoDashboard = pedidosOperativosDashboard.filter((p) => estaEnCamino(p))
  const pedidosPendientesDashboard = pedidosOperativosDashboard.filter((p) => !esEntregado(p) && !estaEnCamino(p))
  const hoyDashboard = new Date().toISOString().slice(0, 10)
  const facturasDashboard = agruparFacturasQuickBooks(pedidos.filter((p) =>
    p.quickbooks_invoice_id || p.quickbooks_invoice_number || Number(p.quickbooks_balance ?? p.total ?? 0) > 0
  ))
  const totalCobradoDashboard = facturasDashboard.reduce((s, factura) => s + Number(factura.cobrado || 0), 0)
  const totalPendienteDashboard = facturasDashboard.reduce((s, factura) => s + Number(factura.balance || 0), 0)
  const destinosDashboard = Array.from(
    pedidosOperativosDashboard.reduce((mapa, pedido) => {
      const destino = destinoVisiblePedido(pedido) || pedido.destino || 'Sin destino'
      mapa.set(destino, (mapa.get(destino) || 0) + 1)
      return mapa
    }, new Map())
  ).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const alertasAtencion = [
    {
      id: 'sin-direccion',
      label: t('dashboard_packages_no_address'),
      color: 'text-yellow-400',
      pedidos: pedidosOperativosDashboard.filter((p) => !destinoVisiblePedido(p) && !esEntregado(p)),
    },
    {
      id: 'sin-coordenadas',
      label: t('dashboard_packages_no_coordinates'),
      color: 'text-blue-400',
      pedidos: pedidosOperativosDashboard.filter((p) => !coordenadasMapaPedido(p, p.clientes) && !esEntregado(p)),
    },
    {
      id: 'qb-sin-adjuntos',
      label: t('dashboard_qb_no_attachments'),
      color: 'text-indigo-400',
      pedidos: pedidosOperativosDashboard.filter((p) => (p.quickbooks_invoice_id || p.quickbooks_invoice_number) && adjuntosQuickBooksPedido(p).length === 0),
    },
    {
      id: 'saldo',
      label: t('dashboard_customers_balance'),
      color: 'text-red-400',
      pedidos: pedidos.filter((p) => saldoPendientePedido(p) > 0),
    },
    {
      id: 'atrasados',
      label: t('dashboard_late_packages'),
      color: 'text-red-400',
      pedidos: pedidosOperativosDashboard.filter((p) => estadoNormal(p.estado) === 'atrasado'),
    },
    {
      id: 'hoy',
      label: t('dashboard_deliveries_today'),
      color: 'text-green-400',
      pedidos: pedidos.filter((p) => esEntregado(p) && String(fechaEntregaDashboard(p) || '').slice(0, 10) === hoyDashboard),
    },
  ]

  const [menuAbierto, setMenuAbierto] = useState(false)
  const navItemsBase = [
    { id: 'dashboard', icon: '📊', label: t('nav_dashboard') },
    { id: 'pedidos', icon: '📦', label: t('nav_pedidos') },
    { id: 'clientes', icon: '👥', label: t('nav_clientes') },
    { id: 'viajes', icon: '🧳', label: t('nav_viajes') },
    { id: 'repartidores', icon: '🚚', label: t('nav_repartidores') },
    { id: 'quickbooks', icon: 'QB', label: t('nav_quickbooks') },
    { id: 'pagos', icon: '💰', label: t('nav_pagos') },
    { id: 'etiquetas', icon: '🏷️', label: t('nav_etiquetas') },
    { id: 'reportes', icon: '📈', label: t('nav_reportes') },
    { id: 'estadisticas', icon: '📉', label: t('nav_estadisticas') },
    { id: 'calendario', icon: '📅', label: t('nav_calendario') },
    { id: 'configuracion', icon: '⚙️', label: t('nav_configuracion') },
  ]
  navItemsBase.splice(2, 0, { id: 'miami', icon: 'MIA', label: t('nav_miami') })
  const navItemsAsistente = ['dashboard', 'pedidos', 'miami', 'clientes', 'viajes', 'quickbooks', 'pagos', 'etiquetas']
  const navItems = esAsistente
    ? navItemsBase.filter((item) => navItemsAsistente.includes(item.id))
    : navItemsBase
  const titulosSecciones = {
    dashboard: t('title_dashboard'),
    pedidos: t('title_pedidos'),
    miami: t('title_miami'),
    clientes: t('title_clientes'),
    viajes: t('title_viajes'),
    repartidores: t('title_repartidores'),
    quickbooks: t('title_quickbooks'),
    pagos: t('title_pagos'),
    etiquetas: t('title_etiquetas'),
    reportes: t('title_reportes'),
    estadisticas: t('title_estadisticas'),
    financiero: t('title_financiero'),
    comunicaciones: t('title_comunicaciones'),
    alertas: t('title_alertas'),
    calendario: t('title_calendario'),
    tablero: t('title_tablero'),
    configuracion: t('title_configuracion'),
  }

  return (
    <div data-shipcore-app="true" className="min-h-screen bg-slate-950 flex flex-col md:flex-row">

      {/* SIDEBAR desktop */}
      <div className="hidden md:flex w-64 bg-slate-900 flex-col border-r border-slate-800">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div><h1 className="text-white font-bold text-lg leading-none">ShipCore</h1><p className="text-green-400 text-xs mt-1">Prime Value & Logistics</p></div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <button key={item.id} onClick={() => setSeccionActiva(item.id)}
              className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center gap-3 transition-all text-sm ${
                seccionActiva === item.id ? 'bg-green-500 text-white font-semibold shadow-lg shadow-green-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}>
              <span className="text-base">{item.icon}</span><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold">M</div>
            <div><p className="text-white text-sm font-medium">{esAsistente ? 'Asistente' : 'Admin'}</p><p className="text-slate-500 text-xs">Prime Value</p></div>
          </div>
          <button onClick={onLogout} className="w-full px-4 py-2.5 text-red-400 hover:bg-slate-800 rounded-lg text-left flex items-center gap-3 text-sm transition-all">
            <span>🚪</span><span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      {/* TOPBAR móvil */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" rounded="rounded-lg" />
          <div><p className="text-white font-bold text-sm leading-none">ShipCore</p><p className="text-green-400 text-xs">Prime Value & Logistics</p></div>
        </div>
        <div className="flex items-center gap-2">
          <SelectorIdioma idioma={idioma} setIdioma={setIdioma} compacto />
          <button onClick={actualizarSistema} disabled={autoSyncQuickBooks} className="bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-50">
            {autoSyncQuickBooks ? '...' : t('sync_now')}
          </button>
          <button onClick={() => setMenuAbierto(!menuAbierto)} className="text-white text-2xl px-2">{menuAbierto ? '✕' : '☰'}</button>
        </div>
      </div>

      {/* MENU móvil desplegable */}
      {menuAbierto && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pb-4 z-40">
          <nav className="space-y-1 pt-2">
            {navItems.map((item) => (
              <button key={item.id} onClick={() => { setSeccionActiva(item.id); setMenuAbierto(false) }}
                className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 text-sm ${seccionActiva === item.id ? 'bg-green-500 text-white font-semibold' : 'text-slate-400'}`}>
                <span>{item.icon}</span><span>{item.label}</span>
              </button>
            ))}
            <button onClick={onLogout} className="w-full px-4 py-3 text-red-400 rounded-lg text-left flex items-center gap-3 text-sm">
              <span>🚪</span><span>Cerrar Sesión</span>
            </button>
          </nav>
        </div>
      )}

      <div className="flex-1 overflow-auto min-w-0">
        <div className="hidden md:flex bg-slate-900 border-b border-slate-800 px-8 py-4 items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-xl">{titulosSecciones[seccionActiva] || seccionActiva}</h2>
            <div className="hidden">
              {seccionActiva === 'dashboard' && 'Panel Principal'}
              {seccionActiva === 'pedidos' && 'Pedidos'}
              {seccionActiva === 'miami' && 'Recepcion Miami'}
              {seccionActiva === 'clientes' && 'Clientes'}
              {seccionActiva === 'viajes' && 'Viajes'}
              {seccionActiva === 'repartidores' && 'Repartidores'}
              {seccionActiva === 'quickbooks' && 'QuickBooks'}
              {seccionActiva === 'pagos' && 'Pagos'}
              {seccionActiva === 'etiquetas' && 'Etiquetas QR'}
              {seccionActiva === 'reportes' && 'Reportes'}
              {seccionActiva === 'configuracion' && 'Configuración'}
            </div>
            <p className="text-slate-500 text-sm">{new Date().toLocaleDateString(idioma === 'en' ? 'en-US' : 'es-HN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="flex items-center gap-3">
            <SelectorIdioma idioma={idioma} setIdioma={setIdioma} />
            <button
              onClick={actualizarSistema}
              disabled={autoSyncQuickBooks}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50"
            >
              {autoSyncQuickBooks ? t('syncing') : t('sync_now')}
            </button>
            {/* NOTIFICACIONES */}
            <div className="relative">
              <button onClick={() => setMostrarNotif(!mostrarNotif)}
                className="relative bg-slate-800 p-2.5 rounded-lg hover:bg-slate-700 transition-all">
                <span className="text-lg">🔔</span>
                {notificaciones.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                    {notificaciones.length}
                  </span>
                )}
              </button>
              {mostrarNotif && (
                <div className="absolute right-0 top-12 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50">
                  <div className="p-3 border-b border-slate-700 flex items-center justify-between">
                    <p className="text-white font-bold text-sm">Notificaciones</p>
                    <button onClick={() => setNotificaciones([])} className="text-slate-400 text-xs hover:text-white">Limpiar</button>
                  </div>
                  {notificaciones.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-6">Sin notificaciones</p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto">
                      {notificaciones.map(n => (
                        <div key={n.id} className="p-3 border-b border-slate-700 hover:bg-slate-700/50">
                          <p className="text-white text-sm">{n.msg}</p>
                          <p className="text-slate-500 text-xs mt-1">{n.tiempo}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-lg">
              <span className={`w-2 h-2 rounded-full ${autoSyncQuickBooks ? 'bg-blue-400 animate-pulse' : 'bg-green-400'}`}></span>
              <span className="text-slate-300 text-sm">
                {autoSyncQuickBooks
                  ? t('syncing_qb')
                  : ultimaSyncQuickBooks
                    ? `Auto QB ${ultimaSyncQuickBooks.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}`
                    : t('auto_qb_active')}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 md:p-8">
          <div className="relative mb-6">
            <span className="absolute left-4 top-3.5 text-slate-500">{t('quick_search')}</span>
            <input
              type="text"
              value={busquedaGlobal}
              onChange={(e) => setBusquedaGlobal(e.target.value)}
              placeholder={t('search_global')}
              className="w-full pl-20 pr-4 py-3 bg-slate-900 text-white rounded-xl border border-slate-700 focus:border-green-400 focus:outline-none"
            />
            {resultadosGlobales.length > 0 && (
              <div className="absolute z-40 mt-2 w-full bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
                {resultadosGlobales.map((pedido) => (
                  <button
                    key={pedido.id}
                    onClick={() => { setPedidoDetalle(pedido); setBusquedaGlobal('') }}
                    className="w-full text-left p-3 hover:bg-slate-800 border-b border-slate-800 last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                          <p className="text-white font-bold text-sm">{nombreCompletoCliente(pedido.clientes)}</p>
                        <p className="text-slate-400 text-xs">{pedido.tracking} - QB {pedido.quickbooks_invoice_number || 'sin factura'}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs ${estadoColor(pedido.estado)}`}>{pedido.estado}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="md:hidden grid grid-cols-5 gap-2 mb-6">
            {[
              [t('quick_search'), 'dashboard'],
              [t('quick_qr'), 'etiquetas'],
              [t('quick_deliver'), esAsistente ? 'viajes' : 'repartidores'],
              [t('quick_whatsapp'), 'clientes'],
              [t('quick_map'), 'dashboard'],
            ].map(([label, destino]) => (
              <button key={label} onClick={() => setSeccionActiva(destino)} className="bg-slate-900 border border-slate-800 text-slate-300 rounded-xl py-3 text-xs font-bold">
                {label}
              </button>
            ))}
          </div>

          {/* DASHBOARD */}
          {seccionActiva === 'dashboard' && (loadingPedidos && pedidos.length === 0 ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* STATS CARDS */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: t('dashboard_pending'),     value: pedidosPendientesDashboard.length,  icon: '📦', bg: 'bg-yellow-500/10', border: 'border-yellow-500/25', num: 'text-yellow-400',  bar: 'from-yellow-500 to-orange-400' },
                  { label: t('dashboard_in_transit'),  value: pedidosEnCaminoDashboard.length,    icon: '✈️', bg: 'bg-blue-500/10',   border: 'border-blue-500/25',   num: 'text-blue-400',    bar: 'from-blue-500 to-indigo-400' },
                  { label: t('dashboard_delivered'),   value: pedidosEntregadosOperativos.length,  icon: '✅', bg: 'bg-green-500/10',  border: 'border-green-500/25',  num: 'text-green-400',   bar: 'from-green-500 to-emerald-400' },
                  { label: t('dashboard_total_orders'),value: pedidosOperativosDashboard.length,  icon: '🗂️', bg: 'bg-purple-500/10', border: 'border-purple-500/25', num: 'text-purple-400',  bar: 'from-purple-500 to-violet-400' },
                ].map((card) => (
                  <div key={card.label} className={`relative overflow-hidden rounded-2xl p-6 border ${card.bg} ${card.border}`}>
                    <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${card.bar}`} />
                    <div className="pl-2">
                      <span className="text-3xl">{card.icon}</span>
                      <p className={`text-5xl font-black tabular-nums mt-3 mb-1 ${card.num}`}>{loadingPedidos ? '—' : card.value}</p>
                      <p className="text-slate-400 text-sm font-medium">{card.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* ALERTA ATRASADOS */}
              {pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'atrasado').length > 0 && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div className="flex-1">
                    <p className="text-red-400 font-semibold">{pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'atrasado').length} paquetes atrasados</p>
                    <p className="text-red-400/70 text-sm">{pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'atrasado').map(p => p.clientes?.nombre || p.tracking).join(', ')}</p>
                  </div>
                  <button onClick={() => setSeccionActiva('pedidos')} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Ver detalles</button>
                </div>
              )}

              {/* NECESITA ATENCIÓN */}
              <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-white font-bold">{t('dashboard_needs_attention')}</h3>
                    <p className="text-slate-500 text-sm">{t('dashboard_attention_subtitle')}</p>
                  </div>
                  <button onClick={() => setSeccionActiva('pedidos')} className="text-green-400 text-sm hover:text-green-300">{t('dashboard_view_orders')}</button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                  {alertasAtencion.map((alerta) => (
                    <button
                      key={alerta.id}
                      onClick={() => {
                        if (alerta.pedidos[0]) setPedidoDetalle(alerta.pedidos[0])
                        else setSeccionActiva(alerta.id.includes('direccion') || alerta.id.includes('coordenadas') ? 'clientes' : 'pedidos')
                      }}
                      className="bg-slate-800 hover:bg-slate-700 rounded-xl p-4 text-left transition-colors group"
                    >
                      <p className={`text-3xl font-black ${alerta.color} group-hover:scale-110 transition-transform inline-block`}>{alerta.pedidos.length}</p>
                      <p className="text-slate-400 text-xs mt-1 leading-tight">{alerta.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* MAPA + SIDEBAR */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Sidebar izquierdo */}
                <div className="space-y-4">
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
                    <h3 className="text-white font-bold mb-4">📊 Por Estado</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Comprado',        color: 'bg-yellow-400', count: pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'comprado').length },
                        { label: 'Recibido Miami',  color: 'bg-cyan-400',   count: pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'recibido miami').length },
                        { label: 'Empacado',        color: 'bg-purple-400', count: pedidosOperativosDashboard.filter(p => estadoNormal(p.estado) === 'empacado').length },
                        { label: 'En camino',       color: 'bg-blue-400',   count: pedidosEnCaminoDashboard.length },
                        { label: 'Rec. destino',    color: 'bg-emerald-400',count: pedidosOperativosDashboard.filter(p => ['recibido en roatan', 'recibido en venezuela'].includes(estadoNormal(p.estado))).length },
                        { label: 'Entregado',       color: 'bg-green-400',  count: pedidosEntregadosOperativos.length },
                        { label: 'Atrasado',        color: 'bg-red-400',    count: pedidos.filter(p => estadoNormal(p.estado) === 'atrasado').length },
                      ].map(item => (
                        <div key={item.label}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-400">{item.label}</span>
                            <span className="text-white font-bold">{item.count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className={`h-full ${item.color} rounded-full transition-all`}
                              style={{width: pedidosOperativosDashboard.length > 0 ? `${(item.count/pedidosOperativosDashboard.length)*100}%` : '0%'}} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
                    <h3 className="text-white font-bold mb-4">🌎 Por Destino</h3>
                    <div className="space-y-2">
                      {(destinosDashboard.length ? destinosDashboard : [['Sin destino', 0]]).map(([label, count]) => (
                        <div key={label} className="flex justify-between items-center bg-slate-800 rounded-xl px-3 py-2.5 gap-3">
                          <span className="text-white text-sm truncate" title={label}>{label}</span>
                          <span className="text-green-400 font-bold">{count}</span>
                        </div>
                      ))}
                      <div className="flex justify-between items-center bg-slate-800/50 rounded-xl px-3 py-2.5 border border-green-500/20">
                        <span className="text-slate-300 text-sm">💰 Cobrado</span>
                        <span className="text-green-400 font-bold">${totalCobradoDashboard.toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between items-center bg-slate-800/50 rounded-xl px-3 py-2.5 border border-red-500/20">
                        <span className="text-slate-300 text-sm">⏳ Por cobrar</span>
                        <span className="text-red-400 font-bold">${totalPendienteDashboard.toFixed(0)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
                    <h3 className="text-white font-bold mb-4">⚡ Actividad Reciente</h3>
                    {notificaciones.length === 0 ? (
                      <p className="text-slate-400 text-sm text-center py-6">Sin actividad reciente</p>
                    ) : (
                      <div className="space-y-2">
                        {notificaciones.slice(0, 7).map(n => (
                          <div key={n.id} className="flex items-start gap-2 py-1">
                            <span className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 flex-shrink-0"></span>
                            <div>
                              <p className="text-white text-xs leading-tight">{n.msg}</p>
                              <p className="text-slate-500 text-xs mt-0.5">{n.tiempo}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mapa 2/3 */}
                <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
                    <h3 className="text-white font-bold">🗺️ {t('dashboard_active_map')}</h3>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-1 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block"></span>{t('dashboard_pending')}</span>
                      <span className="flex items-center gap-1 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block"></span>{t('dashboard_in_transit')}</span>
                      <span className="flex items-center gap-1 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-green-400 inline-block"></span>{t('dashboard_delivered')}</span>
                      <span className="flex items-center gap-1 text-slate-300"><span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block"></span>{t('dashboard_late_packages')}</span>
                    </div>
                  </div>
                  <div id="mapa-shipcore" className="flex-1" style={{minHeight: '600px', overflow: 'hidden'}}>
                    <MapaLeaflet pedidos={pedidosOperativosDashboard} clientes={clientes} onPedidoClick={setPedidoDetalle} idioma={idioma} t={t} />
                  </div>
                </div>
              </div>

              {/* ULTIMOS PEDIDOS */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="text-white font-bold">📦 Últimos Pedidos</h3>
                  <button onClick={() => setSeccionActiva('pedidos')} className="text-green-400 text-sm hover:text-green-300 font-medium">Ver todos →</button>
                </div>
                <div className="p-4 overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-800">
                        <th className="text-left pb-3 pr-4">Cliente</th>
                        <th className="text-left pb-3 pr-4">Categoría</th>
                        <th className="text-left pb-3 pr-4">Destino</th>
                        <th className="text-left pb-3 pr-4">Estado</th>
                        <th className="text-right pb-3">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingPedidos ? (
                        <tr><td colSpan="5" className="py-10 text-center text-slate-400 text-sm">⏳ Cargando...</td></tr>
                      ) : pedidosOperativosDashboard.length === 0 ? (
                        <tr><td colSpan="5" className="py-10 text-center text-slate-400 text-sm">No hay pedidos aún</td></tr>
                      ) : pedidosOperativosDashboard.slice(0, 7).map((pedido) => (
                        <tr key={pedido.id} className="border-b border-slate-800/50 hover:bg-slate-800/40 transition-colors cursor-pointer" onClick={() => setPedidoDetalle(pedido)}>
                          <td className="py-3 pr-4 text-white text-sm font-semibold">{nombreCompletoCliente(pedido.clientes)}</td>
                          <td className="py-3 pr-4 text-slate-400 text-sm">{pedido.categoria || '—'}</td>
                          <td className="py-3 pr-4 text-slate-400 text-sm max-w-[180px]">
                            <p className="truncate" title={destinoVisiblePedido(pedido)}>{destinoVisiblePedido(pedido)}</p>
                          </td>
                          <td className="py-3 pr-4"><span className={`px-2.5 py-1 rounded-full text-xs font-bold ${estadoColor(pedido.estado)}`}>{pedido.estado}</span></td>
                          <td className="py-3 text-right text-green-400 text-sm font-bold">${pedido.total || '0'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
          {/* PEDIDOS */}
          {seccionActiva === 'pedidos' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-white font-bold text-lg">Todos los Pedidos</h3>
                  <p className="text-slate-500 text-sm">Gestiona y da seguimiento a cada pedido</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="bg-slate-900 border border-slate-800 text-slate-400 px-4 py-3 rounded-xl text-xs max-w-xs">
                    La mayoría entra sola desde QuickBooks. Usa el botón solo para paquetes sin factura.
                  </div>
                  <button onClick={() => setMostrarFormPedido(true)}
                    className="bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap">
                    + Nuevo pedido
                  </button>
                </div>
              </div>

              <div className="relative mb-4">
                <span className="absolute left-4 top-3.5 text-slate-500">🔍</span>
                <input type="text" placeholder="Buscar cliente, ID, factura, destino, contenido o telefono..."
                  onChange={(e) => setBusquedaPedido(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-900 text-white rounded-xl border border-slate-700 focus:border-green-400 focus:outline-none" />
              </div>

              <div className="flex gap-2 mb-6 flex-wrap">
                {['Todos', 'Comprado', 'Recibido Miami', 'Empacado', 'pendiente', 'cotizado', 'confirmado', 'pagado', 'en_proceso', 'En camino', 'Enviado a La Ceiba', 'En transito a su destino final', 'Entregado', 'Atrasado'].map((filtro) => (
                  <button key={filtro} onClick={() => setFiltroEstado(filtro)}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-all border ${
                      filtroEstado === filtro
                        ? 'bg-green-500 text-white border-green-500'
                        : 'border-slate-700 text-slate-400 hover:border-green-500 hover:text-green-400'
                    }`}>
                    {filtro === 'pendiente' ? '🟡 Pendiente' :
                     filtro === 'cotizado' ? '💬 Cotizado' :
                     filtro === 'confirmado' ? '✅ Confirmado' :
                     filtro === 'pagado' ? '💰 Pagado' :
                     filtro === 'en_proceso' ? '📦 En proceso' :
                     filtro}
                  </button>
                ))}
              </div>

              <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
                <table className="w-full min-w-max">
                  <thead>
                    <tr className="text-slate-500 text-xs uppercase border-b border-slate-800">
                      <th className="text-left p-4">ID</th>
                      <th className="text-left p-4">Cliente</th>
                      <th className="text-left p-4">Tienda</th>
                      <th className="text-left p-4">Categoría</th>
                      <th className="text-left p-4">Productos / contenido</th>
                      <th className="text-left p-4">Destino</th>
                      <th className="text-left p-4">Estado</th>
                      <th className="text-left p-4">QuickBooks</th>
                      <th className="text-left p-4">Total</th>
                      <th className="text-left p-4">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingPedidos ? (
                      <tr><td colSpan="10" className="p-8 text-center text-slate-400">⏳ Cargando pedidos...</td></tr>
                    ) : pedidos
                      .filter((p) => {
                        const busqueda = textoNormalizado(busquedaPedido)
                        const camposBusqueda = [
                          nombreCompletoCliente(p.clientes),
                          p.tracking,
                          p.quickbooks_invoice_number,
                          p.quickbooks_invoice_id,
                          p.categoria,
                          p.quickbooks_line_item_name,
                          p.notas,
                          destinoVisiblePedido(p),
                          p.destino,
                          p.clientes?.telefono,
                          p.clientes?.email,
                          p.clientes?.direccion,
                        ].map((valor) => textoNormalizado(valor)).join(' ')
                        const matchBusqueda = !busqueda || camposBusqueda.includes(busqueda)
                        const estadoPedido = estadoNormal(p.estado)
                        const estadoFiltro = estadoNormal(filtroEstado)
                        const matchEstado = filtroEstado === 'Todos' || estadoPedido === estadoFiltro || estadoPedido.includes(estadoFiltro)
                        if (estadoPedido === 'entregado') {
                          const entregadoEn = p.fecha_entrega || p.updated_at
                          const hace24h = entregadoEn && (Date.now() - new Date(entregadoEn).getTime()) > 24 * 60 * 60 * 1000
                          if (hace24h) return false
                        }
                        return matchBusqueda && matchEstado
                      })
                      .map((pedido) => (
                      <tr key={pedido.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-all">
                        <td className="p-4 text-slate-500 text-sm font-mono">{pedido.tracking}</td>
                        <td className="p-4 text-white text-sm font-medium">{nombreCompletoCliente(pedido.clientes)}</td>
                        <td className="p-4 text-slate-400 text-sm">{pedido.tienda || '—'}</td>
                        <td className="p-4 text-slate-300 text-sm font-bold">{pedido.categoria || pedido.quickbooks_line_item_name || '—'}</td>
                        <td className="p-4 text-slate-400 text-sm max-w-xs">
                          <p className="truncate" title={pedido.notas || ''}>{pedido.notas || 'Sin contenido'}</p>
                        </td>
                        <td className="p-4 text-slate-400 text-sm max-w-xs">
                          <p className="truncate" title={destinoVisiblePedido(pedido)}>{destinoVisiblePedido(pedido)}</p>
                          {lineaOperacionPedido(pedido, 'Direccion destino') && <p className="text-slate-600 text-xs">{pedido.destino}</p>}
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            <select value={pedido.estado || 'pendiente'}
                            onChange={(e) => actualizarEstado(pedido.id, e.target.value)}
                            className={`px-2 py-1 rounded-full text-xs font-bold border outline-none cursor-pointer bg-white text-gray-800 border-gray-200 shadow-sm`}>
                            <option value="Comprado">Comprado</option>
                            <option value="Recibido Miami">Recibido Miami</option>
                            <option value="Empacado">Empacado</option>
                            <option value="pendiente">🟡 Pendiente cotización</option>
                            <option value="cotizado">💬 Cotizado</option>
                            <option value="confirmado">✅ Confirmado</option>
                            <option value="pagado">💰 Pagado</option>
                            <option value="en_proceso">📦 En proceso</option>
                            <option value="En camino">✈️ En camino</option>
                            <option value="Recibido en Roatán">📬 Recibido en Roatán</option>
                            <option value="Enviado a La Ceiba">🛥️ Enviado a La Ceiba</option>
                            <option value="En transito a su destino final">🚚 En transito a su destino final</option>
                            <option value="Recibido en Venezuela">📬 Recibido en Venezuela</option>
                            <option value="Entregado">✅ Entregado</option>
                            <option value="Atrasado">🔴 Atrasado</option>
                            </select>
                            {opcionEntregaRoatanPedido(pedido) && (
                              <p className="text-orange-400 text-[11px] font-bold">Entrega Roatan: {opcionEntregaRoatanPedido(pedido)}</p>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          {/* Sin factura de QuickBooks = pedido creado a mano en ShipCore */}
                          {!pedido.quickbooks_invoice_id && !pedido.quickbooks_invoice_number ? (
                            <span className="px-2 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300"
                              title="Pedido creado manualmente en ShipCore. No pasa por QuickBooks.">
                              Manual
                            </span>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${badgeQuickBooks(estadoQuickBooksPedido(pedido))}`}>
                              {estadoQuickBooksPedido(pedido)}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-white text-sm font-bold">${pedido.total || '0.00'}</td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <button onClick={() => setPedidoDetalle(pedido)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white px-3 py-1.5 rounded-lg text-xs transition-all">👁️ Ver</button>
                            <button onClick={() => setPedidoEditando(pedido)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white px-3 py-1.5 rounded-lg text-xs transition-all">✏️ Editar</button>
                            <button onClick={() => setPedidoQR(pedido)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white px-3 py-1.5 rounded-lg text-xs transition-all">🏷️ QR</button>
                            <button onClick={() => eliminarPedido(pedido)} className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg text-xs transition-all">Eliminar</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MODAL DETALLE PEDIDO CON MAPA */}
              {pedidoDetalle && (
                <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-[1000] overflow-auto py-4 px-4">
                  <button onClick={() => setPedidoDetalle(null)} className="fixed top-4 right-4 z-[1001] bg-red-500 hover:bg-red-600 text-white w-11 h-11 rounded-full text-2xl font-bold shadow-xl">×</button>
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 w-full max-w-4xl my-4">
                    <div className="sticky top-0 z-10 bg-slate-900 flex items-center justify-between p-6 border-b border-slate-800 rounded-t-2xl">
                      <div>
                        <h3 className="text-white font-bold text-lg">📦 {pedidoDetalle.tracking}</h3>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${estadoColor(pedidoDetalle.estado)}`}>{pedidoDetalle.estado}</span>
                      </div>
                      <button onClick={() => setPedidoDetalle(null)} className="text-slate-400 hover:text-white text-2xl">×</button>
                    </div>
                    <div className="p-6 space-y-3">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">👤 Cliente</p>
                          <p className="text-white font-bold">{nombreCompletoCliente(pedidoDetalle.clientes)}</p>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">📱 Teléfono</p>
                          <a href={`tel:${pedidoDetalle.clientes?.telefono}`} className="text-green-400 font-bold">{pedidoDetalle.clientes?.telefono || '—'}</a>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">🛒 Tienda</p>
                          <p className="text-white font-medium">{pedidoDetalle.tienda || '—'}</p>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">📦 Categoría</p>
                          <p className="text-white font-medium">{pedidoDetalle.categoria}</p>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">✈️ Tipo envío</p>
                          <p className="text-white font-medium">{(pedidoDetalle.viaje_fecha || pedidoDetalle.viaje_nombre) ? (pedidoDetalle.tipo_envio || '-') : 'Pendiente de viaje'}</p>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">⚖️ Peso</p>
                          <p className="text-white font-bold">{pedidoDetalle.peso ? pedidoDetalle.peso + ' lbs' : 'Sin pesar'}</p>
                        </div>
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">💰 Total</p>
                          <p className="text-green-400 font-bold text-lg">${pedidoDetalle.total}</p>
                        </div>
                      </div>
                      <ProgresoPedido estado={pedidoDetalle.estado} />
                      <BotonesWhatsAppPedido pedido={pedidoDetalle} />
                      {pedidoDetalle.notas && (
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">📝 Contenido</p>
                          <p className="text-white text-sm">{pedidoDetalle.notas}</p>
                        </div>
                      )}
                      <ControlOperativoPedido pedido={pedidoDetalle} />
                      <QuickBooksDetallePedido pedido={pedidoDetalle} />
                      {comprobanteEntrega && (
                        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-green-400 font-bold text-sm">Comprobante de entrega</p>
                        <span className="text-green-400/70 text-xs">
                          {comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at
                            ? new Date(comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at).toLocaleString('es-HN')
                            : 'Sin fecha'}
                        </span>
                      </div>
                      {comprobanteEntrega.sin_detalle_completo && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-3">
                          <p className="text-yellow-400 text-xs">Este pedido tiene respaldo de entrega, pero no tiene foto/firma guardada en historial.</p>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-3">
                            <div>
                              <p className="text-slate-400 text-xs">Recibido por</p>
                              <p className="text-white font-bold">{comprobanteEntrega.recibido_por || '—'}</p>
                            </div>
                            <div>
                              <p className="text-slate-400 text-xs">Telefono recibe</p>
                              <p className="text-white font-bold">{comprobanteEntrega.telefono_recibe || '—'}</p>
                            </div>
                          </div>
                          {fotosDelComprobante(comprobanteEntrega).length > 0 ? (
                            <div className="mb-3">
                              <p className="text-slate-400 text-xs mb-1">Fotos de entrega</p>
                              <div className="grid grid-cols-1 gap-2">
                                {fotosDelComprobante(comprobanteEntrega).map((foto, index) => (
                                  <img key={`${foto.url}-${index}`} src={foto.url} alt={foto.nombre} className="w-full rounded-lg border border-slate-700" />
                                ))}
                              </div>
                            </div>
                          ) : comprobanteEntrega.foto_nombre && (
                            <p className="text-slate-400 text-xs mb-3">Foto registrada: {comprobanteEntrega.foto_nombre}</p>
                          )}
                          {(comprobanteEntrega.firma_url || comprobanteEntrega.firma?.startsWith('data:image')) && (
                            <div>
                              <p className="text-slate-400 text-xs mb-1">Firma</p>
                              <img src={comprobanteEntrega.firma_url || comprobanteEntrega.firma} alt="Firma de entrega" className="w-full bg-white rounded-lg border border-slate-700" />
                            </div>
                          )}
                          {pedidoDetalle.clientes?.telefono && (
                            <a
                              href={`https://wa.me/${pedidoDetalle.clientes.telefono.replace(/\D/g,'')}?text=${encodeURIComponent(`Hola ${pedidoDetalle.clientes?.nombre || ''}, tu paquete ${pedidoDetalle.tracking} fue entregado. Recibido por: ${comprobanteEntrega.recibido_por || '-'} el ${comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at ? new Date(comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at).toLocaleString('es-HN') : 'dia de hoy'}.`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block w-full mt-3 bg-green-500/10 hover:bg-green-500/20 text-green-400 font-bold py-3 rounded-xl text-center"
                            >
                              Enviar comprobante por WhatsApp
                            </a>
                          )}
                        </div>
                      )}
                      {(pedidoDetalle.estado === 'pendiente' || pedidoDetalle.estado === 'cotizado') && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3">
                          <p className="text-yellow-400 text-xs font-bold mb-1">⚠️ Acción requerida</p>
                          <p className="text-yellow-400/70 text-xs">Cotizar precio en QuickBooks y enviar factura al cliente</p>
                        </div>
                      )}
                      {pedidoDetalle.estado === 'confirmado' && (
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3">
                          <p className="text-blue-400 text-xs font-bold mb-1">💰 Esperando pago</p>
                          <p className="text-blue-400/70 text-xs">Cliente confirmó — esperando pago por Zelle/transferencia</p>
                        </div>
                      )}
                      {pedidoDetalle.estado === 'pagado' && (
                        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3">
                          <p className="text-green-400 text-xs font-bold mb-1">✅ Pagado</p>
                          <p className="text-green-400/70 text-xs">Comprar el producto y crear QR cuando llegue a Miami</p>
                        </div>
                      )}
                      {pedidoDetalle.link_producto && (
                        <div className="bg-slate-800 rounded-xl p-3">
                          <p className="text-slate-400 text-xs mb-1">🔗 Link del producto</p>
                          <a href={pedidoDetalle.link_producto} target="_blank" rel="noreferrer"
                            className="text-green-400 text-sm underline break-all">{pedidoDetalle.link_producto}</a>
                        </div>
                      )}
                      {/* MAPA */}
                      {(() => {
                        const destinos = {
                          'Roatán': { lat: 16.3107, lng: -86.5517 },
                          'San Pedro': { lat: 15.5003, lng: -88.0255 },
                          'Venezuela': { lat: 10.4806, lng: -66.9036 },
                          'Caracas': { lat: 10.4806, lng: -66.9036 },
                        }
                        const key = Object.keys(destinos).find(k => pedidoDetalle.destino?.includes(k))
                        const coords = destinos[key]
                        if (!coords) return null
                        return (
                          <div className="rounded-xl overflow-hidden border border-slate-700">
                            <div className="bg-slate-800 px-3 py-2 flex items-center justify-between">
                              <span className="text-white text-sm font-medium">📍 {pedidoDetalle.destino}</span>
                              <a href={`https://maps.google.com/?q=${coords.lat},${coords.lng}`} target="_blank" rel="noreferrer"
                                className="text-green-400 text-xs underline">Abrir Maps</a>
                            </div>
                            <iframe title="mapa"
                              src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=12&output=embed`}
                              width="100%" height="200" style={{border:0}} allowFullScreen="" loading="lazy" />
                          </div>
                        )
                      })()}
                      <div className="flex gap-3 pt-2">
                        <button onClick={() => { setPedidoQR(pedidoDetalle); setPedidoDetalle(null) }}
                          className="flex-1 bg-slate-800 text-white py-3 rounded-xl text-sm">🏷️ Ver QR</button>
                        {pedidoDetalle.clientes?.telefono && (
                          <a href={`https://wa.me/${pedidoDetalle.clientes.telefono.replace(/\D/g,'')}?text=${encodeURIComponent(mensajeWhatsAppPedido(pedidoDetalle, 'estado'))}`}
                            target="_blank" rel="noreferrer"
                            className="flex-1 bg-green-500 text-white py-3 rounded-xl text-sm font-bold text-center">📱 WhatsApp</a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODAL NUEVO PEDIDO */}
              {mostrarFormPedido && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 overflow-auto py-8 px-4">
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-lg">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-white font-bold text-lg">➕ Nuevo Pedido</h3>
                      <button onClick={() => setMostrarFormPedido(false)} className="text-slate-400 hover:text-white text-2xl">×</button>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="text-slate-400 text-sm">Buscar Cliente</label>
                        <ClienteBuscador clientes={clientes} onSelect={(cli) => setNuevoP({...nuevoP, cliente_id: cli.id, clienteNombre: cli.nombre})} />
                        {clientes.length === 0 && <p className="text-yellow-400 text-xs mt-1">⚠️ No hay clientes. Agrega uno primero.</p>}
                        {nuevoP.clienteNombre && <p className="text-green-400 text-xs mt-1">✅ {nuevoP.clienteNombre}</p>}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-slate-400 text-sm">Destino</label>
                          <select onChange={(e) => setNuevoP({...nuevoP, destino: e.target.value})}
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                            <option value="🇭🇳 Roatán">🇭🇳 Roatán</option>
                            <option value="🇭🇳 San Pedro">🇭🇳 San Pedro</option>
                            <option value="🇻🇪 Venezuela">🇻🇪 Venezuela</option>
                            <option value="🇻🇪 Caracas">🇻🇪 Caracas</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-slate-400 text-sm">Tipo de Envío</label>
                          <select onChange={(e) => setNuevoP({...nuevoP, envio: e.target.value})}
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                            <option value="✈️ Avión">✈️ Avión</option>
                            <option value="🚢 Barco">🚢 Barco</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">Descripción del contenido</label>
                        <input type="text" placeholder="Ej: Repuesto de carro, valvulas, tijeras..."
                          onChange={(e) => setNuevoP({...nuevoP, notas: e.target.value})}
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-slate-400 text-sm">Cantidad de paquetes/articulos</label>
                          <input type="number" min="1" max="50" value={nuevoP.cantidadPaquetes || 1}
                            onChange={(e) => setNuevoP({...nuevoP, cantidadPaquetes: e.target.value})}
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                        </div>
                        <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
                          <p className="text-slate-400 text-xs">QR generados</p>
                          <p className="text-white font-bold">{Math.max(1, parseInt(nuevoP.cantidadPaquetes || 1, 10))} sticker(s) discretos</p>
                        </div>
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">Productos / contenido por paquete (opcional, una linea por QR)</label>
                        <textarea value={nuevoP.descripcionesPaquetes || ''}
                          onChange={(e) => setNuevoP({...nuevoP, descripcionesPaquetes: e.target.value})}
                          placeholder={'Bolsa Amazon\nZapatos\nRopa'}
                          rows="3"
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-slate-400 text-sm">Tienda</label>
                          <select onChange={(e) => setNuevoP({...nuevoP, tienda: e.target.value})}
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                            <option value="">— Selecciona —</option>
                            <option value="Amazon">🛒 Amazon</option>
                            <option value="Shein">👗 Shein</option>
                            <option value="Walmart">🏪 Walmart</option>
                            <option value="eBay">📦 eBay</option>
                            <option value="Nike">👟 Nike</option>
                            <option value="Otra">🔗 Otra</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-slate-400 text-sm">Link del producto (opcional)</label>
                          <input type="text" placeholder="https://amazon.com/..."
                            onChange={(e) => setNuevoP({...nuevoP, link_producto: e.target.value})}
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                        </div>
                      </div>
                      <div className="flex gap-3 mt-2">
                        <button onClick={() => setMostrarFormPedido(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-400 py-3 rounded-xl transition-all">Cancelar</button>
                        <button onClick={guardarPedido} disabled={guardando}
                          className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-green-500/20 disabled:opacity-50">
                          {guardando ? '⏳ Guardando...' : '✅ Guardar y Generar QR'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODAL EDITAR PEDIDO */}
              {/* MODAL EDITAR PEDIDO */}
              {pedidoEditando && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 overflow-auto py-8 px-4">
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 w-full max-w-lg">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-white font-bold text-lg">✏️ Editar — {pedidoEditando.tracking}</h3>
                      <button onClick={() => setPedidoEditando(null)} className="text-slate-400 text-2xl">×</button>
                    </div>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-slate-400 text-sm">⚖️ Peso (lbs)</label>
                          <input type="number" step="0.1" defaultValue={pedidoEditando.peso || ''}
                            onChange={(e) => setPedidoEditando({...pedidoEditando, peso: parseFloat(e.target.value)})}
                            placeholder="Ej: 3.5"
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                        </div>
                        <div>
                          <label className="text-slate-400 text-sm">💰 Total ($)</label>
                          <input type="number" step="0.01" defaultValue={pedidoEditando.total || ''}
                            onChange={(e) => setPedidoEditando({...pedidoEditando, total: parseFloat(e.target.value)})}
                            placeholder="Ej: 150.00"
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                        </div>
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">📊 Estado</label>
                        <select defaultValue={pedidoEditando.estado || 'pendiente'}
                          onChange={(e) => setPedidoEditando({...pedidoEditando, estado: e.target.value})}
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                          <option value="Comprado">Comprado</option>
                          <option value="Recibido Miami">Recibido Miami</option>
                          <option value="Empacado">Empacado</option>
                          <option value="pendiente">🟡 Pendiente cotización</option>
                          <option value="cotizado">💬 Cotizado</option>
                          <option value="confirmado">✅ Confirmado</option>
                          <option value="pagado">💰 Pagado</option>
                          <option value="en_proceso">📦 En proceso</option>
                          <option value="En camino">✈️ En camino</option>
                          <option value="Recibido en Roatán">📬 Recibido en Roatán</option>
                          <option value="Enviado a La Ceiba">🛥️ Enviado a La Ceiba</option>
                          <option value="En transito a su destino final">🚚 En transito a su destino final</option>
                          <option value="Recibido en Venezuela">📬 Recibido en Venezuela</option>
                          <option value="Entregado">✅ Entregado</option>
                          <option value="Atrasado">🔴 Atrasado</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">🛒 Tienda</label>
                        <select defaultValue={pedidoEditando.tienda || ''}
                          onChange={(e) => setPedidoEditando({...pedidoEditando, tienda: e.target.value})}
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none">
                          <option value="">— Selecciona —</option>
                          <option value="Amazon">🛒 Amazon</option>
                          <option value="Shein">👗 Shein</option>
                          <option value="Walmart">🏪 Walmart</option>
                          <option value="eBay">📦 eBay</option>
                          <option value="Nike">👟 Nike</option>
                          <option value="Otra">🔗 Otra</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">🔗 Link del producto</label>
                        <input type="text" defaultValue={pedidoEditando.link_producto || ''}
                          onChange={(e) => setPedidoEditando({...pedidoEditando, link_producto: e.target.value})}
                          placeholder="https://amazon.com/..."
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">🚚 Tracking Courier (FedEx, UPS, etc.)</label>
                        <input type="text" defaultValue={pedidoEditando.tracking_courier || ''}
                          onChange={(e) => setPedidoEditando({...pedidoEditando, tracking_courier: e.target.value})}
                          placeholder="Ej: 123456789012"
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">📅 Fecha estimada de entrega</label>
                        <input type="date" defaultValue={pedidoEditando.fecha_estimada_entrega || ''}
                          onChange={(e) => setPedidoEditando({...pedidoEditando, fecha_estimada_entrega: e.target.value})}
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none" />
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm">Opcion de entrega desde Roatan</label>
                        <input type="text" list="opciones-entrega-roatan" defaultValue={entregaRoatanPedido(pedidoEditando).via}
                          onChange={(e) => {
                            const actual = entregaRoatanPedido(pedidoEditando)
                            setPedidoEditando({...pedidoEditando, viaje_notas: notaEntregaRoatan({ ...actual, via: e.target.value })})
                          }}
                          placeholder="Ej: Retiro Roatan, CM, yate, mandado a Ceiba"
                          className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-orange-400 focus:outline-none" />
                        <datalist id="opciones-entrega-roatan">
                          <option value="Retiro en Roatan" />
                          <option value="CM" />
                          <option value="Yate" />
                          <option value="Mandado a Ceiba" />
                        </datalist>
                        <p className="text-slate-500 text-xs mt-1">Meghan o la asistente escriben aqui la via: CM, yate, retiro en Roatan o mandado.</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="text-slate-400 text-sm">Quien recibe</label>
                          <input type="text" defaultValue={entregaRoatanPedido(pedidoEditando).recibe}
                            onChange={(e) => {
                              const actual = entregaRoatanPedido(pedidoEditando)
                              setPedidoEditando({...pedidoEditando, viaje_notas: notaEntregaRoatan({ ...actual, recibe: e.target.value })})
                            }}
                            placeholder="Nombre completo"
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-orange-400 focus:outline-none" />
                        </div>
                        <div>
                          <label className="text-slate-400 text-sm">Identidad</label>
                          <input type="text" defaultValue={entregaRoatanPedido(pedidoEditando).identidad}
                            onChange={(e) => {
                              const actual = entregaRoatanPedido(pedidoEditando)
                              setPedidoEditando({...pedidoEditando, viaje_notas: notaEntregaRoatan({ ...actual, identidad: e.target.value })})
                            }}
                            placeholder="0801..."
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-orange-400 focus:outline-none" />
                        </div>
                        <div>
                          <label className="text-slate-400 text-sm">Telefono recibe</label>
                          <input type="tel" defaultValue={entregaRoatanPedido(pedidoEditando).telefono}
                            onChange={(e) => {
                              const actual = entregaRoatanPedido(pedidoEditando)
                              setPedidoEditando({...pedidoEditando, viaje_notas: notaEntregaRoatan({ ...actual, telefono: e.target.value })})
                            }}
                            placeholder="9999-9999"
                            className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-orange-400 focus:outline-none" />
                        </div>
                      </div>
                      </div>
                      <div className="flex gap-3 pt-2">
                        <button onClick={() => setPedidoEditando(null)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl">Cancelar</button>
                        <button onClick={async () => {
                          await supabase.from('pedidos').update({
                            peso: pedidoEditando.peso,
                            total: pedidoEditando.total,
                            estado: pedidoEditando.estado,
                            tienda: pedidoEditando.tienda,
                            link_producto: pedidoEditando.link_producto,
                            notas: pedidoEditando.notas,
                            viaje_notas: pedidoEditando.viaje_notas,
                            tracking_courier: pedidoEditando.tracking_courier,
                            fecha_estimada_entrega: pedidoEditando.fecha_estimada_entrega,
                          }).eq('id', pedidoEditando.id)
                          await supabase.from('historial_estados').insert({
                            pedido_id: pedidoEditando.id,
                            estado_anterior: pedidos.find(p => p.id === pedidoEditando.id)?.estado,
                            estado_nuevo: pedidoEditando.estado,
                            notas: 'Editado manualmente'
                          })
                          setPedidos(pedidos.map(p => p.id === pedidoEditando.id ? {...p, ...pedidoEditando} : p))
                          setPedidoEditando(null)
                        }} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-xl">
                          ✅ Guardar Cambios
                        </button>
                      </div>
                    </div>
                  </div>
                
              )}

              {/* MODAL QR */}
              {pedidoQR && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
                  <div className="bg-white rounded-xl p-3 w-full max-w-[140px]" id="etiqueta-print">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-black text-gray-900 text-sm">QR</p>
                      </div>
                      <button onClick={() => setPedidoQR(null)} className="text-gray-400 text-xl no-print">×</button>
                    </div>
                    <div className="qr-mini-card flex flex-col items-center">
                      <QRCodeSVG className="qr-mini-svg" value={urlPublicaTracking(pedidoQR.tracking)} size={64} level="H" />
                      <p className="qr-mini-code font-mono font-black text-[10px] mt-1 text-gray-900">{pedidoQR.tracking}</p>
                    </div>
                    <button onClick={() => window.print()} className="w-full mt-3 bg-green-500 text-white font-bold py-2 rounded-xl no-print text-sm">
                      🖨️ Imprimir Etiqueta
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {seccionActiva === 'miami' && (
            <>
              <MiamiSeccion pedidos={pedidos} clientes={clientes} onDatosActualizados={cargarDatos} onLoteQR={setLoteQR} onVerPedido={setPedidoDetalle} />
              {loteQR && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4 overflow-auto py-8">
                  <div className="bg-white rounded-xl p-4 w-full max-w-lg" id="etiqueta-print">
                    <div className="flex items-center justify-between mb-3 no-print">
                      <div>
                        <p className="font-black text-gray-900">QR discretos - {loteQR.nombre}</p>
                        <p className="text-gray-500 text-sm">{loteQR.pedidos.length} paquete(s) seleccionados</p>
                      </div>
                      <button onClick={() => setLoteQR(null)} className="text-gray-400 text-xl">x</button>
                    </div>
                    <div className="qr-lote-grid grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
                      {loteQR.pedidos.map((p) => (
                        <div key={p.id || p.tracking} className="qr-lote-card border border-gray-300 rounded p-1 flex flex-col items-center break-inside-avoid">
                          <QRCodeSVG className="qr-lote-svg" value={urlPublicaTracking(p.tracking)} size={50} level="H" />
                          <p className="qr-lote-tracking font-mono font-black text-[7px] mt-0.5 text-gray-900 leading-tight">{p.tracking}</p>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => window.print()} className="w-full mt-3 bg-green-500 text-white font-bold py-2 rounded-xl no-print text-sm">
                      Imprimir QR discretos
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* CLIENTES */}
          {seccionActiva === 'clientes' && (
            <>
              <ClientesSeccion clientes={clientes} onClienteCreado={cargarDatos} busquedaCliente={busquedaCliente} setBusquedaCliente={setBusquedaCliente} pedidos={pedidos} onLoteQR={setLoteQR} onVerPedido={setPedidoDetalle} />
              {/* MODAL QR LOTE */}
              {loteQR && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4 overflow-auto py-8">
                  <div className="bg-white rounded-xl p-4 w-full max-w-lg" id="etiqueta-print">
                    <div className="flex items-center justify-between mb-3 no-print">
                      <div>
                        <p className="font-black text-gray-900">QR discretos - {loteQR.nombre}</p>
                        <p className="text-gray-500 text-sm">{loteQR.pedidos.length} paquete(s) seleccionados</p>
                      </div>
                      <button onClick={() => setLoteQR(null)} className="text-gray-400 text-xl">×</button>
                    </div>
                    <div className="qr-lote-grid grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
                      {loteQR.pedidos.map((p) => (
                        <div key={p.id || p.tracking} className="qr-lote-card border border-gray-300 rounded p-1 flex flex-col items-center break-inside-avoid">
                          <QRCodeSVG className="qr-lote-svg" value={urlPublicaTracking(p.tracking)} size={50} level="H" />
                          <p className="qr-lote-tracking font-mono font-black text-[7px] mt-0.5 text-gray-900 leading-tight">{p.tracking}</p>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => window.print()} className="w-full mt-3 bg-green-500 text-white font-bold py-2 rounded-xl no-print text-sm">
                      Imprimir QR discretos
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {seccionActiva === 'viajes' && (
            <ViajesModulo pedidos={pedidos} onDatosActualizados={cargarDatos} />
          )}

          {seccionActiva === 'quickbooks' && (
            <QuickBooksModulo pedidos={pedidos} onDatosActualizados={cargarDatos} onVerPedido={setPedidoDetalle} modo={modo} />
          )}

          {seccionActiva === 'repartidores' && (
            <RepartidoresSeccion
              repartidores={repartidores}
              pedidos={pedidos}
              listasEntrega={listasEntrega}
              onDatosActualizados={cargarDatos}
              onVerPedido={setPedidoDetalle}
            />
          )}

          {/* PAGOS */}
          {seccionActiva === 'pagos' && <PagosQuickBooksView pedidos={pedidos} />}

          {false && seccionActiva === 'pagos' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div><h3 className="text-white font-bold text-lg">Control de Pagos</h3><p className="text-slate-500 text-sm">Seguimiento de cobros y deudas</p></div>
                <button onClick={() => window.print()} className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all">🖨️ Imprimir Reporte</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {[
                  { label: 'Total Cobrado', value: '$' + pedidos.filter(p => p.estado === 'Entregado').reduce((s,p) => s+(p.total||0), 0).toFixed(2), icon: '✅', color: 'from-green-500 to-emerald-600' },
                  { label: 'Pendiente por Cobrar', value: '$' + pedidos.filter(p => p.estado !== 'Entregado').reduce((s,p) => s+(p.total||0), 0).toFixed(2), icon: '⏳', color: 'from-red-500 to-red-600' },
                  { label: 'Total General', value: '$' + pedidos.reduce((s,p) => s+(p.total||0), 0).toFixed(2), icon: '📊', color: 'from-blue-500 to-blue-600' },
                ].map((card) => (
                  <div key={card.label} className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                    <div className={`bg-gradient-to-br ${card.color} w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-4`}>{card.icon}</div>
                    <p className="text-slate-400 text-sm">{card.label}</p>
                    <p className="text-white text-3xl font-bold mt-1">{card.value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-slate-900 rounded-2xl border border-slate-800 mb-6">
                <div className="p-6 border-b border-slate-800"><h3 className="text-red-400 font-bold">🔴 Pedidos Pendientes de Pago</h3></div>
                <div className="p-6 space-y-4">
                  {pedidos.filter(p => p.estado !== 'Entregado' && p.total > 0).length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-4">No hay pedidos pendientes</p>
                  ) : pedidos.filter(p => p.estado !== 'Entregado' && p.total > 0).map((pedido) => (
                    <div key={pedido.id} className="flex items-center justify-between bg-slate-800 rounded-xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center text-red-400 font-bold">{pedido.clientes?.nombre?.charAt(0) || '?'}</div>
                        <div>
                          <p className="text-white font-medium">{pedido.clientes?.nombre || '—'}</p>
                          <p className="text-slate-500 text-sm">{pedido.tracking} · {pedido.estado}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-red-400 font-bold text-lg">${pedido.total}</span>
                        {pedido.clientes?.telefono && (
                          <a href={`https://wa.me/${pedido.clientes.telefono.replace(/\D/g,'')}?text=Hola ${pedido.clientes.nombre}, te recordamos que tienes un saldo pendiente de $${pedido.total} con Prime Value & Logistics. ¡Gracias!`}
                            target="_blank" rel="noreferrer"
                            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm transition-all">📱 Recordar</a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-slate-900 rounded-2xl border border-slate-800">
                <div className="p-6 border-b border-slate-800"><h3 className="text-green-400 font-bold">✅ Pedidos Entregados</h3></div>
                <div className="p-6 space-y-3">
                  {pedidosEntregadosDashboard.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-4">No hay pedidos entregados aún</p>
                  ) : pedidos.filter(p => p.estado === 'Entregado').map((pedido) => (
                    <div key={pedido.id} className="flex items-center justify-between bg-slate-800 rounded-xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center text-green-400 font-bold">{pedido.clientes?.nombre?.charAt(0) || '?'}</div>
                        <div><p className="text-white font-medium">{pedido.clientes?.nombre || '—'}</p><p className="text-slate-500 text-sm">{pedido.tracking}</p></div>
                      </div>
                      <span className="text-green-400 font-bold">${pedido.total} ✅</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {seccionActiva === 'etiquetas' && <EtiquetasModulo pedidos={pedidos} />}
          {seccionActiva === 'reportes' && <ReportesAvanzadosModulo pedidos={pedidos} loading={loadingPedidos} />}
          {seccionActiva === 'estadisticas' && <EstadisticasModulo />}
          {seccionActiva === 'financiero' && <FinancieroModulo />}
          {seccionActiva === 'comunicaciones' && <ComunicacionesModulo />}
          {seccionActiva === 'alertas' && <AlertasModulo />}
          {seccionActiva === 'calendario' && <CalendarioModulo />}
          {seccionActiva === 'tablero' && <TableroEnVivoModulo />}
          {seccionActiva === 'configuracion' && <ConfiguracionModulo />}

          {pedidoDetalle && seccionActiva !== 'pedidos' && (
            <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-[1000] overflow-auto py-4 px-4">
              <button onClick={() => setPedidoDetalle(null)} className="fixed top-4 right-4 z-[1001] bg-red-500 hover:bg-red-600 text-white w-11 h-11 rounded-full text-2xl font-bold shadow-xl">×</button>
              <div className="bg-slate-900 rounded-2xl border border-slate-800 w-full max-w-4xl my-4">
                <div className="sticky top-0 z-10 bg-slate-900 flex items-center justify-between p-6 border-b border-slate-800 rounded-t-2xl">
                  <div>
                    <h3 className="text-white font-bold text-lg">📦 {pedidoDetalle.tracking}</h3>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${estadoColor(pedidoDetalle.estado)}`}>{pedidoDetalle.estado}</span>
                  </div>
                  <button onClick={() => setPedidoDetalle(null)} className="text-slate-400 hover:text-white text-2xl">×</button>
                </div>

                <div className="p-6 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="bg-slate-800 rounded-xl p-3">
                      <p className="text-slate-400 text-xs mb-1">Cliente</p>
                      <p className="text-white font-bold">{nombreCompletoCliente(pedidoDetalle.clientes)}</p>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-3">
                      <p className="text-slate-400 text-xs mb-1">Destino</p>
                      <p className="text-white font-bold">{pedidoDetalle.destino || '—'}</p>
                    </div>
                  </div>

                  <ProgresoPedido estado={pedidoDetalle.estado} />
                  <BotonesWhatsAppPedido pedido={pedidoDetalle} />
                  <ControlOperativoPedido pedido={pedidoDetalle} />
                  <QuickBooksDetallePedido pedido={pedidoDetalle} />

                  {comprobanteEntrega ? (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <p className="text-green-400 font-bold text-sm">Comprobante de entrega</p>
                        <span className="text-green-400/70 text-xs text-right">
                          {comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at
                            ? new Date(comprobanteEntrega.entregado_at || comprobanteEntrega.historial_at).toLocaleString('es-HN')
                            : 'Sin fecha'}
                        </span>
                      </div>
                      {comprobanteEntrega.sin_detalle_completo && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-3">
                          <p className="text-yellow-400 text-xs">Este pedido tiene respaldo de entrega, pero no tiene foto/firma guardada en historial.</p>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-3">
                        <div>
                          <p className="text-slate-400 text-xs">Recibido por</p>
                          <p className="text-white font-bold">{comprobanteEntrega.recibido_por || '—'}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Teléfono recibe</p>
                          <p className="text-white font-bold">{comprobanteEntrega.telefono_recibe || '—'}</p>
                        </div>
                      </div>
                      {fotosDelComprobante(comprobanteEntrega).length > 0 ? (
                        <div className="mb-3">
                          <p className="text-slate-400 text-xs mb-1">Fotos de entrega</p>
                          <div className="grid grid-cols-1 gap-2">
                            {fotosDelComprobante(comprobanteEntrega).map((foto, index) => (
                              <img key={`${foto.url}-${index}`} src={foto.url} alt={foto.nombre} className="w-full rounded-lg border border-slate-700" />
                            ))}
                          </div>
                        </div>
                      ) : comprobanteEntrega.foto_nombre ? (
                        <p className="text-slate-400 text-xs mb-3">Foto registrada: {comprobanteEntrega.foto_nombre}</p>
                      ) : null}
                      {(comprobanteEntrega.firma_url || comprobanteEntrega.firma?.startsWith('data:image')) && (
                        <div>
                          <p className="text-slate-400 text-xs mb-1">Firma</p>
                          <img src={comprobanteEntrega.firma_url || comprobanteEntrega.firma} alt="Firma de entrega" className="w-full bg-white rounded-lg border border-slate-700" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-800 rounded-xl p-4 text-center text-slate-400 text-sm">
                      Este pedido todavía no tiene comprobante de entrega.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async () => {
    setLoading(true)
    setError('')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError('Correo o contraseña incorrectos')
    } else {
      onLogin(data.user)

    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="text-center mb-8">
          <BrandLogo size="xl" rounded="rounded-2xl" className="mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">ShipCore</h1>
          <p className="text-teal-600 text-sm mt-1">Prime Value & Logistics</p>
          <p className="text-gray-400 text-xs mt-1">Miami · Roatán · Venezuela</p>
        </div>
        {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="text-gray-600 text-sm font-medium">Correo electrónico</label>
            <input type="email" onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 p-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="correo@ejemplo.com" />
          </div>
          <div>
            <label className="text-gray-600 text-sm font-medium">Contraseña</label>
            <input type="password" onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className="w-full mt-1 p-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="••••••••" />
          </div>
          <button onClick={handleLogin} disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-lg mt-4 transition-all disabled:opacity-50 shadow-lg shadow-teal-600/30">
            {loading ? 'Cargando...' : 'Iniciar Sesión'}
          </button>
        </div>
      </div>
    </div>
  )
}

function FirmaCanvas({ value, onChange }) {
  const canvasRef = React.useRef(null)
  const dibujandoRef = React.useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  const punto = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  const empezar = (e) => {
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const p = punto(e)
    dibujandoRef.current = true
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }

  const dibujar = (e) => {
    if (!dibujandoRef.current) return
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const p = punto(e)
    ctx.lineTo(p.x, p.y)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  const terminar = () => {
    if (!dibujandoRef.current) return
    dibujandoRef.current = false
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  const limpiar = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    onChange('')
  }

  return (
    <div className="mt-1">
      <canvas
        ref={canvasRef}
        width="420"
        height="170"
        onPointerDown={empezar}
        onPointerMove={dibujar}
        onPointerUp={terminar}
        onPointerLeave={terminar}
        className="w-full h-40 bg-white rounded-lg border border-slate-700 touch-none"
      />
      <div className="flex items-center justify-between mt-2">
        <p className="text-slate-500 text-xs">{value ? 'Firma capturada' : 'Firma dentro del cuadro'}</p>
        <button type="button" onClick={limpiar} className="text-slate-400 hover:text-white text-xs">
          Limpiar firma
        </button>
      </div>
    </div>
  )
}

const fotoADataUrl = (file) => new Promise((resolve) => {
  if (!file) {
    resolve(null)
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const maxSize = 600
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.58))
    }
    img.onerror = () => resolve(null)
    img.src = reader.result
  }
  reader.onerror = () => resolve(null)
  reader.readAsDataURL(file)
})

function VistaRepartidor({ onLogout }) {
  const { idioma, setIdioma } = useIdioma()
  const [modo, setModo] = useState(null)
  const [codigo, setCodigo] = useState('')
  const [pedido, setPedido] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [recibidoPor, setRecibidoPor] = useState('')
  const [telefonoRecibe, setTelefonoRecibe] = useState('')
  const [fotos, setFotos] = useState([])
  const [firma, setFirma] = useState('')
  const [confirmado, setConfirmado] = useState(false)
  const [repartidor, setRepartidor] = useState(null)
  const [entregasAsignadas, setEntregasAsignadas] = useState([])
  const [historialEntregas, setHistorialEntregas] = useState([])
  const [pedidoComprobante, setPedidoComprobante] = useState(null)
  const [comprobanteSeleccionado, setComprobanteSeleccionado] = useState(null)
  const [cargandoEntregas, setCargandoEntregas] = useState(true)

  const cargarMisEntregas = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) {
      setCargandoEntregas(true)
      setError('')
    }
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user

    if (!user) {
      setCargandoEntregas(false)
      setError('Sesion vencida. Cierra sesion y vuelve a entrar.')
      return
    }

    const { data: rep } = await supabase
      .from('repartidores')
      .select('*')
      .or(`auth_user_id.eq.${user.id},email.eq.${user.email}`)
      .maybeSingle()

    if (!rep) {
      setCargandoEntregas(false)
      setError('No encontre tu perfil de repartidor. Pide a un admin que revise tu usuario.')
      return
    }

    setRepartidor(rep)

    const { data } = await supabase
      .from('lista_entrega_pedidos')
      .select('id, estado, lista_id, listas_entrega!inner(id, fecha, estado, repartidor_id, notas), pedidos(*, clientes(nombre, apellido, telefono, email, direccion))')
      .eq('listas_entrega.repartidor_id', rep.id)
      .order('id', { ascending: false })

    const asignadas = (data || []).filter((item) =>
      textoNormalizado(item.pedidos?.estado) !== 'entregado' &&
      textoNormalizado(item.estado) !== 'entregado'
    )
    const entregadas = (data || []).filter((item) =>
      textoNormalizado(item.pedidos?.estado) === 'entregado' ||
      textoNormalizado(item.estado) === 'entregado'
    )
    setEntregasAsignadas(asignadas)
    setHistorialEntregas(entregadas)
    setCargandoEntregas(false)
  }, [])

  useEffect(() => {
    cargarMisEntregas()
  }, [cargarMisEntregas])

  useEffect(() => {
    let timeoutId = null
    const recargarSuave = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => cargarMisEntregas({ silencioso: true }), 400)
    }

    const channel = supabase.channel('repartidor-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, recargarSuave)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listas_entrega' }, recargarSuave)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lista_entrega_pedidos' }, recargarSuave)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comprobantes_entrega' }, recargarSuave)
      .subscribe()

    const intervalId = setInterval(() => {
      if (!document.hidden) cargarMisEntregas({ silencioso: true })
    }, 15000)
    const alVolver = () => {
      if (!document.hidden) cargarMisEntregas({ silencioso: true })
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', alVolver)

    return () => {
      clearTimeout(timeoutId)
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('focus', alVolver)
      supabase.removeChannel(channel)
    }
  }, [cargarMisEntregas])

  const buscarPedido = async (codigoEscaneado = codigo) => {
    const tracking = extraerTrackingDesdeQR(codigoEscaneado).toUpperCase().trim()

    if (!tracking) {
      setError('Escribe o escanea el código del pedido')
      return
    }

    setLoading(true)
    setError('')

    if (!repartidor && !cargandoEntregas) {
      setLoading(false)
      setError('No encontre tu perfil de repartidor. Pide a un admin que revise tu usuario.')
      return
    }

    const asignacion = entregasAsignadas.find((item) =>
      String(item.pedidos?.tracking || '').toUpperCase() === tracking
    )
    const entregaHistorica = historialEntregas.find((item) =>
      String(item.pedidos?.tracking || '').toUpperCase() === tracking
    )
    const data = asignacion?.pedidos || entregaHistorica?.pedidos
    setLoading(false)

    if (!data) {
      setError('Ese pedido no esta asignado a tu lista de entrega')
      return
    }

    if (textoNormalizado(data.estado) === 'entregado') {
      setPedido(data)
      setError('Este pedido ya fue entregado. Puedes revisar contenido y comprobante.')
      return
    }

    setPedido(data)
  }

  const verComprobante = async (pedidoEntrega) => {
    if (!pedidoEntrega?.id) return

    setLoading(true)
    setError('')
    setPedidoComprobante(pedidoEntrega)
    setComprobanteSeleccionado(null)

    const comprobante = await obtenerComprobanteEntrega(pedidoEntrega)
    setComprobanteSeleccionado(comprobante || null)
    setLoading(false)
  }

  const imprimirComprobante = () => {
    if (!pedidoComprobante || !comprobanteSeleccionado) return

    const w = window.open('', '_blank')
    if (!w) {
      alert('El navegador bloqueo la ventana de impresion. Permite popups para ShipCore e intenta de nuevo.')
      return
    }
    const fecha = comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at
      ? new Date(comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at).toLocaleString('es-HN')
      : 'Sin fecha'
    w.document.write(`
      <html>
        <head>
          <title>Comprobante ${escapeHtml(pedidoComprobante.tracking)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 24px; }
            .header { border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 18px; }
            h1 { margin: 0; font-size: 22px; }
            p { margin: 6px 0; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0; }
            .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
            .label { color: #64748b; font-size: 12px; text-transform: uppercase; }
            img { max-width: 100%; border: 1px solid #cbd5e1; border-radius: 8px; margin-top: 8px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>ShipCore - Comprobante de entrega</h1>
            <p><strong>Pedido:</strong> ${escapeHtml(pedidoComprobante.tracking || '')}</p>
            <p><strong>Fecha:</strong> ${escapeHtml(fecha)}</p>
          </div>
          <div class="grid">
            <div class="box"><p class="label">Cliente</p><p><strong>${escapeHtml(pedidoComprobante.clientes?.nombre || '-')}</strong></p></div>
            <div class="box"><p class="label">Repartidor</p><p><strong>${escapeHtml(comprobanteSeleccionado.repartidor || repartidor?.nombre || '-')}</strong></p></div>
            <div class="box"><p class="label">Recibido por</p><p><strong>${escapeHtml(comprobanteSeleccionado.recibido_por || '-')}</strong></p></div>
            <div class="box"><p class="label">Telefono recibe</p><p><strong>${escapeHtml(comprobanteSeleccionado.telefono_recibe || '-')}</strong></p></div>
          </div>
          ${fotosDelComprobante(comprobanteSeleccionado).map((foto, index) => `<p class="label">Foto de entrega ${index + 1}</p><img src="${escapeAttr(foto.url)}" />`).join('')}
          ${comprobanteSeleccionado.firma_url || comprobanteSeleccionado.firma?.startsWith('data:image') ? `<p class="label">Firma</p><img src="${escapeAttr(comprobanteSeleccionado.firma_url || comprobanteSeleccionado.firma)}" />` : ''}
          <script>window.onload=()=>window.print()</script>
        </body>
      </html>
    `)
    w.document.close()
  }

  const marcarEntregado = async () => {
    if (!pedido) return

    if (!recibidoPor.trim()) {
      setError('Escribe quién recibió el paquete')
      return
    }

    if (!firma.trim()) {
      setError('Escribe la firma o nombre de confirmación')
      return
    }

    setLoading(true)
    setError('')

    const fotosData = await Promise.all(
      fotos.map(async (fotoItem) => ({
        nombre: fotoItem.name,
        data: await fotoADataUrl(fotoItem),
      }))
    )

    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token

    if (!token) {
      setLoading(false)
      setError('Sesion vencida. Cierra sesion y vuelve a entrar.')
      return
    }

    let res
    let respuestaEntrega = {}

    try {
      res = await fetch(`${supabaseUrl}/functions/v1/confirmar-entrega`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: supabaseKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pedido_id: pedido.id,
          recibido_por: recibidoPor.trim(),
          telefono_recibe: telefonoRecibe.trim(),
          firma: firma.trim(),
          fotos: fotosData.filter((fotoItem) => fotoItem.data),
        }),
      })
      respuestaEntrega = await res.json().catch(() => ({}))
    } catch (error) {
      setLoading(false)
      setError('No pude conectar con la funcion de entrega. Revisa internet y vuelve a intentar.')
      return
    }

    if (!res.ok || respuestaEntrega?.error) {
      setLoading(false)
      setError(respuestaEntrega?.error || `No pude guardar el comprobante (${res.status})`)
      return
    }

    setLoading(false)
    setConfirmado(true)
    cargarMisEntregas()
  }

  const resetear = () => {
    setModo(null)
    setCodigo('')
    setPedido(null)
    setError('')
    setRecibidoPor('')
    setTelefonoRecibe('')
    setFotos([])
    setFirma('')
    setConfirmado(false)
  }

  const pedidoYaEntregadoRepartidor = pedido && textoNormalizado(pedido.estado) === 'entregado'
  useTraduccionGlobal(idioma, `repartidor-${modo || 'inicio'}-${pedido?.id || 'sin-pedido'}-${confirmado ? 'ok' : 'pendiente'}-${error}-${entregasAsignadas.length}-${historialEntregas.length}-${loading ? 'cargando' : 'listo'}`)

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col" data-shipcore-app="true">
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <p className="text-white font-bold leading-none">ShipCore</p>
            <p className="text-green-400 text-xs mt-1">Vista Repartidor</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SelectorIdioma idioma={idioma} setIdioma={setIdioma} compacto />
          <button onClick={onLogout} className="text-slate-400 text-sm">Salir</button>
        </div>
      </div>

      <div className="flex-1 p-4 flex justify-center">
        <div className="w-full max-w-md">
          {modo === 'camara' && !pedido && !confirmado && (
            <div className="pt-6">
              <CamaraQR
                onResult={(val) => {
                  const tracking = extraerTrackingDesdeQR(val).toUpperCase().trim()
                  setCodigo(tracking)
                  setModo(null)
                  buscarPedido(tracking)
                }}
                onClose={() => setModo(null)}
              />
            </div>
          )}

          {modo !== 'camara' && !pedido && !confirmado && (
            <div className="pt-6">
              <div className="text-center mb-6">
                <p className="text-5xl mb-3">📦</p>
                <h1 className="text-white text-2xl font-bold">Entregar Pedido</h1>
                <p className="text-slate-400 text-sm mt-1">Escanea o escribe el código del paquete</p>
              </div>

              {error && (
                <div className="bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl p-3 mb-4 text-sm text-center">
                  {error}
                </div>
              )}

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-white font-bold text-sm">Mi lista de entrega</p>
                    <p className="text-slate-500 text-xs">{repartidor?.nombre || 'Repartidor'}</p>
                  </div>
                  <button onClick={cargarMisEntregas} className="text-green-400 text-xs font-bold">
                    Actualizar
                  </button>
                </div>
                {entregasAsignadas.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-4">No tienes pedidos asignados</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {entregasAsignadas.map((item) => (
                      <button key={item.id} onClick={() => setPedido(item.pedidos)}
                        className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl p-3 text-left transition-all">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-white font-mono font-bold text-sm">{item.pedidos?.tracking}</p>
                            <p className="text-green-400 text-xs font-medium">{nombreCompletoCliente(item.pedidos?.clientes) || 'Sin cliente'}</p>
                          </div>
                          <span className="text-blue-400 text-xs">{item.listas_entrega?.fecha}</span>
                        </div>
                        <p className="text-slate-500 text-xs mt-1 line-clamp-1">{destinoVisiblePedido(item.pedidos) || item.pedidos?.clientes?.direccion || 'Sin direccion'}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-white font-bold text-sm">Historial entregado</p>
                    <p className="text-slate-500 text-xs">Comprobantes de tus entregas</p>
                  </div>
                  <span className="bg-green-500/20 text-green-400 rounded-full px-2 py-1 text-xs font-bold">
                    {historialEntregas.length}
                  </span>
                </div>
                {historialEntregas.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-4">Todavia no tienes entregas completadas</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {historialEntregas.map((item) => (
                      <div key={item.id} className="bg-slate-800 rounded-xl p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-white font-mono font-bold text-sm">{item.pedidos?.tracking}</p>
                            <p className="text-green-400 text-xs font-medium">{nombreCompletoCliente(item.pedidos?.clientes) || 'Sin cliente'}</p>
                            <p className="text-slate-500 text-xs mt-1">{item.listas_entrega?.fecha || 'Sin fecha'} - Entregado</p>
                          </div>
                          <button
                            onClick={() => verComprobante(item.pedidos)}
                            className="bg-green-500/10 hover:bg-green-500/20 text-green-400 px-3 py-2 rounded-lg text-xs font-bold"
                          >
                            Comprobante
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && buscarPedido()}
                placeholder="SC-442858"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white text-2xl text-center font-mono tracking-widest focus:border-green-500 outline-none mb-3"
              />

              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => setModo('camara')}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 rounded-xl"
                >
                  Escanear QR con camara
                </button>
                <button
                  onClick={() => buscarPedido()}
                  disabled={loading}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl disabled:opacity-50"
                >
                  {loading ? 'Buscando...' : 'Buscar Pedido'}
                </button>
              </div>
            </div>
          )}

          {pedido && !confirmado && (
            <div className="pt-4">
              <button onClick={resetear} className="text-slate-400 text-sm mb-4">← Buscar otro</button>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-slate-400 text-xs">Pedido</p>
                    <p className="text-white font-mono font-black text-xl">{pedido.tracking}</p>
                  </div>
                  <span className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-xs font-bold">
                    {pedido.estado}
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Cliente</span>
                    <span className="text-white font-bold text-right">{nombreCompletoCliente(pedido.clientes) || '—'}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Teléfono</span>
                    <a href={`tel:${pedido.clientes?.telefono}`} className="text-green-400 font-bold text-right">
                      {pedido.clientes?.telefono || '—'}
                    </a>
                  </div>
                  <div>
                    <p className="text-slate-500 mb-1">Dirección</p>
                    <p className="text-white bg-slate-800 rounded-xl p-3">{destinoVisiblePedido(pedido) || pedido.clientes?.direccion || 'Sin dirección'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 mb-1">Contenido</p>
                    <p className="text-white bg-slate-800 rounded-xl p-3">{pedido.notas || pedido.quickbooks_line_item_name || pedido.categoria || 'Sin descripción'}</p>
                  </div>
                </div>
              </div>

              {error && (
                <div className={`${pedidoYaEntregadoRepartidor ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-red-500/20 border-red-500/40 text-red-400'} border rounded-xl p-3 mb-4 text-sm text-center`}>
                  {error}
                </div>
              )}

              {pedidoYaEntregadoRepartidor ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-5 space-y-4">
                  <div>
                    <p className="text-green-300 font-black text-xl">Pedido entregado</p>
                    <p className="text-slate-300 text-sm mt-1">Ya no se puede volver a entregar, pero puedes revisar el contenido y el comprobante.</p>
                  </div>
                  <button
                    onClick={() => verComprobante(pedido)}
                    disabled={loading}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl disabled:opacity-50"
                  >
                    {loading ? 'Cargando...' : 'Ver comprobante'}
                  </button>
                </div>
              ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div>
                  <label className="text-slate-400 text-sm">Recibido por *</label>
                  <input
                    type="text"
                    value={recibidoPor}
                    onChange={(e) => setRecibidoPor(e.target.value)}
                    placeholder="Nombre de quien recibe"
                    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-sm">Teléfono de quien recibe</label>
                  <input
                    type="text"
                    value={telefonoRecibe}
                    onChange={(e) => setTelefonoRecibe(e.target.value)}
                    placeholder="+504..."
                    className="w-full mt-1 p-3 bg-slate-800 text-white rounded-lg border border-slate-700 focus:border-green-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-sm">Fotos de entrega</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    capture="environment"
                    onChange={(e) => setFotos(Array.from(e.target.files || []))}
                    className="w-full mt-1 p-3 bg-slate-800 text-slate-300 rounded-lg border border-slate-700"
                  />
                  {fotos.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-green-400 text-xs">{fotos.length} foto(s) lista(s)</p>
                      {fotos.map((fotoItem) => (
                        <p key={`${fotoItem.name}-${fotoItem.lastModified}`} className="text-slate-500 text-xs truncate">{fotoItem.name}</p>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-slate-400 text-sm">Firma / confirmación *</label>
                  <FirmaCanvas value={firma} onChange={setFirma} />
                </div>

                <button
                  onClick={marcarEntregado}
                  disabled={loading}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl disabled:opacity-50"
                >
                  {loading ? 'Guardando...' : 'Confirmar Entrega'}
                </button>
              </div>
              )}
            </div>
          )}

          {confirmado && (
            <div className="text-center pt-20">
              <p className="text-7xl mb-5">✅</p>
              <h1 className="text-green-400 text-3xl font-black mb-2">Entregado</h1>
              <p className="text-white font-bold">{pedido?.tracking}</p>
              <p className="text-slate-400 text-sm mt-1">Comprobante guardado correctamente</p>
              <button onClick={resetear} className="mt-8 w-full bg-green-500 text-white font-bold py-4 rounded-xl">
                Entregar otro pedido
              </button>
            </div>
          )}

          {pedidoComprobante && (
            <div className="fixed inset-0 bg-black/80 z-50 overflow-auto py-6 px-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md mx-auto">
                <div className="flex items-center justify-between p-4 border-b border-slate-800">
                  <div>
                    <p className="text-white font-bold">Comprobante</p>
                    <p className="text-green-400 text-xs font-mono">{pedidoComprobante.tracking}</p>
                  </div>
                  <button
                    onClick={() => { setPedidoComprobante(null); setComprobanteSeleccionado(null) }}
                    className="text-slate-400 text-2xl"
                  >
                    ×
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div className="bg-slate-800 rounded-xl p-3 text-sm">
                    <p className="text-slate-400 text-xs">Cliente</p>
                    <p className="text-white font-bold">{pedidoComprobante.clientes?.nombre || 'Sin cliente'}</p>
                    <p className="text-slate-500 text-xs mt-1">{pedidoComprobante.clientes?.direccion || 'Sin direccion'}</p>
                  </div>

                  {loading && !comprobanteSeleccionado ? (
                    <p className="text-slate-400 text-center py-8">Cargando comprobante...</p>
                  ) : comprobanteSeleccionado ? (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                      <div className="grid grid-cols-1 gap-3 text-sm mb-3">
                        <div>
                          <p className="text-slate-400 text-xs">Entregado por</p>
                          <p className="text-white font-bold">{comprobanteSeleccionado.repartidor || repartidor?.nombre || 'Repartidor'}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Fecha</p>
                          <p className="text-white font-bold">
                            {comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at
                              ? new Date(comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at).toLocaleString('es-HN')
                              : 'Sin fecha'}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Recibido por</p>
                          <p className="text-white font-bold">{comprobanteSeleccionado.recibido_por || '—'}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-xs">Telefono recibe</p>
                          <p className="text-white font-bold">{comprobanteSeleccionado.telefono_recibe || '—'}</p>
                        </div>
                      </div>

                      {comprobanteSeleccionado.sin_detalle_completo && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-3">
                          <p className="text-yellow-400 text-xs">Este pedido tiene respaldo de entrega, pero no tiene foto/firma guardada en historial.</p>
                        </div>
                      )}

                      {fotosDelComprobante(comprobanteSeleccionado).length > 0 ? (
                        <div className="mb-3">
                          <p className="text-slate-400 text-xs mb-1">Fotos de entrega</p>
                          <div className="grid grid-cols-1 gap-2">
                            {fotosDelComprobante(comprobanteSeleccionado).map((foto, index) => (
                              <img key={`${foto.url}-${index}`} src={foto.url} alt={foto.nombre} className="w-full rounded-lg border border-slate-700" />
                            ))}
                          </div>
                        </div>
                      ) : comprobanteSeleccionado.foto_nombre ? (
                        <p className="text-slate-400 text-xs mb-3">Foto registrada: {comprobanteSeleccionado.foto_nombre}</p>
                      ) : null}

                      {(comprobanteSeleccionado.firma_url || comprobanteSeleccionado.firma?.startsWith('data:image')) && (
                        <div>
                          <p className="text-slate-400 text-xs mb-1">Firma</p>
                          <img src={comprobanteSeleccionado.firma_url || comprobanteSeleccionado.firma} alt="Firma de entrega" className="w-full bg-white rounded-lg border border-slate-700" />
                        </div>
                      )}

                      <button
                        onClick={imprimirComprobante}
                        className="w-full mt-4 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl"
                      >
                        Imprimir comprobante
                      </button>
                      {pedidoComprobante.clientes?.telefono && (
                        <a
                          href={`https://wa.me/${pedidoComprobante.clientes.telefono.replace(/\D/g,'')}?text=${encodeURIComponent(`Hola ${pedidoComprobante.clientes?.nombre || ''}, tu paquete ${pedidoComprobante.tracking} fue entregado. Recibido por: ${comprobanteSeleccionado.recibido_por || '-'} el ${comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at ? new Date(comprobanteSeleccionado.entregado_at || comprobanteSeleccionado.historial_at).toLocaleString('es-HN') : 'dia de hoy'}.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-full mt-2 bg-green-500/10 hover:bg-green-500/20 text-green-400 font-bold py-3 rounded-xl text-center"
                        >
                          Enviar comprobante por WhatsApp
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-sm text-center py-8">No encontre comprobante para este pedido.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PublicTracking() {
  const { idioma, setIdioma, t } = useIdioma()
  const [urlKey, setUrlKey] = useState(window.location.search)
  const params = new URLSearchParams(urlKey)
  const code = (params.get('code') || params.get('tracking') || '').trim()
  const [busquedaPublica, setBusquedaPublica] = useState(code)
  const [pedidoBase, setPedidoBase] = useState(null)
  const [paquetes, setPaquetes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const buscarPublico = () => {
    const tracking = extraerTrackingDesdeQR(busquedaPublica).toUpperCase().trim()
    if (!tracking) return
    window.history.pushState({}, '', `/track?code=${encodeURIComponent(tracking)}`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  useEffect(() => {
    const onPopState = () => setUrlKey(window.location.search)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const cargarTrackingPublico = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setLoading(true)
    setError('')
    const tracking = extraerTrackingDesdeQR(code).toUpperCase()
    if (!tracking) {
      setError('')
      setLoading(false)
      return
    }

    const { data: trackingData, error: trackingError } = await supabase.rpc('track_package_public', {
      p_code: tracking,
    })

    const base = trackingData?.base || null
    if (trackingError || trackingData?.error || !base) {
      setError(t('tracking_error_not_found'))
      setLoading(false)
      return
    }

    setPedidoBase(base)
    setPaquetes(trackingData?.paquetes?.length ? trackingData.paquetes : [base])
    setLoading(false)
  }, [code, t])

  useEffect(() => {
    cargarTrackingPublico()
  }, [cargarTrackingPublico])

  useEffect(() => {
    if (!code) return undefined

    const intervalId = setInterval(() => {
      if (!document.hidden) cargarTrackingPublico({ silencioso: true })
    }, 30000)
    const alVolver = () => {
      if (!document.hidden) cargarTrackingPublico({ silencioso: true })
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', alVolver)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('focus', alVolver)
    }
  }, [code, cargarTrackingPublico])

  const estadoActual = pedidoBase?.estado || 'Pendiente'
  const estadoActualNormal = textoNormalizado(estadoActual)
  // Generico a proposito: el rastreo publico ya no recibe el destino, porque ese
  // campo suele traer el nombre del cliente adentro ("Xiomara Salinas, La Ceiba").
  const labelBodega = idioma === 'en' ? 'Destination Warehouse' : 'Bodega destino'
  const pasos = [
    { id: 'miami', label: 'Miami' },
    { id: 'bodega', label: labelBodega },
    { id: 'entregado', label: idioma === 'en' ? 'Delivered' : 'Entregado' },
  ]
  // "Enviado a La Ceiba" y "En transito a su destino final" pasan despues de la
  // bodega, asi que cuentan como paso 2 cumplido. Sin esto la barra caia a cero y
  // el cliente veia su paquete como si nunca hubiera salido de Miami.
  const yaSalioDeLaBodega = estadoActualNormal.includes('enviado a') || estadoActualNormal.includes('transito')
  const indiceActual = estadoActualNormal === 'entregado'
    ? 2
    : (yaSalioDeLaBodega || (estadoActualNormal.includes('recibido en') && !estadoActualNormal.includes('miami')))
      ? 1
      : (estadoActualNormal === 'recibido miami' || estadoActualNormal === 'empacado' || estadoActualNormal === 'en camino')
        ? 0
        : -1
  const etiquetaEstadoPublico = (estado) => {
    const normal = textoNormalizado(estado)
    if (normal === 'entregado') return t('status_delivered')
    if (normal === 'en camino') return t('status_in_transit')
    if (normal === 'empacado') return t('status_packed')
    if (normal === 'recibido miami') return t('status_received_miami')
    if (normal === 'comprado') return t('status_purchased')
    return estado || t('tracking_in_process')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="bg-slate-900/95 border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="lg" />
            <div>
              <p className="text-green-400 text-xs font-bold uppercase tracking-[0.2em]">Prime Value & Logistics</p>
              <h1 className="text-2xl font-black mt-1">{t('tracking_title')}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SelectorIdioma idioma={idioma} setIdioma={setIdioma} compacto />
            {pedidoBase && <span className="bg-green-500/10 text-green-300 px-4 py-2 rounded-full font-mono font-bold">{pedidoBase.tracking}</span>}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-5 items-center">
            <div>
              <p className="text-green-400 text-sm font-bold">{t('tracking_public')}</p>
              <h2 className="text-white text-2xl font-black mt-1">{t('tracking_headline')}</h2>
              <p className="text-slate-400 text-sm mt-2">{t('tracking_subtitle')}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-xs">{t('tracking_chip_code')}</span>
                <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-xs">{t('tracking_chip_qr')}</span>
                <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-xs">{t('tracking_chip_map')}</span>
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-wide">{t('tracking_number_label')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 mt-2">
                <input
                  value={busquedaPublica}
                  onChange={(e) => setBusquedaPublica(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && buscarPublico()}
                  placeholder={idioma === 'en' ? 'Ex: 0014-B' : 'Ej: 0014-B'}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono outline-none focus:border-green-500"
                />
                <button onClick={buscarPublico} className="bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 rounded-xl">
                  {t('tracking_button')}
                </button>
              </div>
              <p className="text-slate-500 text-xs mt-3">{t('tracking_helper')}</p>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-300">{t('tracking_loading')}</div>
        ) : error ? (
          <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-8 text-center">
            <p className="text-red-300 font-bold">{error}</p>
          </div>
        ) : !pedidoBase ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-green-400 font-black text-lg">1</p>
              <p className="text-white font-bold mt-2">{t('tracking_step1_title')}</p>
              <p className="text-slate-400 text-sm mt-1">{t('tracking_step1_text')}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-green-400 font-black text-lg">2</p>
              <p className="text-white font-bold mt-2">{t('tracking_step2_title')}</p>
              <p className="text-slate-400 text-sm mt-1">{t('tracking_step2_text')}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-green-400 font-black text-lg">3</p>
              <p className="text-white font-bold mt-2">{t('tracking_step3_title')}</p>
              <p className="text-slate-400 text-sm mt-1">{t('tracking_step3_text')}</p>
            </div>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                {/* Sin nombre ni destino: los codigos son correlativos y cualquiera
                    puede consultar el de otro. Solo el codigo y el avance. */}
                <p className="text-slate-400 text-sm">{t('tracking_code')}</p>
                <h2 className="text-3xl font-black mt-1 font-mono">{pedidoBase.tracking}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                  <div className="bg-slate-950 rounded-xl p-4">
                    <p className="text-slate-500 text-xs">{t('tracking_status')}</p>
                    <p className="text-green-400 font-black mt-1">{etiquetaEstadoPublico(estadoActual)}</p>
                  </div>
                  <div className="bg-slate-950 rounded-xl p-4">
                    <p className="text-slate-500 text-xs">{t('tracking_packages')}</p>
                    <p className="text-white font-black mt-1">{paquetes.length}</p>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-white font-bold mb-4">{t('tracking_progress')}</p>
                  <div className="grid grid-cols-3 gap-3">
                    {pasos.map((paso, index) => {
                      const activo = index <= indiceActual
                      const esActual = index === indiceActual + 1
                      return (
                        <div key={paso.id} className="min-w-0 text-center">
                          <div className={`h-3 rounded-full ${activo ? 'bg-green-400' : esActual ? 'bg-yellow-400/50' : 'bg-slate-700'}`} />
                          <p className={`text-xs mt-2 font-bold ${activo ? 'text-green-300' : esActual ? 'text-yellow-300' : 'text-slate-500'}`}>{paso.label}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{activo ? '✓' : esActual ? '⏳' : ''}</p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <p className="text-white font-bold mb-3">{t('tracking_related')}</p>
                <div className="space-y-2 max-h-80 overflow-auto">
                  {paquetes.map((pedido) => (
                    <div key={pedido.tracking} className="bg-slate-950 rounded-xl p-3 border border-slate-800">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono font-black text-green-300">{pedido.tracking}</p>
                        <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full">{etiquetaEstadoPublico(pedido.estado)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* El mapa se quito del rastreo publico: marcaba la casa exacta del
                cliente y bastaba con adivinar un codigo para verla. */}
          </>
        )}
      </main>
    </div>
  )
}

// eslint-disable-next-line no-unused-vars
function PublicTrackingMap({ pedido }) {
  const mapRef = React.useRef(null)
  const mapInstanceRef = React.useRef(null)

  useEffect(() => {
    if (!pedido) return
    const coords = coordenadasMapaPedido(pedido, pedido.clientes)
    if (!coords) return

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
      document.head.appendChild(link)
    }

    const loadLeaflet = () => new Promise((resolve) => {
      if (window.L) return resolve(window.L)
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
      script.onload = () => resolve(window.L)
      document.head.appendChild(script)
    })

    let cancelado = false
    loadLeaflet().then((L) => {
      if (cancelado || !mapRef.current) return
      if (mapInstanceRef.current) mapInstanceRef.current.remove()
      const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: false })
      mapInstanceRef.current = map
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map)
      map.setView([coords.lat, coords.lng], 11)
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:20px;height:20px;background:#22c55e;border:3px solid white;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.45);"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      })
      L.marker([coords.lat, coords.lng], { icon }).addTo(map)
        .bindPopup(`<strong>${pedido.tracking}</strong><br/>${destinoVisiblePedido(pedido) || 'Destino'}`)
        .openPopup()
      setTimeout(() => map.invalidateSize(), 0)
    })

    return () => {
      cancelado = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [pedido])

  if (!pedido || !coordenadasMapaPedido(pedido, pedido.clientes)) {
    return <div className="h-[360px] flex items-center justify-center text-slate-400">Destino pendiente de ubicar</div>
  }

  return <div ref={mapRef} className="h-[360px] w-full bg-slate-800" />
}

// Ya no se usa en el rastreo publico: dibujaba la ruta hasta la casa del cliente.
// Se deja porque sirve dentro de la app autenticada, donde la direccion si va.
// eslint-disable-next-line no-unused-vars
function PublicTrackingRouteMap({ pedido, idioma = 'es' }) {
  const mapRef = React.useRef(null)
  const mapInstanceRef = React.useRef(null)

  useEffect(() => {
    if (!pedido) return
    const ruta = rutaPublicaPedido(pedido)
    if (!ruta.length) return

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
      document.head.appendChild(link)
    }

    const loadLeaflet = () => new Promise((resolve) => {
      if (window.L) return resolve(window.L)
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
      script.onload = () => resolve(window.L)
      document.head.appendChild(script)
    })

    let cancelado = false
    loadLeaflet().then((L) => {
      if (cancelado || !mapRef.current) return
      if (mapInstanceRef.current) mapInstanceRef.current.remove()
      const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: false })
      mapInstanceRef.current = map
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map)

      const latLngs = ruta.map((punto) => [punto.lat, punto.lng])
      const actualIndex = Math.max(0, ruta.findIndex((punto) => punto.actual))
      const completados = ruta.filter((punto) => punto.completado || punto.actual).map((punto) => [punto.lat, punto.lng])
      const pendientes = ruta.filter((punto, index) => index >= actualIndex).map((punto) => [punto.lat, punto.lng])
      const textoActual = idioma === 'en' ? 'Current Location' : 'Ubicacion actual'
      const textoCompletado = idioma === 'en' ? 'Completed' : 'Completado'
      const textoProxima = idioma === 'en' ? 'Next Stop' : 'Proxima parada'
      const textoEnProceso = idioma === 'en' ? 'In Process' : 'En proceso'

      if (pendientes.length > 1) {
        L.polyline(pendientes, { color: '#94a3b8', weight: 5, opacity: 0.65, dashArray: '8 12', lineCap: 'round' }).addTo(map)
      }

      if (completados.length > 1) {
        L.polyline(completados, { color: '#2563eb', weight: 6, opacity: 0.92, lineCap: 'round' }).addTo(map)
      }

      latLngs.slice(0, -1).forEach((inicio, index) => {
        const fin = latLngs[index + 1]
        const medio = [(inicio[0] + fin[0]) / 2, (inicio[1] + fin[1]) / 2]
        L.marker(medio, {
          icon: L.divIcon({
            className: '',
            html: '<div style="width:26px;height:26px;background:#0f172a;border:2px solid #60a5fa;border-radius:999px;display:flex;align-items:center;justify-content:center;color:#bfdbfe;font-size:13px;font-weight:900;box-shadow:0 8px 22px rgba(15,23,42,.35);">›</div>',
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
          interactive: false,
        }).addTo(map)
      })

      ruta.forEach((punto) => {
        const color = punto.completado ? '#22c55e' : (punto.actual ? '#2563eb' : '#64748b')
        const halo = punto.actual ? 'box-shadow:0 0 0 8px rgba(37,99,235,.18),0 8px 24px rgba(15,23,42,.45);' : 'box-shadow:0 8px 24px rgba(15,23,42,.35);'
        const icon = L.divIcon({
          className: '',
          html: `<div style="position:relative;width:34px;height:34px;background:${color};border:3px solid white;border-radius:999px;display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:14px;${halo}">${punto.numero}</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        })
        L.marker([punto.lat, punto.lng], { icon }).addTo(map)
          .bindPopup(`
            <div style="min-width:190px">
              <strong style="color:#0f172a;font-size:14px;">${punto.label}</strong>
              <p style="margin:4px 0 0;color:#475569;font-size:12px;">${punto.detalle || ''}</p>
              <p style="margin:8px 0 0;color:${color};font-weight:800;font-size:12px;">${punto.actual ? textoActual : punto.completado ? textoCompletado : textoProxima}</p>
            </div>
          `)
      })

      const puntoActual = ruta[actualIndex] || ruta[0]
      L.popup({ autoPan: true, closeButton: false, offset: [0, -16] })
        .setLatLng([puntoActual.lat, puntoActual.lng])
        .setContent(`<strong>${pedido.tracking}</strong><br/>${puntoActual.label}<br/><span style="color:#64748b">${pedido.estado || textoEnProceso}</span>`)
        .openOn(map)

      if (latLngs.length > 1) {
        map.fitBounds(L.latLngBounds(latLngs), { padding: [42, 42], maxZoom: 8 })
      } else {
        map.setView(latLngs[0], 11)
      }
      setTimeout(() => map.invalidateSize(), 0)
    })

    return () => {
      cancelado = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [pedido, idioma])

  if (!pedido || !rutaPublicaPedido(pedido).length) {
    return <div className="h-[420px] flex items-center justify-center text-slate-400">{idioma === 'en' ? 'Destination pending location' : 'Destino pendiente de ubicar'}</div>
  }

  return <div ref={mapRef} className="h-[420px] w-full bg-slate-800" />
}


function QuickBooksCallbackPage({ user, onLogin, onLogout }) {
  const [estado, setEstado] = useState('Conectando QuickBooks...')
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)

  useEffect(() => {
    if (!user) return

    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const realmId = params.get('realmId')

    if (!code || !realmId) {
      setError('Falta el codigo de QuickBooks.')
      return
    }

    window.history.replaceState({}, document.title, '/')

    const completarConexion = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const token = sessionData.session?.access_token
        if (!token) throw new Error('Sesion expirada. Inicia sesion otra vez.')

        const res = await fetch(`${supabaseUrl}/functions/v1/quickbooks-callback`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ code, realm_id: realmId }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'No se pudo conectar QuickBooks')

        setEstado('QuickBooks conectado correctamente. Ya puedes sincronizar.')
        setListo(true)
      } catch (err) {
        setError(err.message || 'No se pudo conectar QuickBooks')
      }
    }

    completarConexion()
  }, [user])

  const reconectar = async () => {
    setError('')
    setEstado('Iniciando conexion...')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      if (!token) throw new Error('Sesion expirada.')
      const res = await fetch(`${supabaseUrl}/functions/v1/quickbooks-auth-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) throw new Error(data.error || 'No se pudo obtener el enlace de QuickBooks')
      window.location.href = data.url
    } catch (err) {
      setError(err.message || 'No se pudo reconectar')
    }
  }

  if (!user) return <Login onLogin={onLogin} />

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full text-center">
        <img src={brandLogoSrc} alt="Prime Value & Logistics" className="h-16 mx-auto mb-4 bg-white rounded-xl p-2" />
        <h1 className="text-white text-2xl font-black mb-2">Conexion QuickBooks</h1>
        <p className={error ? 'text-red-300 text-sm mb-5' : 'text-green-300 text-sm mb-5'}>{error || estado}</p>
        <div className="flex gap-3">
          <button onClick={() => window.location.assign('/')} className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-xl">
            Ir a ShipCore
          </button>
          {error && (
            <button onClick={reconectar} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-5 py-3 rounded-xl">
              Intentar de nuevo
            </button>
          )}
          {!error && !listo && (
            <button disabled className="bg-slate-700 text-slate-400 font-bold px-5 py-3 rounded-xl cursor-not-allowed">
              Conectando...
            </button>
          )}
        </div>
      </div>
    </div>
  )
}


function App() {
  const [user, setUser] = useState(null)
  const [sesionCargada, setSesionCargada] = useState(false)
  const paramsUrl = new URLSearchParams(window.location.search)
  const esQuickBooksCallback = paramsUrl.has('code') && paramsUrl.has('realmId')
  const esTrackingPublico = window.location.pathname === '/track' || (!esQuickBooksCallback && paramsUrl.has('tracking'))

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null)
      setSesionCargada(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      setUser(session?.user || null)
    })

    return () => {
      listener?.subscription?.unsubscribe()
    }
  }, [])

  const handleLogin = (userData) => setUser(userData)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  if (esQuickBooksCallback) return <QuickBooksCallbackPage user={user} onLogin={handleLogin} onLogout={handleLogout} />

  if (esTrackingPublico) return <PublicTracking />

  if (!sesionCargada) return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin" /></div>

  if (!user) return <Login onLogin={handleLogin} />

  const rol = user.user_metadata?.rol
  const ubicacion = user.user_metadata?.ubicacion

  if (user.user_metadata?.activo === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm text-center">
          <h1 className="text-white text-xl font-bold mb-2">Login desactivado</h1>
          <p className="text-slate-400 text-sm mb-5">Este acceso fue desactivado por el administrador.</p>
          <button onClick={handleLogout} className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-xl">
            Salir
          </button>
        </div>
      </div>
    )
  }

  if (rol === 'bodega') {
    return <VistaBodega onLogout={handleLogout} ubicacion={ubicacion || 'Honduras'} />
  }

  if (rol === 'repartidor') {
    return <VistaRepartidor onLogout={handleLogout} />
  }

  if (rol === 'admin') {
    return <Dashboard onLogout={handleLogout} modo="admin" />
  }

  if (rol === 'asistente') {
    return <Dashboard onLogout={handleLogout} modo="asistente" />
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm text-center">
        <h1 className="text-white text-xl font-bold mb-2">Acceso no configurado</h1>
        <p className="text-slate-400 text-sm mb-5">Tu usuario no tiene un rol valido. Pide a un admin que asigne rol admin, asistente, bodega o repartidor.</p>
        <button onClick={handleLogout} className="bg-green-500 hover:bg-green-600 text-white font-bold px-5 py-3 rounded-xl">
          Salir
        </button>
      </div>
    </div>
  )
}


export default App

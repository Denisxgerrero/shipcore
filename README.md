# ShipCore

Sistema operativo para Prime Value & Logistics: clientes, pedidos, bodega, viajes, repartidores, comprobantes de entrega y sincronizacion con QuickBooks.

## Modos De Funcionamiento

ShipCore puede correr de dos formas y elige sola cual usar al arrancar (`src/supabase.js`):

| Modo | Cuando se activa | Donde viven los datos |
| --- | --- | --- |
| **Local (por defecto)** | No hay variables de Supabase, o `REACT_APP_BACKEND=local` | `localStorage` del navegador |
| **Supabase** | Existen `REACT_APP_SUPABASE_URL` y `REACT_APP_SUPABASE_ANON_KEY` | Proyecto Supabase |

### Modo local (deploy en Vercel sin base de datos)

Si publicas en Vercel **sin configurar variables de entorno**, la app arranca en modo local: no
necesita Supabase, ni base de datos, ni backend. Todo (pedidos, clientes, viajes, logins, entregas)
se guarda en el `localStorage` del navegador de cada usuario.

Logins de prueba que se crean solos la primera vez:

| Correo | Contrasena | Rol |
| --- | --- | --- |
| `admin@demo.com` | `Demo1234` | admin |
| `asistente@demo.com` | `Demo1234` | asistente |
| `bodega@demo.com` | `Demo1234` | bodega (Honduras) |
| `repartidor@demo.com` | `Demo1234` | repartidor |

Utilidades desde la consola del navegador:

```js
window.shipcoreLocal.reiniciar()   // vuelve a los datos demo originales
window.shipcoreLocal.descargar()   // baja un JSON con todos los datos
window.shipcoreLocal.importar(json) // restaura datos desde ese JSON
window.shipcoreLocal.datos()       // inspecciona las tablas en memoria
```

Limites del modo local, a tener en cuenta:

- Los datos son **por navegador y por dispositivo**: no se comparten entre usuarios ni maquinas.
  El "tiempo real" solo sincroniza pestanas del mismo navegador.
- `localStorage` tiene unos 5 MB. Las firmas y fotos de entrega se guardan como data URL, asi que
  conviene descargar y reiniciar los datos cada tanto si se acumulan muchas entregas.
- Las contrasenas se guardan con un hash simple en el navegador: sirve para una demo, no es
  seguridad real. Para eso hay que usar el modo Supabase.
- QuickBooks queda deshabilitado (necesita un servidor con credenciales de Intuit) y muestra un
  aviso claro en pantalla.

El codigo del modo local esta en `src/localBackend/` y expone la misma API que `supabase-js`
(`from().select()`, `auth`, `channel`, `rpc`, funciones), por eso el resto de la app no cambio.

### Modo Supabase

Crea `.env` en la raiz:

```env
REACT_APP_SUPABASE_URL=https://tu-proyecto.supabase.co
REACT_APP_SUPABASE_ANON_KEY=tu_anon_key
```

En Vercel se cargan como Environment Variables del proyecto. Para forzar el modo local aunque
existan esas variables, agrega `REACT_APP_BACKEND=local`.

## Requisitos

- Node.js compatible con Create React App.
- Solo para el modo Supabase: proyecto con Auth, Database, Storage y Edge Functions.

## Base De Datos (solo modo Supabase)

Ejecuta en Supabase SQL Editor, en este orden:

1. `supabase/shipcore_schema.sql`
2. `supabase/quickbooks_schema.sql`

El primer archivo crea las tablas principales: `clientes`, `pedidos`, `categorias`, `repartidores`, `listas_entrega`, `lista_entrega_pedidos`, `historial_estados`, `comprobantes_entrega`, indices, RLS basico y el bucket `comprobantes-entrega`.

## Edge Functions (solo modo Supabase)

En modo local estas mismas funciones estan reimplementadas en `src/localBackend/funciones.js`
(salvo las de QuickBooks, que avisan que no estan disponibles).

Functions incluidas:

- `crear-repartidor`
- `crear-asistente`
- `confirmar-entrega`
- `obtener-comprobante`
- `eliminar-pedido`
- `eliminar-cliente`
- `quickbooks-auth-url`
- `quickbooks-callback`
- `quickbooks-crear-factura`
- `quickbooks-sincronizar-clientes`
- `quickbooks-sincronizar-facturas`

Configura secrets en Supabase:

```env
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SERVICE_ROLE_KEY=...
QB_CLIENT_ID=...
QB_CLIENT_SECRET=...
QB_REDIRECT_URI=...
QB_ENVIRONMENT=production
```

## Roles

La app enruta por `user_metadata.rol`:

- `admin`: dashboard completo.
- `asistente`: panel operativo para pedidos, clientes, viajes, QuickBooks, pagos, mapa y WhatsApp sin configuracion sensible.
- `bodega`: vista de recepcion/empacado. Usa `user_metadata.ubicacion` con valores como `Miami`, `Honduras`, `Roatan` o `Venezuela`.
- `repartidor`: lista asignada, firma, fotos y comprobante.

Usuarios sin rol valido no entran al dashboard.

## Scripts

```bash
npm start
npm test -- --watchAll=false
npm run build
```

## Pruebas Manuales Recomendadas

1. Login admin y recarga de pagina para confirmar persistencia de sesion.
2. Crear cliente, editar ubicacion y crear pedido con uno o varios paquetes.
3. Login bodega Miami: buscar tracking, recibir con peso y marcar empacado.
4. Crear viaje desde paquetes `Recibido Miami` o `Empacado`.
5. Crear repartidor, asignar lista y entrar con usuario repartidor.
6. Confirmar entrega con firma/foto y revisar comprobante.
7. Probar QuickBooks con credenciales reales y revisar paquetes sincronizados.

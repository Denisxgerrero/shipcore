# 🔧 FIXES PARA SHIPCORE2

Estos archivos se agregan **SIN MODIFICAR** el código existente de App.js.

## 📋 Lista de Fixes

### 1. `validaciones.js` - Validaciones Robustas
```javascript
import { validarPeso, validarEmail, validarTelefono } from './fixes/validaciones'

// En VistaBodega.js línea 566, cambiar:
if (!peso || isNaN(parseFloat(peso))) { 
  setError('Ingresa el peso del paquete'); 
  return 
}

// Por:
const valPeso = validarPeso(peso)
if (!valPeso.valido) {
  setError(valPeso.error)
  return
}
```

### 2. `errorHandler.js` - Manejo de Errores
```javascript
import { handleError, logError, retryAsync } from './fixes/errorHandler'

// En cualquier catch:
} catch (error) {
  const msg = handleError(error, 'Contexto de donde ocurrió')
  setError(msg)
}

// Para reintentos:
await retryAsync(() => miOperacionAsync(), 3)
```

### 3. `estadosEnum.js` - Estados Normalizados
```javascript
import { normalizarEstado, ESTADOS, esTransicionValida } from './fixes/estadosEnum'

// Reemplazar todas las comparaciones:
// De: textoNormalizado(pedido?.estado) === 'entregado'
// A: normalizarEstado(pedido?.estado) === ESTADOS.ENTREGADO

// Validar transiciones:
if (!esTransicionValida(estadoActual, estadoNuevo)) {
  console.error('Transición no permitida')
  return
}
```

### 4. `supabaseHelper.js` - Operaciones Seguras
```javascript
import { actualizarPedidoSeguro, buscarPedidoSeguro } from './fixes/supabaseHelper'

// En lugar de:
const { data, error } = await supabase.from('pedidos').update(...)

// Usar:
const resultado = await actualizarPedidoSeguro(pedidoId, cambios)
if (resultado.success) {
  // OK
} else {
  setError(resultado.error)
}
```

---

## 🚀 Cómo Usar

### Opción 1: Agregar a App.js (Mínimo)
En la parte superior de App.js, después de los imports:

```javascript
import { validarPeso, validarEmail } from './fixes/validaciones'
import { handleError, logError } from './fixes/errorHandler'
import { normalizarEstado, ESTADOS } from './fixes/estadosEnum'
import { actualizarPedidoSeguro, buscarPedidoSeguro } from './fixes/supabaseHelper'
```

### Opción 2: Agregar a VistaBodega.js (Para Fix de Peso)
```javascript
// En línea 566 de VistaBodega.js:
import { validarPeso } from '../fixes/validaciones'

// Cambiar:
if (!peso || isNaN(parseFloat(peso))) { 
  setError('Ingresa el peso del paquete'); 
  return 
}

// Por:
const valPeso = validarPeso(peso)
if (!valPeso.valido) {
  setError(valPeso.error)
  return
}
```

### Opción 3: Agregar a ViajesModulo.js (Para Fix de Race Conditions)
```javascript
import { actualizarMultiplesPedidosSeguro } from '../fixes/supabaseHelper'

// En línea 276-284, cambiar Promise.all por:
const resultado = await actualizarMultiplesPedidosSeguro(
  seleccionValidos.map(p => p.id),
  {
    estado: 'En camino',
    tipo_envio: form.tipo_envio,
    viaje_fecha: form.fecha,
    viaje_nombre: nombreViaje,
    viaje_notas: agregarNotaViaje({}, form.notas)
  },
  'Crear viaje'
)

if (!resultado.success) {
  setError(resultado.error)
  return
}
```

---

## ✅ Beneficios

| Fix | Problema | Solución |
|-----|----------|----------|
| validaciones.js | Pesos negativos, emails inválidos | Validaciones completas |
| errorHandler.js | Errores sin contexto | Logs centralizados + reintentos |
| estadosEnum.js | Estados inconsistentes | ENUM + transiciones válidas |
| supabaseHelper.js | Race conditions | Operaciones seguras + historial |

---

## 🔍 Verificación

### Después de agregar los fixes, ejecutar:

```bash
# Verificar sintaxis
npm run build

# Ejecutar tests
npm test -- --watchAll=false

# Ver logs de errores (en consola del navegador):
localStorage.getItem('shipcore_error_logs')

# Exportar logs para debugging
import { exportarLogErrores } from './fixes/errorHandler'
exportarLogErrores() // Descarga JSON
```

---

## 📝 Cambios Mínimos a Código Existente

### En VistaBodega.js (línea 566)
```diff
- if (!peso || isNaN(parseFloat(peso))) { 
-   setError('Ingresa el peso del paquete'); 
-   return 
- }

+ const valPeso = validarPeso(peso)
+ if (!valPeso.valido) {
+   setError(valPeso.error)
+   return
+ }
```

### En ViajesModulo.js (línea 277)
```diff
- const resultados = await Promise.all(seleccionValidos.map((pedido) =>
-   supabase.from('pedidos').update({...}).eq('id', pedido.id)
- ))

+ const resultado = await actualizarMultiplesPedidosSeguro(
+   seleccionValidos.map(p => p.id),
+   {...cambios...},
+   'Crear viaje'
+ )
+ if (!resultado.success) {
+   setError(resultado.error)
+   return
+ }
```

### En App.js (línea 1 - agregar imports)
```diff
  import { render, screen, waitFor } from '@testing-library/react'
+ import { validarPeso, validarEmail } from './fixes/validaciones'
+ import { handleError, logError } from './fixes/errorHandler'
+ import { normalizarEstado, ESTADOS } from './fixes/estadosEnum'
+ import { actualizarPedidoSeguro } from './fixes/supabaseHelper'
```

---

## 🎯 Próximos Pasos

1. ✅ Copiar estos 5 archivos a `src/fixes/`
2. ✅ Agregar imports en App.js (3 líneas)
3. ✅ Cambiar 2 funciones en VistaBodega.js (peso validation)
4. ✅ Cambiar 1 función en ViajesModulo.js (actualización múltiple)
5. ✅ Ejecutar tests: `npm test -- --watchAll=false`
6. ✅ Build: `npm run build`
7. ✅ Deploy con confianza 🚀

**Total de cambios: ~20 líneas en código existente**
**Código original: INTACTO**
**Sistema: ROBUSTO**


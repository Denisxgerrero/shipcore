import { crearClienteLocal } from './index'
import { reiniciarDatosDemo } from './almacen'
import { reiniciarUsuariosDemo } from './auth'

const cliente = crearClienteLocal()

beforeEach(() => {
  reiniciarDatosDemo()
  reiniciarUsuariosDemo()
})

describe('consultas', () => {
  test('select simple devuelve los pedidos demo', async () => {
    const { data, error } = await cliente.from('pedidos').select('*')
    expect(error).toBeNull()
    expect(data.length).toBeGreaterThan(0)
  })

  test('select con relacion uno a uno trae el cliente', async () => {
    const { data } = await cliente
      .from('pedidos')
      .select('id, tracking, clientes(nombre, apellido)')
      .eq('tracking', 'DEMO-TRK-001')
      .single()

    expect(data.tracking).toBe('DEMO-TRK-001')
    expect(data.clientes.nombre).toBe('Carlos')
    expect(data.clientes.apellido).toBe('Martinez')
    expect(data.estado).toBeUndefined() // no se pidio esa columna
  })

  test('select anidado con !inner filtra por columna de la relacion', async () => {
    const { data: lista } = await cliente.from('listas_entrega').select('id, repartidor_id').single()

    const { data } = await cliente
      .from('lista_entrega_pedidos')
      .select('id, lista_id, listas_entrega!inner(repartidor_id), pedidos(tracking, clientes(nombre))')
      .eq('listas_entrega.repartidor_id', lista.repartidor_id)

    expect(data).toHaveLength(2)
    expect(data[0].pedidos.tracking).toMatch(/^DEMO-TRK-/)
    expect(data[0].pedidos.clientes.nombre).toBeTruthy()

    const { data: vacio } = await cliente
      .from('lista_entrega_pedidos')
      .select('id, listas_entrega!inner(repartidor_id)')
      .eq('listas_entrega.repartidor_id', 'no-existe')

    expect(vacio).toHaveLength(0)
  })

  test('relacion uno a muchos devuelve arreglo', async () => {
    const { data } = await cliente
      .from('listas_entrega')
      .select('id, lista_entrega_pedidos(id, pedido_id)')
      .single()

    expect(Array.isArray(data.lista_entrega_pedidos)).toBe(true)
    expect(data.lista_entrega_pedidos).toHaveLength(2)
  })

  test('filtros eq, in, ilike, gte, or y not', async () => {
    const { data: entregados } = await cliente.from('pedidos').select('id').eq('estado', 'Entregado')
    expect(entregados).toHaveLength(1)

    const { data: porTracking } = await cliente
      .from('pedidos')
      .select('id, tracking')
      .in('tracking', ['DEMO-TRK-002', 'DEMO-TRK-003'])
    expect(porTracking).toHaveLength(2)

    const { data: conIlike } = await cliente.from('pedidos').select('id').ilike('tracking', 'demo-trk-004')
    expect(conIlike).toHaveLength(1)

    const { data: conFecha } = await cliente.from('pedidos').select('id').gte('created_at', '1900-01-01')
    expect(conFecha.length).toBeGreaterThan(0)

    const { data: conOr } = await cliente
      .from('repartidores')
      .select('*')
      .or('auth_user_id.eq.no-existe,email.eq.rosa.villeda@demo.com')
      .maybeSingle()
    expect(conOr.nombre).toBe('Rosa Villeda')

    const { data: conNot } = await cliente
      .from('pedidos')
      .select('id')
      .not('fecha_recepcion_bodega', 'is', null)
    expect(conNot.length).toBeGreaterThan(0)
    expect(conNot.length).toBeLessThan(8)
  })

  test('order, limit y conteo exacto', async () => {
    const { data } = await cliente.from('pedidos').select('tracking').order('tracking', { ascending: false }).limit(2)
    expect(data).toHaveLength(2)
    expect(data[0].tracking).toBe('DEMO-TRK-008')

    const { count, data: sinFilas } = await cliente
      .from('pedidos')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'Entregado')
    expect(count).toBe(1)
    expect(sinFilas).toBeNull()
  })

  test('single falla si no hay exactamente una fila', async () => {
    const { data, error } = await cliente.from('pedidos').select('id').eq('tracking', 'NO-EXISTE').single()
    expect(data).toBeNull()
    expect(error.code).toBe('PGRST116')

    const { data: quiza, error: sinError } = await cliente
      .from('pedidos')
      .select('id')
      .eq('tracking', 'NO-EXISTE')
      .maybeSingle()
    expect(quiza).toBeNull()
    expect(sinError).toBeNull()
  })

  test('insert genera id y created_at, y select devuelve la fila', async () => {
    const { data } = await cliente
      .from('clientes')
      .insert({ nombre: 'Nuevo', apellido: 'Cliente' })
      .select()
      .single()

    expect(data.id).toMatch(/[0-9a-f-]{36}/)
    expect(data.created_at).toBeTruthy()

    const { data: todos } = await cliente.from('clientes').select('id')
    expect(todos).toHaveLength(6)
  })

  test('insert sin select devuelve data nula, igual que supabase-js', async () => {
    const { data, error } = await cliente.from('gastos').insert({ mes: '2026-01', monto: 10 })
    expect(error).toBeNull()
    expect(data).toBeNull()
  })

  test('update aplica cambios a las filas filtradas', async () => {
    const { data: antes } = await cliente.from('pedidos').select('id').eq('tracking', 'DEMO-TRK-005').single()

    await cliente.from('pedidos').update({ estado: 'Empacado' }).eq('id', antes.id)

    const { data: despues } = await cliente.from('pedidos').select('estado').eq('id', antes.id).single()
    expect(despues.estado).toBe('Empacado')
  })

  test('upsert actualiza por onConflict o inserta', async () => {
    await cliente.from('configuracion').upsert({ id: 'precio_aereo', valor: 9.99, descripcion: 'precio_aereo' })
    const { data } = await cliente.from('configuracion').select('valor').eq('id', 'precio_aereo').single()
    expect(data.valor).toBe(9.99)

    await cliente.from('configuracion').upsert({ id: 'nuevo_valor', valor: 1, descripcion: 'nuevo' })
    const { data: creado } = await cliente.from('configuracion').select('*').eq('id', 'nuevo_valor').single()
    expect(creado.valor).toBe(1)
  })

  test('delete quita solo las filas filtradas', async () => {
    await cliente.from('categorias').delete().eq('nombre', 'Jugueteria')
    const { data } = await cliente.from('categorias').select('id')
    expect(data).toHaveLength(4)
  })
})

describe('auth', () => {
  test('login correcto crea sesion con rol', async () => {
    const { data, error } = await cliente.auth.signInWithPassword({
      email: 'admin@demo.com',
      password: 'Demo1234',
    })

    expect(error).toBeNull()
    expect(data.user.user_metadata.rol).toBe('admin')
    expect(data.session.access_token).toContain('local.')

    const { data: sesion } = await cliente.auth.getSession()
    expect(sesion.session.user.email).toBe('admin@demo.com')
  })

  test('login incorrecto devuelve error y no crea sesion', async () => {
    const { data, error } = await cliente.auth.signInWithPassword({
      email: 'admin@demo.com',
      password: 'mala',
    })

    expect(error).toBeTruthy()
    expect(data.session).toBeNull()

    const { data: sesion } = await cliente.auth.getSession()
    expect(sesion.session).toBeNull()
  })

  test('signOut cierra la sesion y avisa a los oyentes', async () => {
    const eventos = []
    const { data: oyente } = cliente.auth.onAuthStateChange((evento) => eventos.push(evento))

    await cliente.auth.signInWithPassword({ email: 'bodega@demo.com', password: 'Demo1234' })
    await cliente.auth.signOut()

    const { data: sesion } = await cliente.auth.getSession()
    expect(sesion.session).toBeNull()
    expect(eventos).toEqual(expect.arrayContaining(['SIGNED_IN', 'SIGNED_OUT']))

    oyente.subscription.unsubscribe()
  })
})

describe('rpc de tracking publico', () => {
  test('devuelve el paquete por codigo exacto sin datos internos', async () => {
    const { data } = await cliente.rpc('track_package_public', { p_code: 'demo-trk-002' })

    expect(data.base.tracking).toBe('DEMO-TRK-002')
    expect(data.base.clientes.nombre).toBe('Ana')
    expect(data.base.total).toBeUndefined()
    expect(data.paquetes).toHaveLength(1)
  })

  test('codigo desconocido devuelve no_encontrado', async () => {
    const { data } = await cliente.rpc('track_package_public', { p_code: 'XXX' })
    expect(data.error).toBe('no_encontrado')
  })
})

describe('funciones locales via fetch', () => {
  const llamar = async (nombre, cuerpo, token) => {
    const res = await fetch(`local://shipcore/functions/v1/${nombre}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
    return { res, json: await res.json() }
  }

  const entrarComo = async (email) => {
    const { data } = await cliente.auth.signInWithPassword({ email, password: 'Demo1234' })
    return data.session.access_token
  }

  test('administrar-usuarios lista los logins solo para admin', async () => {
    const token = await entrarComo('admin@demo.com')
    const { json } = await llamar('administrar-usuarios', { action: 'listar' }, token)
    expect(json.usuarios).toHaveLength(4)

    const tokenBodega = await entrarComo('bodega@demo.com')
    const { res, json: negado } = await llamar('administrar-usuarios', { action: 'listar' }, tokenBodega)
    expect(res.status).toBe(403)
    expect(negado.error).toMatch(/Solo admin/)
  })

  test('administrar-usuarios crea un login nuevo que puede entrar', async () => {
    const token = await entrarComo('admin@demo.com')
    const { json } = await llamar(
      'administrar-usuarios',
      { action: 'guardar', nombre: 'Nueva Asistente', email: 'nueva@demo.com', password: 'Clave12345', rol: 'asistente' },
      token,
    )

    expect(json.usuario.email).toBe('nueva@demo.com')

    const { data, error } = await cliente.auth.signInWithPassword({
      email: 'nueva@demo.com',
      password: 'Clave12345',
    })
    expect(error).toBeNull()
    expect(data.user.user_metadata.rol).toBe('asistente')
  })

  test('eliminar-cliente bloquea si el cliente tiene pedidos', async () => {
    const token = await entrarComo('admin@demo.com')
    const { data: cliente1 } = await cliente.from('clientes').select('id').eq('codigo_cliente', 'DEMO-001').single()

    const { res, json } = await llamar('eliminar-cliente', { cliente_id: cliente1.id }, token)
    expect(res.status).toBe(400)
    expect(json.error).toMatch(/tiene pedidos/)
  })

  test('eliminar-pedido borra el pedido y su historial', async () => {
    const token = await entrarComo('admin@demo.com')
    const { data: pedido } = await cliente.from('pedidos').select('id').eq('tracking', 'DEMO-TRK-002').single()

    const { json } = await llamar('eliminar-pedido', { pedido_id: pedido.id }, token)
    expect(json.ok).toBe(true)

    const { data: quedan } = await cliente.from('pedidos').select('id').eq('id', pedido.id)
    expect(quedan).toHaveLength(0)

    const { data: historial } = await cliente.from('historial_estados').select('id').eq('pedido_id', pedido.id)
    expect(historial).toHaveLength(0)
  })

  test('confirmar-entrega marca el pedido y guarda el comprobante', async () => {
    const token = await entrarComo('repartidor@demo.com')
    const { data: pedido } = await cliente.from('pedidos').select('id').eq('tracking', 'DEMO-TRK-006').single()

    const { json } = await llamar(
      'confirmar-entrega',
      {
        pedido_id: pedido.id,
        recibido_por: 'Vecino',
        telefono_recibe: '+504 3333-3333',
        firma: 'data:image/png;base64,AAAA',
        fotos: [{ nombre: 'puerta.jpg', data: 'data:image/jpeg;base64,BBBB' }],
      },
      token,
    )

    expect(json.ok).toBe(true)
    expect(json.comprobante.recibido_por).toBe('Vecino')
    expect(json.comprobante.fotos).toHaveLength(1)

    const { data: actualizado } = await cliente.from('pedidos').select('estado, recibido_por').eq('id', pedido.id).single()
    expect(actualizado.estado).toBe('Entregado')
    expect(actualizado.recibido_por).toBe('Vecino')

    const { json: leido } = await llamar('obtener-comprobante', { pedido_id: pedido.id }, token)
    expect(leido.comprobante.tipo).toBe('entrega_repartidor')
    expect(leido.comprobante.firma_url).toContain('data:image/png')
  })

  test('las funciones de quickbooks avisan que no estan disponibles', async () => {
    const token = await entrarComo('admin@demo.com')
    const { res, json } = await llamar('quickbooks-sincronizar-facturas', {}, token)
    expect(res.status).toBe(501)
    expect(json.error).toMatch(/QuickBooks no esta disponible/)
  })

  test('sin token valido devuelve 401', async () => {
    const { res, json } = await llamar('administrar-usuarios', { action: 'listar' }, 'token-falso')
    expect(res.status).toBe(401)
    expect(json.error).toMatch(/Sesion invalida/)
  })
})

describe('realtime local', () => {
  test('avisa de los cambios de la tabla suscrita', async () => {
    const cambios = []
    const canal = cliente
      .channel('prueba')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, (payload) => cambios.push(payload))
      .subscribe()

    await cliente.from('pedidos').update({ estado: 'Atrasado' }).eq('tracking', 'DEMO-TRK-005')
    await cliente.from('clientes').insert({ nombre: 'Ignorado' })

    expect(cambios).toHaveLength(1)
    expect(cambios[0].eventType).toBe('UPDATE')
    expect(cambios[0].new.estado).toBe('Atrasado')

    await cliente.removeChannel(canal)

    await cliente.from('pedidos').update({ estado: 'Comprado' }).eq('tracking', 'DEMO-TRK-005')
    expect(cambios).toHaveLength(1)
  })
})

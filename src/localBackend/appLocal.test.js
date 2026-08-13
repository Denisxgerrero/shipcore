// Prueba de integracion: la app real corriendo contra el backend local,
// sin mocks de supabase y sin variables de entorno.

import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react'
import App from '../App'
import { reiniciarDatosDemo } from './almacen'
import { reiniciarUsuariosDemo } from './auth'

jest.setTimeout(30000)

beforeEach(() => {
  reiniciarDatosDemo()
  reiniciarUsuariosDemo()
})

afterEach(() => {
  cleanup()
})

const entrar = async (email, password = 'Demo1234') => {
  render(<App />)
  await screen.findByRole('button', { name: /Iniciar Ses/i })

  fireEvent.change(screen.getByPlaceholderText('correo@ejemplo.com'), { target: { value: email } })
  fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: /Iniciar Ses/i }))
}

test('el admin entra y ve los pedidos demo cargados desde localStorage', async () => {
  await entrar('admin@demo.com')

  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Iniciar Ses/i })).not.toBeInTheDocument(),
  )

  // Los datos demo de localStorage llegan al tablero.
  await waitFor(() => expect(document.body.textContent).toMatch(/Carlos/i), { timeout: 10000 })
})

test('el usuario de bodega entra a su vista de bodega', async () => {
  await entrar('bodega@demo.com')

  await waitFor(() => expect(screen.getByText(/(Bodega|Warehouse) Honduras/i)).toBeInTheDocument())
})

test('el repartidor entra y ve su ruta asignada', async () => {
  await entrar('repartidor@demo.com')

  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Iniciar Ses/i })).not.toBeInTheDocument(),
  )
  expect(await screen.findAllByText(/DEMO-TRK-00(6|8)/i)).not.toHaveLength(0)
})

test('una contrasena incorrecta muestra el error de login', async () => {
  await entrar('admin@demo.com', 'incorrecta')

  expect(await screen.findByText(/Correo o contrase/i)).toBeInTheDocument()
})

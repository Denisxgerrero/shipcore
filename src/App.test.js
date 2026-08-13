import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import supabase from './supabase'

jest.mock('./supabase', () => ({
  __esModule: true,
  default: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
    },
    channel: jest.fn(),
    removeChannel: jest.fn(),
    from: jest.fn(),
  },
  supabaseUrl: 'https://example.supabase.co',
  supabaseKey: 'anon-key',
}))

const mockAuthListener = () => {
  supabase.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  })
}

const mockSupabaseQuery = (data = []) => {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    order: jest.fn(() => query),
    limit: jest.fn(() => Promise.resolve({ data, error: null })),
  }
  return query
}

beforeEach(() => {
  jest.clearAllMocks()
  mockAuthListener()
  supabase.auth.signOut.mockResolvedValue({})
  supabase.from.mockReturnValue(mockSupabaseQuery())
})

test('muestra login cuando no hay sesion activa', async () => {
  supabase.auth.getSession.mockResolvedValue({ data: { session: null } })

  render(<App />)

  expect(screen.getByRole('button', { name: /Iniciar Ses/i })).toBeInTheDocument()
  expect(screen.getByPlaceholderText('correo@ejemplo.com')).toBeInTheDocument()
})

test('muestra error cuando el login falla', async () => {
  supabase.auth.getSession.mockResolvedValue({ data: { session: null } })
  supabase.auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login' } })

  render(<App />)

  await screen.findByRole('button', { name: /Iniciar Ses/i })
  await userEvent.type(screen.getByPlaceholderText('correo@ejemplo.com'), 'demo@example.com')
  await userEvent.type(screen.getByPlaceholderText('••••••••'), 'bad-password')
  await userEvent.click(screen.getByRole('button', { name: /Iniciar Ses/i }))

  expect(await screen.findByText(/Correo o contrase/i)).toBeInTheDocument()
})

test('bloquea usuarios autenticados sin rol valido', async () => {
  supabase.auth.getSession.mockResolvedValue({
    data: { session: null },
  })
  supabase.auth.signInWithPassword.mockResolvedValue({
    data: {
      user: {
        id: 'user-1',
        email: 'user@example.com',
        user_metadata: { rol: 'cliente' },
      },
    },
    error: null,
  })

  render(<App />)

  await userEvent.type(screen.getByPlaceholderText('correo@ejemplo.com'), 'user@example.com')
  await userEvent.type(screen.getByPlaceholderText('••••••••'), 'password')
  await userEvent.click(screen.getByRole('button', { name: /Iniciar Ses/i }))

  expect(await screen.findByText(/Acceso no configurado/i)).toBeInTheDocument()
  expect(screen.getByText(/rol admin, asistente, bodega o repartidor/i)).toBeInTheDocument()
})

test('manda usuarios bodega a la vista de bodega', async () => {
  supabase.auth.getSession.mockResolvedValue({
    data: { session: null },
  })
  supabase.auth.signInWithPassword.mockResolvedValue({
    data: {
      user: {
        id: 'bodega-1',
        email: 'bodega@example.com',
        user_metadata: { rol: 'bodega', ubicacion: 'Miami' },
      },
    },
    error: null,
  })

  render(<App />)

  await userEvent.type(screen.getByPlaceholderText('correo@ejemplo.com'), 'bodega@example.com')
  await userEvent.type(screen.getByPlaceholderText('••••••••'), 'password')
  await userEvent.click(screen.getByRole('button', { name: /Iniciar Ses/i }))

  await waitFor(() => expect(screen.getByText(/Bodega Miami/i)).toBeInTheDocument())
  expect(screen.getByText(/Escanear Paquete/i)).toBeInTheDocument()
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SERVICE_ROLE_KEY')
  const verifierToken = Deno.env.get('QB_WEBHOOK_VERIFIER_TOKEN')

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response('ok', { status: 200 })
  }

  // QB hace un GET inicial para validar el endpoint — responder 200 siempre
  if (req.method === 'GET') {
    return new Response('ok', { status: 200 })
  }

  const rawBody = await req.text()

  // Verificar firma HMAC-SHA256 de QuickBooks
  if (verifierToken) {
    const signature = req.headers.get('intuit-signature') || ''
    const valid = await verificarFirmaQB(rawBody, signature, verifierToken)
    if (!valid) {
      return new Response('Firma invalida', { status: 401 })
    }
  }

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return new Response('ok', { status: 200 })
  }

  const notifications = Array.isArray(payload?.eventNotifications) ? payload.eventNotifications : []
  const hayFacturas = (notifications as Record<string, unknown>[]).some((n: Record<string, unknown>) => {
    const entities = (n?.dataChangeEvent as Record<string, unknown>)?.entities
    return Array.isArray(entities) && (entities as Record<string, unknown>[]).some((e: Record<string, unknown>) => e?.name === 'Invoice')
  })

  if (!hayFacturas) {
    return new Response('ok', { status: 200 })
  }

  // Responder a QB de inmediato y sincronizar en segundo plano
  const syncTask = fetch(`${supabaseUrl}/functions/v1/quickbooks-sincronizar-facturas`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ webhook_sync: true }),
  }).catch(() => {})

  // @ts-ignore
  if (typeof EdgeRuntime !== 'undefined') {
    // @ts-ignore
    EdgeRuntime.waitUntil(syncTask)
  } else {
    await syncTask
  }

  return new Response('ok', { status: 200 })
})

async function verificarFirmaQB(body: string, signature: string, token: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(token),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(body))
    const computed = btoa(String.fromCharCode(...new Uint8Array(sig)))
    return computed === signature
  } catch {
    return false
  }
}

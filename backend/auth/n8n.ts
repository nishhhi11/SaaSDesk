import crypto from 'node:crypto'
import { NextResponse } from 'next/server'

export function requireN8nSecret(
  request: Request,
): { ok: true; response?: never } | { ok?: never; response: NextResponse } {
  const configured = process.env.N8N_INBOUND_SECRET?.trim()

  if (!configured) {
    return {
      response: NextResponse.json(
        { error: 'N8N_INBOUND_SECRET is not configured.' },
        { status: 503 },
      ),
    }
  }

  const authHeader = request.headers.get('authorization') || ''
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : ''
  const headerToken =
    request.headers.get('x-n8n-secret')?.trim() ||
    request.headers.get('x-saasdesk-secret')?.trim() ||
    ''
  const provided = bearerToken || headerToken

  if (!provided) {
    return {
      response: NextResponse.json(
        { error: 'Missing n8n authorization token.' },
        { status: 401 },
      ),
    }
  }

  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(configured, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {
      response: NextResponse.json(
        { error: 'Invalid n8n authorization token.' },
        { status: 401 },
      ),
    }
  }

  return { ok: true }
}

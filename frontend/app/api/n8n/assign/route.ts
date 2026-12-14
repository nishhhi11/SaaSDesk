import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { jsonError } from '@backend/http/route-helpers'
import { assignTicketAtomically } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response
  try {
    const body = (await request.json().catch(() => ({}))) as { ticketId?: string; assignedTo?: string; onlyIfUnassigned?: boolean }
    if (!body.ticketId || typeof body.ticketId !== 'string') {
      return NextResponse.json({ error: 'ticketId (UUID or ticket_code) is required.' }, { status: 400 })
    }
    const result = await assignTicketAtomically({
      ticketId: body.ticketId.trim(),
      assignedTo: body.assignedTo?.trim() || undefined,
      onlyIfUnassigned: body.onlyIfUnassigned ?? true,
    })
    if (result.status !== 200) {
      return NextResponse.json(
        { assigned: false, error: result.error, ...('ticket' in result && result.ticket ? { ticket: result.ticket } : {}) },
        { status: result.status },
      )
    }
    return NextResponse.json({ assigned: true, ticket: result.ticket, agent: result.agent })
  } catch (err) {
    return jsonError(err, 'Failed to assign ticket.')
  }
}

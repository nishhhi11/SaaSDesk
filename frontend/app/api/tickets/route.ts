import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { jsonError } from '@backend/http/route-helpers'
import { createWebTicket, listTicketsForUser } from '@backend/services/tickets'
import { validateCreateTicketInput } from '@backend/validations/tickets'

export async function GET() {
  const auth = await requireRole(['customer', 'support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ tickets: await listTicketsForUser(auth.user) })
  } catch (err) {
    return jsonError(err, 'Failed to load tickets.')
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['customer', 'support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response
  try {
    const validation = validateCreateTicketInput(await request.json())
    if (validation.error || !validation.data) {
      return NextResponse.json({ error: validation.error || 'Invalid ticket payload.' }, { status: 400 })
    }
    return NextResponse.json({ ticket: await createWebTicket(auth.user, validation.data) }, { status: 201 })
  } catch (err) {
    return jsonError(err, 'Failed to create ticket.')
  }
}

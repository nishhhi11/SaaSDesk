import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createWebTicket, listTicketsForUser } from '@backend/services/tickets'
import { validateCreateTicketInput } from '@backend/validations/tickets'

export async function GET() {
  const auth = await requireRole([
    'customer',
    'support_agent',
    'support_head',
    'admin',
  ])
  if (auth.response) return auth.response

  try {
    const tickets = await listTicketsForUser(auth.user)
    return NextResponse.json({ tickets })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load tickets.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  const auth = await requireRole([
    'customer',
    'support_agent',
    'support_head',
    'admin',
  ])
  if (auth.response) return auth.response

  try {
    const body = await request.json()
    const validation = validateCreateTicketInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid ticket payload.' },
        { status: 400 },
      )
    }

    const ticket = await createWebTicket(auth.user, validation.data)
    return NextResponse.json({ ticket }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create ticket.' },
      { status: 500 },
    )
  }
}

import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { addTicketMessage } from '@backend/services/tickets'
import { validateTicketMessageInput } from '@backend/validations/tickets'

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole([
    'customer',
    'support_agent',
    'support_head',
    'admin',
  ])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    const body = await request.json()
    const validation = validateTicketMessageInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid reply payload.' },
        { status: 400 },
      )
    }

    const result = await addTicketMessage(
      auth.user,
      decodeURIComponent(id),
      validation.data,
    )
    if (result.status !== 201) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      )
    }

    return NextResponse.json({ message: result.message }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to post reply.' },
      { status: 500 },
    )
  }
}

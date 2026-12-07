import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import {
  getTicketDetail,
  updateTicketProperties,
} from '@backend/services/tickets'
import { validateUpdateTicketInput } from '@backend/validations/tickets'

export async function GET(
  _request: Request,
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
    const result = await getTicketDetail(auth.user, decodeURIComponent(id))
    if (result.status !== 200) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      )
    }

    return NextResponse.json({
      ticket: result.ticket,
      messages: result.messages,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load ticket.' },
      { status: 500 },
    )
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    const body = await request.json()
    const validation = validateUpdateTicketInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid update payload.' },
        { status: 400 },
      )
    }

    const result = await updateTicketProperties(
      auth.user,
      decodeURIComponent(id),
      validation.data,
    )
    if (result.status !== 200) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      )
    }

    return NextResponse.json({ ticket: result.ticket })
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to update ticket.',
      },
      { status: 500 },
    )
  }
}

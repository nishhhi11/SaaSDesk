import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createTicketFromEmail } from '@backend/services/tickets'
import { validateEmailIntakeInput } from '@backend/validations/tickets'

export async function POST(request: Request) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const body = await request.json()
    const validation = validateEmailIntakeInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid email intake payload.' },
        { status: 400 },
      )
    }

    const result = await createTicketFromEmail(auth.user, validation.data)
    if (result.duplicate) {
      return NextResponse.json(
        {
          error: `Duplicate email ignored: ticket ${result.duplicate.ticket_code} already exists for this message ID.`,
          duplicateTicketCode: result.duplicate.ticket_code,
        },
        { status: 409 },
      )
    }

    return NextResponse.json({ ticket: result.ticket }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to convert email into ticket.',
      },
      { status: 500 },
    )
  }
}

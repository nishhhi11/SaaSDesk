import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { logAutomationEvent } from '@backend/services/n8n'
import { createTicketFromEmail } from '@backend/services/tickets'
import { validateEmailIntakeInput } from '@backend/validations/tickets'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response

  let rawBody: unknown = null
  try {
    rawBody = await request.json()
  } catch {
    await logAutomationEvent({
      eventType: 'email.intake.failed',
      status: 'Failed',
      detail: 'Malformed JSON body received at /api/n8n/email-intake.',
    }).catch(() => undefined)
    return NextResponse.json(
      { error: 'Malformed JSON payload.' },
      { status: 400 },
    )
  }

  try {
    const validation = validateEmailIntakeInput(rawBody)
    if (validation.error || !validation.data) {
      await logAutomationEvent({
        eventType: 'email.intake.failed',
        status: 'Failed',
        detail: validation.error || 'Invalid email intake payload.',
        payload:
          rawBody && typeof rawBody === 'object'
            ? (rawBody as Record<string, unknown>)
            : {},
      }).catch(() => undefined)
      return NextResponse.json(
        { error: validation.error || 'Invalid email intake payload.' },
        { status: 400 },
      )
    }

    const result = await createTicketFromEmail(null, validation.data)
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
    const msg =
      err instanceof Error ? err.message : 'Failed to convert email into ticket.'
    await logAutomationEvent({
      eventType: 'email.intake.failed',
      status: 'Failed',
      detail: msg,
    }).catch(() => undefined)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

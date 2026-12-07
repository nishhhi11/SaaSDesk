import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { logAutomationEvent } from '@backend/services/n8n'
import type { AutomationDeliveryStatus } from '@backend/types/database'

const VALID_STATUSES: AutomationDeliveryStatus[] = ['Sent', 'Skipped', 'Failed']

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response

  try {
    const body = (await request.json().catch(() => ({}))) as {
      event_type?: string
      reference_id?: string | null
      ticket_id?: string | null
      ticket_code?: string | null
      payload?: Record<string, unknown>
      status?: AutomationDeliveryStatus
      delivery_status?: AutomationDeliveryStatus
      detail?: string
      idempotency_key?: string | null
    }

    if (!body.event_type || typeof body.event_type !== 'string') {
      return NextResponse.json(
        { error: 'event_type is required.' },
        { status: 400 },
      )
    }

    const rawStatus = body.status ?? body.delivery_status
    const status =
      rawStatus && VALID_STATUSES.includes(rawStatus) ? rawStatus : 'Sent'

    const res = await logAutomationEvent({
      eventType: body.event_type.trim(),
      referenceId: body.reference_id ?? body.ticket_id ?? null,
      ticketCode: body.ticket_code ?? null,
      payload: body.payload ?? {},
      status,
      detail: body.detail ?? 'Logged via /api/n8n/events.',
      idempotencyKey: body.idempotency_key ?? null,
    })

    if (res.duplicate) {
      return NextResponse.json(
        { logged: false, duplicate: true, error: 'Duplicate idempotency_key.' },
        { status: 409 },
      )
    }

    if (res.error) {
      return NextResponse.json({ error: res.error }, { status: 500 })
    }

    return NextResponse.json({ logged: true, id: res.id }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to log automation event.',
      },
      { status: 500 },
    )
  }
}

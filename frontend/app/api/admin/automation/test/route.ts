import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { emitN8nEvent } from '@backend/services/n8n'

export async function POST() {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const result = await emitN8nEvent({
      eventType: 'automation.test',
      payload: {
        triggered_by: auth.user.email,
        message: 'Manual test event from SaaSDesk Automation page.',
      },
    })

    return NextResponse.json({ result })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to send test event.',
      },
      { status: 500 },
    )
  }
}

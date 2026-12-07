import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { AutomationEventRow } from '@backend/types/database'

export async function GET() {
  const auth = await requireRole(['support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const admin = createSupabaseAdminClient()
    const { data, error } = await admin
      .from('automation_events')
      .select('id, event_type, reference_id, payload, status, idempotency_key, created_at')
      .order('created_at', { ascending: false })
      .limit(25)

    if (error) {
      throw new Error(error.message)
    }

    const events = (data ?? []) as AutomationEventRow[]
    const counts = {
      sent: events.filter((e) => e.status === 'Sent').length,
      skipped: events.filter((e) => e.status === 'Skipped').length,
      failed: events.filter((e) => e.status === 'Failed').length,
    }

    return NextResponse.json({
      webhookConfigured: Boolean(process.env.N8N_WEBHOOK_URL?.trim()),
      inboundSecretConfigured: Boolean(process.env.N8N_INBOUND_SECRET?.trim()),
      counts,
      events,
    })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to load automation status.',
      },
      { status: 500 },
    )
  }
}

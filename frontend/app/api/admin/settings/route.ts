import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { getAppSettings, updateAppSettings } from '@backend/services/sla'
import type { TicketPriority } from '@backend/types/database'

const VALID_PRIORITIES: TicketPriority[] = ['Critical', 'High', 'Medium', 'Low']

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const settings = await getAppSettings()
    return NextResponse.json({ settings })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to load app settings.',
      },
      { status: 500 },
    )
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const body = (await request.json()) as {
      daily_report_time?: string
      notifications_mode?: string
      sla_clock_mode?: string
      default_email_priority?: TicketPriority
    }

    if (
      body.default_email_priority &&
      !VALID_PRIORITIES.includes(body.default_email_priority)
    ) {
      return NextResponse.json(
        { error: 'Invalid default email priority.' },
        { status: 400 },
      )
    }

    const settings = await updateAppSettings(body)
    return NextResponse.json({ settings })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to update app settings.',
      },
      { status: 500 },
    )
  }
}

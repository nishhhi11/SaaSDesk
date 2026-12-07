import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import {
  getPriorityConfigs,
  updatePriorityConfigs,
} from '@backend/services/sla'
import type { TicketPriority } from '@backend/types/database'

const VALID_PRIORITIES: TicketPriority[] = ['Critical', 'High', 'Medium', 'Low']

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const configs = await getPriorityConfigs()
    return NextResponse.json({ configs })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to load SLA configurations.',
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
      configs?: Array<{
        priority?: TicketPriority
        name?: TicketPriority
        first_response_minutes: number
        resolution_minutes: number
      }>
    }

    if (!Array.isArray(body.configs) || body.configs.length === 0) {
      return NextResponse.json(
        { error: 'Priority configuration list is required.' },
        { status: 400 },
      )
    }

    const normalized = body.configs.map((item) => ({
      priority: (item.priority ?? item.name) as TicketPriority,
      first_response_minutes: item.first_response_minutes,
      resolution_minutes: item.resolution_minutes,
    }))

    for (const item of normalized) {
      if (!VALID_PRIORITIES.includes(item.priority)) {
        return NextResponse.json(
          { error: `Invalid priority: ${String(item.priority)}` },
          { status: 400 },
        )
      }
      if (
        !Number.isFinite(item.first_response_minutes) ||
        item.first_response_minutes <= 0 ||
        !Number.isFinite(item.resolution_minutes) ||
        item.resolution_minutes <= 0
      ) {
        return NextResponse.json(
          {
            error: `SLA targets for ${item.priority} must be positive numbers.`,
          },
          { status: 400 },
        )
      }
    }

    const configs = await updatePriorityConfigs(normalized)
    return NextResponse.json({ configs })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to update SLA configurations.',
      },
      { status: 500 },
    )
  }
}

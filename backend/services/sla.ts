import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type {
  AppSettingRow,
  AppSettingsView,
  PriorityConfigRow,
  SlaState,
  TicketPriority,
  TicketRow,
} from '@backend/types/database'

export const DEFAULT_SLA_MINUTES: Record<
  TicketPriority,
  { firstResponse: number; resolution: number }
> = {
  Critical: { firstResponse: 120, resolution: 480 },
  High: { firstResponse: 120, resolution: 1440 },
  Medium: { firstResponse: 240, resolution: 2880 },
  Low: { firstResponse: 480, resolution: 4320 },
}

const BUSINESS_START_HOUR_UTC = 9
const BUSINESS_END_HOUR_UTC = 18

function snapToBusinessStart(date: Date): Date {
  const d = new Date(date.getTime())
  // Normalize seconds/ms only when jumping forward to next open window
  while (true) {
    const day = d.getUTCDay()
    if (day === 0 || day === 6) {
      d.setUTCDate(d.getUTCDate() + (day === 6 ? 2 : 1))
      d.setUTCHours(BUSINESS_START_HOUR_UTC, 0, 0, 0)
      continue
    }
    const hour = d.getUTCHours()
    if (hour < BUSINESS_START_HOUR_UTC) {
      d.setUTCHours(BUSINESS_START_HOUR_UTC, 0, 0, 0)
      continue
    }
    if (hour >= BUSINESS_END_HOUR_UTC) {
      d.setUTCDate(d.getUTCDate() + 1)
      d.setUTCHours(BUSINESS_START_HOUR_UTC, 0, 0, 0)
      continue
    }
    return d
  }
}

export function addSlaMinutes(
  startDate: Date,
  minutes: number,
  slaClockMode: string = 'Calendar time',
): Date {
  if (slaClockMode !== 'Business hours') {
    return new Date(startDate.getTime() + minutes * 60_000)
  }

  let remainingMs = Math.max(0, minutes) * 60_000
  let cursor = snapToBusinessStart(startDate)

  while (remainingMs > 0) {
    const endOfBusinessDay = new Date(cursor.getTime())
    endOfBusinessDay.setUTCHours(BUSINESS_END_HOUR_UTC, 0, 0, 0)
    const availableTodayMs = Math.max(0, endOfBusinessDay.getTime() - cursor.getTime())

    if (remainingMs <= availableTodayMs) {
      return new Date(cursor.getTime() + remainingMs)
    }

    remainingMs -= availableTodayMs
    const nextDay = new Date(endOfBusinessDay.getTime())
    nextDay.setUTCDate(nextDay.getUTCDate() + 1)
    nextDay.setUTCHours(BUSINESS_START_HOUR_UTC, 0, 0, 0)
    cursor = snapToBusinessStart(nextDay)
  }

  return cursor
}

export function computeTicketSlaDetails(
  ticket: Pick<
    TicketRow,
    | 'priority'
    | 'status'
    | 'created_at'
    | 'updated_at'
    | 'due_at'
    | 'first_response_at'
    | 'resolved_at'
  >,
  configMap?: Map<TicketPriority, PriorityConfigRow>,
  now: Date = new Date(),
  slaClockMode: string = 'Calendar time',
): {
  sla_state: SlaState
  first_response_due_at: string
  resolution_due_at: string
  first_response_met: boolean | null
  resolution_met: boolean | null
} {
  const cfg = configMap?.get(ticket.priority)
  const mins = cfg
    ? {
        firstResponse: cfg.first_response_minutes,
        resolution: cfg.resolution_minutes,
      }
    : DEFAULT_SLA_MINUTES[ticket.priority]

  const startDate = new Date(ticket.created_at)
  const startMs = startDate.getTime()
  const computedFirstDueMs = addSlaMinutes(
    startDate,
    mins.firstResponse,
    slaClockMode,
  ).getTime()
  const firstDueMs =
    slaClockMode === 'Business hours'
      ? computedFirstDueMs
      : ticket.due_at
        ? new Date(ticket.due_at).getTime()
        : computedFirstDueMs
  const resDueMs = addSlaMinutes(
    startDate,
    mins.resolution,
    slaClockMode,
  ).getTime()
  const firstWindowMs = Math.max(1, firstDueMs - startMs)
  const resWindowMs = Math.max(1, resDueMs - startMs)
  const nowMs = now.getTime()

  const isClosedOrResolved =
    ticket.status === 'Resolved' || ticket.status === 'Closed'
  const effectiveResolvedAt =
    ticket.resolved_at ?? (isClosedOrResolved ? ticket.updated_at : null)

  let first_response_met: boolean | null = null
  if (ticket.first_response_at) {
    first_response_met =
      new Date(ticket.first_response_at).getTime() <= firstDueMs
  } else if (effectiveResolvedAt) {
    first_response_met = new Date(effectiveResolvedAt).getTime() <= firstDueMs
  } else if (nowMs > firstDueMs) {
    first_response_met = false
  }

  let resolution_met: boolean | null = null
  if (effectiveResolvedAt) {
    resolution_met = new Date(effectiveResolvedAt).getTime() <= resDueMs
  } else if (nowMs > resDueMs) {
    resolution_met = false
  }

  let sla_state: SlaState = 'On track'
  if (first_response_met === false || resolution_met === false) {
    sla_state = 'Breached'
  } else if (effectiveResolvedAt) {
    sla_state = 'Met'
  } else if (!ticket.first_response_at) {
    if (firstDueMs - nowMs <= firstWindowMs * 0.25) {
      sla_state = 'At risk'
    }
  } else if (resDueMs - nowMs <= resWindowMs * 0.25) {
    sla_state = 'At risk'
  }

  return {
    sla_state,
    first_response_due_at: new Date(firstDueMs).toISOString(),
    resolution_due_at: new Date(resDueMs).toISOString(),
    first_response_met,
    resolution_met,
  }
}

export async function getPriorityConfigs(): Promise<PriorityConfigRow[]> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('priority_configs')
    .select('id, priority, first_response_minutes, resolution_minutes, is_active')

  if (error) {
    throw new Error(error.message)
  }

  const order: Record<TicketPriority, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  }

  return ((data ?? []) as PriorityConfigRow[]).sort(
    (a, b) => order[a.priority] - order[b.priority],
  )
}

export async function updatePriorityConfigs(
  items: Array<{
    priority: TicketPriority
    first_response_minutes: number
    resolution_minutes: number
  }>,
): Promise<PriorityConfigRow[]> {
  const admin = createSupabaseAdminClient()

  for (const item of items) {
    const { error } = await admin
      .from('priority_configs')
      .update({
        first_response_minutes: item.first_response_minutes,
        resolution_minutes: item.resolution_minutes,
      })
      .eq('priority', item.priority)

    if (error) {
      throw new Error(error.message)
    }
  }

  return getPriorityConfigs()
}

export async function getAppSettings(): Promise<AppSettingsView> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('app_settings')
    .select('id, setting_key, setting_value, updated_at')

  if (error) {
    throw new Error(error.message)
  }

  const map = new Map<string, unknown>()
  ;((data ?? []) as AppSettingRow[]).forEach((row) => {
    map.set(row.setting_key, row.setting_value)
  })

  const str = (key: string, fallback: string) => {
    const v = map.get(key)
    return typeof v === 'string' && v ? v : fallback
  }

  const rawPriority = str('default_email_priority', 'Medium')
  const default_email_priority: TicketPriority = (
    ['Critical', 'High', 'Medium', 'Low'].includes(rawPriority)
      ? rawPriority
      : 'Medium'
  ) as TicketPriority

  return {
    daily_report_time: str('daily_report_time', '09:00'),
    notifications_mode: str('notifications_mode', 'Demonstration — in-app only'),
    sla_clock_mode: str('sla_clock_mode', 'Calendar time'),
    default_email_priority,
  }
}

export async function updateAppSettings(
  input: Partial<AppSettingsView>,
): Promise<AppSettingsView> {
  const admin = createSupabaseAdminClient()
  const entries: Array<{ setting_key: string; setting_value: unknown }> = []

  if (input.daily_report_time !== undefined) {
    entries.push({
      setting_key: 'daily_report_time',
      setting_value: input.daily_report_time,
    })
  }
  if (input.notifications_mode !== undefined) {
    entries.push({
      setting_key: 'notifications_mode',
      setting_value: input.notifications_mode,
    })
  }
  if (input.sla_clock_mode !== undefined) {
    entries.push({
      setting_key: 'sla_clock_mode',
      setting_value: input.sla_clock_mode,
    })
  }
  if (input.default_email_priority !== undefined) {
    entries.push({
      setting_key: 'default_email_priority',
      setting_value: input.default_email_priority,
    })
  }

  for (const entry of entries) {
    const { data: existing } = await admin
      .from('app_settings')
      .select('id')
      .eq('setting_key', entry.setting_key)
      .maybeSingle<{ id: string }>()

    if (existing) {
      await admin
        .from('app_settings')
        .update({ setting_value: entry.setting_value })
        .eq('id', existing.id)
    } else {
      await admin.from('app_settings').insert(entry)
    }
  }

  return getAppSettings()
}

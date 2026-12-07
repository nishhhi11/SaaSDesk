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
  Critical: { firstResponse: 120, resolution: 240 },
  High: { firstResponse: 120, resolution: 480 },
  Medium: { firstResponse: 240, resolution: 1440 },
  Low: { firstResponse: 480, resolution: 2880 },
}

export function computeTicketSlaDetails(
  ticket: Pick<
    TicketRow,
    'priority' | 'created_at' | 'due_at' | 'first_response_at' | 'resolved_at'
  >,
  configMap?: Map<TicketPriority, PriorityConfigRow>,
  now: Date = new Date(),
): {
  sla_state: SlaState
  first_response_due_at: string
  resolution_due_at: string
} {
  const cfg = configMap?.get(ticket.priority)
  const mins = cfg
    ? {
        firstResponse: cfg.first_response_minutes,
        resolution: cfg.resolution_minutes,
      }
    : DEFAULT_SLA_MINUTES[ticket.priority]

  const startMs = new Date(ticket.created_at).getTime()
  const firstDueMs = ticket.due_at
    ? new Date(ticket.due_at).getTime()
    : startMs + mins.firstResponse * 60_000
  const resDueMs = startMs + mins.resolution * 60_000
  const targetWindowMs = Math.max(1, firstDueMs - startMs)

  let sla_state: SlaState = 'On track'
  if (ticket.first_response_at) {
    const respondedMs = new Date(ticket.first_response_at).getTime()
    if (respondedMs > firstDueMs) {
      sla_state = 'Breached'
    } else if (ticket.resolved_at) {
      sla_state =
        new Date(ticket.resolved_at).getTime() <= resDueMs ? 'Met' : 'Breached'
    } else {
      sla_state = 'Met'
    }
  } else {
    const nowMs = now.getTime()
    if (nowMs > firstDueMs) {
      sla_state = 'Breached'
    } else if (firstDueMs - nowMs <= targetWindowMs * 0.25) {
      sla_state = 'At risk'
    }
  }

  return {
    sla_state,
    first_response_due_at: new Date(firstDueMs).toISOString(),
    resolution_due_at: new Date(resDueMs).toISOString(),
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

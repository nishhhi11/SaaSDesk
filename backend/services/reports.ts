import { createSupabaseAdminClient } from '@backend/supabase/admin'
import {
  computeTicketSlaDetails,
  getAppSettings,
  getPriorityConfigs,
} from '@backend/services/sla'
import type {
  PriorityConfigRow,
  ProfileRow,
  TicketPriority,
  TicketRow,
} from '@backend/types/database'

export interface DailyVolumePoint {
  label: string
  created: number
  resolved: number
}

export interface AgentPerformanceMetric {
  name: string
  open: number
  resolved: number
  breached: number
  avgReplyLabel: string
  compliancePct: number
}

export interface SupportReport {
  days: number
  periodLabel: string
  slaClockMode: string
  summary: {
    totalTickets: number
    openTickets: number
    resolvedTickets: number
    unassignedOpen: number
    atRisk: number
    breached: number
    metCount: number
    eligibleCount: number
    slaCompliancePct: number | null
    priorityFirstResponseMet: number
    priorityFirstResponseEligible: number
    priorityFirstResponsePct: number | null
    resolutionWithinSlaCount: number
    resolutionEligibleCount: number
    resolutionCompliancePct: number | null
    avgFirstResponseLabel: string
    avgResolutionLabel: string
    accountsCount: number
    customersCount: number
    agentsCount: number
    supportHeadCount: number
    adminCount: number
  }
  priorityCounts: Record<TicketPriority, number>
  dailyVolume: DailyVolumePoint[]
  agentPerformance: AgentPerformanceMetric[]
}

function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return '—'
  const rounded = Math.max(0, Math.round(minutes))
  if (rounded < 60) return `${rounded}m`
  const hrs = Math.floor(rounded / 60)
  const mins = rounded % 60
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
}

export async function getSupportReport(days = 14): Promise<SupportReport> {
  const safeDays = Math.min(90, Math.max(1, Math.round(days)))
  const admin = createSupabaseAdminClient()

  const [ticketsRes, customersRes, profilesRes, configs, settings] =
    await Promise.all([
      admin.from('tickets').select('*'),
      admin.from('customers').select('id', { count: 'exact', head: true }),
      admin
        .from('profiles')
        .select('id, full_name, email, role, customer_id, is_active, created_at'),
      getPriorityConfigs(),
      getAppSettings(),
    ])

  if (ticketsRes.error) throw new Error(ticketsRes.error.message)
  if (profilesRes.error) throw new Error(profilesRes.error.message)

  const tickets = (ticketsRes.data ?? []) as TicketRow[]
  const profiles = (profilesRes.data ?? []) as ProfileRow[]
  const configMap = new Map<TicketPriority, PriorityConfigRow>()
  configs.forEach((c) => configMap.set(c.priority, c))

  const now = new Date()
  const periodStart = new Date(now.getTime() - safeDays * 86_400_000)
  const periodStartMs = periodStart.getTime()
  const fmtDate = (d: Date) =>
    d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  const periodTickets = tickets.filter((t) => {
    const createdMs = new Date(t.created_at).getTime()
    const resolvedMs = t.resolved_at ? new Date(t.resolved_at).getTime() : 0
    return createdMs >= periodStartMs || resolvedMs >= periodStartMs
  })

  const enriched = periodTickets.map((t) => ({
    ...t,
    sla: computeTicketSlaDetails(t, configMap, now, settings.sla_clock_mode),
  }))

  const openTickets = enriched.filter(
    (t) => t.status !== 'Resolved' && t.status !== 'Closed',
  )
  const resolvedTickets = enriched.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed',
  )
  const unassignedOpen = openTickets.filter((t) => !t.assigned_to).length
  const atRisk = enriched.filter((t) => t.sla.sla_state === 'At risk').length
  const breached = enriched.filter((t) => t.sla.sla_state === 'Breached').length
  const metCount = enriched.filter((t) => t.sla.sla_state === 'Met').length
  const eligibleCount = metCount + breached
  const slaCompliancePct =
    eligibleCount > 0
      ? Number(((metCount / eligibleCount) * 100).toFixed(1))
      : null

  // PS Target 1: First response within 2 hours (120m) for priority tickets (Critical & High)
  const priorityTickets = enriched.filter(
    (t) => t.priority === 'Critical' || t.priority === 'High',
  )
  const priorityFirstResponseEligibleList = priorityTickets.filter(
    (t) => t.sla.first_response_met !== null,
  )
  const priorityFirstResponseMet = priorityFirstResponseEligibleList.filter(
    (t) => t.sla.first_response_met === true,
  ).length
  const priorityFirstResponseEligible = priorityFirstResponseEligibleList.length
  const priorityFirstResponsePct =
    priorityFirstResponseEligible > 0
      ? Number(
          (
            (priorityFirstResponseMet / priorityFirstResponseEligible) *
            100
          ).toFixed(1),
        )
      : null

  // PS Target 2: 90% of tickets resolved within service levels (resolved/closed tickets only)
  const resolutionEligibleList = resolvedTickets.filter(
    (t) => t.sla.resolution_met !== null,
  )
  const resolutionWithinSlaCount = resolutionEligibleList.filter(
    (t) => t.sla.resolution_met === true,
  ).length
  const resolutionEligibleCount = resolutionEligibleList.length
  const resolutionCompliancePct =
    resolutionEligibleCount > 0
      ? Number(
          ((resolutionWithinSlaCount / resolutionEligibleCount) * 100).toFixed(1),
        )
      : null

  const firstResponseMins = enriched
    .filter((t) => Boolean(t.first_response_at))
    .map(
      (t) =>
        (new Date(t.first_response_at!).getTime() -
          new Date(t.created_at).getTime()) /
        60_000,
    )
    .filter((m) => m >= 0)

  const resolutionMins = enriched
    .filter((t) => Boolean(t.resolved_at))
    .map(
      (t) =>
        (new Date(t.resolved_at!).getTime() -
          new Date(t.created_at).getTime()) /
        60_000,
    )
    .filter((m) => m >= 0)

  const avgFirst =
    firstResponseMins.length > 0
      ? firstResponseMins.reduce((a, b) => a + b, 0) / firstResponseMins.length
      : null
  const avgResolution =
    resolutionMins.length > 0
      ? resolutionMins.reduce((a, b) => a + b, 0) / resolutionMins.length
      : null

  const priorityCounts: Record<TicketPriority, number> = {
    Low: enriched.filter((t) => t.priority === 'Low').length,
    Medium: enriched.filter((t) => t.priority === 'Medium').length,
    High: enriched.filter((t) => t.priority === 'High').length,
    Critical: enriched.filter((t) => t.priority === 'Critical').length,
  }

  const dailyVolume: DailyVolumePoint[] = []
  const barDays = Math.min(safeDays, 30)
  for (let i = barDays - 1; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 86_400_000)
    const dayKey = day.toISOString().slice(0, 10)
    const label = day.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })
    const created = enriched.filter(
      (t) => t.created_at.slice(0, 10) === dayKey,
    ).length
    const resolved = enriched.filter(
      (t) => t.resolved_at && t.resolved_at.slice(0, 10) === dayKey,
    ).length
    dailyVolume.push({ label, created, resolved })
  }

  const staffProfiles = profiles.filter(
    (p) => p.role === 'support_agent' || p.role === 'support_head',
  )

  const agentPerformance: AgentPerformanceMetric[] = staffProfiles
    .map((agent) => {
      const assigned = enriched.filter((t) => t.assigned_to === agent.id)
      const open = assigned.filter(
        (t) => t.status !== 'Resolved' && t.status !== 'Closed',
      ).length
      const resolved = assigned.filter(
        (t) => t.status === 'Resolved' || t.status === 'Closed',
      ).length
      const agentBreached = assigned.filter(
        (t) => t.sla.sla_state === 'Breached',
      ).length
      const agentMet = assigned.filter((t) => t.sla.sla_state === 'Met').length
      const agentEligible = agentMet + agentBreached
      const compliancePct =
        agentEligible > 0
          ? Math.round((agentMet / agentEligible) * 100)
          : 100

      const replyTimes = assigned
        .filter((t) => Boolean(t.first_response_at))
        .map(
          (t) =>
            (new Date(t.first_response_at!).getTime() -
              new Date(t.created_at).getTime()) /
            60_000,
        )
        .filter((m) => m >= 0)

      const avgReply =
        replyTimes.length > 0
          ? replyTimes.reduce((a, b) => a + b, 0) / replyTimes.length
          : null

      return {
        name: agent.full_name,
        open,
        resolved,
        breached: agentBreached,
        avgReplyLabel: formatDurationMinutes(avgReply),
        compliancePct,
      }
    })
    .sort((a, b) => b.resolved - a.resolved || a.name.localeCompare(b.name))

  return {
    days: safeDays,
    periodLabel: `${fmtDate(periodStart)} – ${fmtDate(now)} (${safeDays} days)`,
    slaClockMode: settings.sla_clock_mode,
    summary: {
      totalTickets: enriched.length,
      openTickets: openTickets.length,
      resolvedTickets: resolvedTickets.length,
      unassignedOpen,
      atRisk,
      breached,
      metCount,
      eligibleCount,
      slaCompliancePct,
      priorityFirstResponseMet,
      priorityFirstResponseEligible,
      priorityFirstResponsePct,
      resolutionWithinSlaCount,
      resolutionEligibleCount,
      resolutionCompliancePct,
      avgFirstResponseLabel: formatDurationMinutes(avgFirst),
      avgResolutionLabel: formatDurationMinutes(avgResolution),
      accountsCount: profiles.length,
      customersCount: customersRes.count ?? 0,
      agentsCount: profiles.filter((p) => p.role === 'support_agent').length,
      supportHeadCount: profiles.filter((p) => p.role === 'support_head').length,
      adminCount: profiles.filter((p) => p.role === 'admin').length,
    },
    priorityCounts,
    dailyVolume,
    agentPerformance,
  }
}

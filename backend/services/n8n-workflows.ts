import { createSupabaseAdminClient } from '@backend/supabase/admin'
import { emitN8nEvent } from '@backend/services/n8n'
import {
  computeTicketSlaDetails,
  getAppSettings,
} from '@backend/services/sla'
import type { SlaState, TicketPriority, TicketRow } from '@backend/types/database'

interface LiveTicket {
  id: string
  ticket_code: string
  subject: string
  description: string
  customer_id: string | null
  created_by: string | null
  assigned_to: string | null
  priority: TicketPriority
  status: string
  first_response_at: string | null
  resolved_at: string | null
  closed_at: string | null
  due_at: string | null
  created_at: string
  updated_at: string
}

interface LiveProfile {
  id: string
  full_name: string
  email: string
  role: 'customer' | 'support_agent' | 'support_head' | 'admin'
  is_active: boolean
  created_at: string
}

interface LivePriorityConfig {
  id: string
  priority: TicketPriority
  first_response_minutes: number
  resolution_minutes: number
  is_active: boolean
}

const DEFAULT_FIRST_RESPONSE_MINUTES: Record<TicketPriority, number> = {
  Critical: 120,
  High: 120,
  Medium: 240,
  Low: 480,
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}

export async function assignTicketAtomically(input: {
  ticketId: string
  assignedTo?: string
  onlyIfUnassigned?: boolean
}) {
  const admin = createSupabaseAdminClient()
  const onlyIfUnassigned = input.onlyIfUnassigned ?? true

  const col = isUuid(input.ticketId) ? 'id' : 'ticket_code'
  const { data: ticket, error: ticketErr } = await admin
    .from('tickets')
    .select('*')
    .eq(col, input.ticketId)
    .maybeSingle<LiveTicket>()

  if (ticketErr) throw new Error(ticketErr.message)
  if (!ticket) {
    return { status: 404 as const, error: 'Ticket not found.' }
  }

  if (onlyIfUnassigned && ticket.assigned_to !== null) {
    return {
      status: 409 as const,
      assigned: false,
      error: `Ticket ${ticket.ticket_code} is already assigned.`,
      ticket,
    }
  }

  const { data: agents, error: agentsErr } = await admin
    .from('profiles')
    .select('id, full_name, email, role, is_active, created_at')
    .eq('role', 'support_agent')
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (agentsErr) throw new Error(agentsErr.message)
  const activeAgents = (agents ?? []) as LiveProfile[]

  if (activeAgents.length === 0) {
    return {
      status: 422 as const,
      assigned: false,
      error: 'No active support_agent profiles available for assignment.',
    }
  }

  const { data: openTickets } = await admin
    .from('tickets')
    .select('assigned_to')
    .not('assigned_to', 'is', null)
    .not('status', 'in', '("Resolved","Closed")')

  const loadMap = new Map<string, number>()
  activeAgents.forEach((a) => loadMap.set(a.id, 0))
    ; (openTickets ?? []).forEach((t: { assigned_to: string | null }) => {
      if (t.assigned_to && loadMap.has(t.assigned_to)) {
        loadMap.set(t.assigned_to, (loadMap.get(t.assigned_to) ?? 0) + 1)
      }
    })

  let selectedAgent: LiveProfile | undefined
  if (input.assignedTo) {
    selectedAgent = activeAgents.find((a) => a.id === input.assignedTo)
    if (!selectedAgent) {
      return {
        status: 400 as const,
        assigned: false,
        error: 'Specified agent is not an active support_agent.',
      }
    }
  } else {
    selectedAgent = [...activeAgents].sort(
      (a, b) => (loadMap.get(a.id) ?? 0) - (loadMap.get(b.id) ?? 0),
    )[0]
  }

  const nextStatus =
    ticket.status === 'New' || ticket.status === 'Open'
      ? 'Assigned'
      : ticket.status

  let updateQuery = admin
    .from('tickets')
    .update({
      assigned_to: selectedAgent.id,
      status: nextStatus,
    })
    .eq('id', ticket.id)

  if (onlyIfUnassigned) {
    updateQuery = updateQuery.is('assigned_to', null)
  }

  const { data: updated, error: updateErr } = await updateQuery
    .select('*')
    .maybeSingle<LiveTicket>()

  if (updateErr) throw new Error(updateErr.message)
  if (!updated) {
    return {
      status: 409 as const,
      assigned: false,
      error: `Ticket ${ticket.ticket_code} was already assigned concurrently.`,
    }
  }

  await emitN8nEvent({
    eventType: 'ticket.assigned',
    ticketId: updated.id,
    ticketCode: updated.ticket_code,
    idempotencyKey: `ticket.assigned:${updated.id}:${selectedAgent.id}`,
    payload: {
      ticket_code: updated.ticket_code,
      priority: updated.priority,
      status: updated.status,
      assigned_to: selectedAgent.id,
      assignee_name: selectedAgent.full_name,
    },
  })

  return {
    status: 200 as const,
    assigned: true,
    ticket: updated,
    agent: {
      id: selectedAgent.id,
      full_name: selectedAgent.full_name,
      email: selectedAgent.email,
    },
  }
}

export async function runSlaScanForN8n(options: { dryRun?: boolean } = {}) {
  const admin = createSupabaseAdminClient()
  const dryRun = Boolean(options.dryRun)
  const now = new Date()

  const [cfgRes, ticketsRes, settings] = await Promise.all([
    admin.from('priority_configs').select('*').eq('is_active', true),
    admin
      .from('tickets')
      .select('*')
      .not('status', 'in', '("Resolved","Closed")'),
    getAppSettings(),
  ])

  if (cfgRes.error) throw new Error(cfgRes.error.message)
  if (ticketsRes.error) throw new Error(ticketsRes.error.message)

  const configs = new Map<TicketPriority, LivePriorityConfig>()
    ; ((cfgRes.data ?? []) as LivePriorityConfig[]).forEach((c) => {
      configs.set(c.priority, c)
    })

  const openTickets = (ticketsRes.data ?? []) as LiveTicket[]
  const atRisk: Array<{
    id: string
    ticket_code: string
    priority: TicketPriority
    status: string
    sla_state: SlaState
    due_at: string
    resolution_due_at: string
    notification_sent: boolean
  }> = []
  const breached: typeof atRisk = []

  for (const t of openTickets) {
    const sla = computeTicketSlaDetails(
      t as unknown as TicketRow,
      configs,
      now,
      settings.sla_clock_mode,
    )
    const slaState = sla.sla_state

    if (slaState === 'At risk' || slaState === 'Breached') {
      const eventType =
        slaState === 'Breached' ? 'sla.breached' : 'sla.at_risk'
      const emitRes = await emitN8nEvent({
        eventType,
        ticketId: t.id,
        ticketCode: t.ticket_code,
        idempotencyKey: `${eventType}:${t.id}`,
        dryRun,
        payload: {
          ticket_code: t.ticket_code,
          subject: t.subject,
          priority: t.priority,
          status: t.status,
          sla_state: slaState,
          due_at: sla.first_response_due_at,
          resolution_due_at: sla.resolution_due_at,
          development_mode_only: process.env.NODE_ENV !== 'production',
        },
      })

      const item = {
        id: t.id,
        ticket_code: t.ticket_code,
        priority: t.priority,
        status: t.status,
        sla_state: slaState,
        due_at: sla.first_response_due_at,
        resolution_due_at: sla.resolution_due_at,
        notification_sent: !emitRes.duplicate && emitRes.deliveryStatus === 'Sent',
      }

      if (slaState === 'Breached') breached.push(item)
      else atRisk.push(item)
    }
  }

  return {
    scanned: openTickets.length,
    atRisk,
    breached,
    dryRun,
    timestamp: now.toISOString(),
  }
}

export async function generateDailyReportForN8n(options: {
  days?: number
  dryRun?: boolean
} = {}) {
  const admin = createSupabaseAdminClient()
  const days = options.days === 1 ? 1 : 14
  const dryRun = Boolean(options.dryRun)
  const now = new Date()
  const sinceIso = new Date(now.getTime() - days * 86_400_000).toISOString()

  const [ticketsRes, cfgRes, profilesRes, settings] = await Promise.all([
    admin.from('tickets').select('*'),
    admin.from('priority_configs').select('*').eq('is_active', true),
    admin.from('profiles').select('id, full_name, email, role, is_active, created_at'),
    getAppSettings(),
  ])

  if (ticketsRes.error) throw new Error(ticketsRes.error.message)
  if (cfgRes.error) throw new Error(cfgRes.error.message)
  if (profilesRes.error) throw new Error(profilesRes.error.message)

  const tickets = (ticketsRes.data ?? []) as LiveTicket[]
  const configs = new Map<TicketPriority, LivePriorityConfig>()
    ; ((cfgRes.data ?? []) as LivePriorityConfig[]).forEach((c) => {
      configs.set(c.priority, c)
    })
  const agents = ((profilesRes.data ?? []) as LiveProfile[]).filter(
    (p) => p.role === 'support_agent' && p.is_active,
  )

  const periodTickets = tickets.filter((t) => t.created_at >= sinceIso)
  const openTickets = tickets.filter(
    (t) => t.status !== 'Resolved' && t.status !== 'Closed',
  )
  const resolvedTickets = tickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed',
  )
  const unassignedOpen = openTickets.filter((t) => t.assigned_to === null).length

  let atRiskTickets = 0
  let metCount = 0
  let breachedCount = 0
  let priorityFirstResponseMet = 0
  let priorityFirstResponseEligible = 0
  let resolutionWithinSlaCount = 0
  let resolutionEligibleCount = 0
  const firstResponseMins: number[] = []
  const resolutionMins: number[] = []

  for (const t of tickets) {
    const sla = computeTicketSlaDetails(
      t as unknown as TicketRow,
      configs,
      now,
      settings.sla_clock_mode,
    )
    const isClosedOrResolved = t.status === 'Resolved' || t.status === 'Closed'
    if (!isClosedOrResolved && sla.sla_state === 'At risk') {
      atRiskTickets++
    }
    if (sla.sla_state === 'Met') metCount++
    else if (sla.sla_state === 'Breached') breachedCount++

    if (t.priority === 'Critical' || t.priority === 'High') {
      if (sla.first_response_met !== null) {
        priorityFirstResponseEligible++
        if (sla.first_response_met) priorityFirstResponseMet++
      }
    }
    if (isClosedOrResolved && sla.resolution_met !== null) {
      resolutionEligibleCount++
      if (sla.resolution_met) resolutionWithinSlaCount++
    }

    const createdMs = new Date(t.created_at).getTime()
    if (t.first_response_at) {
      firstResponseMins.push(
        Math.max(0, (new Date(t.first_response_at).getTime() - createdMs) / 60_000),
      )
    }
    if (t.resolved_at) {
      resolutionMins.push(
        Math.max(0, (new Date(t.resolved_at).getTime() - createdMs) / 60_000),
      )
    }
  }

  const eligibleCount = metCount + breachedCount
  const slaCompliancePercent =
    eligibleCount > 0 ? Number(((metCount / eligibleCount) * 100).toFixed(1)) : null
  const priorityFirstResponsePct =
    priorityFirstResponseEligible > 0
      ? Number(
        ((priorityFirstResponseMet / priorityFirstResponseEligible) * 100).toFixed(1),
      )
      : null
  const resolutionCompliancePct =
    resolutionEligibleCount > 0
      ? Number(((resolutionWithinSlaCount / resolutionEligibleCount) * 100).toFixed(1))
      : null

  const avgFirstResponseMinutes =
    firstResponseMins.length > 0
      ? Math.round(
        firstResponseMins.reduce((a, b) => a + b, 0) / firstResponseMins.length,
      )
      : null

  const avgResolutionMinutes =
    resolutionMins.length > 0
      ? Math.round(
        resolutionMins.reduce((a, b) => a + b, 0) / resolutionMins.length,
      )
      : null

  const report = {
    period: {
      from: sinceIso.slice(0, 10),
      to: now.toISOString().slice(0, 10),
      days,
    },
    date: now.toISOString().slice(0, 10),
    sla_clock_mode: settings.sla_clock_mode,
    total_tickets: tickets.length,
    created_in_period: periodTickets.length,
    open_tickets: openTickets.length,
    resolved_tickets: resolvedTickets.length,
    unassigned_open: unassignedOpen,
    at_risk_tickets: atRiskTickets,
    breached_tickets: breachedCount,
    sla_met: metCount,
    sla_breached: breachedCount,
    sla_compliance_percent: slaCompliancePercent,
    sla_compliance_pct: slaCompliancePercent ?? 100,
    priority_first_response_pct: priorityFirstResponsePct,
    resolution_compliance_pct: resolutionCompliancePct,
    priority_distribution: {
      Critical: tickets.filter((t) => t.priority === 'Critical').length,
      High: tickets.filter((t) => t.priority === 'High').length,
      Medium: tickets.filter((t) => t.priority === 'Medium').length,
      Low: tickets.filter((t) => t.priority === 'Low').length,
    },
    agent_workload: agents.map((a) => ({
      agent_id: a.id,
      full_name: a.full_name,
      open_tickets: openTickets.filter((t) => t.assigned_to === a.id).length,
    })),
    avg_first_response_minutes: avgFirstResponseMinutes,
    avg_resolution_minutes: avgResolutionMinutes,
  }

  await emitN8nEvent({
    eventType: 'support.daily_report',
    idempotencyKey: `support.daily_report:${report.date}`,
    dryRun,
    payload: report,
  })

  return report
}

export async function getAssignmentCandidates() {
  const admin = createSupabaseAdminClient()
  const [agentsRes, openRes] = await Promise.all([
    admin
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at')
      .eq('role', 'support_agent')
      .eq('is_active', true)
      .order('created_at', { ascending: true }),
    admin
      .from('tickets')
      .select('assigned_to')
      .not('assigned_to', 'is', null)
      .not('status', 'in', '("Resolved","Closed")'),
  ])

  if (agentsRes.error) throw new Error(agentsRes.error.message)
  if (openRes.error) throw new Error(openRes.error.message)

  const loadMap = new Map<string, number>()
    ; ((openRes.data ?? []) as Array<{ assigned_to: string | null }>).forEach(
      (t) => {
        if (t.assigned_to) {
          loadMap.set(t.assigned_to, (loadMap.get(t.assigned_to) ?? 0) + 1)
        }
      },
    )

  return ((agentsRes.data ?? []) as LiveProfile[])
    .map((a) => ({
      agent_id: a.id,
      full_name: a.full_name,
      email: a.email,
      open_tickets: loadMap.get(a.id) ?? 0,
    }))
    .sort((a, b) => a.open_tickets - b.open_tickets)
}

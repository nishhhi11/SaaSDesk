'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Ticket,
  Timer,
  UserX,
  X,
} from 'lucide-react'
import type { SupportReport } from '@backend/services/reports'
import type { ProfileRow, TicketPriority, TicketView } from '@backend/types/database'
import type { DemoTicket } from '@/lib/saasdesk-data'
import { mapTicketRowToView } from '@/lib/ticket-mapper'
import { MetricCard, PageHeading } from '@/components/shared/ui'
import { TicketTable, type TicketTimingInfo } from '@/components/tickets/ticket-table'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

export interface TicketListFilterPreset {
  sla?: string
  assignee?: string
  openOnly?: boolean
  resolvedToday?: boolean
}

const PRIORITY_RANK: Record<TicketPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
}

function formatDurationMs(ms: number): string {
  const totalMins = Math.max(1, Math.round(ms / 60_000))
  if (totalMins < 60) return `${totalMins}m`
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hrs < 24) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
  const days = Math.floor(hrs / 24)
  const remHrs = hrs % 24
  return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`
}

function computeSlaTiming(ticket: TicketView, nowMs: number): TicketTimingInfo {
  const firstDueMs = new Date(ticket.first_response_due_at).getTime()
  const resDueMs = new Date(ticket.resolution_due_at).getTime()

  if (ticket.sla_state === 'Breached') {
    if (!ticket.first_response_at && nowMs > firstDueMs) {
      return {
        text: `Overdue ${formatDurationMs(nowMs - firstDueMs)}`,
        isOverdue: true,
      }
    }
    if (!ticket.resolved_at && nowMs > resDueMs) {
      return {
        text: `Overdue ${formatDurationMs(nowMs - resDueMs)}`,
        isOverdue: true,
      }
    }
    if (ticket.first_response_at) {
      const respMs = new Date(ticket.first_response_at).getTime()
      if (respMs > firstDueMs) {
        return {
          text: `Overdue ${formatDurationMs(respMs - firstDueMs)}`,
          isOverdue: true,
        }
      }
    }
    if (ticket.resolved_at) {
      const resolvedMs = new Date(ticket.resolved_at).getTime()
      if (resolvedMs > resDueMs) {
        return {
          text: `Overdue ${formatDurationMs(resolvedMs - resDueMs)}`,
          isOverdue: true,
        }
      }
    }
    return { text: 'Overdue', isOverdue: true }
  }

  if (!ticket.first_response_at) {
    const rem = firstDueMs - nowMs
    return {
      text: rem > 0 ? `${formatDurationMs(rem)} left` : 'Due now',
      isOverdue: false,
    }
  }

  if (!ticket.resolved_at) {
    const rem = resDueMs - nowMs
    return {
      text: rem > 0 ? `${formatDurationMs(rem)} to resolve` : 'Resolution due',
      isOverdue: false,
    }
  }

  return { text: 'Met', isOverdue: false }
}

function isSameLocalDay(iso: string | null | undefined, today: Date): boolean {
  if (!iso) return false
  const d = new Date(iso)
  return (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  )
}

export function DashboardPage({
  role,
  tickets,
  liveTickets = [],
  goTo,
  openFilteredTickets,
  notify,
  openTicket,
  onTicketsUpdated,
}: {
  role: string
  tickets: DemoTicket[]
  liveTickets?: TicketView[]
  goTo: (page: string) => void
  openFilteredTickets?: (preset: TicketListFilterPreset) => void
  notify: (message: string) => void
  openTicket: (id: string) => void
  onTicketsUpdated?: () => Promise<void> | void
}) {
  const [report, setReport] = useState<SupportReport | null>(null)
  const [assigningTicket, setAssigningTicket] = useState<DemoTicket | null>(null)
  const [agents, setAgents] = useState<ProfileRow[]>([])
  const [selectedAgentId, setSelectedAgentId] = useState('')
  const [assigning, setAssigning] = useState(false)

  const loadReport = useCallback(async () => {
    if (role === 'Customer') return
    const res = await fetch('/api/reports', { cache: 'no-store' })
    if (res.ok) {
      const data = (await res.json()) as { report: SupportReport }
      setReport(data.report)
    }
  }, [role])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  useEffect(() => {
    if (role === 'Customer') return
    void (async () => {
      const res = await fetch('/api/users', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { users: ProfileRow[] }
        const staff = (data.users ?? []).filter(
          (u) => u.role !== 'customer' && u.is_active,
        )
        setAgents(staff)
      }
    })()
  }, [role])

  const awaitingReplyCount = tickets.filter(
    (t) => t.status !== 'Resolved' && t.status !== 'Closed',
  ).length
  const resolvedCount = tickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed',
  ).length

  const today = new Date()
  const nowMs = today.getTime()

  const breachedCount = useMemo(
    () =>
      liveTickets.length > 0
        ? liveTickets.filter((t) => t.sla_state === 'Breached').length
        : tickets.filter((t) => t.sla === 'Breached').length,
    [liveTickets, tickets],
  )

  const unassignedOpenCount = useMemo(
    () =>
      liveTickets.length > 0
        ? liveTickets.filter(
            (t) =>
              !t.assigned_to &&
              t.status !== 'Resolved' &&
              t.status !== 'Closed',
          ).length
        : tickets.filter(
            (t) =>
              t.assignee === 'Unassigned' &&
              t.status !== 'Resolved' &&
              t.status !== 'Closed',
          ).length,
    [liveTickets, tickets],
  )

  const openCount = useMemo(
    () =>
      liveTickets.length > 0
        ? liveTickets.filter(
            (t) => t.status !== 'Resolved' && t.status !== 'Closed',
          ).length
        : awaitingReplyCount,
    [liveTickets, awaitingReplyCount],
  )

  const resolvedTodayCount = useMemo(
    () =>
      liveTickets.filter(
        (t) =>
          (t.status === 'Resolved' || t.status === 'Closed') &&
          isSameLocalDay(t.resolved_at ?? t.updated_at, today),
      ).length,
    [liveTickets, today],
  )

  const { priorityQueueRows, timingById } = useMemo(() => {
    const timingMap: Record<string, TicketTimingInfo> = {}

    if (liveTickets.length === 0) {
      const sortedFallback = [...tickets]
        .filter((t) => t.status !== 'Resolved' && t.status !== 'Closed')
        .sort((a, b) => {
          const breachDiff =
            (a.sla === 'Breached' ? 0 : 1) - (b.sla === 'Breached' ? 0 : 1)
          if (breachDiff !== 0) return breachDiff
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
        })
      return { priorityQueueRows: sortedFallback.slice(0, 5), timingById: timingMap }
    }

    const activeSorted = [...liveTickets]
      .filter((t) => t.status !== 'Resolved' && t.status !== 'Closed')
      .sort((a, b) => {
        const breachDiff =
          (a.sla_state === 'Breached' ? 0 : 1) -
          (b.sla_state === 'Breached' ? 0 : 1)
        if (breachDiff !== 0) return breachDiff

        const prioDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
        if (prioDiff !== 0) return prioDiff

        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      })

    activeSorted.forEach((t) => {
      timingMap[t.ticket_code] = computeSlaTiming(t, nowMs)
    })

    return {
      priorityQueueRows: activeSorted.slice(0, 5).map(mapTicketRowToView),
      timingById: timingMap,
    }
  }, [liveTickets, tickets, nowMs])

  const openAssignModal = (ticket: DemoTicket) => {
    setAssigningTicket(ticket)
    const current = agents.find((a) => a.full_name === ticket.assignee)
    setSelectedAgentId(current?.id ?? agents[0]?.id ?? '')
  }

  const handleConfirmAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assigningTicket) return
    setAssigning(true)
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(assigningTicket.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assigned_to: selectedAgentId || null,
          }),
        },
      )
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not assign ticket.')
        return
      }
      notify(`Updated assignment for ${assigningTicket.id}.`)
      setAssigningTicket(null)
      await onTicketsUpdated?.()
      await loadReport()
    } finally {
      setAssigning(false)
    }
  }

  const navigateFiltered = (preset: TicketListFilterPreset) => {
    if (openFilteredTickets) {
      openFilteredTickets(preset)
    } else {
      goTo('All tickets')
    }
  }

  return (
    <>
      <PageHeading
        title={
          role === 'Administrator'
            ? 'System overview'
            : role === 'Customer'
              ? 'Your support desk'
              : role === 'Support head'
                ? 'Team overview'
                : 'My workspace'
        }
        description="A clear view of customer requests, workload and service levels."
        onNew={() => goTo(role === 'Customer' ? 'Submit a request' : 'All tickets')}
        newLabel={role === 'Customer' ? 'New request' : 'View tickets'}
        newIcon={role === 'Customer' ? undefined : null}
      />

      <div className="metric-grid">
        {role === 'Customer' ? (
          <>
            <MetricCard
              label="My requests"
              value={String(tickets.length)}
              note="Submitted by your account"
              icon={Ticket}
            />
            <MetricCard
              label="Awaiting reply"
              value={String(awaitingReplyCount)}
              note="Your team is responding"
              icon={Clock3}
            />
            <MetricCard
              label="Resolved"
              value={String(resolvedCount)}
              note="Completed requests"
              icon={CheckCircle2}
            />
            <MetricCard
              label="First response target"
              value="2h"
              note="Priority ticket SLA"
              icon={Timer}
            />
          </>
        ) : (
          <>
            <MetricCard
              label="Breached SLA"
              value={String(breachedCount)}
              note="Immediate escalation"
              icon={AlertTriangle}
              tone="red"
              onClick={() => navigateFiltered({ sla: 'Breached' })}
            />
            <MetricCard
              label="Unassigned"
              value={String(unassignedOpenCount)}
              note="Open without an owner"
              icon={UserX}
              tone="amber"
              onClick={() =>
                navigateFiltered({ assignee: 'Unassigned', openOnly: true })
              }
            />
            <MetricCard
              label="Open"
              value={String(openCount)}
              note="Active support queue"
              icon={Ticket}
              tone="blue"
              onClick={() => navigateFiltered({ openOnly: true })}
            />
            <MetricCard
              label="Resolved today"
              value={String(resolvedTodayCount)}
              note="Completed today"
              icon={CheckCircle2}
              tone="green"
              onClick={() => navigateFiltered({ resolvedToday: true })}
            />
          </>
        )}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">
              {role === 'Customer' ? 'Recent requests' : 'Priority queue'}
            </div>
            <div className="panel-subtitle">
              {role === 'Customer'
                ? 'Your latest support requests and current status'
                : 'Breached first, then Critical to Low, oldest first'}
            </div>
          </div>
          <button
            className="button button-secondary"
            onClick={() => goTo(role === 'Customer' ? 'My tickets' : 'All tickets')}
          >
            {role === 'Customer' ? 'My tickets' : 'All tickets'} <ArrowRight size={13} />
          </button>
        </div>
        {role === 'Customer' ? (
          <TicketTable rows={tickets.slice(0, 5)} onSelect={openTicket} />
        ) : (
          <TicketTable
            rows={priorityQueueRows}
            onSelect={openTicket}
            timingById={timingById}
            onAssign={openAssignModal}
          />
        )}
      </div>

      <div className="chart-grid">
        <ReportsCharts
          dailyVolume={report?.dailyVolume}
          priorityCounts={report?.priorityCounts}
          days={report?.days}
        />
      </div>

      {assigningTicket && (
        <div
          className="modal-backdrop"
          onClick={() => setAssigningTicket(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Assign {assigningTicket.id}</h2>
              <button
                onClick={() => setAssigningTicket(null)}
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <form
              className="modal-content flex flex-col gap-3"
              onSubmit={handleConfirmAssign}
            >
              <div className="notice">
                <strong>{assigningTicket.subject}</strong>
                <br />
                {assigningTicket.priority} · Current assignee: {assigningTicket.assignee}
              </div>
              <label className="form-field">
                <span>Support agent</span>
                <select
                  className="select"
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.full_name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setAssigningTicket(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={assigning}
                >
                  {assigning ? 'Saving…' : 'Confirm assign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

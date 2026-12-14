'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Clock3, Search, Ticket, Timer, X } from 'lucide-react'
import type { TicketView } from '@backend/types/database'
import { mapTicketRowToView } from '@/lib/ticket-mapper'
import { isPageAllowedForRole, type SaaSRole } from '@/types/saasdesk'
import { MetricCard, PageHeading, StatusPill } from '@/components/shared/ui'
import {
  DashboardPage,
  type TicketListFilterPreset,
} from '@/components/dashboard/dashboard-page'
import { TicketTable, type TicketTimingInfo } from '@/components/tickets/ticket-table'
import { TicketDetail } from '@/components/tickets/ticket-detail'
import { RequestForm } from '@/components/tickets/request-form'
import { EmailIntake } from '@/components/tickets/email-intake'
import { ReportsPage } from '@/components/reports/reports-page'
import { AgentPerformance } from '@/components/reports/agent-performance'
import { KnowledgeBase } from '@/components/kb/knowledge-base'
import { ArticleManagement } from '@/components/kb/article-management'
import { CustomersPage } from '@/components/admin/customers-page'
import { UsersPage } from '@/components/admin/users-page'
import { ConfigurationPage } from '@/components/admin/configuration-page'
import { SettingsPage } from '@/components/admin/settings-page'
import { AutomationPage } from '@/components/admin/automation-page'

const pageDescription: Record<string, string> = {
  'All tickets':
    'Search, filter and work the queue. SLA states are recalculated on every load.',
  'Email intake':
    'Turn an inbound support email into a tracked ticket with an SLA clock.',
  'SLA monitoring':
    'Open tickets ordered by urgency. Breaches are highlighted for escalation.',
  Reports:
    'Every figure is calculated from ticket records at the moment this page loads.',
  'Agent performance':
    'Workload, response times and SLA compliance for every support agent.',
  'Knowledge base':
    'Search published help articles before raising a ticket.',
  'Article management':
    'Draft, publish and retire help articles. Drafts stay hidden from customers.',
  'Users & roles':
    'Customer logins and staff accounts with database-enforced role permissions.',
  Customers:
    'The companies SaaSDesk supports. Customer logins are linked by email address.',
  Priorities:
    'Priority levels used across the desk and their response targets.',
  'SLA configuration':
    'How deadlines, warnings and compliance are calculated for every ticket.',
  'App settings':
    'Operational defaults for reporting, notifications and the SLA clock.',
  Automation:
    'Outbound events and authenticated endpoints for workflow integrations.',
  'Submit a request':
    'Tell the support team what happened and what you need help with.',
  'My tickets':
    'Requests you have raised and their current status.',
}

export function WorkspacePage({
  page,
  role,
  userName,
  userEmail,
  isAdmin,
  setPage,
  notify,
  onTicket,
}: {
  page: string
  role: SaaSRole
  userName: string
  userEmail: string
  isAdmin: boolean
  setPage: (page: string) => void
  notify: (message: string) => void
  onTicket: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [priorityFilter, setPriorityFilter] = useState('All priorities')
  const [slaFilter, setSlaFilter] = useState('All SLAs')
  const [assigneeFilter, setAssigneeFilter] = useState('All assignees')
  const [openOnly, setOpenOnly] = useState(false)
  const [resolvedToday, setResolvedToday] = useState(false)
  const [liveTickets, setLiveTickets] = useState<TicketView[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [helpOpen, setHelpOpen] = useState(false)

  const clearTicketFilters = () => {
    setQuery('')
    setStatusFilter('All statuses')
    setPriorityFilter('All priorities')
    setSlaFilter('All SLAs')
    setAssigneeFilter('All assignees')
    setOpenOnly(false)
    setResolvedToday(false)
  }

  const openFilteredTickets = (preset: TicketListFilterPreset) => {
    setQuery('')
    setStatusFilter('All statuses')
    setPriorityFilter('All priorities')
    setSlaFilter(preset.sla ?? 'All SLAs')
    setAssigneeFilter(preset.assignee ?? 'All assignees')
    setOpenOnly(Boolean(preset.openOnly))
    setResolvedToday(Boolean(preset.resolvedToday))
    setPage('All tickets')
  }

  useEffect(() => {
    if (page !== 'All tickets' && !page.startsWith('Ticket ')) {
      clearTicketFilters()
    }
  }, [page])

  const loadTickets = useCallback(async () => {
    setTicketsLoading(true)
    try {
      const res = await fetch('/api/tickets', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { tickets: TicketView[] }
        setLiveTickets(data.tickets ?? [])
      }
    } finally {
      setTicketsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadTickets()
  }, [loadTickets])

  const viewTickets = useMemo(() => {
    const mapped = liveTickets.map(mapTicketRowToView)
    if (isAdmin && role === 'Customer' && mapped.length > 0) {
      const sampleCustomer = mapped[0].customer
      return mapped.filter((t) => t.customer === sampleCustomer)
    }
    return mapped
  }, [liveTickets, isAdmin, role])

  const liveByCode = useMemo(() => {
    const map = new Map<string, TicketView>()
    liveTickets.forEach((t) => map.set(t.ticket_code, t))
    return map
  }, [liveTickets])

  const filtered = useMemo(() => {
    const today = new Date()
    const isToday = (iso: string | null | undefined) => {
      if (!iso) return false
      const d = new Date(iso)
      return (
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate()
      )
    }

    return viewTickets.filter((t) => {
      const matchesQuery = `${t.id} ${t.subject} ${t.customer} ${t.assignee}`
        .toLowerCase()
        .includes(query.toLowerCase())
      const matchesStatus =
        statusFilter === 'All statuses' || t.status === statusFilter
      const matchesPriority =
        priorityFilter === 'All priorities' || t.priority === priorityFilter
      const matchesSla = slaFilter === 'All SLAs' || t.sla === slaFilter
      const matchesAssignee =
        assigneeFilter === 'All assignees' ||
        (assigneeFilter === 'Unassigned'
          ? t.assignee === 'Unassigned'
          : t.assignee === assigneeFilter)
      const matchesOpenOnly =
        !openOnly || (t.status !== 'Resolved' && t.status !== 'Closed')
      const liveRow = liveByCode.get(t.id)
      const matchesResolvedToday =
        !resolvedToday ||
        ((t.status === 'Resolved' || t.status === 'Closed') &&
          isToday(liveRow?.resolved_at ?? liveRow?.updated_at))

      return (
        matchesQuery &&
        matchesStatus &&
        matchesPriority &&
        matchesSla &&
        matchesAssignee &&
        matchesOpenOnly &&
        matchesResolvedToday
      )
    })
  }, [
    viewTickets,
    liveByCode,
    query,
    statusFilter,
    priorityFilter,
    slaFilter,
    assigneeFilter,
    openOnly,
    resolvedToday,
  ])

  if (!isPageAllowedForRole(page, role)) {
    return (
      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Access denied</span>
        </div>
        <div className="panel-body">
          <div className="notice">
            Your role ({role}) does not have permission to view <strong>{page}</strong>.
          </div>
          <button
            className="button button-primary mt-3"
            onClick={() => setPage('Dashboard')}
          >
            Return to dashboard
          </button>
        </div>
      </div>
    )
  }

  const slaOrder: Record<string, number> = {
    Breached: 0,
    'At risk': 1,
    'On track': 2,
    Met: 3,
  }

  const rows =
    page === 'Assigned tickets'
      ? filtered.filter((t) => t.assignee !== 'Unassigned')
      : page === 'SLA monitoring'
        ? [...filtered].sort(
            (a, b) => (slaOrder[a.sla] ?? 9) - (slaOrder[b.sla] ?? 9),
          )
        : filtered

  const heading = page.startsWith('Ticket ') ? 'Ticket details' : page
  const openCount = viewTickets.filter(
    (t) => t.status !== 'Resolved' && t.status !== 'Closed',
  ).length
  const atRiskCount = viewTickets.filter((t) => t.sla === 'At risk').length
  const breachedCount = viewTickets.filter((t) => t.sla === 'Breached').length

  const timingById = useMemo(() => {
    const map: Record<string, TicketTimingInfo> = {}
    const nowMs = Date.now()
    const formatMs = (ms: number) => {
      const mins = Math.max(1, Math.round(ms / 60_000))
      if (mins < 60) return `${mins}m`
      const hrs = Math.floor(mins / 60)
      const rem = mins % 60
      return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`
    }
    liveTickets.forEach((t) => {
      const firstDueMs = new Date(t.first_response_due_at).getTime()
      const resDueMs = new Date(t.resolution_due_at).getTime()
      if (t.sla_state === 'Breached') {
        const refMs = !t.first_response_at && nowMs > firstDueMs ? firstDueMs : resDueMs
        const diff = Math.max(60_000, nowMs - refMs)
        map[t.ticket_code] = { text: `Overdue ${formatMs(diff)}`, isOverdue: true }
      } else if (t.sla_state === 'At risk') {
        const targetMs = !t.first_response_at ? firstDueMs : resDueMs
        map[t.ticket_code] = {
          text: `${formatMs(Math.max(60_000, targetMs - nowMs))} left`,
          isOverdue: false,
        }
      }
    })
    return map
  }, [liveTickets])

  return (
    <>
      {page !== 'Dashboard' && (
        <PageHeading
          title={heading}
          description={
            pageDescription[page] ||
            'SaaSDesk workspace · connected to Supabase.'
          }
          onHelp={() => setHelpOpen(true)}
          onNew={
            ['All tickets', 'My tickets', 'Assigned tickets'].includes(page)
              ? () => setPage('Submit a request')
              : undefined
          }
          newLabel="New request"
        />
      )}

      {page === 'Dashboard' && (
        <DashboardPage
          role={role}
          tickets={viewTickets}
          liveTickets={liveTickets}
          goTo={setPage}
          openFilteredTickets={openFilteredTickets}
          notify={notify}
          openTicket={onTicket}
          onTicketsUpdated={loadTickets}
        />
      )}

      {(page === 'All tickets' ||
        page === 'Assigned tickets' ||
        page === 'My tickets' ||
        page === 'SLA monitoring') && (
        <>
          <div className="metric-grid">
            <MetricCard
              label="Matching"
              value={String(rows.length)}
              note="Tickets in view"
              icon={Ticket}
              tone="indigo"
            />
            <MetricCard
              label="Open"
              value={String(openCount)}
              note="Across all queues"
              icon={Clock3}
              tone="blue"
            />
            <MetricCard
              label="At risk"
              value={String(atRiskCount)}
              note="Near response target"
              icon={Timer}
              tone="amber"
            />
            <MetricCard
              label="Breached"
              value={String(breachedCount)}
              note="Escalation required"
              icon={ArrowUpRight}
              tone="red"
            />
          </div>
          <div className="panel overflow-hidden">
            <div className="toolbar">
              <label className="search-wrap">
                <Search size={14} />
                <input
                  className="input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search ticket ID, subject or customer…"
                  aria-label="Search tickets"
                />
              </label>
              <select
                className="select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
              >
                <option>All statuses</option>
                {[
                  'New',
                  'Open',
                  'Assigned',
                  'In Progress',
                  'Pending customer',
                  'Resolved',
                  'Closed',
                  'Reopened',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className="select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
              >
                <option>All priorities</option>
                {['Critical', 'High', 'Medium', 'Low'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className="select"
                value={slaFilter}
                onChange={(e) => setSlaFilter(e.target.value)}
                aria-label="Filter by SLA"
              >
                <option>All SLAs</option>
                {['Breached', 'At risk', 'On track', 'Met'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className="select"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                aria-label="Filter by assignee"
              >
                <option>All assignees</option>
                <option>Unassigned</option>
              </select>
              {(openOnly ||
                resolvedToday ||
                slaFilter !== 'All SLAs' ||
                assigneeFilter !== 'All assignees' ||
                statusFilter !== 'All statuses' ||
                priorityFilter !== 'All priorities' ||
                query) && (
                <button
                  type="button"
                  className="button button-secondary min-h-8 px-2.5 text-xs"
                  onClick={clearTicketFilters}
                >
                  {resolvedToday
                    ? 'Resolved today ×'
                    : openOnly
                      ? 'Open only ×'
                      : 'Clear filters'}
                </button>
              )}
            </div>
            {ticketsLoading ? (
              <div className="empty-state">Loading tickets…</div>
            ) : page === 'SLA monitoring' ? (
              <div className="flex flex-col divide-y divide-[var(--border)]">
                {[
                  {
                    key: 'Breached',
                    title: 'Breached',
                    note: 'Exceeded response or resolution target',
                    groupRows: rows.filter((t) => t.sla === 'Breached'),
                  },
                  {
                    key: 'At risk',
                    title: 'At risk',
                    note: 'Within 25% of SLA deadline',
                    groupRows: rows.filter((t) => t.sla === 'At risk'),
                  },
                  {
                    key: 'On track',
                    title: 'On track',
                    note: 'Within target window',
                    groupRows: rows.filter((t) => t.sla === 'On track'),
                  },
                  ...(rows.some((t) => t.sla === 'Met')
                    ? [
                        {
                          key: 'Met',
                          title: 'Met',
                          note: 'Completed within service level',
                          groupRows: rows.filter((t) => t.sla === 'Met'),
                        },
                      ]
                    : []),
                ].map((group) => (
                  <section key={group.key}>
                    <div className="flex items-center justify-between bg-[var(--page-bg)] px-4 py-2.5 border-b border-[var(--border)]">
                      <div className="flex items-center gap-2.5">
                        <StatusPill>{group.title}</StatusPill>
                        <span className="text-xs text-slate-600">{group.note}</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-600">
                        {group.groupRows.length}{' '}
                        {group.groupRows.length === 1 ? 'ticket' : 'tickets'}
                      </span>
                    </div>
                    <TicketTable
                      rows={group.groupRows}
                      onSelect={onTicket}
                      timingById={timingById}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <TicketTable
                rows={rows}
                onSelect={onTicket}
                timingById={timingById}
              />
            )}
          </div>
        </>
      )}

      {page.startsWith('Ticket ') && viewTickets.length > 0 && (
        <TicketDetail
          ticket={
            viewTickets.find((t) => t.id === page.slice(7)) || viewTickets[0]
          }
          canEdit={role !== 'Customer'}
          notify={notify}
          onUpdated={loadTickets}
        />
      )}

      {page === 'Submit a request' && (
        <RequestForm
          notify={notify}
          defaultName={userName}
          defaultEmail={userEmail}
          onCreated={async (ticketCode) => {
            await loadTickets()
            onTicket(ticketCode)
          }}
        />
      )}
      {page === 'Email intake' && (
        <EmailIntake
          notify={notify}
          onCreated={async (ticketCode) => {
            await loadTickets()
            onTicket(ticketCode)
          }}
        />
      )}
      {page === 'Reports' && <ReportsPage />}
      {page === 'Agent performance' && <AgentPerformance />}
      {page === 'Knowledge base' && (
        <KnowledgeBase query={query} setQuery={setQuery} />
      )}
      {page === 'Article management' && <ArticleManagement notify={notify} />}
      {page === 'Customers' && (
        <CustomersPage notify={notify} isAdmin={isAdmin} />
      )}
      {page === 'Users & roles' && <UsersPage notify={notify} />}
      {page === 'Priorities' && (
        <ConfigurationPage
          title="Priority configuration"
          description="Four priority levels are used across the desk. Each carries its own first-response target."
          rows={['Critical', 'High', 'Medium', 'Low']}
          notify={notify}
        />
      )}
      {page === 'SLA configuration' && (
        <ConfigurationPage
          title="SLA configuration"
          description="First-response and resolution targets, with at-risk warning thresholds."
          rows={['Critical', 'High', 'Medium', 'Low']}
          notify={notify}
        />
      )}
      {page === 'App settings' && <SettingsPage notify={notify} />}
      {page === 'Automation' && <AutomationPage notify={notify} />}

      {helpOpen && (
        <div className="modal-backdrop" onClick={() => setHelpOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>SaaSDesk Quick Guide</h2>
              <button onClick={() => setHelpOpen(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div className="modal-content flex flex-col gap-3 text-sm text-slate-600">
              <div className="notice">
                <strong>Service Level Targets</strong>
                <br />
                Critical &amp; High priority tickets have a 2-hour (120 min) first-response
                target; overall desk goal is ≥ 90% resolved within service levels.
              </div>
              <div className="notice">
                <strong>Ticket Lifecycle</strong>
                <br />
                New → Open → Assigned → In Progress → Pending customer → Resolved → Closed
                (or Reopened if the issue persists).
              </div>
              <div className="modal-actions">
                <button
                  className="button button-primary"
                  onClick={() => setHelpOpen(false)}
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

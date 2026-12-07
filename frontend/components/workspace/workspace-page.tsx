'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Clock3, Search, Ticket, Timer } from 'lucide-react'
import type { TicketView } from '@backend/types/database'
import { mapTicketRowToView } from '@/lib/ticket-mapper'
import { isPageAllowedForRole, type SaaSRole } from '@/types/saasdesk'
import { MetricCard, PageHeading } from '@/components/shared/ui'
import { DashboardPage } from '@/components/dashboard/dashboard-page'
import { TicketTable } from '@/components/tickets/ticket-table'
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
  const [liveTickets, setLiveTickets] = useState<TicketView[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(true)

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

  const viewTickets = useMemo(
    () => liveTickets.map(mapTicketRowToView),
    [liveTickets],
  )

  const filtered = useMemo(
    () =>
      viewTickets.filter(
        (t) =>
          `${t.id} ${t.subject} ${t.customer} ${t.assignee}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (statusFilter === 'All statuses' || t.status === statusFilter) &&
          (priorityFilter === 'All priorities' || t.priority === priorityFilter),
      ),
    [viewTickets, query, statusFilter, priorityFilter],
  )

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
  const openCount = viewTickets.filter((t) => t.status !== 'Resolved').length
  const atRiskCount = viewTickets.filter((t) => t.sla === 'At risk').length
  const breachedCount = viewTickets.filter((t) => t.sla === 'Breached').length

  return (
    <>
      {page !== 'Dashboard' && (
        <PageHeading
          title={heading}
          description={
            pageDescription[page] ||
            'SaaSDesk workspace · connected to Supabase.'
          }
          onNew={
            ['All tickets', 'My tickets', 'Assigned tickets'].includes(page)
              ? () => setPage('Submit a request')
              : ['Article management'].includes(page)
                ? () => notify('New article draft created in this sample interface.')
                : ['Users & roles'].includes(page)
                  ? () => notify('Use the form to add a sample record.')
                  : undefined
          }
          newLabel={
            page === 'Article management'
              ? 'New article'
              : page === 'Users & roles'
                ? 'Create staff account'
                : 'New request'
          }
        />
      )}

      {page === 'Dashboard' && (
        <DashboardPage
          role={role}
          tickets={viewTickets}
          goTo={setPage}
          notify={notify}
          openTicket={onTicket}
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
            />
            <MetricCard
              label="Open"
              value={String(openCount)}
              note="Across all queues"
              icon={Clock3}
            />
            <MetricCard
              label="At risk"
              value={String(atRiskCount)}
              note="Near response target"
              icon={Timer}
            />
            <MetricCard
              label="Breached"
              value={String(breachedCount)}
              note="Escalation required"
              icon={ArrowUpRight}
            />
          </div>
          <div className="panel">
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
                  'Open',
                  'Assigned',
                  'In progress',
                  'Pending customer',
                  'Resolved',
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
            </div>
            {ticketsLoading ? (
              <div className="empty-state">Loading tickets…</div>
            ) : (
              <TicketTable rows={rows} onSelect={onTicket} />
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
    </>
  )
}

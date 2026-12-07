'use client'

import { useMemo, useState } from 'react'
import { ArrowUpRight, Clock3, Search, Ticket, Timer } from 'lucide-react'
import { isPageAllowedForRole, type SaaSRole } from '@/types/saasdesk'
import { tickets } from '@/lib/saasdesk-data'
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
    'Every figure is calculated from sample ticket records at the moment this page loads.',
  'Agent performance':
    'Workload, response times and SLA compliance for every support agent.',
  'Knowledge base':
    'Search published help articles before raising a ticket.',
  'Article management':
    'Draft, publish and retire help articles. Drafts stay hidden from customers.',
  'Users & roles':
    'Customer logins and staff accounts. Role permissions are presented for the prototype.',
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
  setPage,
  notify,
  onTicket,
}: {
  page: string
  role: SaaSRole
  setPage: (page: string) => void
  notify: (message: string) => void
  onTicket: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')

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

  const roleTickets =
    role === 'Customer'
      ? tickets.filter((ticket) => ticket.customer === 'Nadia Fischer')
      : role === 'Support agent'
        ? tickets.filter((ticket) => ticket.assignee === 'Priya Raman')
        : tickets

  const filtered = useMemo(
    () =>
      roleTickets.filter(
        (t) =>
          `${t.id} ${t.subject} ${t.customer} ${t.assignee}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (statusFilter === 'All statuses' || t.status === statusFilter),
      ),
    [roleTickets, query, statusFilter],
  )

  const rows =
    page === 'Assigned tickets'
      ? roleTickets.filter((t) => t.assignee !== 'Unassigned')
      : page === 'My tickets'
        ? roleTickets
        : filtered

  const heading = page.startsWith('Ticket ') ? 'Ticket details' : page

  return (
    <>
      {page !== 'Dashboard' && (
        <PageHeading
          title={heading}
          description={
            pageDescription[page] ||
            'SaaSDesk sample workspace · all records shown are demonstration data.'
          }
          onNew={
            ['All tickets', 'My tickets', 'Assigned tickets'].includes(page)
              ? () => setPage('Submit a request')
              : ['Article management'].includes(page)
                ? () => notify('New article draft created in this sample interface.')
                : ['Customers', 'Users & roles'].includes(page)
                  ? () => notify('Use the form to add a sample record.')
                  : undefined
          }
          newLabel={
            page === 'Article management'
              ? 'New article'
              : page === 'Users & roles'
                ? 'Create staff account'
                : page === 'Customers'
                  ? 'Add customer'
                  : 'New request'
          }
        />
      )}

      {page === 'Dashboard' && (
        <DashboardPage
          role={role}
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
              value="16"
              note="Across all queues"
              icon={Clock3}
            />
            <MetricCard
              label="At risk"
              value="2"
              note="Near response target"
              icon={Timer}
            />
            <MetricCard
              label="Breached"
              value="4"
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
              <select className="select" aria-label="Filter by priority">
                <option>All priorities</option>
                {['Critical', 'High', 'Medium', 'Low'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <TicketTable rows={rows} onSelect={onTicket} />
          </div>
        </>
      )}

      {page.startsWith('Ticket ') && (
        <TicketDetail
          ticket={tickets.find((t) => t.id === page.slice(7)) || tickets[0]}
          notify={notify}
        />
      )}

      {page === 'Submit a request' && <RequestForm notify={notify} />}
      {page === 'Email intake' && <EmailIntake notify={notify} />}
      {page === 'Reports' && <ReportsPage />}
      {page === 'Agent performance' && <AgentPerformance />}
      {page === 'Knowledge base' && (
        <KnowledgeBase
          query={query}
          setQuery={setQuery}
          onArticle={() => notify('Article opened in this interactive prototype.')}
        />
      )}
      {page === 'Article management' && <ArticleManagement notify={notify} />}
      {page === 'Customers' && <CustomersPage />}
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

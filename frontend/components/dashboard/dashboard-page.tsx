import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  Send,
  ShieldCheck,
  Ticket,
  Timer,
  UsersRound,
} from 'lucide-react'
import { tickets } from '@/lib/saasdesk-data'
import { MetricCard, PageHeading } from '@/components/shared/ui'
import { TicketTable } from '@/components/tickets/ticket-table'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

export function DashboardPage({
  role,
  goTo,
  notify,
  openTicket,
}: {
  role: string
  goTo: (page: string) => void
  notify: (message: string) => void
  openTicket: (id: string) => void
}) {
  const scopedTickets =
    role === 'Customer'
      ? tickets.filter((ticket) => ticket.customer === 'Nadia Fischer')
      : role === 'Support agent'
        ? tickets.filter((ticket) => ticket.assignee === 'Priya Raman')
        : tickets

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
      />

      <div className="metric-grid">
        {role === 'Customer' ? (
          <>
            <MetricCard
              label="My requests"
              value={String(scopedTickets.length)}
              note="Submitted by your account"
              icon={Ticket}
            />
            <MetricCard
              label="Awaiting reply"
              value="1"
              note="Your team is responding"
              icon={Clock3}
            />
            <MetricCard
              label="Resolved"
              value="0"
              note="No recently closed requests"
              icon={CheckCircle2}
            />
            <MetricCard
              label="First response target"
              value="2h"
              note="Based on sample SLA settings"
              icon={Timer}
            />
          </>
        ) : (
          <>
            <MetricCard
              label="Accounts"
              value="16"
              note="0 customer logins"
              icon={UsersRound}
            />
            <MetricCard
              label="Customers"
              value="11"
              note="Company records"
              icon={Building2}
            />
            <MetricCard
              label="Support agents"
              value="14"
              note="1 support head · 1 admin"
              icon={ShieldCheck}
            />
            <MetricCard
              label="Tickets"
              value="25"
              note="16 open · 4 breached"
              icon={Ticket}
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
              Tickets ordered by urgency and latest activity
            </div>
          </div>
          <button
            className="button button-secondary"
            onClick={() => goTo(role === 'Customer' ? 'My tickets' : 'All tickets')}
          >
            {role === 'Customer' ? 'My tickets' : 'All tickets'} <ArrowRight size={13} />
          </button>
        </div>
        <TicketTable rows={scopedTickets.slice(0, 5)} onSelect={openTicket} />
      </div>

      <div className="chart-grid">
        <ReportsCharts />
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title">Automation integration</div>
            <button
              className="button button-secondary"
              onClick={() => goTo('Automation')}
            >
              Open automation
            </button>
          </div>
          <div className="panel-body">
            <p className="panel-subtitle mb-3">
              Outbound ticket events and authenticated endpoints for n8n workflows.
            </p>
            <div className="notice">
              <strong>Outbound webhook URL</strong>
              <br />
              Configured · delivery events are recorded in the demonstration log.
            </div>
            <div className="notice mt-2">
              <strong>Inbound API key</strong>
              <br />
              Not configured — inbound endpoints return 503 until provided.
            </div>
            <button
              className="button button-primary mt-3"
              onClick={() =>
                notify('This demonstration page does not make live API calls.')
              }
            >
              Send test event <Send size={13} />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

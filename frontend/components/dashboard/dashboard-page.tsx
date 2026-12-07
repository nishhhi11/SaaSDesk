'use client'

import { useEffect, useState } from 'react'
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
import type { SupportReport } from '@backend/services/reports'
import type { DemoTicket } from '@/lib/saasdesk-data'
import { MetricCard, PageHeading } from '@/components/shared/ui'
import { TicketTable } from '@/components/tickets/ticket-table'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

export function DashboardPage({
  role,
  tickets,
  goTo,
  notify,
  openTicket,
}: {
  role: string
  tickets: DemoTicket[]
  goTo: (page: string) => void
  notify: (message: string) => void
  openTicket: (id: string) => void
}) {
  const [report, setReport] = useState<SupportReport | null>(null)

  useEffect(() => {
    if (role === 'Customer') return
    void (async () => {
      const res = await fetch('/api/reports', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { report: SupportReport }
        setReport(data.report)
      }
    })()
  }, [role])

  const awaitingReplyCount = tickets.filter(
    (t) => t.status !== 'Resolved',
  ).length
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved').length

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
              label="Accounts"
              value={String(report?.summary.accountsCount ?? 0)}
              note="Registered profiles"
              icon={UsersRound}
            />
            <MetricCard
              label="Customers"
              value={String(report?.summary.customersCount ?? 0)}
              note="Company records"
              icon={Building2}
            />
            <MetricCard
              label="Support agents"
              value={String(report?.summary.agentsCount ?? 0)}
              note={`${report?.summary.supportHeadCount ?? 0} support head · ${report?.summary.adminCount ?? 0} admin`}
              icon={ShieldCheck}
            />
            <MetricCard
              label="Tickets"
              value={String(report?.summary.totalTickets ?? tickets.length)}
              note={`${report?.summary.openTickets ?? awaitingReplyCount} open · ${report?.summary.breached ?? 0} breached`}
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
        <TicketTable rows={tickets.slice(0, 5)} onSelect={openTicket} />
      </div>

      <div className="chart-grid">
        <ReportsCharts
          dailyVolume={report?.dailyVolume}
          priorityCounts={report?.priorityCounts}
        />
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
              Configured via <code>N8N_WEBHOOK_URL</code> · events logged in Supabase.
            </div>
            <div className="notice mt-2">
              <strong>Inbound API key</strong>
              <br />
              Secured via <code>N8N_INBOUND_SECRET</code> (503 until set).
            </div>
            <button
              className="button button-primary mt-3"
              onClick={() => goTo('Automation')}
            >
              Manage automation <Send size={13} />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

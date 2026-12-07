import { Clock3, Send, ShieldCheck, Workflow } from 'lucide-react'
import { tickets } from '@/lib/saasdesk-data'
import { ActionButton, MetricCard, StatusPill } from '@/components/shared/ui'

export function AutomationPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  return (
    <>
      <div className="notice mb-4">
        Outbound configured — inbound key missing. Ticket events are delivered to the
        webhook. Add an inbound key before a workflow can assign agents or request the
        daily report.
      </div>
      <div className="metric-grid">
        <MetricCard
          label="Outbound webhook"
          value="Configured"
          note="Delivery URL saved"
          icon={Workflow}
        />
        <MetricCard
          label="Inbound API key"
          value="Not set"
          note="N8N_INBOUND_SECRET not set"
          icon={ShieldCheck}
        />
        <MetricCard
          label="Events delivered"
          value="0 sent"
          note="11 skipped · 0 failed"
          icon={Send}
        />
        <MetricCard
          label="Last event"
          value="Today"
          note="Event log available below"
          icon={Clock3}
        />
      </div>
      <div className="panel mb-4">
        <div className="panel-head">
          <span className="panel-title">Inbound endpoints for n8n</span>
          <ActionButton
            onClick={() =>
              notify('Inbound secret is not configured. No live event was sent.')
            }
          >
            Send test event <Send size={13} />
          </ActionButton>
        </div>
        <div className="panel-body flex flex-col gap-2">
          {[
            ['POST', '/api/n8n/assign', 'Assign or reassign a ticket to an eligible agent.'],
            [
              'POST',
              '/api/n8n/sla-scan',
              'Scan open tickets, flag at-risk and breached tickets, escalate.',
            ],
            [
              'POST',
              '/api/n8n/daily-report',
              'Return the daily support summary for a notification workflow.',
            ],
          ].map(([m, path, d]) => (
            <div className="event-line flex items-center gap-3" key={path}>
              <span className="pill">{m}</span>
              <code>{path}</code>
              <span className="font-sans text-slate-500">{d}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">Event log</span>
          <span className="panel-subtitle">0 sent · 11 skipped · 0 failed</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Ticket</th>
                <th>Status</th>
                <th>Recorded</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {tickets.slice(0, 4).map((t, i) => (
                <tr key={t.id}>
                  <td className="font-mono">
                    {i === 0 ? 'ticket.created' : 'ticket.agent_replied'}
                  </td>
                  <td>{t.id}</td>
                  <td>
                    <StatusPill>Skipped</StatusPill>
                  </td>
                  <td>07 Dec 2026, 11:{17 - i * 7}</td>
                  <td>
                    N8N_WEBHOOK_URL is not configured — event recorded but not
                    delivered.
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

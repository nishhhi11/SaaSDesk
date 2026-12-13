'use client'

import { useCallback, useEffect, useState } from 'react'
import { Clock3, Send, ShieldCheck, Workflow } from 'lucide-react'
import type { AutomationEventRow } from '@backend/types/database'
import { ActionButton, MetricCard, StatusPill } from '@/components/shared/ui'

interface AutomationStatusResponse {
  webhookConfigured: boolean
  inboundSecretConfigured: boolean
  counts: {
    sent: number
    skipped: number
    failed: number
  }
  events: AutomationEventRow[]
}

export function AutomationPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [data, setData] = useState<AutomationStatusResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  const loadAutomation = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/automation', { cache: 'no-store' })
      if (res.ok) {
        setData((await res.json()) as AutomationStatusResponse)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAutomation()
  }, [loadAutomation])

  const sendTestEvent = async () => {
    setSending(true)
    try {
      const res = await fetch('/api/admin/automation/test', { method: 'POST' })
      const json = (await res.json()) as {
        result?: { detail: string; deliveryStatus: string }
        error?: string
      }
      if (!res.ok) {
        notify(json.error || 'Failed to send test event.')
        return
      }
      notify(json.result?.detail || 'Test event recorded.')
      await loadAutomation()
    } finally {
      setSending(false)
    }
  }

  const events = data?.events ?? []
  const counts = data?.counts ?? { sent: 0, skipped: 0, failed: 0 }

  return (
    <>
      <div className="notice mb-4">
        {data?.webhookConfigured && data?.inboundSecretConfigured
          ? 'Outbound webhook and inbound n8n secret are both configured.'
          : 'Configure N8N_WEBHOOK_URL and N8N_INBOUND_SECRET in your environment to enable live n8n Cloud delivery and callbacks.'}
      </div>

      <div className="metric-grid">
        <MetricCard
          label="Outbound webhook"
          value={data?.webhookConfigured ? 'Configured' : 'Not set'}
          note="N8N_WEBHOOK_URL"
          icon={Workflow}
        />
        <MetricCard
          label="Inbound API key"
          value={data?.inboundSecretConfigured ? 'Configured' : 'Not set'}
          note="N8N_INBOUND_SECRET"
          icon={ShieldCheck}
        />
        <MetricCard
          label="Events delivered"
          value={`${counts.sent} sent`}
          note={`${counts.skipped} skipped · ${counts.failed} failed`}
          icon={Send}
        />
        <MetricCard
          label="Last event"
          value={
            events[0]?.created_at
              ? new Date(events[0].created_at).toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'None'
          }
          note="Live from automation_events"
          icon={Clock3}
        />
      </div>

      <div className="panel mb-4">
        <div className="panel-head">
          <div>
            <div className="panel-title">Automation integration</div>
            <div className="panel-subtitle">
              Outbound ticket events and authenticated endpoints for n8n workflows.
            </div>
          </div>
          <ActionButton onClick={sendTestEvent}>
            {sending ? 'Sending…' : 'Send test event'} <Send size={13} />
          </ActionButton>
        </div>
        <div className="panel-body grid gap-3 sm:grid-cols-2">
          <div className="notice">
            <strong>Outbound webhook URL</strong>
            <br />
            Configured via <code>N8N_WEBHOOK_URL</code> ·{' '}
            {data?.webhookConfigured ? 'active' : 'not configured'} · events logged in Supabase.
          </div>
          <div className="notice">
            <strong>Inbound API key</strong>
            <br />
            Secured via <code>N8N_INBOUND_SECRET</code> ·{' '}
            {data?.inboundSecretConfigured ? 'active' : '503 until set'}.
          </div>
        </div>
      </div>

      <div className="panel mb-4">
        <div className="panel-head">
          <span className="panel-title">Inbound endpoints for n8n</span>
        </div>
        <div className="panel-body flex flex-col gap-2">
          {[
            [
              'POST',
              '/api/n8n/email-intake',
              'Convert an inbound support email into a tracked ticket with duplicate protection.',
            ],
            [
              'POST',
              '/api/n8n/assignment-candidates',
              'List active support_agent profiles with current open-ticket workload.',
            ],
            [
              'POST',
              '/api/n8n/assign',
              'Atomically assign an unassigned ticket to the least-loaded active agent.',
            ],
            [
              'POST',
              '/api/n8n/sla-scan',
              'Scan open tickets, flag at-risk and breached tickets, emit deduplicated alerts.',
            ],
            [
              'POST',
              '/api/n8n/daily-report',
              'Return the daily support summary for a notification workflow.',
            ],
            [
              'POST',
              '/api/n8n/events',
              'Log workflow execution events with idempotency_key deduplication.',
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
          <span className="panel-subtitle">
            {counts.sent} sent · {counts.skipped} skipped · {counts.failed} failed
          </span>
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
              {events.map((ev) => {
                const payload = ev.payload ?? {}
                const ticketCode =
                  typeof payload.ticket_code === 'string'
                    ? payload.ticket_code
                    : ev.reference_id?.slice(0, 8) || '—'
                const detail =
                  typeof payload.detail === 'string' ? payload.detail : '—'

                return (
                  <tr key={ev.id}>
                    <td className="font-mono">{ev.event_type}</td>
                    <td>{ticketCode}</td>
                    <td>
                      <StatusPill>{ev.status || 'Skipped'}</StatusPill>
                    </td>
                    <td>
                      {ev.created_at
                        ? new Date(ev.created_at).toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </td>
                    <td>{detail}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading event log…</div>}
          {!loading && events.length === 0 && (
            <div className="empty-state">No automation events recorded yet.</div>
          )}
        </div>
      </div>
    </>
  )
}

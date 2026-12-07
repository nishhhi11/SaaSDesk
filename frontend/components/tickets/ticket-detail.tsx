'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Send } from 'lucide-react'
import type {
  ProfileRow,
  TicketMessageView,
  TicketView,
} from '@backend/types/database'
import type { DemoTicket } from '@/lib/saasdesk-data'
import { ActionButton, StatusPill } from '@/components/shared/ui'

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDueText(dueIso: string, respondedAt: string | null): string {
  if (respondedAt) {
    return 'First response recorded'
  }
  const diffMin = Math.round((new Date(dueIso).getTime() - Date.now()) / 60_000)
  if (diffMin < 0) {
    return `Overdue by ${Math.abs(diffMin)} minutes`
  }
  if (diffMin < 60) {
    return `First response due in ${diffMin} minutes`
  }
  const hrs = Math.floor(diffMin / 60)
  const mins = diffMin % 60
  return `First response due in ${hrs}h ${mins}m`
}

export function TicketDetail({
  ticket,
  canEdit = true,
  notify,
  onUpdated,
}: {
  ticket: DemoTicket
  canEdit?: boolean
  notify: (message: string) => void
  onUpdated?: () => Promise<void> | void
}) {
  const [liveTicket, setLiveTicket] = useState<TicketView | null>(null)
  const [messages, setMessages] = useState<TicketMessageView[]>([])
  const [agents, setAgents] = useState<ProfileRow[]>([])
  const [loading, setLoading] = useState(true)

  const [replyBody, setReplyBody] = useState('')
  const [sending, setSending] = useState(false)
  const [saving, setSaving] = useState(false)

  const [priority, setPriority] = useState<string>(ticket.priority)
  const [status, setStatus] = useState<string>(ticket.status)
  const [slaState, setSlaState] = useState<string>(ticket.sla)
  const [assignee, setAssignee] = useState<string>(ticket.assignee)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.id)}`,
        { cache: 'no-store' },
      )
      if (res.ok) {
        const data = (await res.json()) as {
          ticket: TicketView
          messages: TicketMessageView[]
        }
        setLiveTicket(data.ticket)
        setMessages(data.messages ?? [])
        setPriority(data.ticket.priority)
        setStatus(data.ticket.status)
        setSlaState(data.ticket.sla_state)
        setAssignee(data.ticket.assignee_name || 'Unassigned')
      }
    } finally {
      setLoading(false)
    }
  }, [ticket.id])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (!canEdit) return
    void (async () => {
      const res = await fetch('/api/users', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { users: ProfileRow[] }
        setAgents((data.users ?? []).filter((u) => u.role !== 'customer'))
      }
    })()
  }, [canEdit])

  const handleSendReply = async () => {
    if (!replyBody.trim()) return
    setSending(true)
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.id)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: replyBody }),
        },
      )
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not send reply.')
        return
      }
      setReplyBody('')
      notify('Reply sent.')
      await loadDetail()
      await onUpdated?.()
    } finally {
      setSending(false)
    }
  }

  const handleSaveProperties = async () => {
    setSaving(true)
    try {
      const matchedAgent = agents.find((a) => a.full_name === assignee)
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            priority,
            status,
            assigned_to: matchedAgent?.id ?? null,
          }),
        },
      )
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not update ticket.')
        return
      }
      notify('Ticket properties updated.')
      await loadDetail()
      await onUpdated?.()
    } finally {
      setSaving(false)
    }
  }

  const assigneeOptions = [
    'Unassigned',
    ...agents.map((a) => a.full_name),
    assignee,
  ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i)

  return (
    <div className="ticket-layout">
      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">
              {liveTicket?.subject ?? ticket.subject}
            </div>
            <div className="panel-subtitle">
              {liveTicket?.ticket_code ?? ticket.id} · opened by{' '}
              {liveTicket?.customer_name ?? ticket.customer}
              {liveTicket?.company || ticket.company
                ? ` · ${liveTicket?.company ?? ticket.company}`
                : ''}
            </div>
          </div>
          <StatusPill>{liveTicket?.status ?? ticket.status}</StatusPill>
        </div>

        <div className="panel-body">
          {loading ? (
            <div className="empty-state">Loading conversation…</div>
          ) : messages.length === 0 ? (
            <div className="notice mb-4">
              {liveTicket?.description || 'No messages yet on this ticket.'}
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`ticket-message ${
                  m.sender_role !== 'customer' ? 'mine' : ''
                }`}
              >
                <div className="message-meta">
                  <span>{m.sender_name}</span>
                  <span>{formatMessageTime(m.created_at)}</span>
                </div>
                {m.message}
              </div>
            ))
          )}

          <label className="form-field mt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Reply
            </span>
            <textarea
              className="textarea"
              placeholder="Write a reply…"
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
            />
          </label>
          <div className="mt-3 flex justify-end">
            <ActionButton onClick={handleSendReply}>
              {sending ? 'Sending…' : 'Send reply'} <Send size={13} />
            </ActionButton>
          </div>
        </div>
      </div>

      <aside className="panel">
        <div className="panel-head">
          <span className="panel-title">Ticket properties</span>
        </div>
        <div className="panel-body flex flex-col gap-4">
          <label className="form-field">
            <span>Priority</span>
            <select
              className="select"
              value={priority}
              disabled={!canEdit}
              onChange={(e) => setPriority(e.target.value)}
            >
              {['Critical', 'High', 'Medium', 'Low'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Status</span>
            <select
              className="select"
              value={status}
              disabled={!canEdit}
              onChange={(e) => setStatus(e.target.value)}
            >
              {[
                'New',
                'Open',
                'Assigned',
                'In Progress',
                'Pending customer',
                'Resolved',
                'Closed',
                'Reopened',
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>SLA state</span>
            <select className="select" value={slaState} disabled>
              {['On track', 'At risk', 'Breached', 'Met'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Assignee</span>
            <select
              className="select"
              value={assignee}
              disabled={!canEdit}
              onChange={(e) => setAssignee(e.target.value)}
            >
              {assigneeOptions.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>

          <div className="notice">
            <strong>
              {liveTicket
                ? formatDueText(
                    liveTicket.first_response_due_at,
                    liveTicket.first_response_at,
                  )
                : 'First response target: 120 minutes'}
            </strong>
            <br />
            {liveTicket
              ? `Resolution due: ${formatMessageTime(liveTicket.resolution_due_at)}`
              : 'Resolution target: 8 hours'}
          </div>

          {canEdit && (
            <button
              className="button button-primary w-full"
              disabled={saving}
              onClick={handleSaveProperties}
            >
              {saving ? 'Saving…' : 'Save changes'} <Check size={13} />
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}

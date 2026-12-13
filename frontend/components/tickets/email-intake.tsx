'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, Code2, Mail } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function EmailIntake({
  notify,
  onCreated,
}: {
  notify: (message: string) => void
  onCreated?: (ticketCode: string) => void
}) {
  const [fromEmail, setFromEmail] = useState('')
  const [priority, setPriority] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [externalMessageId, setExternalMessageId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [devToolsOpen, setDevToolsOpen] = useState(false)

  const applyPreset = (preset: {
    fromEmail: string
    priority: string
    subject: string
    body: string
    externalMessageId: string
  }) => {
    setErrorMessage('')
    setFromEmail(preset.fromEmail)
    setPriority(preset.priority)
    setSubject(preset.subject)
    setBody(preset.body)
    setExternalMessageId(preset.externalMessageId)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/tickets/email-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromEmail,
          priority: priority || undefined,
          subject,
          body,
          externalMessageId: externalMessageId || undefined,
        }),
      })

      const data = (await res.json()) as {
        ticket?: { ticket_code: string }
        error?: string
      }

      if (!res.ok || !data.ticket) {
        setErrorMessage(data.error || 'Failed to convert email into ticket.')
        return
      }

      setFromEmail('')
      setPriority('')
      setSubject('')
      setBody('')
      setExternalMessageId('')
      notify(`Email converted to ticket ${data.ticket.ticket_code}.`)
      onCreated?.(data.ticket.ticket_code)
    } catch {
      setErrorMessage('Network error during email intake.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-[800px]">
      <div className="panel overflow-hidden">
        <div className="bg-[var(--primary)] px-5 py-4 text-white">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Mail size={16} />
            <span>Convert an inbound email</span>
          </div>
          <p className="mt-1 text-xs text-white/85">
            The sender is matched to a customer record, a ticket ID is issued, and the
            SLA clock starts. Leave priority on default to apply App Settings.
          </p>
        </div>

        <form className="panel-body flex flex-col gap-4" onSubmit={handleSubmit}>
          {errorMessage && (
            <div className="notice border-red-200 bg-red-50 text-red-800">
              {errorMessage}
            </div>
          )}
          <div className="form-grid">
            <label className="form-field">
              <span>From</span>
              <input
                className="input"
                type="email"
                required
                placeholder="customer@company.com"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Priority</span>
              <select
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="">Use App Settings default</option>
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </label>
          </div>
          <label className="form-field">
            <span>Subject</span>
            <input
              className="input"
              required
              placeholder="Cannot export reports since this morning"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Email body</span>
            <textarea
              className="textarea"
              required
              placeholder="Paste the customer’s message here…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Event identifier (optional)</span>
            <input
              className="input"
              placeholder="Provider message ID — used to prove duplicate protection"
              value={externalMessageId}
              onChange={(e) => setExternalMessageId(e.target.value)}
            />
          </label>
          <div className="flex justify-end">
            <ActionButton>
              {submitting ? 'Converting…' : 'Convert to ticket'} <Mail size={13} />
            </ActionButton>
          </div>
        </form>

        <div className="border-t border-[var(--border)] bg-[var(--card)]">
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--page-bg)]"
            aria-expanded={devToolsOpen}
            onClick={() => setDevToolsOpen((prev) => !prev)}
          >
            <span className="flex items-center gap-2">
              <Code2 size={14} className="text-[var(--primary)]" />
              Developer tools
            </span>
            {devToolsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {devToolsOpen && (
            <div className="flex flex-col gap-3 border-t border-[var(--border)] px-4 py-3.5">
              <div className="notice">
                Simulate an inbound support email or trigger{' '}
                <code>POST /api/n8n/email-intake</code> from n8n to create a tracked
                ticket with duplicate message-ID protection and failure logging.
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="pill pill-indigo"
                  onClick={() =>
                    applyPreset({
                      fromEmail: 'nadia.fischer@example.com',
                      priority: 'Critical',
                      subject: 'Production workspace returning 502 error',
                      body: 'All users in our workspace are blocked from signing in since 09:15.',
                      externalMessageId: `msg-critical-${Date.now()}`,
                    })
                  }
                >
                  Critical outage preset
                </button>
                <button
                  type="button"
                  className="pill pill-slate"
                  onClick={() =>
                    applyPreset({
                      fromEmail: 'systems@atlas.example',
                      priority: '',
                      subject: 'Requesting monthly SLA export schedule',
                      body: 'Can we receive automated CSV exports every Monday morning?',
                      externalMessageId: 'msg-duplicate-check-001',
                    })
                  }
                >
                  Duplicate-ID test preset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

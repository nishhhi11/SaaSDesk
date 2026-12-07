'use client'

import { useState } from 'react'
import { Mail } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function EmailIntake({
  notify,
  onCreated,
}: {
  notify: (message: string) => void
  onCreated?: (ticketCode: string) => void
}) {
  const [fromEmail, setFromEmail] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [externalMessageId, setExternalMessageId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
          priority,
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
    <>
      <div className="notice mb-4">
        Simulate an inbound support email to create a tracked ticket with duplicate
        message-ID protection and an active SLA clock.
      </div>
      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">Convert an inbound email</div>
            <div className="panel-subtitle">
              The sender is matched to a customer record, a ticket ID is issued and the
              SLA clock starts.
            </div>
          </div>
        </div>
        <form className="panel-body flex flex-col gap-4" onSubmit={handleSubmit}>
          {errorMessage && (
            <div className="notice border-red-200 bg-red-50 text-red-700">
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
                <option>Medium</option>
                <option>Low</option>
                <option>High</option>
                <option>Critical</option>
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
      </div>
    </>
  )
}

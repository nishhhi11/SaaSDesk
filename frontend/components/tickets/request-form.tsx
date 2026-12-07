'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function RequestForm({
  notify,
  defaultName = '',
  defaultEmail = '',
  onCreated,
}: {
  notify: (message: string) => void
  defaultName?: string
  defaultEmail?: string
  onCreated?: (ticketCode: string) => void
}) {
  const [customerName, setCustomerName] = useState(defaultName)
  const [customerEmail, setCustomerEmail] = useState(defaultEmail)
  const [subject, setSubject] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [description, setDescription] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          subject,
          priority,
          description,
        }),
      })

      const data = (await res.json()) as {
        ticket?: { ticket_code: string }
        error?: string
      }

      if (!res.ok || !data.ticket) {
        setErrorMessage(data.error || 'Could not create support request.')
        return
      }

      setSubject('')
      setDescription('')
      notify(`Support request submitted. Ticket ${data.ticket.ticket_code} created.`)
      onCreated?.(data.ticket.ticket_code)
    } catch {
      setErrorMessage('Network error while submitting request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <div className="panel-title">Create a support request</div>
          <div className="panel-subtitle">
            A ticket ID and response target will be assigned.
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
            <span>Your name</span>
            <input
              className="input"
              required
              placeholder="Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Email address</span>
            <input
              className="input"
              required
              type="email"
              placeholder="you@company.com"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
            />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Subject</span>
            <input
              className="input"
              required
              placeholder="What do you need help with?"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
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
          <span>Describe the issue</span>
          <textarea
            className="textarea"
            required
            placeholder="Include the steps you took and what you expected to happen."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="flex justify-end">
          <ActionButton>
            {submitting ? 'Submitting…' : 'Submit request'}{' '}
            <ArrowRight size={13} />
          </ActionButton>
        </div>
      </form>
    </div>
  )
}

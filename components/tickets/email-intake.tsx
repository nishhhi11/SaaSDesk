import { Mail } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function EmailIntake({
  notify,
}: {
  notify: (message: string) => void
}) {
  return (
    <>
      <div className="notice mb-4">
        Demonstration feature. No mailbox is connected to SaaSDesk. This form simulates
        an inbound email so the ticket intake flow can be explored.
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
        <form
          className="panel-body flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            notify('Email converted to sample ticket SD-1043.')
          }}
        >
          <div className="form-grid">
            <label className="form-field">
              <span>From</span>
              <input
                className="input"
                type="email"
                required
                placeholder="customer@company.com"
              />
            </label>
            <label className="form-field">
              <span>Priority</span>
              <select className="select">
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
            />
          </label>
          <label className="form-field">
            <span>Email body</span>
            <textarea
              className="textarea"
              required
              placeholder="Paste the customer’s message here…"
            />
          </label>
          <label className="form-field">
            <span>Event identifier (optional)</span>
            <input
              className="input"
              placeholder="Provider message ID — used to prove duplicate protection"
            />
          </label>
          <div className="flex justify-end">
            <ActionButton>
              Convert to ticket <Mail size={13} />
            </ActionButton>
          </div>
        </form>
      </div>
    </>
  )
}

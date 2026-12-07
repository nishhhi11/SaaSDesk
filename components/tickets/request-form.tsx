import { ArrowRight } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function RequestForm({
  notify,
}: {
  notify: (message: string) => void
}) {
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
      <form
        className="panel-body flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          notify('Sample support request submitted. Ticket SD-1043 created.')
        }}
      >
        <div className="form-grid">
          <label className="form-field">
            <span>Your name</span>
            <input className="input" required placeholder="Name" />
          </label>
          <label className="form-field">
            <span>Email address</span>
            <input className="input" required type="email" placeholder="you@company.com" />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Subject</span>
            <input className="input" required placeholder="What do you need help with?" />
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
          <span>Describe the issue</span>
          <textarea
            className="textarea"
            required
            placeholder="Include the steps you took and what you expected to happen."
          />
        </label>
        <div className="flex justify-end">
          <ActionButton>
            Submit request <ArrowRight size={13} />
          </ActionButton>
        </div>
      </form>
    </div>
  )
}

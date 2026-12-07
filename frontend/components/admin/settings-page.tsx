import { Check } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function SettingsPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <div className="panel-title">Application settings</div>
          <div className="panel-subtitle">
            Operational defaults for reporting, notifications and the SLA clock.
          </div>
        </div>
      </div>
      <form
        className="panel-body flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          notify('Settings saved in the demonstration interface.')
        }}
      >
        <div className="form-grid">
          <label className="form-field">
            <span>Daily support report time</span>
            <input className="input" type="time" defaultValue="09:00" />
          </label>
          <label className="form-field">
            <span>Customer notifications</span>
            <select className="select">
              <option>Demonstration — in-app only</option>
              <option>Email (not connected)</option>
            </select>
          </label>
          <label className="form-field">
            <span>SLA clock</span>
            <select className="select">
              <option>Calendar time</option>
              <option>Business hours</option>
            </select>
          </label>
          <label className="form-field">
            <span>Default email priority</span>
            <select className="select">
              <option>Medium</option>
              <option>High</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <ActionButton>
            Save settings <Check size={13} />
          </ActionButton>
        </div>
      </form>
    </div>
  )
}

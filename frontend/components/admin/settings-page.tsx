'use client'

import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import type { AppSettingsView, TicketPriority } from '@backend/types/database'
import { ActionButton } from '@/components/shared/ui'

export function SettingsPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [dailyReportTime, setDailyReportTime] = useState('09:00')
  const [notificationsMode, setNotificationsMode] = useState(
    'Demonstration — in-app only',
  )
  const [slaClockMode, setSlaClockMode] = useState('Calendar time')
  const [defaultEmailPriority, setDefaultEmailPriority] =
    useState<TicketPriority>('Medium')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/admin/settings', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { settings: AppSettingsView }
        if (data.settings) {
          setDailyReportTime(data.settings.daily_report_time)
          setNotificationsMode(data.settings.notifications_mode)
          setSlaClockMode(data.settings.sla_clock_mode)
          setDefaultEmailPriority(data.settings.default_email_priority)
        }
      }
    })()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          daily_report_time: dailyReportTime,
          notifications_mode: notificationsMode,
          sla_clock_mode: slaClockMode,
          default_email_priority: defaultEmailPriority,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not save settings.')
        return
      }
      notify('Settings saved.')
    } finally {
      setSaving(false)
    }
  }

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
      <form className="panel-body flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="form-field">
            <span>Daily support report time</span>
            <input
              className="input"
              type="time"
              value={dailyReportTime}
              onChange={(e) => setDailyReportTime(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Customer notifications</span>
            <select
              className="select"
              value={notificationsMode}
              onChange={(e) => setNotificationsMode(e.target.value)}
            >
              <option>Demonstration — in-app only</option>
              <option>Email (not connected)</option>
            </select>
          </label>
          <label className="form-field">
            <span>SLA clock</span>
            <select
              className="select"
              value={slaClockMode}
              onChange={(e) => setSlaClockMode(e.target.value)}
            >
              <option>Calendar time</option>
              <option>Business hours</option>
            </select>
          </label>
          <label className="form-field">
            <span>Default email priority</span>
            <select
              className="select"
              value={defaultEmailPriority}
              onChange={(e) =>
                setDefaultEmailPriority(e.target.value as TicketPriority)
              }
            >
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
              <option>Low</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <ActionButton>
            {saving ? 'Saving…' : 'Save settings'} <Check size={13} />
          </ActionButton>
        </div>
      </form>
    </div>
  )
}

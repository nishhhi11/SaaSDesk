'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import type { PriorityConfigRow, TicketPriority } from '@backend/types/database'
import { ActionButton } from '@/components/shared/ui'

const PRIORITY_MEANINGS: Record<TicketPriority, string> = {
  Critical: 'Service unavailable for the customer’s organisation',
  High: 'Work is blocked but a workaround may exist',
  Medium: 'Degraded experience, no hard blocker',
  Low: 'Question, request or cosmetic issue',
}

export function ConfigurationPage({
  title,
  description,
  rows,
  notify,
}: {
  title: string
  description: string
  rows: string[]
  notify: (message: string) => void
}) {
  const [configs, setConfigs] = useState<PriorityConfigRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const loadConfigs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/sla-config', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { configs: PriorityConfigRow[] }
        setConfigs(data.configs ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadConfigs()
  }, [loadConfigs])

  const updateField = (
    priority: TicketPriority,
    field: 'first_response_minutes' | 'resolution_minutes',
    value: number,
  ) => {
    setConfigs((prev) =>
      prev.map((c) => (c.priority === priority ? { ...c, [field]: value } : c)),
    )
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/sla-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          configs: configs.map((c) => ({
            priority: c.priority,
            first_response_minutes: c.first_response_minutes,
            resolution_minutes: c.resolution_minutes,
          })),
        }),
      })
      const data = (await res.json()) as {
        configs?: PriorityConfigRow[]
        error?: string
      }
      if (!res.ok) {
        notify(data.error || 'Could not save SLA configuration.')
        return
      }
      if (data.configs) setConfigs(data.configs)
      notify(`${title} saved.`)
    } finally {
      setSaving(false)
    }
  }

  const displayRows =
    configs.length > 0
      ? configs
      : rows.map((r, i) => ({
          id: r,
          priority: r as TicketPriority,
          first_response_minutes: [120, 120, 240, 480][i],
          resolution_minutes: [240, 480, 1440, 2880][i],
          is_active: true,
        }))

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <div className="panel-title">{title}</div>
          <div className="panel-subtitle">{description}</div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Priority</th>
              <th>First response (min)</th>
              <th>Resolution (min)</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((c) => (
              <tr key={c.priority}>
                <td className="table-primary">{c.priority}</td>
                <td>
                  <input
                    className="input w-20"
                    value={c.first_response_minutes}
                    type="number"
                    min={1}
                    disabled={loading}
                    onChange={(e) =>
                      updateField(
                        c.priority,
                        'first_response_minutes',
                        Number(e.target.value),
                      )
                    }
                  />
                </td>
                <td>
                  <input
                    className="input w-20"
                    value={c.resolution_minutes}
                    type="number"
                    min={1}
                    disabled={loading}
                    onChange={(e) =>
                      updateField(
                        c.priority,
                        'resolution_minutes',
                        Number(e.target.value),
                      )
                    }
                  />
                </td>
                <td>{PRIORITY_MEANINGS[c.priority]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel-body flex justify-end">
        <ActionButton onClick={handleSave}>
          {saving ? 'Saving…' : 'Save configuration'} <Check size={13} />
        </ActionButton>
      </div>
    </div>
  )
}

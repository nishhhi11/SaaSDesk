'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Clock3, Timer, UsersRound } from 'lucide-react'
import type { SupportReport } from '@backend/services/reports'
import { MetricCard } from '@/components/shared/ui'

export function AgentPerformance() {
  const [report, setReport] = useState<SupportReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/reports', { cache: 'no-store' })
        if (res.ok) {
          const data = (await res.json()) as { report: SupportReport }
          setReport(data.report)
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const s = report?.summary
  const agents = report?.agentPerformance ?? []

  return (
    <>
      <div className="metric-grid">
        <MetricCard
          label="SLA compliance"
          value={
            s?.slaCompliancePct !== null && s?.slaCompliancePct !== undefined
              ? `${s.slaCompliancePct}%`
              : 'N/A'
          }
          note="Answered within target"
          icon={Timer}
        />
        <MetricCard
          label="Avg first response"
          value={s?.avgFirstResponseLabel ?? '—'}
          note="Across all agents"
          icon={Clock3}
        />
        <MetricCard
          label="Avg resolution"
          value={s?.avgResolutionLabel ?? '—'}
          note="Resolved tickets"
          icon={ArrowUpRight}
        />
        <MetricCard
          label="Active agents"
          value={String(agents.length)}
          note="With assigned tickets"
          icon={UsersRound}
        />
      </div>
      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">All support agents</span>
          <span className="panel-subtitle">Workload for current period</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Open</th>
                <th>Resolved</th>
                <th>Breached</th>
                <th>Avg first reply</th>
                <th>SLA compliance</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.name}>
                  <td className="table-primary">{a.name}</td>
                  <td>{a.open}</td>
                  <td>{a.resolved}</td>
                  <td>{a.breached}</td>
                  <td>{a.avgReplyLabel}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {a.compliancePct}%
                      <span
                        className="h-1.5 rounded bg-[var(--success)]"
                        style={{ width: `${Math.max(8, Math.round(a.compliancePct * 0.56))}px` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading agent metrics…</div>}
          {!loading && agents.length === 0 && (
            <div className="empty-state">No agent activity recorded yet.</div>
          )}
        </div>
      </div>
    </>
  )
}

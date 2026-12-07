'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Flag,
  Ticket,
  Timer,
  UsersRound,
} from 'lucide-react'
import type { SupportReport } from '@backend/services/reports'
import { MetricCard, type IconType } from '@/components/shared/ui'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

export function ReportsPage() {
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

  if (loading) {
    return <div className="empty-state">Calculating live report…</div>
  }

  const s = report?.summary

  return (
    <>
      <div className="notice mb-4">
        Reporting period: {report?.periodLabel ?? 'Last 14 days'}. SLA compliance is{' '}
        {s?.metCount ?? 0} met / {s?.eligibleCount ?? 0} eligible tickets. All values
        are calculated live from Supabase records.
      </div>
      <div className="metric-grid">
        {[
          ['Total tickets', String(s?.totalTickets ?? 0), 'All tracked requests', Ticket],
          ['Resolved', String(s?.resolvedTickets ?? 0), `${s?.openTickets ?? 0} open`, CheckCircle2],
          ['SLA compliance', `${s?.slaCompliancePct ?? 100}%`, `${s?.metCount ?? 0} of ${s?.eligibleCount ?? 0} eligible`, Timer],
          ['SLA breaches', String(s?.breached ?? 0), `${s?.atRisk ?? 0} currently at risk`, ArrowDownRight],
          ['Avg first response', s?.avgFirstResponseLabel ?? '—', 'Across replied tickets', Clock3],
          ['Avg resolution', s?.avgResolutionLabel ?? '—', 'Resolved tickets only', ArrowUpRight],
          ['Unassigned open', String(s?.unassignedOpen ?? 0), 'Waiting for an owner', UsersRound],
          ['At risk', String(s?.atRisk ?? 0), 'Near response deadline', Flag],
        ].map(([a, b, c, I]) => (
          <MetricCard
            key={String(a)}
            label={String(a)}
            value={String(b)}
            note={String(c)}
            icon={I as IconType}
          />
        ))}
      </div>
      <div className="chart-grid">
        <ReportsCharts
          dailyVolume={report?.dailyVolume}
          priorityCounts={report?.priorityCounts}
        />
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">SLA compliance</span>
          </div>
          <div className="panel-body">
            <div className="text-center">
              <strong className="text-4xl font-semibold text-[var(--success)]">
                {s?.slaCompliancePct ?? 100}%
              </strong>
              <p className="text-sm text-slate-500">
                {s?.metCount ?? 0} of {s?.eligibleCount ?? 0} eligible tickets
              </p>
            </div>
            <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-[var(--success)]"
                style={{ width: `${s?.slaCompliancePct ?? 100}%` }}
              />
              <div className="flex-1 bg-slate-300" />
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-slate-500">
              <span>Met {s?.metCount ?? 0}</span>
              <span>Breached {s?.breached ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

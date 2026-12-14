'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Download,
  Flag,
  Ticket,
  Timer,
  UsersRound,
} from 'lucide-react'
import type { SupportReport } from '@backend/services/reports'
import {
  MetricCard,
  StatusPill,
  type IconType,
  type MetricTone,
} from '@/components/shared/ui'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

function exportReportCsv(report: SupportReport) {
  const s = report.summary
  const rows: string[][] = [
    ['SaaSDesk Support Report', report.periodLabel],
    ['SLA Clock Mode', report.slaClockMode],
    [],
    ['Summary Metric', 'Value'],
    ['Total Tickets', String(s.totalTickets)],
    ['Open Tickets', String(s.openTickets)],
    ['Resolved Tickets', String(s.resolvedTickets)],
    ['Priority First Response <= 2h (%)', s.priorityFirstResponsePct !== null ? `${s.priorityFirstResponsePct}%` : 'N/A'],
    ['Resolution Within SLA (%) [Target 90%]', s.resolutionCompliancePct !== null ? `${s.resolutionCompliancePct}%` : 'N/A'],
    ['Overall SLA Compliance (%)', s.slaCompliancePct !== null ? `${s.slaCompliancePct}%` : 'N/A'],
    ['SLA Breaches', String(s.breached)],
    ['At Risk', String(s.atRisk)],
    ['Avg First Response', s.avgFirstResponseLabel],
    ['Avg Resolution', s.avgResolutionLabel],
    [],
    ['Agent', 'Open', 'Resolved', 'Breached', 'Avg First Reply', 'SLA Compliance (%)'],
    ...report.agentPerformance.map((a) => [
      a.name,
      String(a.open),
      String(a.resolved),
      String(a.breached),
      a.avgReplyLabel,
      `${a.compliancePct}%`,
    ]),
  ]

  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `saasdesk-report-${report.days}d.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function ReportsPage() {
  const [days, setDays] = useState(14)
  const [report, setReport] = useState<SupportReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/reports?days=${days}`, {
          cache: 'no-store',
        })
        if (res.ok) {
          const data = (await res.json()) as { report: SupportReport }
          setReport(data.report)
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [days])

  if (loading && !report) {
    return <div className="empty-state">Calculating live report…</div>
  }

  const s = report?.summary
  const priorityFirstResponsePct = s?.priorityFirstResponsePct ?? null
  const resolutionCompliancePct = s?.resolutionCompliancePct ?? null
  const resolutionBelowTarget =
    (s?.resolutionEligibleCount ?? 0) > 0 &&
    resolutionCompliancePct !== null &&
    resolutionCompliancePct < 90
  const priorityBelowTarget =
    (s?.priorityFirstResponseEligible ?? 0) > 0 &&
    priorityFirstResponsePct !== null &&
    priorityFirstResponsePct < 100

  const kpiCards: Array<[string, string, string, IconType, MetricTone]> = [
    ['Total tickets', String(s?.totalTickets ?? 0), 'In selected period', Ticket, 'indigo'],
    ['Resolved', String(s?.resolvedTickets ?? 0), `${s?.openTickets ?? 0} open`, CheckCircle2, 'green'],
    [
      'Resolution SLA',
      resolutionCompliancePct !== null ? `${resolutionCompliancePct}%` : 'N/A',
      `${s?.resolutionWithinSlaCount ?? 0} of ${s?.resolutionEligibleCount ?? 0} · 90% target`,
      Timer,
      resolutionBelowTarget ? 'red' : 'green',
    ],
    [
      'Priority 2h reply',
      priorityFirstResponsePct !== null ? `${priorityFirstResponsePct}%` : 'N/A',
      `${s?.priorityFirstResponseMet ?? 0} of ${s?.priorityFirstResponseEligible ?? 0} Critical/High`,
      Flag,
      priorityBelowTarget ? 'red' : 'blue',
    ],
    ['Avg first response', s?.avgFirstResponseLabel ?? '—', 'Across replied tickets', Clock3, 'blue'],
    ['Avg resolution', s?.avgResolutionLabel ?? '—', 'Resolved tickets only', ArrowUpRight, 'slate'],
    [
      'SLA breaches',
      String(s?.breached ?? 0),
      `${s?.atRisk ?? 0} currently at risk`,
      ArrowDownRight,
      (s?.breached ?? 0) > 0 ? 'red' : 'green',
    ],
    [
      'Unassigned open',
      String(s?.unassignedOpen ?? 0),
      'Waiting for an owner',
      UsersRound,
      (s?.unassignedOpen ?? 0) > 0 ? 'amber' : 'slate',
    ],
  ]

  return (
    <>
      <div className="notice mb-4 flex flex-wrap items-center justify-between gap-3">
        <span>
          Reporting period: <strong>{report?.periodLabel ?? `Last ${days} days`}</strong> · Clock:{' '}
          <strong>{report?.slaClockMode ?? 'Calendar time'}</strong>. Calculated live from Supabase.
        </span>
        <div className="flex items-center gap-2">
          <select
            className="select min-h-8 text-xs"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Report period"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          {report && (
            <button
              className="button button-secondary min-h-8 px-3 text-xs"
              onClick={() => exportReportCsv(report)}
            >
              <Download size={13} /> Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="metric-grid">
        {kpiCards.map(([label, value, note, Icon, tone]) => (
          <MetricCard
            key={label}
            label={label}
            value={value}
            note={note}
            icon={Icon}
            tone={tone}
          />
        ))}
      </div>

      <div className="chart-grid">
        <ReportsCharts
          dailyVolume={report?.dailyVolume}
          priorityCounts={report?.priorityCounts}
          days={days}
        />
      </div>

      <div className="panel mt-3.5">
        <div className="panel-head">
          <span className="panel-title">Case study SLA targets</span>
          <StatusPill>
            {resolutionBelowTarget || priorityBelowTarget ? 'Below target' : 'On track'}
          </StatusPill>
        </div>
        <div className="panel-body flex flex-col gap-5">
          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-[var(--navy)]">
                Resolution within service levels
              </span>
              <strong
                style={{
                  color: resolutionBelowTarget
                    ? 'var(--danger)'
                    : 'var(--success-dark)',
                }}
              >
                {resolutionCompliancePct !== null ? `${resolutionCompliancePct}%` : 'N/A'} / 90% target
              </strong>
            </div>
            <div className="relative mt-2 flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                style={{
                  width: `${resolutionCompliancePct !== null ? Math.min(100, resolutionCompliancePct) : 0}%`,
                  background: resolutionBelowTarget
                    ? 'var(--danger)'
                    : 'var(--success)',
                }}
              />
              <div
                title="90% target"
                className="absolute top-0 bottom-0 w-0.5 bg-[var(--navy)]"
                style={{ left: '90%' }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {s?.resolutionWithinSlaCount ?? 0} of {s?.resolutionEligibleCount ?? 0}{' '}
              eligible tickets within resolution SLA
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-[var(--navy)]">
                Priority first response (≤ 2 hours)
              </span>
              <strong
                style={{
                  color: priorityBelowTarget
                    ? 'var(--danger)'
                    : 'var(--info-dark)',
                }}
              >
                {priorityFirstResponsePct !== null ? `${priorityFirstResponsePct}%` : 'N/A'} / 100% target
              </strong>
            </div>
            <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                style={{
                  width: `${priorityFirstResponsePct !== null ? Math.min(100, priorityFirstResponsePct) : 0}%`,
                  background: priorityBelowTarget ? 'var(--danger)' : 'var(--info)',
                }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {s?.priorityFirstResponseMet ?? 0} of{' '}
              {s?.priorityFirstResponseEligible ?? 0} Critical &amp; High tickets answered
              within 120 minutes
            </p>
          </div>

          <div className="flex justify-between border-t border-[var(--border)] pt-3 text-xs text-slate-600">
            <span>Overall Met: {s?.metCount ?? 0}</span>
            <span
              className={(s?.breached ?? 0) > 0 ? 'font-semibold text-red-700' : ''}
            >
              Breached: {s?.breached ?? 0}
            </span>
            <span>At risk: {s?.atRisk ?? 0}</span>
          </div>
        </div>
      </div>
    </>
  )
}

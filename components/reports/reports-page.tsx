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
import { MetricCard, type IconType } from '@/components/shared/ui'
import { ReportsCharts } from '@/components/dashboard/reports-charts'

export function ReportsPage() {
  return (
    <>
      <div className="notice mb-4">
        Reporting period: 23 Nov 2026 – 07 Dec 2026 (14 days). SLA compliance is 15 met
        + 19 eligible tickets. All values are derived from demonstration records.
      </div>
      <div className="metric-grid">
        {[
          ['Total tickets', '25', '3 created in period', Ticket],
          ['Resolved', '7', '2 closed · 3 pending', CheckCircle2],
          ['SLA compliance', '78.9%', '15 of 19 eligible', Timer],
          ['SLA breaches', '4', '1 currently at risk', ArrowDownRight],
          ['Avg first response', '2h 39m', 'Across all priorities', Clock3],
          ['Avg resolution', '5h 3m', 'Resolved tickets only', ArrowUpRight],
          ['Unassigned open', '4', 'Waiting for an owner', UsersRound],
          ['Escalated', '2', 'Sent to support head', Flag],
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
        <ReportsCharts />
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">SLA compliance</span>
          </div>
          <div className="panel-body">
            <div className="text-center">
              <strong className="text-4xl font-semibold text-[var(--success)]">
                78.9%
              </strong>
              <p className="text-sm text-slate-500">15 of 19 eligible tickets</p>
            </div>
            <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="w-[79%] bg-[var(--success)]" />
              <div className="flex-1 bg-slate-300" />
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-slate-500">
              <span>Met 15</span>
              <span>Breached 4</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

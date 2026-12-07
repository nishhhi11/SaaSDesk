import { ChevronDown } from 'lucide-react'
import type { DailyVolumePoint } from '@backend/services/reports'
import type { TicketPriority } from '@backend/types/database'

export function ReportsCharts({
  dailyVolume,
  priorityCounts,
}: {
  dailyVolume?: DailyVolumePoint[]
  priorityCounts?: Record<TicketPriority, number>
}) {
  const volumes =
    dailyVolume && dailyVolume.length > 0
      ? dailyVolume
      : Array.from({ length: 12 }, (_, i) => ({
          label: ['24', '26', '28', '30', '02', '04', '07'][i % 7] + ' Nov',
          created: 0,
          resolved: 0,
        }))

  const maxVol = Math.max(1, ...volumes.map((v) => v.created))

  const priorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical']
  const prioValues = priorities.map((p) => priorityCounts?.[p] ?? 0)
  const maxPrio = Math.max(1, ...prioValues)

  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">Ticket volume</div>
            <div className="panel-subtitle">Created vs resolved · 14 days</div>
          </div>
          <span className="pill">
            Last 14 days <ChevronDown size={11} />
          </span>
        </div>
        <div className="panel-body">
          <div className="bar-chart">
            {volumes.map((v, i) => {
              const pct = v.created > 0 ? Math.max(12, Math.round((v.created / maxVol) * 100)) : 6
              return (
                <div className="bar-col" key={i} title={`${v.label}: ${v.created} created, ${v.resolved} resolved`}>
                  <div className="bar" style={{ height: `${pct}%` }} />
                  <span>{v.label.split(' ')[0]}</span>
                </div>
              )
            })}
          </div>
          <div className="legend">
            <span>
              <i /> Created
            </span>
            <span>
              <i className="bg-slate-400" /> Resolved
            </span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">Priority distribution</div>
          <span className="panel-subtitle">All tickets</span>
        </div>
        <div className="panel-body">
          <div className="bar-chart">
            {priorities.map((label, i) => {
              const count = prioValues[i]
              const pct = count > 0 ? Math.max(12, Math.round((count / maxPrio) * 100)) : 6
              return (
                <div className="bar-col" key={label} title={`${label}: ${count}`}>
                  <div
                    className={`bar ${i === 0 ? 'alt' : ''}`}
                    style={{ height: `${pct}%` }}
                  />
                  <span>{label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}

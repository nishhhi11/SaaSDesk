import type { DailyVolumePoint } from '@backend/services/reports'
import type { TicketPriority } from '@backend/types/database'

function buildYAxis(rawMax: number): { yMax: number; ticks: number[] } {
  if (rawMax <= 0) {
    return { yMax: 4, ticks: [4, 3, 2, 1, 0] }
  }
  const step = Math.ceil(rawMax / 4)
  const yMax = step * 4
  return {
    yMax,
    ticks: [yMax, step * 3, step * 2, step, 0],
  }
}

function buildFallbackDates(days: number): DailyVolumePoint[] {
  const count = Math.min(Math.max(days, 1), 30)
  const now = Date.now()
  return Array.from({ length: count }, (_, idx) => {
    const i = count - 1 - idx
    const label = new Date(now - i * 86_400_000).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })
    return { label, created: 0, resolved: 0 }
  })
}

const PRIORITY_SERIES: Array<{
  label: TicketPriority
  className: string
  color: string
}> = [
  { label: 'Critical', className: 'critical', color: 'var(--danger)' },
  { label: 'High', className: 'high', color: 'var(--high)' },
  { label: 'Medium', className: 'medium', color: 'var(--info)' },
  { label: 'Low', className: 'low', color: 'var(--slate)' },
]

export function ReportsCharts({
  dailyVolume,
  priorityCounts,
  days = 14,
  onDaysChange,
}: {
  dailyVolume?: DailyVolumePoint[]
  priorityCounts?: Record<TicketPriority, number>
  days?: number
  onDaysChange?: (days: number) => void
}) {
  const volumes =
    dailyVolume && dailyVolume.length > 0
      ? dailyVolume
      : buildFallbackDates(days)

  const maxVolRaw = Math.max(
    0,
    ...volumes.map((v) => Math.max(v.created, v.resolved)),
  )
  const volAxis = buildYAxis(maxVolRaw)

  const prioValues = PRIORITY_SERIES.map((p) => priorityCounts?.[p.label] ?? 0)
  const maxPrioRaw = Math.max(0, ...prioValues)
  const prioAxis = buildYAxis(maxPrioRaw)

  const showEveryNth = volumes.length > 14 ? 3 : 1

  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">Ticket volume</div>
            <div className="panel-subtitle">Created vs resolved · {days} days</div>
          </div>
          {onDaysChange ? (
            <select
              className="select min-h-8 text-xs"
              value={days}
              onChange={(e) => onDaysChange(Number(e.target.value))}
              aria-label="Reporting period"
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          ) : (
            <span className="pill pill-indigo">Last {days} days</span>
          )}
        </div>
        <div className="panel-body">
          <div className="chart-shell">
            <div className="chart-y-axis" aria-hidden="true">
              {volAxis.ticks.map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
            <div className="chart-plot-wrap">
              <div className="chart-plot">
                {[0, 25, 50, 75].map((pct) => (
                  <div
                    key={pct}
                    className="chart-gridline"
                    style={{ top: `${pct}%` }}
                  />
                ))}
                {volumes.map((v, i) => {
                  const createdPct =
                    v.created > 0 ? (v.created / volAxis.yMax) * 100 : 0
                  const resolvedPct =
                    v.resolved > 0 ? (v.resolved / volAxis.yMax) * 100 : 0
                  return (
                    <div
                      className="bar-col"
                      key={v.label + i}
                      title={`${v.label}: ${v.created} created, ${v.resolved} resolved`}
                    >
                      <div className="bar-pair">
                        {v.created > 0 && (
                          <div
                            className="bar"
                            style={{ height: `${createdPct}%` }}
                          />
                        )}
                        {v.resolved > 0 && (
                          <div
                            className="bar resolved"
                            style={{ height: `${resolvedPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="chart-x-axis">
                {volumes.map((v, i) => (
                  <span className="chart-x-label" key={v.label + i} title={v.label}>
                    {i % showEveryNth === 0 || i === volumes.length - 1
                      ? v.label
                      : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="legend">
            <span>
              <i style={{ background: 'var(--primary)' }} /> Created
            </span>
            <span>
              <i style={{ background: 'var(--success)' }} /> Resolved
            </span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">Priority distribution</div>
          <span className="panel-subtitle">Tickets in period</span>
        </div>
        <div className="panel-body">
          <div className="chart-shell">
            <div className="chart-y-axis" aria-hidden="true">
              {prioAxis.ticks.map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
            <div className="chart-plot-wrap">
              <div className="chart-plot">
                {[0, 25, 50, 75].map((pct) => (
                  <div
                    key={pct}
                    className="chart-gridline"
                    style={{ top: `${pct}%` }}
                  />
                ))}
                {PRIORITY_SERIES.map((item, i) => {
                  const count = prioValues[i]
                  const pct = count > 0 ? (count / prioAxis.yMax) * 100 : 0
                  return (
                    <div
                      className="bar-col"
                      key={item.label}
                      title={`${item.label}: ${count}`}
                    >
                      {count > 0 && (
                        <div
                          className={`bar single ${item.className}`}
                          style={{ height: `${pct}%` }}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="chart-x-axis">
                {PRIORITY_SERIES.map((item) => (
                  <span className="chart-x-label" key={item.label}>
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="legend">
            {PRIORITY_SERIES.map((item) => (
              <span key={item.label}>
                <i style={{ background: item.color }} /> {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

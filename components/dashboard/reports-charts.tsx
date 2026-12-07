import { ChevronDown } from 'lucide-react'

export function ReportsCharts() {
  const volumes = [45, 63, 39, 74, 51, 86, 66, 91, 56, 78, 100, 71]
  const bars = [68, 96, 74, 55]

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
            {volumes.map((v, i) => (
              <div className="bar-col" key={i}>
                <div className="bar" style={{ height: `${v}%` }} />
                <span>{['24', '26', '28', '30', '02', '04', '07'][i % 7]} Nov</span>
              </div>
            ))}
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
            {bars.map((v, i) => (
              <div className="bar-col" key={i}>
                <div
                  className={`bar ${i === 0 ? 'alt' : ''}`}
                  style={{ height: `${v}%` }}
                />
                <span>{['Low', 'Medium', 'High', 'Critical'][i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

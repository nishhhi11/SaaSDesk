import { ArrowUpRight, Clock3, Timer, UsersRound } from 'lucide-react'
import { agents } from '@/lib/saasdesk-data'
import { MetricCard } from '@/components/shared/ui'

export function AgentPerformance() {
  return (
    <>
      <div className="metric-grid">
        <MetricCard
          label="SLA compliance"
          value="92%"
          note="Answered within target"
          icon={Timer}
        />
        <MetricCard
          label="Avg first response"
          value="48m"
          note="Across all agents"
          icon={Clock3}
        />
        <MetricCard
          label="Avg resolution"
          value="5h 3m"
          note="Resolved tickets"
          icon={ArrowUpRight}
        />
        <MetricCard
          label="Active agents"
          value="14"
          note="Across 3 teams"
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
                  <td>{a.reply}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {a.compliance}
                      <span className="h-1.5 w-14 rounded bg-[var(--success)]" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

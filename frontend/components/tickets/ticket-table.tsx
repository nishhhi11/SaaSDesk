import type { DemoTicket } from '@/lib/saasdesk-data'
import { StatusPill } from '@/components/shared/ui'

export interface TicketTimingInfo {
  text: string
  isOverdue: boolean
}

export function TicketTable({
  rows,
  onSelect,
  timingById,
  onAssign,
}: {
  rows: DemoTicket[]
  onSelect: (id: string) => void
  timingById?: Record<string, TicketTimingInfo>
  onAssign?: (ticket: DemoTicket) => void
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Priority</th>
            <th>Status</th>
            <th>SLA</th>
            <th>Assignee</th>
            <th>Updated</th>
            {onAssign && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const timing = timingById?.[t.id]
            const priorityClass = `priority-row priority-row-${t.priority.toLowerCase()}`
            return (
              <tr
                key={t.id}
                onClick={() => onSelect(t.id)}
                className={`cursor-pointer ${priorityClass}`}
              >
                <td>
                  <button
                    className="table-primary text-left"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect(t.id)
                    }}
                  >
                    {t.subject}
                    <small className="mt-1 block font-mono text-[11px] font-normal text-slate-400">
                      {t.id} · {t.customer}
                    </small>
                  </button>
                </td>
                <td>
                  <StatusPill>{t.priority}</StatusPill>
                </td>
                <td>
                  <StatusPill>{t.status}</StatusPill>
                </td>
                <td>
                  <div className="flex flex-col gap-1">
                    <StatusPill>{t.sla}</StatusPill>
                    {timing && (
                      <small
                        className={`text-[11px] font-medium ${
                          timing.isOverdue ? 'text-red-600' : 'text-slate-500'
                        }`}
                      >
                        {timing.text}
                      </small>
                    )}
                  </div>
                </td>
                <td>{t.assignee}</td>
                <td>{t.updated}</td>
                {onAssign && (
                  <td>
                    <button
                      type="button"
                      className="button button-secondary min-h-7 px-2.5 text-xs"
                      onClick={(e) => {
                        e.stopPropagation()
                        onAssign(t)
                      }}
                    >
                      Assign
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty-state">No tickets match your search.</div>
      )}
    </div>
  )
}

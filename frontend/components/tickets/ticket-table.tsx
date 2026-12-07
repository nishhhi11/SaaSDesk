import type { DemoTicket } from '@/lib/saasdesk-data'
import { StatusPill } from '@/components/shared/ui'

export function TicketTable({
  rows,
  onSelect,
}: {
  rows: DemoTicket[]
  onSelect: (id: string) => void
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
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr
              key={t.id}
              onClick={() => onSelect(t.id)}
              className="cursor-pointer hover:bg-slate-50"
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
                <StatusPill>{t.sla}</StatusPill>
              </td>
              <td>{t.assignee}</td>
              <td>{t.updated}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty-state">No tickets match your search.</div>
      )}
    </div>
  )
}

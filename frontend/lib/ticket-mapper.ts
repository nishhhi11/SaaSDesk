import type { TicketView } from '@backend/types/database'
import type { DemoTicket } from '@/lib/saasdesk-data'

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60_000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export function mapTicketRowToView(row: TicketView): DemoTicket {
  const normalizedStatus =
    row.status === 'New' || row.status === 'Reopened'
      ? 'Open'
      : row.status === 'Closed'
        ? 'Resolved'
        : row.status === 'In Progress'
          ? 'In progress'
          : row.status

  return {
    id: row.ticket_code,
    subject: row.subject,
    customer: row.customer_name,
    company: row.company || '—',
    priority: row.priority,
    status: normalizedStatus as DemoTicket['status'],
    assignee: row.assignee_name || 'Unassigned',
    sla: row.sla_state,
    updated: formatRelativeTime(row.updated_at),
  }
}

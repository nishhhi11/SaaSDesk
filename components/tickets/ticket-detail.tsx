import { Check, Send } from 'lucide-react'
import { agents, type DemoTicket } from '@/lib/saasdesk-data'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function TicketDetail({
  ticket,
  notify,
}: {
  ticket: DemoTicket
  notify: (message: string) => void
}) {
  const optionsFor = (label: string) =>
    label === 'Priority'
      ? ['Critical', 'High', 'Medium', 'Low']
      : label === 'Status'
        ? ['Open', 'Assigned', 'In progress', 'Pending customer', 'Resolved']
        : label === 'SLA state'
          ? ['On track', 'At risk', 'Breached', 'Met']
          : ['Unassigned', ...agents.map((agent) => agent.name)]

  return (
    <div className="ticket-layout">
      <div className="panel">
        <div className="panel-head">
          <div>
            <div className="panel-title">{ticket.subject}</div>
            <div className="panel-subtitle">
              {ticket.id} · opened by {ticket.customer} · {ticket.company}
            </div>
          </div>
          <StatusPill>{ticket.status}</StatusPill>
        </div>
        <div className="panel-body">
          <div className="notice mb-4">
            This is a demonstration ticket. Changes made here are not sent to customers
            or saved to a backend.
          </div>
          <div className="ticket-message">
            <div className="message-meta">
              <span>{ticket.customer}</span>
              <span>Today, 9:14 AM</span>
            </div>
            Hi team, we noticed an issue while working in the account today. Could you
            take a look and let us know what we should do next?
          </div>
          <div className="ticket-message mine">
            <div className="message-meta">
              <span>
                {ticket.assignee === 'Unassigned' ? 'Support team' : ticket.assignee}
              </span>
              <span>Today, 9:32 AM</span>
            </div>
            Thanks for letting us know. I’m checking the details now and will follow up
            with the next steps shortly.
          </div>
          <label className="form-field mt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Reply
            </span>
            <textarea className="textarea" placeholder="Write a reply to the customer…" />
          </label>
          <div className="mt-3 flex justify-end">
            <ActionButton
              onClick={() => notify('Reply added to the sample conversation.')}
            >
              Send reply <Send size={13} />
            </ActionButton>
          </div>
        </div>
      </div>

      <aside className="panel">
        <div className="panel-head">
          <span className="panel-title">Ticket properties</span>
        </div>
        <div className="panel-body flex flex-col gap-4">
          {[
            ['Priority', ticket.priority],
            ['Status', ticket.status],
            ['SLA state', ticket.sla],
            ['Assignee', ticket.assignee],
          ].map(([label, value]) => (
            <label className="form-field" key={label}>
              <span>{label}</span>
              <select className="select" defaultValue={value}>
                {[...optionsFor(label), value]
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
          ))}
          <div className="notice">
            First response due in <strong>22 minutes</strong>
            <br />
            Resolution target: 8 hours
          </div>
          <button
            className="button button-primary w-full"
            onClick={() => notify('Ticket properties updated in the local demo.')}
          >
            Save changes <Check size={13} />
          </button>
        </div>
      </aside>
    </div>
  )
}

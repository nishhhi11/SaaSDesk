import {
  ArrowRight,
  BookOpen,
  Building2,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock3,
  Flag,
  LifeBuoy,
  Mail,
  MessageSquare,
  ShieldCheck,
  Ticket,
  Timer,
  UsersRound,
  Workflow,
} from 'lucide-react'
import { tickets } from '@/lib/saasdesk-data'
import { ActionButton, Brand } from '@/components/shared/ui'

export function LandingPage({
  openWorkspace,
}: {
  openWorkspace: (page?: string) => void
}) {
  const modules = [
    [
      Ticket,
      'Ticket management',
      'Auto-numbered tickets, status lifecycle, assignment, search, filters and pagination.',
    ],
    [
      Mail,
      'Email to ticket',
      'Convert an inbound message into a tracked ticket with duplicate protection.',
    ],
    [
      MessageSquare,
      'Customer conversation',
      'One thread per ticket with sender identification and a complete activity log.',
    ],
    [
      Timer,
      'SLA tracking',
      'First-response deadlines, live remaining time, at-risk warnings and breach detection.',
    ],
    [
      BookOpen,
      'Knowledge base',
      'Searchable help articles that agents can draft and publish for customers.',
    ],
    [
      ChartNoAxesCombined,
      'Reports & analytics',
      'Volume trends, priority mix, agent workload and SLA compliance.',
    ],
  ] as const

  const roleCards = [
    [
      Building2,
      'Customer',
      'Raise tickets, follow the conversation, track status and search the knowledge base.',
    ],
    [
      UsersRound,
      'Support agent',
      'Work the queue, reply, set status and priority, assign tickets and publish help articles.',
    ],
    [
      Flag,
      'Support head',
      'See every ticket, agent workload and SLA performance, with team-level reporting.',
    ],
    [
      ShieldCheck,
      'Administrator',
      'Own accounts, roles, customer records, priority levels, SLA targets and automation settings.',
    ],
  ] as const

  return (
    <main className="site-shell">
      <header className="public-nav">
        <Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#modules">Modules</a>
          <a href="#roles">Roles</a>
          <a href="#sla">SLA</a>
          <a href="#automation">Automation</a>
        </nav>
        <div className="flex items-center gap-2">
          <button
            className="text-link hidden text-sm font-semibold sm:inline"
            onClick={() => openWorkspace('Login')}
          >
            Sign in
          </button>
          <ActionButton onClick={() => openWorkspace('Create account')}>
            Create account
          </ActionButton>
        </div>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" /> Support operations
          </span>
          <h1>
            Every customer request, <span>one accountable desk.</span>
          </h1>
          <p className="hero-copy">
            SaaSDesk replaces the shared support inbox with tracked tickets: unique IDs,
            priority queues, first-response targets, a searchable knowledge base and
            reporting that management can actually trust.
          </p>
          <div className="hero-actions">
            <ActionButton
              onClick={() => openWorkspace('Submit a request')}
              icon={ArrowRight}
            >
              Submit a support request
            </ActionButton>
            <ActionButton
              variant="secondary"
              onClick={() => openWorkspace('Dashboard')}
            >
              Sign in to the desk
            </ActionButton>
          </div>
          <div className="hero-proof">
            <span className="proof-item">
              <CheckCircle2 size={14} /> 1,800 business customers
            </span>
            <span className="proof-item">
              <CheckCircle2 size={14} /> 14 support agents
            </span>
            <span className="proof-item">
              <CheckCircle2 size={14} /> Four permission levels
            </span>
          </div>
        </div>

        <div className="queue-card" aria-label="Support queue preview">
          <div className="queue-head">
            <div className="queue-head-left">
              <LifeBuoy size={15} color="#2457d6" /> Support queue
            </div>
            <span className="queue-count">4 need attention</span>
          </div>
          {tickets.slice(0, 4).map((t) => (
            <div className="queue-item" key={t.id}>
              <div>
                <div className="queue-id">
                  {t.id}
                  <span className={`pill ${t.priority === 'Critical' ? 'pill-blue' : ''}`}>
                    {t.priority}
                  </span>
                </div>
                <div className="queue-subject">{t.subject}</div>
              </div>
              <span className="queue-time">
                <Clock3 size={10} className="inline" />{' '}
                {t.sla === 'At risk' ? '22m left' : '1h 12m left'}
              </span>
            </div>
          ))}
          <div className="queue-foot">
            <div className="queue-stat">
              <strong>92%</strong>
              <span>SLA compliance (demo)</span>
            </div>
            <div className="queue-stat">
              <strong>48m</strong>
              <span>Avg first reply (demo)</span>
            </div>
            <div className="queue-stat">
              <strong>2</strong>
              <span>Breached (demo)</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-muted" id="modules">
        <div className="section-inner">
          <div className="section-heading">
            <span className="eyebrow">Six modules, one workflow</span>
            <h2>Built around the ticket, not the inbox.</h2>
            <p>
              Each module writes to the same records, so a reply, a priority change or a
              breach is visible everywhere it matters — to the customer, the agent and
              management.
            </p>
          </div>
          <div className="module-grid">
            {modules.map(([Icon, title, copy]) => (
              <article className="module-card" key={title}>
                <span className="icon-box">
                  <Icon size={16} />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="roles">
        <div className="section-inner">
          <div className="section-heading">
            <span className="eyebrow">Role-based access</span>
            <h2>Four roles, enforced on the data — not just the buttons.</h2>
          </div>
          <div className="role-grid">
            {roleCards.map(([Icon, title, copy]) => (
              <article className="role-card" key={title}>
                <span className="icon-box">
                  <Icon size={16} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted" id="sla">
        <div className="section-inner split-section">
          <div className="section-heading">
            <span className="eyebrow">Service levels</span>
            <h2>A clock on every ticket.</h2>
            <p>
              The demonstration configuration gives priority tickets a 120-minute
              first-response target and tracks the goal of 90% of tickets resolved within
              their applicable service levels. Deadlines are visible in the queue, and
              at-risk tickets are easy to spot before they breach.
            </p>
            <p>
              Compliance is shown with its reporting period and eligible ticket count, so
              the percentage can be checked by hand.
            </p>
          </div>
          <div className="sla-list">
            {[
              ['SLA met', 'First response recorded before the deadline.'],
              [
                'At risk',
                'Still unanswered and inside the final share of the target window.',
              ],
              ['Breached', 'The deadline passed with no response.'],
            ].map(([title, copy], i) => (
              <div className="sla-row" key={title}>
                <span className={`icon-box ${i === 0 ? 'pill-green' : ''}`}>
                  {i === 0 ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}
                </span>
                <div>
                  <strong className="text-sm">{title}</strong>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="automation">
        <div className="section-inner">
          <div className="event-card split-section">
            <div>
              <span className="eyebrow">Automation layer</span>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                Structured events, ready for n8n.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                SaaSDesk emits versioned JSON for important ticket events and exposes
                authenticated endpoints that a workflow can call back into.
              </p>
              <span className="pill pill-green mt-3">Workflow-ready event model</span>
            </div>
            <div>
              <div className="queue-head-left mb-2 text-[12px] font-semibold uppercase tracking-wider text-slate-500">
                <Workflow size={14} /> Outbound events
              </div>
              {[
                'ticket.created',
                'ticket.assigned',
                'sla.at_risk',
                'sla.breached',
                'ticket.status_changed',
                'support.daily_report',
              ].map((event) => (
                <div className="event-line" key={event}>
                  → &nbsp;{event}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="cta-panel">
          <h2>Give every request an owner and a deadline.</h2>
          <p>
            Create an account to raise a ticket, or sign in to the desk if your team
            already works here.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <ActionButton
              variant="secondary"
              onClick={() => openWorkspace('Dashboard')}
            >
              Create a customer account <ArrowRight size={13} />
            </ActionButton>
            <ActionButton onClick={() => openWorkspace('Dashboard')}>
              Sign in
            </ActionButton>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="flex items-center gap-2">
          <Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <span>Customer support ticketing</span>
        </div>
        <span>Academic prototype · sample records · not connected to a live inbox</span>
      </footer>
    </main>
  )
}

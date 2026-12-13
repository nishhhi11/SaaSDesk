'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, LogOut, Menu, X } from 'lucide-react'
import type { TicketView } from '@backend/types/database'
import { navGroups } from '@/lib/saasdesk-data'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { ROLES, type SaaSRole } from '@/types/saasdesk'
import { Brand, renderNavIcon } from '@/components/shared/ui'
import { LandingPage } from '@/components/landing/landing-page'
import { WorkspacePage } from '@/components/workspace/workspace-page'
import { RequestForm } from '@/components/tickets/request-form'
import { AuthPage } from '@/components/auth/auth-page'

interface SessionUser {
  id: string
  email: string
  fullName: string
  role: 'customer' | 'support_agent' | 'support_head' | 'admin'
  uiRole: SaaSRole
  isActive: boolean
}

const AUTH_PAGES = ['Login', 'Create account', 'Forgot password', 'Reset password']

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase() || 'SD'
}

export default function SaaSDesk() {
  const [page, setPage] = useState('Home')
  const [role, setRole] = useState<SaaSRole>('Customer')
  const [authUser, setAuthUser] = useState<SessionUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [alerts, setAlerts] = useState<
    Array<{ id: string; title: string; subtitle: string; badge: string }>
  >([])

  const loadAlerts = async (currentRole: SaaSRole) => {
    try {
      const res = await fetch('/api/tickets', { cache: 'no-store' })
      if (!res.ok) return
      const data = (await res.json()) as { tickets: TicketView[] }
      const list = data.tickets ?? []
      if (currentRole === 'Customer') {
        setAlerts(
          list.slice(0, 5).map((t) => ({
            id: t.ticket_code,
            title: `${t.ticket_code} · ${t.status}`,
            subtitle: t.subject,
            badge: t.sla_state,
          })),
        )
      } else {
        const attention = list.filter(
          (t) =>
            t.sla_state === 'Breached' ||
            t.sla_state === 'At risk' ||
            (!t.assigned_to && t.status !== 'Resolved' && t.status !== 'Closed'),
        )
        setAlerts(
          attention.slice(0, 6).map((t) => ({
            id: t.ticket_code,
            title: `${t.ticket_code} · ${t.subject}`,
            subtitle: `${t.priority} · ${t.assignee_name}`,
            badge: t.sla_state === 'On track' ? 'Unassigned' : t.sla_state,
          })),
        )
      }
    } catch {
      // ignore alert polling failure
    }
  }

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3000)
  }

  const refreshSession = async (): Promise<SessionUser | null> => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (!res.ok) {
        setAuthUser(null)
        return null
      }
      const data = (await res.json()) as { user: SessionUser | null }
      setAuthUser(data.user)
      if (data.user) {
        setRole(data.user.uiRole)
        void loadAlerts(data.user.uiRole)
      }
      return data.user
    } catch {
      setAuthUser(null)
      return null
    } finally {
      setAuthChecked(true)
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requestedPage = params.get('page')
    if (requestedPage && AUTH_PAGES.includes(requestedPage)) {
      setPage(requestedPage)
    }

    void refreshSession()

    const supabase = createSupabaseBrowserClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshSession()
    })

    return () => subscription.unsubscribe()
  }, [])

  const goTo = (next: string) => {
    if (next !== 'Home' && !AUTH_PAGES.includes(next) && !authUser) {
      setPage('Login')
      setSidebarOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setPage(next)
    setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signOut()
    setAuthUser(null)
    setRole('Customer')
    setPage('Home')
    setSidebarOpen(false)
    notify('Signed out.')
  }

  if (page === 'Home') {
    return (
      <LandingPage
        openWorkspace={(next = 'Dashboard') => {
          if (next === 'Sign in' || next === 'Login') {
            goTo('Login')
          } else if (next === 'Create account') {
            goTo('Create account')
          } else if (!authUser) {
            goTo('Login')
          } else {
            goTo(next)
          }
        }}
      />
    )
  }

  if (AUTH_PAGES.includes(page)) {
    return (
      <div className="workspace">
        <header className="app-header">
          <div className="header-left">
            <Brand onClick={() => goTo('Home')} />
            <span className="header-context">Customer support desk · Sign in</span>
          </div>
          <div className="header-right">
            <button
              className="button button-secondary"
              onClick={() => goTo('Home')}
            >
              Back to home
            </button>
          </div>
        </header>
        <main className="workspace-main">
          <div className="content-wrap">
            <AuthPage
              page={page}
              setPage={goTo}
              notify={notify}
              onAuthSuccess={async () => {
                const user = await refreshSession()
                if (user) {
                  setPage('Dashboard')
                }
              }}
            />
          </div>
        </main>
        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={16} color="#0b9b73" />
            {toast}
          </div>
        )}
      </div>
    )
  }

  if (!authChecked) {
    return (
      <div className="workspace">
        <main className="workspace-main">
          <div className="empty-state">Checking your session…</div>
        </main>
      </div>
    )
  }

  if (!authUser) {
    return (
      <div className="workspace">
        <main className="workspace-main">
          <div className="content-wrap">
            <AuthPage
              page="Login"
              setPage={goTo}
              notify={notify}
              onAuthSuccess={async () => {
                const user = await refreshSession()
                if (user) {
                  setPage('Dashboard')
                }
              }}
            />
          </div>
        </main>
      </div>
    )
  }

  const allowed =
    role === 'Customer'
      ? [
          ...navGroups[0].items.filter(([label]) =>
            ['Dashboard', 'Knowledge base'].includes(label),
          ),
          ['My tickets', 'Ticket'] as [string, string],
        ]
      : role === 'Support agent'
        ? [
            ...navGroups[0].items.filter(([label]) =>
              [
                'Dashboard',
                'All tickets',
                'SLA monitoring',
                'Knowledge base',
                'Article management',
              ].includes(label),
            ),
            ['Assigned tickets', 'Ticket'] as [string, string],
          ]
        : role === 'Support head'
          ? navGroups[0].items.filter(([label]) =>
              [
                'Dashboard',
                'All tickets',
                'SLA monitoring',
                'Reports',
                'Agent performance',
                'Knowledge base',
                'Article management',
              ].includes(label),
            )
          : navGroups[0].items

  return (
    <div className="workspace">
      <header className="app-header">
        <div className="header-left">
          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Brand onClick={() => goTo('Dashboard')} />
          <span className="header-context">Customer support desk · {role}</span>
        </div>
        <div className="header-right relative">
          <button
            className="relative rounded p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Notifications"
            onClick={() => {
              void loadAlerts(role)
              setAlertsOpen((prev) => !prev)
            }}
          >
            <Bell size={16} />
            {alerts.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold text-white">
                {alerts.length}
              </span>
            )}
          </button>
          {alertsOpen && (
            <div className="absolute top-11 right-0 z-30 w-80 rounded-xl border border-[var(--border)] bg-white p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-[var(--border)] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {role === 'Customer' ? 'Recent ticket updates' : 'SLA & queue alerts'}
                </span>
                <button
                  className="text-xs text-slate-400 hover:text-slate-600"
                  onClick={() => setAlertsOpen(false)}
                >
                  Close
                </button>
              </div>
              {alerts.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">
                  You’re all caught up — no SLA alerts.
                </p>
              ) : (
                <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
                  {alerts.map((a) => (
                    <button
                      key={a.id}
                      className="flex items-start justify-between gap-2 rounded-lg p-2 text-left hover:bg-slate-50"
                      onClick={() => {
                        setAlertsOpen(false)
                        goTo(`Ticket ${a.id}`)
                      }}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--navy)]">
                          {a.title}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {a.subtitle}
                        </div>
                      </div>
                      <span className="pill shrink-0 text-[10px]">{a.badge}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="user-block">
            <div className="user-copy">
              {authUser.fullName}
              <small>{role}</small>
            </div>
            <span className="avatar">{getInitials(authUser.fullName)}</span>
          </div>
          <button
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Sign out"
            onClick={handleSignOut}
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <div className="workspace-body">
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-label">
            {role === 'Customer' ? 'My account' : 'Workspace'}
          </div>
          {allowed.map(([label, icon]) => (
            <button
              key={label}
              className={`side-link ${page === label ? 'active' : ''}`}
              onClick={() => goTo(label)}
            >
              {renderNavIcon(icon)}
              {label}
            </button>
          ))}
          {role === 'Administrator' && (
            <>
              <div className="sidebar-label">Administration</div>
              {navGroups[1].items.map(([label, icon]) => (
                <button
                  key={label}
                  className={`side-link ${page === label ? 'active' : ''}`}
                  onClick={() => goTo(label)}
                >
                  {renderNavIcon(icon)}
                  {label}
                </button>
              ))}
            </>
          )}
          <div className="side-spacer" />
          {process.env.NODE_ENV === 'development' && authUser.role === 'admin' && (
            <div className="mb-3 px-2">
              <label htmlFor="role-switch" className="sidebar-label block px-1">
                Preview as role
              </label>
              <select
                id="role-switch"
                className="role-select w-full"
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as SaaSRole
                  setRole(nextRole)
                  setAlertsOpen(false)
                  void loadAlerts(nextRole)
                  goTo('Dashboard')
                }}
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
          )}
          <div className="sidebar-bottom">Authenticated as {authUser.uiRole}</div>
        </aside>

        <main className="workspace-main">
          <div className="content-wrap">
            <WorkspacePage
              page={page}
              role={role}
              userName={authUser.fullName}
              userEmail={authUser.email}
              isAdmin={authUser.role === 'admin'}
              setPage={goTo}
              notify={notify}
              onTicket={(id) => goTo(`Ticket ${id}`)}
            />
          </div>
        </main>
      </div>

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#0b9b73" />
          {toast}
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>New support ticket</h2>
              <button onClick={() => setModal(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div className="modal-content">
              <RequestForm
                notify={(message) => {
                  notify(message)
                  setModal(false)
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCircle2, LogOut, Menu, X } from 'lucide-react'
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
        <div className="header-right">
          <button
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Notifications"
            onClick={() => notify('You’re all caught up.')}
          >
            <Bell size={16} />
          </button>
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
          {authUser.role === 'admin' && (
            <div className="mb-3 px-2">
              <label htmlFor="role-switch" className="sidebar-label block px-1">
                Preview as role
              </label>
              <select
                id="role-switch"
                className="role-select w-full"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as SaaSRole)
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

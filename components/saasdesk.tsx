'use client'

import { useState } from 'react'
import { Bell, CheckCircle2, LogOut, Menu, X } from 'lucide-react'
import { navGroups } from '@/lib/saasdesk-data'
import { ROLES } from '@/lib/types/saasdesk'
import { Brand, renderNavIcon } from '@/components/shared/ui'
import { LandingPage } from '@/components/landing/landing-page'
import { WorkspacePage } from '@/components/workspace/workspace-page'
import { RequestForm } from '@/components/tickets/request-form'

export default function SaaSDesk() {
  const [page, setPage] = useState('Home')
  const [role, setRole] = useState('Administrator')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(false)

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3000)
  }

  const goTo = (next: string) => {
    setPage(next)
    setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (page === 'Home') {
    return (
      <LandingPage
        openWorkspace={(next = 'Dashboard') =>
          goTo(next === 'Sign in' ? 'Login' : next)
        }
      />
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
              {role === 'Administrator'
                ? 'Nishi Chopda'
                : role === 'Customer'
                  ? 'Nadia Fischer'
                  : 'Meera Nair'}
              <small>{role}</small>
            </div>
            <span className="avatar">
              {role === 'Administrator' ? 'NC' : role === 'Customer' ? 'NF' : 'MN'}
            </span>
          </div>
          <button
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Sign out"
            onClick={() => goTo('Home')}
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
          <div className="mb-3 px-2">
            <label htmlFor="role-switch" className="sidebar-label block px-1">
              Preview as role
            </label>
            <select
              id="role-switch"
              className="role-select w-full"
              value={role}
              onChange={(e) => {
                setRole(e.target.value)
                goTo('Dashboard')
              }}
            >
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="sidebar-bottom">Demonstration workspace</div>
        </aside>

        <main className="workspace-main">
          <div className="content-wrap">
            <WorkspacePage
              page={page}
              role={role}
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

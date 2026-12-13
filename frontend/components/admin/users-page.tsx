'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import type { ProfileRow, UserRole } from '@backend/types/database'
import { DB_ROLE_TO_UI, UI_ROLE_TO_DB } from '@backend/auth/roles'
import { ROLES, type SaaSRole } from '@/types/saasdesk'
import { ActionButton } from '@/components/shared/ui'

export function UsersPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [users, setUsers] = useState<ProfileRow[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All roles')
  const [creating, setCreating] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newRole, setNewRole] = useState<SaaSRole>('Support agent')
  const [saving, setSaving] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/users', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { users: ProfileRow[] }
        setUsers(data.users ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const filtered = useMemo(
    () =>
      users.filter((u) => {
        const uiRole = DB_ROLE_TO_UI[u.role]
        const matchesQuery = `${u.full_name} ${u.email}`
          .toLowerCase()
          .includes(query.toLowerCase())
        const matchesRole = roleFilter === 'All roles' || uiRole === roleFilter
        return matchesQuery && matchesRole
      }),
    [users, query, roleFilter],
  )

  const handleUpdate = async (
    userId: string,
    patch: { role?: UserRole; is_active?: boolean },
  ) => {
    const res = await fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      notify(data.error || 'Could not update user.')
      return
    }
    notify('User account updated.')
    await loadUsers()
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role: UI_ROLE_TO_DB[newRole],
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not create account.')
        return
      }
      setFullName('')
      setEmail('')
      setPassword('')
      setNewRole('Support agent')
      setCreating(false)
      notify(`Created ${newRole} account.`)
      await loadUsers()
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="panel">
        <div className="toolbar">
          <label className="search-wrap">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search by name or email…"
              aria-label="Search users"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            className="select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
          >
            <option>All roles</option>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <ActionButton onClick={() => setCreating(true)} icon={Plus}>
            Create account
          </ActionButton>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Person</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const uiRole = DB_ROLE_TO_UI[u.role]
                return (
                  <tr key={u.id}>
                    <td className="table-primary">
                      {u.full_name}
                      <small className="mt-1 block font-normal text-slate-400">
                        {u.email}
                      </small>
                    </td>
                    <td>
                      <select
                        className="select"
                        value={uiRole}
                        onChange={(e) =>
                          void handleUpdate(u.id, {
                            role: UI_ROLE_TO_DB[e.target.value as SaaSRole],
                          })
                        }
                        aria-label={`Role for ${u.full_name}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="select"
                        value={u.is_active ? 'Active' : 'Suspended'}
                        onChange={(e) =>
                          void handleUpdate(u.id, {
                            is_active: e.target.value !== 'Suspended',
                          })
                        }
                        aria-label={`Status for ${u.full_name}`}
                      >
                        <option>Active</option>
                        <option>Suspended</option>
                      </select>
                    </td>
                    <td>
                      {new Date(u.created_at).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td>{uiRole}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-state">No users match your search.</div>
          )}
          {loading && <div className="empty-state">Loading users…</div>}
        </div>
      </div>

      {creating && (
        <div className="modal-backdrop" onClick={() => setCreating(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Create staff or customer account</h2>
              <button onClick={() => setCreating(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <form
              className="modal-content flex flex-col gap-3"
              onSubmit={handleCreateUser}
            >
              <label className="form-field">
                <span>Full name</span>
                <input
                  className="input"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
              <label className="form-field">
                <span>Email</span>
                <input
                  className="input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <div className="form-grid">
                <label className="form-field">
                  <span>Role</span>
                  <select
                    className="select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as SaaSRole)}
                  >
                    {ROLES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Temporary password</span>
                  <input
                    className="input"
                    type="password"
                    minLength={6}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setCreating(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving ? 'Creating…' : 'Create account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

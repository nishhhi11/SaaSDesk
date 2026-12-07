'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { ProfileRow, UserRole } from '@backend/types/database'
import { DB_ROLE_TO_UI, UI_ROLE_TO_DB } from '@backend/auth/roles'
import { ROLES, type SaaSRole } from '@/types/saasdesk'

export function UsersPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [users, setUsers] = useState<ProfileRow[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All roles')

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

  return (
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
  )
}

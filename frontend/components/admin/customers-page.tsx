'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import type { CustomerRow } from '@backend/types/database'
import { formatShortDate, requestJson } from '@/lib/format'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function CustomersPage({
  notify,
  isAdmin = false,
}: {
  notify: (message: string) => void
  isAdmin?: boolean
}) {
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<CustomerRow | null>(null)
  const [creating, setCreating] = useState(false)

  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const { ok, data } = await requestJson<{ customers: CustomerRow[] }>('/api/customers')
      if (ok) setCustomers(data.customers ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCustomers()
  }, [loadCustomers])

  const filtered = useMemo(
    () =>
      customers.filter((c) =>
        `${c.contact_name} ${c.email} ${c.company_name}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [customers, query],
  )

  const openCreate = () => {
    setEditing(null)
    setContactName('')
    setEmail('')
    setCompanyName('')
    setPhone('')
    setCreating(true)
  }

  const openEdit = (c: CustomerRow) => {
    setCreating(false)
    setEditing(c)
    setContactName(c.contact_name)
    setEmail(c.email)
    setCompanyName(c.company_name)
    setPhone(c.phone || '')
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { ok, data } = await requestJson<{ error?: string }>(
        editing ? `/api/customers/${editing.id}` : '/api/customers',
        {
          method: editing ? 'PATCH' : 'POST',
          body: {
            contact_name: contactName,
            email,
            company_name: companyName,
            phone: phone || undefined,
          },
        },
      )
      if (!ok) {
        notify(data.error || 'Could not save customer.')
        return
      }
      notify(editing ? 'Customer updated.' : 'Customer added.')
      setEditing(null)
      setCreating(false)
      await loadCustomers()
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
              placeholder="Search by name, email or company…"
              aria-label="Search customers"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {isAdmin && (
            <ActionButton onClick={openCreate} icon={Plus}>
              Add customer
            </ActionButton>
          )}
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="table-primary">
                    {c.contact_name}
                    <small className="mt-1 block font-normal text-slate-400">
                      {c.email}
                    </small>
                  </td>
                  <td>{c.company_name}</td>
                  <td>{c.phone || '—'}</td>
                  <td>
                    <StatusPill>Active</StatusPill>
                  </td>
                  <td>{formatShortDate(c.created_at)}</td>
                  <td>
                    {isAdmin ? (
                      <button
                        className="text-link text-[var(--primary)]"
                        onClick={() => openEdit(c)}
                      >
                        Edit
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="empty-state">No customers match your search.</div>
          )}
          {loading && <div className="empty-state">Loading customers…</div>}
        </div>
      </div>

      {(creating || editing) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setCreating(false)
            setEditing(null)
          }}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{editing ? 'Edit customer' : 'Add customer'}</h2>
              <button
                onClick={() => {
                  setCreating(false)
                  setEditing(null)
                }}
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <form className="modal-content flex flex-col gap-3" onSubmit={handleSave}>
              <label className="form-field">
                <span>Contact name</span>
                <input
                  className="input"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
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
              <label className="form-field">
                <span>Company</span>
                <input
                  className="input"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </label>
              <label className="form-field">
                <span>Phone (optional)</span>
                <input
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => {
                    setCreating(false)
                    setEditing(null)
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

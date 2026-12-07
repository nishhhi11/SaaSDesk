import { Search } from 'lucide-react'
import { customers } from '@/lib/saasdesk-data'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function CustomersPage() {
  return (
    <div className="panel">
      <div className="toolbar">
        <label className="search-wrap">
          <Search size={14} />
          <input
            className="input"
            placeholder="Search by name, email or company…"
            aria-label="Search customers"
          />
        </label>
        <ActionButton>Search</ActionButton>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Company</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c, i) => (
              <tr key={c.email}>
                <td className="table-primary">
                  {c.name}
                  <small className="mt-1 block font-normal text-slate-400">
                    {c.email}
                  </small>
                </td>
                <td>{c.company}</td>
                <td>{c.plan}</td>
                <td>
                  <StatusPill>{c.status}</StatusPill>
                </td>
                <td>{i === 0 ? '07 Dec 2026' : '20 Sep 2026'}</td>
                <td>
                  <button className="text-link text-[var(--primary)]">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { Search } from 'lucide-react'
import { agents } from '@/lib/saasdesk-data'
import { ROLES } from '@/lib/types/saasdesk'
import { ActionButton } from '@/components/shared/ui'

export function UsersPage({
  notify,
}: {
  notify: (message: string) => void
}) {
  const team = [
    {
      name: 'Nishi Chopda',
      email: 'nishichopda.11@gmail.com',
      role: 'Administrator',
    },
    ...agents.map((a, i) => ({
      name: a.name,
      email: `${a.name.toLowerCase().replace(' ', '.')}@saasdesk.example`,
      role: i === 0 ? 'Support head' : 'Support agent',
    })),
  ]

  return (
    <div className="panel">
      <div className="toolbar">
        <label className="search-wrap">
          <Search size={14} />
          <input
            className="input"
            placeholder="Search by name or email…"
            aria-label="Search users"
          />
        </label>
        <select className="select">
          <option>All roles</option>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <ActionButton>Search</ActionButton>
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
            {team.map((u, i) => (
              <tr key={u.email}>
                <td className="table-primary">
                  {u.name}
                  <small className="mt-1 block font-normal text-slate-400">
                    {u.email}
                  </small>
                </td>
                <td>
                  <select
                    className="select"
                    defaultValue={u.role}
                    onChange={() => notify('Role updated in the sample interface.')}
                    aria-label={`Role for ${u.name}`}
                  >
                    {ROLES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="select"
                    defaultValue="Active"
                    aria-label={`Status for ${u.name}`}
                  >
                    <option>Active</option>
                    <option>Suspended</option>
                  </select>
                </td>
                <td>{i === 0 ? '07 Dec 2026' : '09 Aug 2026'}</td>
                <td>{i === 0 ? 'Administrator' : 'No login · Demo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

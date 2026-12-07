import { Check } from 'lucide-react'
import { ActionButton } from '@/components/shared/ui'

export function ConfigurationPage({
  title,
  description,
  rows,
  notify,
}: {
  title: string
  description: string
  rows: string[]
  notify: (message: string) => void
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <div className="panel-title">{title}</div>
          <div className="panel-subtitle">{description}</div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Priority</th>
              <th>First response (min)</th>
              <th>Resolution (min)</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r}>
                <td className="table-primary">{r}</td>
                <td>
                  <input
                    className="input w-20"
                    defaultValue={[120, 120, 240, 480][i]}
                    type="number"
                  />
                </td>
                <td>
                  <input
                    className="input w-20"
                    defaultValue={[480, 1440, 2880, 4320][i]}
                    type="number"
                  />
                </td>
                <td>
                  {
                    [
                      'Service unavailable for the customer’s organisation',
                      'Work is blocked but a workaround may exist',
                      'Degraded experience, no hard blocker',
                      'Question, request or cosmetic issue',
                    ][i]
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel-body flex justify-end">
        <ActionButton
          onClick={() => notify(`${title} saved in the demonstration interface.`)}
        >
          Save configuration <Check size={13} />
        </ActionButton>
      </div>
    </div>
  )
}

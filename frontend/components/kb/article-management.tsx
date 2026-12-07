import { agents, articles } from '@/lib/saasdesk-data'
import { StatusPill } from '@/components/shared/ui'

export function ArticleManagement({
  notify,
}: {
  notify: (message: string) => void
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <span className="panel-title">All articles</span>
        <span className="panel-subtitle">10 published · 2 draft</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Article</th>
              <th>Category</th>
              <th>Status</th>
              <th>Author</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a, i) => (
              <tr key={a.title}>
                <td className="table-primary">
                  {a.title}
                  <small className="mt-1 block font-normal text-slate-400">
                    {i * 23} views
                  </small>
                </td>
                <td>{a.category}</td>
                <td>
                  <StatusPill>{i < 2 ? 'Draft' : 'Published'}</StatusPill>
                </td>
                <td>{agents[i % agents.length].name}</td>
                <td>07 Dec 2026</td>
                <td>
                  <button
                    className="text-link font-semibold text-[var(--primary)]"
                    onClick={() =>
                      notify(
                        i < 2
                          ? 'Article published for customers.'
                          : 'Article saved as a draft.',
                      )
                    }
                  >
                    {i < 2 ? 'Publish' : 'Unpublish'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

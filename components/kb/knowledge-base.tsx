import { Search } from 'lucide-react'
import { articles } from '@/lib/saasdesk-data'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function KnowledgeBase({
  query,
  setQuery,
  onArticle,
}: {
  query: string
  setQuery: (value: string) => void
  onArticle: () => void
}) {
  const list = articles.filter((a) =>
    `${a.title} ${a.category} ${a.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <>
      <div className="panel mb-4">
        <div className="toolbar">
          <label className="search-wrap">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search articles by keyword…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search help articles"
            />
          </label>
          <ActionButton onClick={onArticle}>Search</ActionButton>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          'All topics',
          'Account issues',
          'Billing support',
          'Technical issues',
          'Login problems',
          'General support',
        ].map((s, i) => (
          <button
            className={`pill ${i === 0 ? 'pill-blue' : ''}`}
            key={s}
            onClick={() => setQuery(i ? s : '')}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="article-grid">
        {list.map((a) => (
          <button
            className="article-card text-left"
            onClick={onArticle}
            key={a.title}
          >
            <StatusPill>{a.category}</StatusPill>
            <h3>{a.title}</h3>
            <p>{a.description}</p>
            <div className="mt-3 flex justify-between text-[11px] text-slate-400">
              <span>Updated 07 Dec 2026</span>
              <span>Read article →</span>
            </div>
          </button>
        ))}
      </div>
      {!list.length && (
        <div className="empty-state">No help articles match your search.</div>
      )}
    </>
  )
}

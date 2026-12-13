'use client'

import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { KbArticleView } from '@backend/types/database'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function KnowledgeBase({
  query,
  setQuery,
}: {
  query: string
  setQuery: (value: string) => void
}) {
  const [articles, setArticles] = useState<KbArticleView[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('All topics')
  const [activeArticle, setActiveArticle] = useState<KbArticleView | null>(null)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/kb', { cache: 'no-store' })
        if (res.ok) {
          const data = (await res.json()) as { articles: KbArticleView[] }
          setArticles((data.articles ?? []).filter((a) => a.is_published))
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const list = articles.filter((a) => {
    const matchesCategory =
      selectedCategory === 'All topics' ||
      a.category.toLowerCase() === selectedCategory.toLowerCase()
    const matchesQuery = `${a.title} ${a.category} ${a.content}`
      .toLowerCase()
      .includes(query.toLowerCase())
    return matchesCategory && matchesQuery
  })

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
          <ActionButton
            onClick={() => {
              if (list[0]) setActiveArticle(list[0])
            }}
          >
            Search
          </ActionButton>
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
        ].map((s) => (
          <button
            className={`pill ${selectedCategory === s ? 'pill-blue' : ''}`}
            key={s}
            onClick={() => setSelectedCategory(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty-state">Loading articles…</div>
      ) : (
        <div className="article-grid">
          {list.map((a) => (
            <button
              className="article-card text-left"
              onClick={() => setActiveArticle(a)}
              key={a.id}
            >
              <StatusPill>{a.category}</StatusPill>
              <h3>{a.title}</h3>
              <p>{a.content.slice(0, 110)}</p>
              <div className="mt-3 flex justify-between text-[11px] text-slate-400">
                <span>
                  Updated{' '}
                  {new Date(a.updated_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span>Read article →</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {!loading && !list.length && (
        <div className="empty-state">No help articles match your search.</div>
      )}

      {activeArticle && (
        <div
          className="modal-backdrop"
          onClick={() => setActiveArticle(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{activeArticle.title}</h2>
              <button
                onClick={() => setActiveArticle(null)}
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <div className="modal-content flex flex-col gap-3">
              <StatusPill>{activeArticle.category}</StatusPill>
              <div className="notice">{activeArticle.content}</div>
              <div className="modal-actions">
                <button
                  className="button button-primary"
                  onClick={() => setActiveArticle(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

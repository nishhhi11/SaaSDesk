'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { KbArticleView } from '@backend/types/database'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function ArticleManagement({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [articles, setArticles] = useState<KbArticleView[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('General support')
  const [content, setContent] = useState('')
  const [isPublished, setIsPublished] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadArticles = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/kb', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { articles: KbArticleView[] }
        setArticles(data.articles ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadArticles()
  }, [loadArticles])

  const toggleStatus = async (article: KbArticleView) => {
    const nextPublished = !article.is_published
    const res = await fetch(`/api/kb/${article.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: nextPublished }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      notify(data.error || 'Could not update article.')
      return
    }
    notify(
      nextPublished
        ? 'Article published for customers.'
        : 'Article saved as a draft.',
    )
    await loadArticles()
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/kb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          content,
          is_published: isPublished,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not create article.')
        return
      }
      setTitle('')
      setContent('')
      setIsPublished(false)
      setCreating(false)
      notify('Article created.')
      await loadArticles()
    } finally {
      setSaving(false)
    }
  }

  const publishedCount = articles.filter((a) => a.is_published).length
  const draftCount = articles.filter((a) => !a.is_published).length

  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <div>
            <span className="panel-title">All articles</span>
            <span className="panel-subtitle ml-3">
              {publishedCount} published · {draftCount} draft
            </span>
          </div>
          <ActionButton onClick={() => setCreating(true)} icon={Plus}>
            New article
          </ActionButton>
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
              {articles.map((a) => (
                <tr key={a.id}>
                  <td className="table-primary">{a.title}</td>
                  <td>{a.category}</td>
                  <td>
                    <StatusPill>
                      {a.is_published ? 'Published' : 'Draft'}
                    </StatusPill>
                  </td>
                  <td>{a.author_name}</td>
                  <td>
                    {new Date(a.updated_at).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td>
                    <button
                      className="text-link font-semibold text-[var(--primary)]"
                      onClick={() => void toggleStatus(a)}
                    >
                      {a.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading articles…</div>}
        </div>
      </div>

      {creating && (
        <div className="modal-backdrop" onClick={() => setCreating(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>New knowledge base article</h2>
              <button onClick={() => setCreating(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <form
              className="modal-content flex flex-col gap-3"
              onSubmit={handleCreate}
            >
              <label className="form-field">
                <span>Title</span>
                <input
                  className="input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <div className="form-grid">
                <label className="form-field">
                  <span>Category</span>
                  <select
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option>General support</option>
                    <option>Account issues</option>
                    <option>Billing support</option>
                    <option>Technical issues</option>
                    <option>Login problems</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Status</span>
                  <select
                    className="select"
                    value={isPublished ? 'Published' : 'Draft'}
                    onChange={(e) =>
                      setIsPublished(e.target.value === 'Published')
                    }
                  >
                    <option>Draft</option>
                    <option>Published</option>
                  </select>
                </label>
              </div>
              <label className="form-field">
                <span>Article body</span>
                <textarea
                  className="textarea"
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </label>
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
                  {saving ? 'Saving…' : 'Create article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

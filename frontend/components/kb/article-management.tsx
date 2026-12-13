'use client'

import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import type { KbArticleView } from '@backend/types/database'
import { ActionButton, StatusPill } from '@/components/shared/ui'

export function ArticleManagement({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [articles, setArticles] = useState<KbArticleView[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState<KbArticleView | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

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

  const openCreateModal = () => {
    setEditingArticle(null)
    setTitle('')
    setCategory('General support')
    setContent('')
    setIsPublished(false)
    setModalOpen(true)
  }

  const openEditModal = (article: KbArticleView) => {
    setEditingArticle(article)
    setTitle(article.title)
    setCategory(article.category)
    setContent(article.content)
    setIsPublished(article.is_published)
    setModalOpen(true)
  }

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingArticle ? `/api/kb/${editingArticle.id}` : '/api/kb'
      const method = editingArticle ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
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
        notify(data.error || 'Could not save article.')
        return
      }
      setModalOpen(false)
      setEditingArticle(null)
      notify(editingArticle ? 'Article updated.' : 'Article created.')
      await loadArticles()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (article: KbArticleView) => {
    setDeletingId(article.id)
    try {
      const res = await fetch(`/api/kb/${article.id}`, {
        method: 'DELETE',
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        notify(data.error || 'Could not delete article.')
        return
      }
      notify(`Article "${article.title}" removed.`)
      await loadArticles()
    } finally {
      setDeletingId(null)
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
          <ActionButton onClick={openCreateModal} icon={Plus}>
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
                    <div className="flex items-center gap-3">
                      <button
                        className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[var(--primary)]"
                        onClick={() => openEditModal(a)}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        className="text-link font-semibold text-[var(--primary)]"
                        onClick={() => void toggleStatus(a)}
                      >
                        {a.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        className="inline-flex items-center gap-1 font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                        disabled={deletingId === a.id}
                        onClick={() => void handleDelete(a)}
                      >
                        <Trash2 size={12} /> {deletingId === a.id ? 'Removing…' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="empty-state">Loading articles…</div>}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>
                {editingArticle
                  ? 'Edit knowledge base article'
                  : 'New knowledge base article'}
              </h2>
              <button onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <form
              className="modal-content flex flex-col gap-3"
              onSubmit={handleSave}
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
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving…'
                    : editingArticle
                      ? 'Save changes'
                      : 'Create article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

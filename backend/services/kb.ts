import { createSupabaseAdminClient } from '@backend/supabase/admin'
import type { AuthenticatedUser } from '@backend/auth/session'
import type { KbArticleRow, KbArticleView, ProfileRow } from '@backend/types/database'

async function enrichArticles(rows: KbArticleRow[]): Promise<KbArticleView[]> {
  if (rows.length === 0) return []
  const admin = createSupabaseAdminClient()
  const { data: profiles } = await admin
    .from('profiles')
    .select('id, full_name')

  const map = new Map<string, string>()
  ;((profiles ?? []) as Array<Pick<ProfileRow, 'id' | 'full_name'>>).forEach(
    (p) => map.set(p.id, p.full_name),
  )

  return rows.map((r) => ({
    ...r,
    author_name: (r.author_id && map.get(r.author_id)) || 'Support Team',
  }))
}

export async function listKbArticles(
  user: AuthenticatedUser,
): Promise<KbArticleView[]> {
  const admin = createSupabaseAdminClient()
  let query = admin
    .from('kb_articles')
    .select('id, title, content, category, author_id, is_published, created_at, updated_at')
    .order('updated_at', { ascending: false })

  if (user.role === 'customer') {
    query = query.eq('is_published', true)
  }

  const { data, error } = await query
  if (error) {
    throw new Error(error.message)
  }

  return enrichArticles((data ?? []) as KbArticleRow[])
}

export async function createKbArticle(
  user: AuthenticatedUser,
  input: {
    title: string
    category: string
    content: string
    is_published?: boolean
  },
): Promise<KbArticleView> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('kb_articles')
    .insert({
      title: input.title.trim(),
      category: input.category.trim(),
      content: input.content.trim(),
      is_published: Boolean(input.is_published),
      author_id: user.id,
    })
    .select('id, title, content, category, author_id, is_published, created_at, updated_at')
    .single<KbArticleRow>()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create article.')
  }

  const [enriched] = await enrichArticles([data])
  return enriched
}

export async function updateKbArticle(
  id: string,
  input: {
    title?: string
    category?: string
    content?: string
    is_published?: boolean
  },
): Promise<KbArticleView> {
  const admin = createSupabaseAdminClient()
  const { data, error } = await admin
    .from('kb_articles')
    .update({
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.category !== undefined
        ? { category: input.category.trim() }
        : {}),
      ...(input.content !== undefined ? { content: input.content.trim() } : {}),
      ...(input.is_published !== undefined
        ? { is_published: input.is_published }
        : {}),
    })
    .eq('id', id)
    .select('id, title, content, category, author_id, is_published, created_at, updated_at')
    .single<KbArticleRow>()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update article.')
  }

  const [enriched] = await enrichArticles([data])
  return enriched
}

export async function deleteKbArticle(id: string): Promise<void> {
  const admin = createSupabaseAdminClient()
  const { error } = await admin.from('kb_articles').delete().eq('id', id)

  if (error) {
    throw new Error(error.message || 'Failed to delete article.')
  }
}

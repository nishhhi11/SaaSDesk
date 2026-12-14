import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { jsonError } from '@backend/http/route-helpers'
import { createKbArticle, listKbArticles } from '@backend/services/kb'

export async function GET() {
  const auth = await requireRole(['customer', 'support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ articles: await listKbArticles(auth.user) })
  } catch (err) {
    return jsonError(err, 'Failed to load knowledge base articles.')
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response
  try {
    const body = (await request.json()) as { title?: string; category?: string; content?: string; is_published?: boolean }
    if (!body.title || body.title.trim().length < 3) {
      return NextResponse.json({ error: 'Article title must be at least 3 characters.' }, { status: 400 })
    }
    if (!body.category || !body.content) {
      return NextResponse.json({ error: 'Category and content are required.' }, { status: 400 })
    }
    const article = await createKbArticle(auth.user, {
      title: body.title,
      category: body.category,
      content: body.content,
      is_published: Boolean(body.is_published),
    })
    return NextResponse.json({ article }, { status: 201 })
  } catch (err) {
    return jsonError(err, 'Failed to create article.')
  }
}

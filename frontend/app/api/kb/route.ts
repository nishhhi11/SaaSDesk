import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createKbArticle, listKbArticles } from '@backend/services/kb'

export async function GET() {
  const auth = await requireRole([
    'customer',
    'support_agent',
    'support_head',
    'admin',
  ])
  if (auth.response) return auth.response

  try {
    const articles = await listKbArticles(auth.user)
    return NextResponse.json({ articles })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to load knowledge base articles.',
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const body = (await request.json()) as {
      title?: string
      category?: string
      content?: string
      is_published?: boolean
    }

    if (!body.title || body.title.trim().length < 3) {
      return NextResponse.json(
        { error: 'Article title must be at least 3 characters.' },
        { status: 400 },
      )
    }
    if (!body.category || !body.content) {
      return NextResponse.json(
        { error: 'Category and content are required.' },
        { status: 400 },
      )
    }

    const article = await createKbArticle(auth.user, {
      title: body.title,
      category: body.category,
      content: body.content,
      is_published: Boolean(body.is_published),
    })

    return NextResponse.json({ article }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to create article.',
      },
      { status: 500 },
    )
  }
}

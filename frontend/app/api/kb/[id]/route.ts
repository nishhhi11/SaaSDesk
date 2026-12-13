import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { deleteKbArticle, updateKbArticle } from '@backend/services/kb'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    const body = (await request.json()) as {
      title?: string
      category?: string
      content?: string
      is_published?: boolean
    }

    if (
      body.is_published !== undefined &&
      typeof body.is_published !== 'boolean'
    ) {
      return NextResponse.json(
        { error: 'Invalid is_published value.' },
        { status: 400 },
      )
    }

    const article = await updateKbArticle(id, body)
    return NextResponse.json({ article })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to update article.',
      },
      { status: 500 },
    )
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    await deleteKbArticle(id)
    return NextResponse.json({ deleted: true })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to delete article.',
      },
      { status: 500 },
    )
  }
}

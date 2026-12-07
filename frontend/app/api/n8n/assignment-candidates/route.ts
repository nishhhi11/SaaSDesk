import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { getAssignmentCandidates } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response

  try {
    const candidates = await getAssignmentCandidates()
    return NextResponse.json({ candidates })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to load assignment candidates.',
      },
      { status: 500 },
    )
  }
}

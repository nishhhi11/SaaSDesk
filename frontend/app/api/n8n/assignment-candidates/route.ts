import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { jsonError } from '@backend/http/route-helpers'
import { getAssignmentCandidates } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ candidates: await getAssignmentCandidates() })
  } catch (err) {
    return jsonError(err, 'Failed to load assignment candidates.')
  }
}

import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { jsonError } from '@backend/http/route-helpers'
import { runSlaScanForN8n } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response
  try {
    const body = (await request.json().catch(() => ({}))) as { dryRun?: boolean }
    return NextResponse.json(await runSlaScanForN8n({ dryRun: Boolean(body.dryRun) }))
  } catch (err) {
    return jsonError(err, 'Failed to run SLA scan.')
  }
}

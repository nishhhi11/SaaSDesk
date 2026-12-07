import { NextResponse } from 'next/server'
import { requireN8nSecret } from '@backend/auth/n8n'
import { runSlaScanForN8n } from '@backend/services/n8n-workflows'

export async function POST(request: Request) {
  const auth = requireN8nSecret(request)
  if (auth.response) return auth.response

  try {
    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean
    }

    const result = await runSlaScanForN8n({
      dryRun: Boolean(body.dryRun),
    })

    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to run SLA scan.',
      },
      { status: 500 },
    )
  }
}

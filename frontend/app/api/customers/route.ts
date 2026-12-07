import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { createCustomer, listCustomers } from '@backend/services/customers'
import { validateCustomerInput } from '@backend/validations/customers'

export async function GET() {
  const auth = await requireRole(['support_agent', 'support_head', 'admin'])
  if (auth.response) return auth.response

  try {
    const customers = await listCustomers()
    return NextResponse.json({ customers })
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to load customers.',
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const body = await request.json()
    const validation = validateCustomerInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid customer payload.' },
        { status: 400 },
      )
    }

    const customer = await createCustomer(validation.data)
    return NextResponse.json({ customer }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to create customer.',
      },
      { status: 500 },
    )
  }
}

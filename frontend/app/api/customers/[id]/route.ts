import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { updateCustomer } from '@backend/services/customers'
import { validateCustomerInput } from '@backend/validations/customers'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response

  try {
    const { id } = await context.params
    const body = await request.json()
    const validation = validateCustomerInput(body)
    if (validation.error || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid customer payload.' },
        { status: 400 },
      )
    }

    const customer = await updateCustomer(id, validation.data)
    return NextResponse.json({ customer })
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to update customer.',
      },
      { status: 500 },
    )
  }
}

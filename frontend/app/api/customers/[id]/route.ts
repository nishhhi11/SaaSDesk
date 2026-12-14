import { NextResponse } from 'next/server'
import { requireRole } from '@backend/auth/session'
import { jsonError } from '@backend/http/route-helpers'
import { updateCustomer } from '@backend/services/customers'
import { validateCustomerInput } from '@backend/validations/customers'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['admin'])
  if (auth.response) return auth.response
  try {
    const { id } = await context.params
    const validation = validateCustomerInput(await request.json())
    if (validation.error || !validation.data) {
      return NextResponse.json({ error: validation.error || 'Invalid customer payload.' }, { status: 400 })
    }
    return NextResponse.json({ customer: await updateCustomer(id, validation.data) })
  } catch (err) {
    return jsonError(err, 'Failed to update customer.')
  }
}

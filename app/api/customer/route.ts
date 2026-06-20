// app/api/customer/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { verifyToken } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const token = verifyToken(auth.replace('Bearer ', ''))
  if (!token || token.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { customerId, businessId, phone } = token as { customerId: string; businessId: string; role: 'customer'; phone: string }

  const customer = await db.findCustomerById(customerId)
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const business = await db.findBusinessById(businessId)
  if (!business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })

  const [pending, history, allBusinesses, totalSaved] = await Promise.all([
    db.findPendingRequest(customerId),
    db.getCustomerHistory(customerId),
    db.getCustomerAllBusinesses(phone),
    db.getTotalSaved(customerId),
  ])

  return NextResponse.json({
    customer,
    business: toPublicBusiness(business),
    pending,
    history,
    allBusinesses: allBusinesses.map(x => ({ ...x, business: x.business ? toPublicBusiness(x.business) : undefined })),
    totalSaved,
  })
}

export async function PATCH(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const token = verifyToken(auth.replace('Bearer ', ''))
  if (!token || token.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { customerId } = token as { customerId: string; role: 'customer' }
  const { name } = await req.json()
  if (!name || typeof name !== 'string' || name.trim().length < 1) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 })
  }

  const updated = await db.updateCustomer(customerId, { name: name.trim() })
  if (!updated) return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  return NextResponse.json({ customer: updated })
}
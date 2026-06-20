// app/api/customer/identify/route.ts
// No-OTP customer entry: mobile number only. If a customer record already
// exists for this business+phone, log them straight in. If new, name is
// required (collected on the same screen) and the record is created.
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { phone, businessId, name } = await req.json()

    const cleaned = String(phone || '').replace(/\D/g, '').slice(-10)
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      return NextResponse.json({ error: 'Enter a valid 10-digit mobile number' }, { status: 400 })
    }
    if (!businessId) {
      return NextResponse.json({ error: 'Missing business' }, { status: 400 })
    }

    const business = await db.findBusinessById(businessId)
    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    const existing = await db.findCustomerByPhone(cleaned, businessId)

    // New customer: name is required on this same screen.
    if (!existing && !name?.trim()) {
      return NextResponse.json({ error: 'NEW_CUSTOMER', isNew: true }, { status: 200 })
    }

    const customer = await db.findOrCreateCustomer(cleaned, businessId, name?.trim() || undefined)
    const token = signToken({ customerId: customer.id, phone: cleaned, businessId, role: 'customer' })

    return NextResponse.json({ token, customer, business: toPublicBusiness(business) })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
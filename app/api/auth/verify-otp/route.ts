// app/api/auth/verify-otp/route.ts  (customer scan flow)
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { phone, otp, role, businessId, name } = await req.json()
    const cleaned = String(phone).replace(/\D/g, '').slice(-10)

    const session = await db.verifyOtp(cleaned, otp, role)
    if (!session) {
      return NextResponse.json({ error: 'Invalid or expired OTP' }, { status: 401 })
    }

    if (role === 'customer' && businessId) {
      const customer = await db.findOrCreateCustomer(cleaned, businessId, name)
      const token = signToken({ customerId: customer.id, phone: cleaned, businessId, role: 'customer' })
      const business = await db.findBusinessById(businessId)
      return NextResponse.json({ token, customer, business: business ? toPublicBusiness(business) : null })
    }

    if (role === 'business') {
      return NextResponse.json({ error: 'Business accounts use email & password. Please sign in or register.' }, { status: 400 })
    }

    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
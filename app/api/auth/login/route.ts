// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { signToken, verifyPassword } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const identifier = String(body.identifier ?? body.email ?? '').trim()
    const password = body.password

    if (!identifier || !password) {
      return NextResponse.json({ error: 'Email / mobile and password are required' }, { status: 400 })
    }

    // Email keeps the @; a phone is reduced to its last 10 digits.
    const lookup = identifier.includes('@') ? identifier : identifier.replace(/\D/g, '').slice(-10)
    const business = db.findBusinessByEmailOrPhone(lookup)

    if (!business || !verifyPassword(password, business.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email/mobile or password' }, { status: 401 })
    }

    const token = signToken({ businessId: business.id, email: business.email, phone: business.phone, role: 'business' })
    return NextResponse.json({ token, business: toPublicBusiness(business) })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
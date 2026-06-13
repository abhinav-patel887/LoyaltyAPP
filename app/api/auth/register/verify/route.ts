// app/api/auth/register/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json()
    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and code are required' }, { status: 400 })
    }

    const mail = String(email).trim().toLowerCase()
    const session = db.verifyEmailOtp(mail, String(otp).trim())
    if (!session || !session.pending) {
      return NextResponse.json({ error: 'Invalid or expired code' }, { status: 401 })
    }

    const p = session.pending
    // Guard against a duplicate created between "start" and "verify"
    if (db.findBusinessByEmail(p.email) || db.findBusinessByPhone(p.phone)) {
      return NextResponse.json({ error: 'Account already exists. Please sign in.' }, { status: 409 })
    }

    const business = db.createBusiness({
      name: p.name,
      ownerName: p.ownerName,
      email: p.email,
      phone: p.phone,
      passwordHash: p.passwordHash,
      businessType: p.businessType,
      emailVerified: true,
      stampGoal: 3,
      minAmount: 200,
      rewardText: '₹200 off your next bill',
    })

    const token = signToken({ businessId: business.id, email: business.email, phone: business.phone, role: 'business' })
    return NextResponse.json({ token, business: toPublicBusiness(business) })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
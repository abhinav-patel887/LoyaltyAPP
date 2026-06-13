// app/api/auth/register/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, sendEmailOTP } from '@/lib/auth'

const isStrongPassword = (p: string) =>
  p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p)

export async function POST(req: NextRequest) {
  try {
    const { businessName, ownerName, mobile, businessType, email, password } = await req.json()

    if (!businessName?.trim() || !ownerName?.trim() || !email?.trim() || !mobile || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    const phone = String(mobile).replace(/\D/g, '').slice(-10)
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ error: 'Enter a valid 10-digit mobile number starting with 6–9' }, { status: 400 })
    }

    const mail = String(email).trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 })
    }

    if (!isStrongPassword(password)) {
      return NextResponse.json({ error: 'Password needs 8+ chars with upper, lower, a number and a symbol' }, { status: 400 })
    }

    if (db.findBusinessByEmail(mail)) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }
    if (db.findBusinessByPhone(phone)) {
      return NextResponse.json({ error: 'An account with this mobile number already exists' }, { status: 409 })
    }

    // Hold the signup data in the OTP session until the email code is verified.
    const session = db.createEmailOtp(mail, {
      name: businessName.trim(),
      ownerName: ownerName.trim(),
      email: mail,
      phone,
      passwordHash: hashPassword(password),
      businessType: businessType?.trim() || undefined,
    })

    const sent = await sendEmailOTP(mail, session.otp, businessName.trim())

    return NextResponse.json({
      success: true,
      message: sent
        ? `Verification code sent to ${mail}`
        : `Code: ${session.otp} (dev mode — email not configured)`,
      devOtp: process.env.NODE_ENV === 'development' ? session.otp : undefined,
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to start registration' }, { status: 500 })
  }
}
import jwt from 'jsonwebtoken'
import crypto from 'crypto'

const SECRET = process.env.JWT_SECRET || 'loyalty-dev-secret-change-in-prod'

export interface BusinessToken {
  businessId: string
  email: string
  phone: string
  role: 'business'
}

export interface CustomerToken {
  customerId: string
  phone: string
  businessId: string
  role: 'customer'
}

export type AuthToken = BusinessToken | CustomerToken

export function signToken(payload: AuthToken): string {
  return jwt.sign(payload, SECRET, { expiresIn: '30d' })
}

export function verifyToken(token: string): AuthToken | null {
  try {
    return jwt.verify(token, SECRET) as AuthToken
  } catch {
    return null
  }
}

// ── Password hashing (scrypt, no extra dependency) ─────────
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = (stored || '').split(':')
  if (!salt || !hash) return false
  const test = crypto.scryptSync(password, salt, 64).toString('hex')
  const a = Buffer.from(hash, 'hex')
  const b = Buffer.from(test, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ── Email OTP (NEW) ────────────────────────────────────────
// Dev mode (no RESEND_API_KEY): logs the code to the terminal.
// Prod: sends via Resend. Swap for any provider you prefer.
export async function sendEmailOTP(email: string, otp: string, businessName?: string): Promise<boolean> {
  const subject = 'Your Orbitly verification code'
  const text = businessName
    ? `Your Orbitly verification code for ${businessName} is ${otp}. It is valid for 10 minutes. Do not share it with anyone.`
    : `Your Orbitly verification code is ${otp}. It is valid for 10 minutes. Do not share it with anyone.`

  if (!process.env.RESEND_API_KEY) {
    console.log(`\n📧 [Email OTP to ${email}]: ${otp}\n${text}\n`)
    return true
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Orbitly <onboarding@resend.dev>',
        to: email,
        subject,
        text,
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

// ── WhatsApp (kept for the customer flow) ──────────────────
export async function sendWhatsAppOTP(phone: string, otp: string, businessName?: string): Promise<boolean> {
  const message = businessName
    ? `Your OTP for ${businessName} Loyalty is *${otp}*. Valid for 10 minutes. Do not share with anyone.`
    : `Your LoyaltyApp OTP is *${otp}*. Valid for 10 minutes. Do not share with anyone.`

  if (!process.env.GUPSHUP_API_KEY) {
    console.log(`\n📱 [WhatsApp OTP to +91${phone}]: ${otp}\n`)
    console.log(`Message: ${message}\n`)
    return true
  }

  try {
    const res = await fetch('https://api.gupshup.io/sm/api/v1/msg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', apikey: process.env.GUPSHUP_API_KEY },
      body: new URLSearchParams({
        channel: 'whatsapp',
        source: process.env.GUPSHUP_SOURCE_NUMBER || '',
        destination: `91${phone}`,
        message: JSON.stringify({ type: 'text', text: message }),
        'src.name': process.env.GUPSHUP_APP_NAME || 'LoyaltyApp',
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function sendWhatsAppMessage(phone: string, message: string): Promise<boolean> {
  if (!process.env.GUPSHUP_API_KEY) {
    console.log(`\n📱 [WhatsApp to +91${phone}]: ${message}\n`)
    return true
  }
  try {
    const res = await fetch('https://api.gupshup.io/sm/api/v1/msg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', apikey: process.env.GUPSHUP_API_KEY },
      body: new URLSearchParams({
        channel: 'whatsapp',
        source: process.env.GUPSHUP_SOURCE_NUMBER || '',
        destination: `91${phone}`,
        message: JSON.stringify({ type: 'text', text: message }),
        'src.name': process.env.GUPSHUP_APP_NAME || 'LoyaltyApp',
      }),
    })
    return res.ok
  } catch {
    return false
  }
}
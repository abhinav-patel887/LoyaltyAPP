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
  const expiresIn = (process.env.JWT_EXPIRES_IN || '30d') as any
  return jwt.sign(payload, SECRET, { expiresIn })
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

// ── Email OTP ────────────────────────────────────────
// Dev mode (no RESEND_API_KEY): logs the code to the terminal.
// Prod: sends via Resend with a branded HTML template.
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
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Orbitly <onboarding@resend.dev>',
        to: email,
        subject,
        text,
        html: otpEmailTemplate(otp, businessName),
      }),
    })

    if (!res.ok) {
      const errBody = await res.text()
      console.error(`❌ Resend failed (${res.status}):`, errBody)
    }

    return res.ok
  } catch (err) {
    console.error('❌ Resend request error:', err)
    return false
  }
}

// ── Email HTML template ─────────────────────────────────────
function otpEmailTemplate(otp: string, businessName?: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Orbitly verification code</title>
</head>
<body style="margin:0; padding:0; background-color:#F5F0FF; font-family: Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F5F0FF; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color:#FFFFFF; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 60px -20px rgba(76,29,149,0.25);">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(120deg, #6D28D9, #7C3AED 60%, #A78BFA); padding: 32px 32px 28px; text-align: center;">
              <div style="font-family: Arial, sans-serif; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">
                Orbitly
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 36px 32px 8px; text-align: center;">
              <h1 style="margin: 0 0 8px; font-family: Arial, sans-serif; font-size: 22px; font-weight: 800; color: #2E1065; letter-spacing: -0.5px;">
                Verify your email
              </h1>
              <p style="margin: 0; font-size: 14.5px; line-height: 1.6; color: rgba(46,16,101,0.66);">
                ${businessName ? `Enter this code to finish setting up <strong style="color:#2E1065;">${escapeHtml(businessName)}</strong> on Orbitly.` : 'Enter this code to verify your email and continue.'}
              </p>
            </td>
          </tr>

          <!-- OTP box -->
          <tr>
            <td style="padding: 28px 32px 8px; text-align: center;">
              <div style="display: inline-block; padding: 16px 28px; border-radius: 14px; border: 1.5px solid #C4B5FD; background: #F5F0FF;">
                <span style="font-family: Arial, sans-serif; font-size: 32px; font-weight: 800; color: #6D28D9; letter-spacing: 8px;">
                  ${otp}
                </span>
              </div>
            </td>
          </tr>

          <!-- Expiry note -->
          <tr>
            <td style="padding: 20px 32px 0; text-align: center;">
              <p style="margin: 0; font-size: 13px; color: rgba(46,16,101,0.55);">
                This code expires in <strong style="color:#2E1065;">10 minutes</strong>.
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 28px 32px 0;">
              <div style="border-top: 1px solid #F5F0FF;"></div>
            </td>
          </tr>

          <!-- Security note -->
          <tr>
            <td style="padding: 20px 32px 32px; text-align: center;">
              <p style="margin: 0; font-size: 12.5px; line-height: 1.6; color: rgba(46,16,101,0.5);">
                Didn't request this code? You can safely ignore this email — no changes will be made to your account.
              </p>
            </td>
          </tr>
        </table>

        <p style="margin: 20px 0 0; font-size: 12px; color: rgba(46,16,101,0.4); text-align: center;">
          © ${new Date().getFullYear()} Orbitly · Made for local businesses in Hyderabad
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim()
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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
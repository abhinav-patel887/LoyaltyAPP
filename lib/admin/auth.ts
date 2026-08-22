import { cookies } from 'next/headers'
import crypto from 'node:crypto'

const COOKIE_NAME = 'orbitly_admin_session'
const SESSION_HOURS = 8

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET

  if (!secret) {
    throw new Error(
      'ADMIN_SESSION_SECRET is not configured.'
    )
  }

  return secret
}

function sign(payload: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url')
}

export async function createAdminSession(
  username: string
): Promise<string> {
  const expiresAt =
    Date.now() +
    SESSION_HOURS * 60 * 60 * 1000

  const payload = Buffer.from(
    JSON.stringify({
      username,
      exp: expiresAt,
    }),
    'utf8'
  ).toString('base64url')

  const signature = sign(payload)

  return `${payload}.${signature}`
}

export async function verifyAdminSession(): Promise<boolean> {
  try {
    const cookieStore = await cookies()

    const session =
      cookieStore.get(COOKIE_NAME)?.value

    if (!session) {
      return false
    }

    const parts = session.split('.')

    if (parts.length !== 2) {
      return false
    }

    const [payload, signature] = parts

    const expectedSignature = sign(payload)

    const actualBuffer =
      Buffer.from(signature)

    const expectedBuffer =
      Buffer.from(expectedSignature)

    if (
      actualBuffer.length !==
        expectedBuffer.length
    ) {
      return false
    }

    if (
      !crypto.timingSafeEqual(
        actualBuffer,
        expectedBuffer
      )
    ) {
      return false
    }

    const decoded = JSON.parse(
      Buffer.from(
        payload,
        'base64url'
      ).toString('utf8')
    )

    if (
      !decoded?.username ||
      !decoded?.exp
    ) {
      return false
    }

    if (
      Number(decoded.exp) <=
      Date.now()
    ) {
      return false
    }

    return (
      decoded.username ===
      process.env.ADMIN_USERNAME
    )
  } catch (error) {
    console.error(
      'Admin session verification failed:',
      error
    )

    return false
  }
}
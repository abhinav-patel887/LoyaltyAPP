import { NextResponse } from 'next/server'
import { createAdminSession } from '@/lib/admin/auth'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const username = String(body?.username || '').trim()
    const password = String(body?.password || '')

    const expectedUser = process.env.ADMIN_USERNAME
    const expectedPassword = process.env.ADMIN_PASSWORD

    if (!expectedUser || !expectedPassword) {
      console.error('ADMIN_USERNAME / ADMIN_PASSWORD are not configured.')
      return NextResponse.json(
        { error: 'Admin authentication is not configured on the server.' },
        { status: 500 }
      )
    }

    if (username !== expectedUser || password !== expectedPassword) {
      return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 })
    }

    const response = NextResponse.json({ ok: true })
    response.cookies.set('orbitly_admin_session', await createAdminSession(username), {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    })

    return response
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
}

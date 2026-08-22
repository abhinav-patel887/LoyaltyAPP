import { NextResponse } from 'next/server'
import { dbConnect } from '@/lib/mongodb'
import { DemoRequest } from '@/lib/models'

export const runtime = 'nodejs'

function normalizeMobile(value: unknown) {
  return String(value || '').replace(/\D/g, '').slice(-10)
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    const businessName = String(body?.businessName || '').trim()
    const ownerName = String(body?.ownerName || '').trim()
    const mobile = normalizeMobile(body?.mobile)

    if (!businessName || !ownerName) {
      return NextResponse.json(
        { error: 'Business name and owner name are required.' },
        { status: 400 }
      )
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      )
    }

    await dbConnect()

    const request = await DemoRequest.create({
      businessName,
      ownerName,
      mobile,
      status: 'new',
      notes: '',
    })

    return NextResponse.json(
      {
        ok: true,
        requestId: String(request._id),
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Demo request creation failed:', error)

    return NextResponse.json(
      { error: 'Could not submit your demo request. Please try again.' },
      { status: 500 }
    )
  }
}


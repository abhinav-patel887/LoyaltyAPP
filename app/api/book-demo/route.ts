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

    // Check if this mobile already has a demo request
    const existing = await DemoRequest.findOne({ mobile })
    if (existing) {
      // Update the existing request instead of creating a duplicate
      existing.businessName = businessName
      existing.ownerName = ownerName
      existing.status = 'new'
      existing.notes = ''
      const updated = await existing.save()
      
      return NextResponse.json(
        {
          ok: true,
          requestId: String(updated._id),
          message: 'Demo request updated successfully!',
        },
        { status: 201 }
      )
    }

    // Create new request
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
        message: 'Demo request submitted successfully!',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Demo request error:', error)

    return NextResponse.json(
      { error: 'Could not submit your demo request. Please try again.' },
      { status: 500 }
    )
  }
}

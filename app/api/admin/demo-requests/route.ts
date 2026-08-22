import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/admin/auth'
import { dbConnect } from '@/lib/mongodb'
import { DemoRequest } from '@/lib/models'

export const runtime = 'nodejs'

type Status = 'new' | 'contacted' | 'demo_booked' | 'closed'

export async function GET(req: Request) {
  try {
    console.log('🔐 Verifying admin session...')
    const valid = await verifyAdminSession()
    if (!valid) {
      console.log('❌ Admin session invalid')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('✅ Admin session valid, connecting to database...')
    await dbConnect()

    console.log('📊 Fetching demo requests...')
    const requests = await DemoRequest.find().sort({ createdAt: -1 })
    console.log('📋 Found demo requests:', requests.length)

    const byStatus: Record<Status, number> = {
      new: 0,
      contacted: 0,
      demo_booked: 0,
      closed: 0,
    }

    requests.forEach((req) => {
      byStatus[req.status as Status]++
    })

    console.log('📈 Status counts:', byStatus)

    return NextResponse.json({
      total: requests.length,
      newCount: byStatus.new,
      byStatus,
      requests: requests.map((r) => ({
        id: String(r._id),
        businessName: r.businessName,
        ownerName: r.ownerName,
        mobile: r.mobile,
        status: r.status,
        notes: r.notes,
        createdAt: r.createdAt?.toISOString(),
        contactedAt: r.contactedAt?.toISOString() || null,
      })),
    })
  } catch (error) {
    console.error('❌ Failed to fetch demo requests:', error)
    return NextResponse.json(
      { error: 'Could not load demo requests.' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const valid = await verifyAdminSession()
    if (!valid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { id, status, notes } = body

    if (!id || !status) {
      return NextResponse.json(
        { error: 'ID and status are required.' },
        { status: 400 }
      )
    }

    await dbConnect()

    const updateData: any = { status, notes }
    if (status === 'contacted') {
      updateData.contactedAt = new Date()
    }

    const updated = await DemoRequest.findByIdAndUpdate(id, updateData, {
      new: true,
    })

    if (!updated) {
      return NextResponse.json(
        { error: 'Demo request not found.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Failed to update demo request:', error)
    return NextResponse.json(
      { error: 'Could not update demo request.' },
      { status: 500 }
    )
  }
}

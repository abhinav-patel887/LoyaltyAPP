// app/api/business/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db, toPublicBusiness } from '@/lib/db'
import { verifyToken } from '@/lib/auth'
import { getOwnerAnalyticsV1 } from '@/lib/analytics'


function getBizFromToken(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth) return null
  const token = verifyToken(auth.replace('Bearer ', ''))
  if (!token || token.role !== 'business') return null
  return token
}

export async function GET(req: NextRequest) {
  // Public lookup by ?id= (customer scan page shows the name early)
  const publicId = req.nextUrl.searchParams.get('id')
  if (publicId) {
    const business = await db.findBusinessById(publicId)
    if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({
      business: { id: business.id, name: business.name, address: business.address, stampGoal: business.stampGoal, rewardText: business.rewardText },
    })
  }

  const t = getBizFromToken(req)
  if (!t) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const business = await db.findBusinessById(t.businessId)
  if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const [analytics, customers, pending, activity] = await Promise.all([
    getOwnerAnalyticsV1(t.businessId),
    db.getBusinessCustomers(t.businessId),
    db.getPendingRequests(t.businessId),
    db.getRecentActivity(t.businessId),
  ])

  // Back-compat shape for the current dashboard cards
  const stats = {
    totalCustomers: analytics.totalCustomers,
    todayScans: analytics.scansToday,
    totalRewards: analytics.rewardsRedeemed,
    returningRate: analytics.returnRate,
  }

  return NextResponse.json({ business: toPublicBusiness(business), stats, analytics, customers, pending, activity })
}

export async function PATCH(req: NextRequest) {
  const t = getBizFromToken(req)
  if (!t) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()
  const allowed = ['name', 'ownerName', 'businessType', 'address', 'city', 'stampGoal', 'minAmount', 'rewardText']
  const update: Record<string, unknown> = {}
  for (const key of allowed) {
    if (data[key] !== undefined) update[key] = data[key]
  }

  const business = await db.updateBusiness(t.businessId, update)
  if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ business: toPublicBusiness(business) })
}
import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/admin/auth'
import { dbConnect } from '@/lib/mongodb'
import { Business, Customer, StampRequest } from '@/lib/models'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await dbConnect()

    const businesses = await Business.find({})
      .sort({ createdAt: -1 })
      .lean()

    const customerCounts = await Customer.aggregate([
      { $group: { _id: '$businessId', count: { $sum: 1 } } },
    ])

    const stampCounts = await StampRequest.aggregate([
      {
        $group: {
          _id: {
            businessId: '$businessId',
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
    ])

    /*
      Reward redemption is counted from StampRequest records where the
      request has been approved and the customer reached/redeemed a reward.

      If your current StampRequest schema uses a dedicated redemption field,
      add it to the rewardMatch below. The rest of the dashboard remains
      unchanged.
    */
    const rewardCounts = await StampRequest.aggregate([
      {
        $match: {
          $or: [
            { rewardRedeemed: true },
            { type: 'reward_redeemed' },
            { eventType: 'reward_redeemed' },
          ],
        },
      },
      { $group: { _id: '$businessId', count: { $sum: 1 } } },
    ])

    const customerMap = new Map<string, number>()
    for (const row of customerCounts) {
      customerMap.set(String(row._id), Number(row.count || 0))
    }

    const stampMap = new Map<string, { approved: number; pending: number; rejected: number }>()
    for (const row of stampCounts) {
      const businessId = String(row._id?.businessId || '')
      const status = String(row._id?.status || '').toLowerCase()
      const current = stampMap.get(businessId) || { approved: 0, pending: 0, rejected: 0 }

      if (status === 'approved') current.approved += Number(row.count || 0)
      else if (status === 'pending') current.pending += Number(row.count || 0)
      else if (status === 'rejected') current.rejected += Number(row.count || 0)

      stampMap.set(businessId, current)
    }

    const rewardMap = new Map<string, number>()
    for (const row of rewardCounts) {
      rewardMap.set(String(row._id), Number(row.count || 0))
    }

    const rows = businesses.map((business: any) => {
      const id = String(business._id)
      const stamps = stampMap.get(id) || { approved: 0, pending: 0, rejected: 0 }

      return {
        id,
        name: business.name || business.businessName || 'Unnamed business',
        ownerName: business.ownerName || business.owner || '',
        mobile: business.mobile || business.phone || '',
        email: business.email || '',
        businessType: business.businessType || business.type || '',
        createdAt: business.createdAt || business.created_at || null,
        customerCount: customerMap.get(id) || 0,
        approvedStamps: stamps.approved,
        pendingStamps: stamps.pending,
        rejectedStamps: stamps.rejected,
        rewardsRedeemed: rewardMap.get(id) || 0,
      }
    })

    const totals = rows.reduce(
      (acc, row) => {
        acc.businesses += 1
        acc.customers += row.customerCount
        acc.approvedStamps += row.approvedStamps
        acc.pendingStamps += row.pendingStamps
        acc.rejectedStamps += row.rejectedStamps
        acc.rewardsRedeemed += row.rewardsRedeemed
        return acc
      },
      {
        businesses: 0,
        customers: 0,
        approvedStamps: 0,
        pendingStamps: 0,
        rejectedStamps: 0,
        rewardsRedeemed: 0,
      }
    )

    return NextResponse.json({
      totals,
      recentBusinesses: rows.slice(0, 10),
      businesses: rows,
    })
  } catch (error) {
    console.error('Admin overview error:', error)
    return NextResponse.json(
      { error: 'Failed to load admin data.' },
      { status: 500 }
    )
  }
}

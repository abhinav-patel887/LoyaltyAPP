// lib/analytics.ts — V1 business-owner analytics (computed by aggregation)
import { Types } from 'mongoose'
import { dbConnect } from './mongodb'
import { Customer, StampRequest } from './models'

const TZ = 'Asia/Kolkata'
const istDateStr = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d) // YYYY-MM-DD
const istWeekday = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(d)

export interface OwnerAnalyticsV1 {
  totalCustomers: number
  returnRate: number          // % of customers with >1 visit
  rewardsRedeemed: number     // count of rewards given out
  totalSaved: number          // ₹ value of rewards
  avgBill: number             // mean approved bill amount
  totalSpend: number          // sum of approved bills
  rejectionRate: number       // % of resolved requests rejected
  scansToday: number
  weeklyScans: { date: string; label: string; count: number }[]
}

export async function getOwnerAnalyticsV1(businessId: string): Promise<OwnerAnalyticsV1> {
  await dbConnect()
  const bId = new Types.ObjectId(businessId)
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 8 * 86400000)

  const [totalCustomers, returning, redeemAgg, billAgg, statusAgg, weeklyAgg] = await Promise.all([
    Customer.countDocuments({ businessId: bId }),
    Customer.countDocuments({ businessId: bId, totalVisits: { $gt: 1 } }),
    Customer.aggregate([
      { $match: { businessId: bId } },
      { $group: { _id: null, redeemed: { $sum: '$redeemed' }, saved: { $sum: '$totalSaved' } } },
    ]),
    StampRequest.aggregate([
      { $match: { businessId: bId, status: 'approved', billAmount: { $gt: 0 } } },
      { $group: { _id: null, avg: { $avg: '$billAmount' }, total: { $sum: '$billAmount' } } },
    ]),
    StampRequest.aggregate([
      { $match: { businessId: bId, status: { $in: ['approved', 'rejected'] } } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
    StampRequest.aggregate([
      { $match: { businessId: bId, status: 'approved', resolvedAt: { $gte: weekAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt', timezone: TZ } }, count: { $sum: 1 } } },
    ]),
  ])

  const counts = new Map<string, number>(weeklyAgg.map((w: any) => [w._id, w.count]))
  const weeklyScans = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86400000)
    const date = istDateStr(d)
    return { date, label: istWeekday(d), count: counts.get(date) || 0 }
  })

  const approved = statusAgg.find((s: any) => s._id === 'approved')?.n || 0
  const rejected = statusAgg.find((s: any) => s._id === 'rejected')?.n || 0

  return {
    totalCustomers,
    returnRate: totalCustomers ? Math.round((returning / totalCustomers) * 100) : 0,
    rewardsRedeemed: redeemAgg[0]?.redeemed || 0,
    totalSaved: redeemAgg[0]?.saved || 0,
    avgBill: Math.round(billAgg[0]?.avg || 0),
    totalSpend: billAgg[0]?.total || 0,
    rejectionRate: approved + rejected ? Math.round((rejected / (approved + rejected)) * 100) : 0,
    scansToday: weeklyScans[6].count,
    weeklyScans,
  }
}
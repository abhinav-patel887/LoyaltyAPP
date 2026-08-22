import { Types } from 'mongoose'
import { dbConnect } from './mongodb'
import { Customer, StampRequest } from './models'
import type { OwnerAnalyticsV1 } from './types'

const TZ = 'Asia/Kolkata'
const istDateStr = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d) // YYYY-MM-DD
const istWeekday = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(d)


export async function getOwnerAnalyticsV1(businessId: string): Promise<OwnerAnalyticsV1> {
  await dbConnect()
  const bId = new Types.ObjectId(businessId)
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 8 * 86400000)

  // ── Calculate Date Ranges for IST Timezone ──
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  })
  const parts = formatter.formatToParts(now)
  const year = parseInt(parts.find(p => p.type === 'year')!.value)
  const month = parseInt(parts.find(p => p.type === 'month')!.value) - 1
  const day = parseInt(parts.find(p => p.type === 'day')!.value)
  
  const istMidnight = new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - (5.5 * 60 * 60 * 1000))
  
  const todayRange = { start: istMidnight, end: new Date(istMidnight.getTime() + 24 * 60 * 60 * 1000) }
  const yesterdayRange = { start: new Date(istMidnight.getTime() - 24 * 60 * 60 * 1000), end: istMidnight }
  const sevenDaysRange = { start: new Date(istMidnight.getTime() - 6 * 24 * 60 * 60 * 1000), end: todayRange.end }
  const thirtyDaysRange = { start: new Date(istMidnight.getTime() - 29 * 24 * 60 * 60 * 1000), end: todayRange.end }

  const [totalCustomers, returning, redeemAgg, billAgg, statusAgg, weeklyAgg, billingPeriodAgg] = await Promise.all([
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
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt', timezone: TZ } },
          count: { $sum: 1 },
          revenue: { $sum: { $ifNull: ['$billAmount', 0] } }
        }
      },
    ]),
    StampRequest.aggregate([
      {
        $match: {
          businessId: bId,
          status: 'approved',
          type: 'stamp',
          billAmount: { $gt: 0 },
          resolvedAt: { $gte: thirtyDaysRange.start, $lt: thirtyDaysRange.end }
        }
      },
      {
        $project: {
          billAmount: 1,
          resolvedAt: 1,
          isToday: {
            $and: [
              { $gte: ['$resolvedAt', todayRange.start] },
              { $lt: ['$resolvedAt', todayRange.end] }
            ]
          },
          isYesterday: {
            $and: [
              { $gte: ['$resolvedAt', yesterdayRange.start] },
              { $lt: ['$resolvedAt', yesterdayRange.end] }
            ]
          },
          isWeek: {
            $and: [
              { $gte: ['$resolvedAt', sevenDaysRange.start] },
              { $lt: ['$resolvedAt', sevenDaysRange.end] }
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          todayRev: { $sum: { $cond: ['$isToday', '$billAmount', 0] } },
          todayCount: { $sum: { $cond: ['$isToday', 1, 0] } },
          yesterdayRev: { $sum: { $cond: ['$isYesterday', '$billAmount', 0] } },
          yesterdayCount: { $sum: { $cond: ['$isYesterday', 1, 0] } },
          weekRev: { $sum: { $cond: ['$isWeek', '$billAmount', 0] } },
          weekCount: { $sum: { $cond: ['$isWeek', 1, 0] } },
          monthRev: { $sum: '$billAmount' },
          monthCount: { $sum: 1 }
        }
      }
    ])
  ])

  const counts = new Map<string, { count: number; revenue: number }>(
    weeklyAgg.map((w: any) => [w._id, { count: w.count, revenue: w.revenue || 0 }])
  )
  const weeklyScans = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86400000)
    const date = istDateStr(d)
    const data = counts.get(date) || { count: 0, revenue: 0 }
    return { date, label: istWeekday(d), count: data.count, revenue: data.revenue }
  })

  const approved = statusAgg.find((s: any) => s._id === 'approved')?.n || 0
  const rejected = statusAgg.find((s: any) => s._id === 'rejected')?.n || 0

  const billingPeriod = billingPeriodAgg[0] || {
    todayRev: 0, todayCount: 0,
    yesterdayRev: 0, yesterdayCount: 0,
    weekRev: 0, weekCount: 0,
    monthRev: 0, monthCount: 0
  }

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
    billingToday: billingPeriod.todayRev,
    billingYesterday: billingPeriod.yesterdayRev,
    billingThisWeek: billingPeriod.weekRev,
    billingThisMonth: billingPeriod.monthRev,
    countToday: billingPeriod.todayCount,
    countYesterday: billingPeriod.yesterdayCount,
    countThisWeek: billingPeriod.weekCount,
    countThisMonth: billingPeriod.monthCount,
  }
}
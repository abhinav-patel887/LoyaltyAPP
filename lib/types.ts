// lib/types.ts
// Client-facing (serialized) shapes — exactly what the API returns to the browser.
// Note: _id is mapped to `id`, ObjectId refs are strings, and Dates arrive as
// ISO strings over JSON. passwordHash is never sent, so it's not here.

export interface Business {
  id: string
  name: string
  ownerName: string
  email: string
  phone: string
  businessType?: string
  emailVerified: boolean
  address?: string
  city?: string
  stampGoal: number
  minAmount: number
  rewardText: string
  plan: 'free' | 'growth' | 'pro'
  lastScanAt?: string
  totalScansAllTime: number
  createdAt: string
  updatedAt: string
}

export interface Customer {
  id: string
  businessId: string
  phone: string
  name?: string
  stamps: number
  totalVisits: number
  redeemed: number
  totalSpend: number
  totalSaved: number
  firstVisitAt?: string
  lastVisit?: string
  createdAt: string
  updatedAt: string
}

export interface StampRequest {
  id: string
  businessId: string
  customerId: string
  customerPhone: string
  customerName?: string
  status: 'pending' | 'approved' | 'rejected'
  /** Distinguishes a "give me a stamp" scan from a "let me redeem my reward" request.
   *  Absent/undefined on older documents — always treat that as 'stamp'. */
  type?: 'stamp' | 'redeem'
  billAmount?: number
  /** Only set when type === 'redeem' and the business approves it — how much
   *  the customer saved on this redemption. */
  savedAmount?: number
  dayOfWeek: number
  hourOfDay: number
  createdAt: string
  resolvedAt?: string
  updatedAt: string
}

export interface WeeklyScanPoint {
  date: string
  label: string
  count: number
  revenue?: number
}

export interface OwnerAnalyticsV1 {
  totalCustomers: number
  returnRate: number
  rewardsRedeemed: number
  totalSaved: number
  avgBill: number
  totalSpend: number
  rejectionRate: number
  scansToday: number
  weeklyScans: WeeklyScanPoint[]
  billingToday?: number
  billingYesterday?: number
  billingThisWeek?: number
  billingThisMonth?: number
  countToday?: number
  countYesterday?: number
  countThisWeek?: number
  countThisMonth?: number
}
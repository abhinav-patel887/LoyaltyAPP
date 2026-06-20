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
  billAmount?: number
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
}
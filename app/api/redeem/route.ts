// app/api/redeem/route.ts
// Mirrors app/api/stamps/route.ts, but for the "customer wants to redeem
// their unlocked reward" flow instead of the "give me a stamp" flow.
// Both live in the same StampRequest event table, distinguished by `type`.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken, sendWhatsAppMessage } from '@/lib/auth'

export async function POST(req: NextRequest) {
  // Customer requests to redeem their reward
  const auth = req.headers.get('authorization')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const token = verifyToken(auth.replace('Bearer ', ''))
  if (!token || token.role !== 'customer') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { customerId, businessId, phone } = token as { customerId: string; businessId: string; phone: string; role: 'customer' }

  const customer = await db.findCustomerById(customerId)
  const business = await db.findBusinessById(businessId)
  if (!customer || !business) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (customer.stamps < business.stampGoal) {
    return NextResponse.json({ error: 'You haven\u2019t unlocked a reward yet' }, { status: 400 })
  }

  const request = await db.createStampRequest({
    businessId,
    customerId,
    customerPhone: phone,
    customerName: customer.name,
    status: 'pending',
    type: 'redeem',
  })

  return NextResponse.json({ request })
}

export async function PATCH(req: NextRequest) {
  // Cashier approves or rejects the redemption
  const auth = req.headers.get('authorization')
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const token = verifyToken(auth.replace('Bearer ', ''))
  if (!token || token.role !== 'business') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { requestId, action, savedAmount } = await req.json()
  if (!requestId || !action) return NextResponse.json({ error: 'requestId and action required' }, { status: 400 })

  const resolved = await db.resolveRedeemRequest(requestId, action, savedAmount)
  if (!resolved) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

  if (action === 'approved') {
    const business = await db.findBusinessById(resolved.businessId)
    const customer = await db.findCustomerById(resolved.customerId)
    if (business && customer) {
      await db.updateCustomer(customer.id, {
        stamps: 0,
        redeemed: (customer.redeemed || 0) + 1,
        totalSaved: (customer.totalSaved || 0) + Number(savedAmount || 0),
        lastVisit: new Date(),
      })

      await sendWhatsAppMessage(customer.phone,
        `✨ Your reward "*${business.rewardText}*" has been redeemed at *${business.name}*! Start collecting stamps again — your next reward is waiting. See you soon! 🙏`)
    }
  }

  return NextResponse.json({ resolved })
}
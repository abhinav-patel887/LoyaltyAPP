import { NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/admin/auth'
import { dbConnect } from '@/lib/mongodb'
import { Business } from '@/lib/models'
import { Types } from 'mongoose'

export const runtime = 'nodejs'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const valid = await verifyAdminSession()
    if (!valid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const business = await Business.findById(id)

    if (!business) {
      return NextResponse.json(
        { error: 'Business not found.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      id: String(business._id),
      name: business.name,
      ownerName: business.ownerName,
      email: business.email,
      phone: business.phone,
      businessType: business.businessType,
      address: business.address,
      city: business.city,
      stampGoal: business.stampGoal,
      minAmount: business.minAmount,
      rewardText: business.rewardText,
      plan: business.plan,
      customerCount: 0,
      approvedStamps: 0,
      pendingStamps: 0,
      rejectedStamps: 0,
      rewardsRedeemed: 0,
      createdAt: business.createdAt?.toISOString(),
      updatedAt: business.updatedAt?.toISOString(),
    })
  } catch (error) {
    console.error('Failed to fetch business:', error)
    return NextResponse.json(
      { error: 'Could not load business.' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const valid = await verifyAdminSession()
    if (!valid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Invalid business ID.' },
        { status: 400 }
      )
    }

    const deleted = await Business.findByIdAndDelete(id)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Business not found.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ok: true,
      message: `Business "${deleted.name}" has been permanently deleted.`,
    })
  } catch (error) {
    console.error('Failed to delete business:', error)
    return NextResponse.json(
      { error: 'Could not delete business.' },
      { status: 500 }
    )
  }
}

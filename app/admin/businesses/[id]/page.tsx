import { redirect } from 'next/navigation'
import { verifyAdminSession } from '@/lib/admin/auth'
import BusinessDetailClient from './ui'

export const dynamic = 'force-dynamic'

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const valid = await verifyAdminSession()
  if (!valid) redirect('/admin')

  const { id } = await params
  return <BusinessDetailClient businessId={id} />
}

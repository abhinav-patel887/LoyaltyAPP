import { redirect } from 'next/navigation'
import { verifyAdminSession } from '@/lib/admin/auth'
import AdminDashboardClient from './ui'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const valid = await verifyAdminSession()
  if (!valid) redirect('/admin')

  return <AdminDashboardClient />
}

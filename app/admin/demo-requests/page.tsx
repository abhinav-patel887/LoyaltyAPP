import { redirect } from 'next/navigation'
import { verifyAdminSession } from '@/lib/admin/auth'
import DemoRequestsClient from './ui'

export const dynamic = 'force-dynamic'

export default async function AdminDemoRequestsPage() {
  const valid = await verifyAdminSession()

  if (!valid) {
    redirect('/admin')
  }

  return <DemoRequestsClient />
}

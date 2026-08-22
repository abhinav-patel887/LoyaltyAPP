'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, LogOut, RefreshCw, Trash2, Mail, Phone, MapPin, Building2 } from 'lucide-react'

type Business = {
  id: string
  name: string
  ownerName: string
  email: string
  phone: string
  businessType?: string
  address?: string
  city?: string
  stampGoal: number
  minAmount: number
  rewardText: string
  plan: string
  customerCount: number
  approvedStamps: number
  pendingStamps: number
  rejectedStamps: number
  rewardsRedeemed: number
  createdAt?: string
  updatedAt?: string
}

const C = {
  midnight: '#2E1065',
  authority: '#6D28D9',
  vivid: '#7C3AED',
  soft: '#A78BFA',
  border: '#E9E2F8',
  page: '#F7F5FC',
  white: '#FFFFFF',
  muted: '#6B7185',
  red: '#E5484D',
}

export default function BusinessDetailClient({ businessId }: { businessId: string }) {
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function load() {
    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/admin/businesses/${businessId}`, {
        cache: 'no-store',
      })

      if (res.status === 401) {
        window.location.href = '/admin'
        return
      }

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || 'Could not load business.')
      }

      setBusiness(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load business.')
    } finally {
      setLoading(false)
    }
  }

  async function deleteBusiness() {
    if (!window.confirm(`Are you sure you want to permanently delete "${business?.name}"? This cannot be undone.`)) {
      return
    }

    setDeleting(true)
    setError('')

    try {
      const res = await fetch(`/api/admin/businesses/${businessId}`, {
        method: 'DELETE',
      })

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || 'Could not delete business.')
      }

      window.location.href = '/admin/dashboard'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete business.')
      setDeleting(false)
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    window.location.href = '/admin'
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) {
    return (
      <main style={page}>
        <header style={header}>
          <div style={headerInner}>
            <Link href="/admin/dashboard" style={{ textDecoration: 'none' }}>
              <button style={backButton}>
                <ArrowLeft size={16} />
                Back
              </button>
            </Link>
            <div style={headerActions}>
              <button onClick={logout} style={logoutButton}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </header>
        <section style={content}>
          <div style={{ padding: '40px 20px', textAlign: 'center', color: C.muted }}>
            Loading business details...
          </div>
        </section>
      </main>
    )
  }

  if (!business) {
    return (
      <main style={page}>
        <header style={header}>
          <div style={headerInner}>
            <Link href="/admin/dashboard" style={{ textDecoration: 'none' }}>
              <button style={backButton}>
                <ArrowLeft size={16} />
                Back
              </button>
            </Link>
            <div style={headerActions}>
              <button onClick={logout} style={logoutButton}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </header>
        <section style={content}>
          <div style={{ padding: '40px 20px', textAlign: 'center', color: C.red }}>
            {error || 'Business not found.'}
          </div>
        </section>
      </main>
    )
  }

  return (
    <main style={page}>
      <header style={header}>
        <div style={headerInner}>
          <Link href="/admin/dashboard" style={{ textDecoration: 'none' }}>
            <button style={backButton}>
              <ArrowLeft size={16} />
              Back
            </button>
          </Link>
          <div style={headerActions}>
            <button onClick={load} style={iconButton} title="Refresh">
              <RefreshCw size={17} />
            </button>
            <button onClick={logout} style={logoutButton}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <section style={content}>
        {error && <div style={errorBox}>{error}</div>}

        <div style={heroRow}>
          <div>
            <div style={eyebrow}>BUSINESS PROFILE</div>
            <h1 style={title}>{business.name}</h1>
            <p style={subtitle}>Full business information and activity</p>
          </div>
          <button
            onClick={deleteBusiness}
            disabled={deleting}
            style={{
              ...deleteButton,
              opacity: deleting ? 0.6 : 1,
              cursor: deleting ? 'not-allowed' : 'pointer',
            }}
          >
            <Trash2 size={16} />
            {deleting ? 'Deleting...' : 'Delete Business'}
          </button>
        </div>

        <div style={gridLayout}>
          {/* Owner Info */}
          <div style={panel}>
            <div style={panelTitle}>Owner Information</div>
            <div style={infoGrid}>
              <div style={infoRow}>
                <label style={infoLabel}>Owner Name</label>
                <div style={infoValue}>{business.ownerName}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Email</label>
                <a href={`mailto:${business.email}`} style={infoLink}>
                  <Mail size={14} />
                  {business.email}
                </a>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Phone</label>
                <a href={`tel:${business.phone}`} style={infoLink}>
                  <Phone size={14} />
                  {business.phone}
                </a>
              </div>
            </div>
          </div>

          {/* Business Info */}
          <div style={panel}>
            <div style={panelTitle}>Business Information</div>
            <div style={infoGrid}>
              <div style={infoRow}>
                <label style={infoLabel}>Business Type</label>
                <div style={infoValue}>{business.businessType || '—'}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Address</label>
                <div style={infoValue}>
                  {business.address || '—'}
                  {business.city && `, ${business.city}`}
                </div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Plan</label>
                <div style={{ ...infoValue, textTransform: 'capitalize' }}>
                  {business.plan}
                </div>
              </div>
            </div>
          </div>

          {/* Loyalty Config */}
          <div style={panel}>
            <div style={panelTitle}>Loyalty Configuration</div>
            <div style={infoGrid}>
              <div style={infoRow}>
                <label style={infoLabel}>Stamp Goal</label>
                <div style={infoValue}>{business.stampGoal} stamps</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Minimum Amount</label>
                <div style={infoValue}>₹{business.minAmount}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Reward Text</label>
                <div style={infoValue}>{business.rewardText}</div>
              </div>
            </div>
          </div>

          {/* Activity Stats */}
          <div style={panel}>
            <div style={panelTitle}>Activity Statistics</div>
            <div style={infoGrid}>
              <div style={infoRow}>
                <label style={infoLabel}>Total Customers</label>
                <div style={infoValue}>{business.customerCount}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Approved Stamps</label>
                <div style={infoValue}>{business.approvedStamps}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Pending Stamps</label>
                <div style={infoValue}>{business.pendingStamps}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Rejected Stamps</label>
                <div style={infoValue}>{business.rejectedStamps}</div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Rewards Redeemed</label>
                <div style={infoValue}>{business.rewardsRedeemed}</div>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div style={panel}>
            <div style={panelTitle}>Dates</div>
            <div style={infoGrid}>
              <div style={infoRow}>
                <label style={infoLabel}>Registered</label>
                <div style={infoValue}>
                  {business.createdAt
                    ? new Date(business.createdAt).toLocaleDateString('en-IN')
                    : '—'}
                </div>
              </div>
              <div style={infoRow}>
                <label style={infoLabel}>Last Updated</label>
                <div style={infoValue}>
                  {business.updatedAt
                    ? new Date(business.updatedAt).toLocaleDateString('en-IN')
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

const page: CSSProperties = {
  minHeight: '100vh',
  background: C.page,
  color: C.midnight,
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
}

const header: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 20,
  background: 'rgba(255,255,255,.94)',
  backdropFilter: 'blur(16px)',
  borderBottom: `1px solid ${C.border}`,
}

const headerInner: CSSProperties = {
  maxWidth: 1320,
  margin: '0 auto',
  padding: '15px 24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
}

const headerActions: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 9,
}

const backButton: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  border: `1px solid ${C.border}`,
  borderRadius: 11,
  background: C.white,
  padding: '9px 12px',
  color: C.midnight,
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: 12.5,
}

const iconButton: CSSProperties = {
  width: 38,
  height: 38,
  borderRadius: 11,
  border: `1px solid ${C.border}`,
  background: C.white,
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  color: C.authority,
}

const logoutButton: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  border: `1px solid ${C.border}`,
  borderRadius: 11,
  background: C.white,
  padding: '9px 12px',
  color: C.midnight,
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: 12.5,
}

const content: CSSProperties = {
  maxWidth: 1320,
  margin: '0 auto',
  padding: '34px 24px 55px',
}

const heroRow: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-end',
  gap: 20,
  marginBottom: 28,
}

const eyebrow: CSSProperties = {
  fontSize: 11,
  fontWeight: 800,
  letterSpacing: '.2em',
  color: C.vivid,
}

const title: CSSProperties = {
  margin: '7px 0 0',
  fontFamily: "'Sora', system-ui, sans-serif",
  fontSize: 'clamp(28px,4vw,42px)',
  letterSpacing: '-.035em',
}

const subtitle: CSSProperties = {
  margin: '9px 0 0',
  fontSize: 13.5,
  color: C.muted,
}

const deleteButton: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  border: `1.5px solid ${C.red}`,
  borderRadius: 11,
  background: `rgba(229,72,77,0.08)`,
  padding: '9px 12px',
  color: C.red,
  cursor: 'pointer',
  fontWeight: 700,
  fontSize: 12.5,
}

const errorBox: CSSProperties = {
  marginBottom: 18,
  padding: 12,
  borderRadius: 12,
  background: 'rgba(229,72,77,.08)',
  color: C.red,
  fontSize: 13,
}

const gridLayout: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: 22,
}

const panel: CSSProperties = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 19,
  padding: 20,
}

const panelTitle: CSSProperties = {
  fontFamily: "'Sora', system-ui, sans-serif",
  fontWeight: 800,
  fontSize: 15,
  marginBottom: 16,
}

const infoGrid: CSSProperties = {
  display: 'grid',
  gap: 14,
}

const infoRow: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 5,
}

const infoLabel: CSSProperties = {
  fontSize: 11.5,
  color: C.muted,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '.06em',
}

const infoValue: CSSProperties = {
  fontSize: 13.5,
  fontWeight: 700,
  color: C.midnight,
}

const infoLink: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 13.5,
  fontWeight: 700,
  color: C.authority,
  textDecoration: 'none',
}

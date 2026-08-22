'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
  LogOut,
  Phone,
  RefreshCw,
  Search,
  User,
  XCircle,
} from 'lucide-react'

type Status = 'new' | 'contacted' | 'demo_booked' | 'closed'

type DemoRequest = {
  id: string
  businessName: string
  ownerName: string
  mobile: string
  status: Status
  notes: string
  createdAt?: string
  contactedAt?: string | null
}

type DemoResponse = {
  total: number
  newCount: number
  byStatus: Record<Status, number>
  requests: DemoRequest[]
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
  green: '#16A34A',
  amber: '#B45309',
  red: '#E5484D',
}

export default function DemoRequestsClient() {
  const [data, setData] = useState<DemoResponse | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/demo-requests', {
        cache: 'no-store',
      })

      if (res.status === 401) {
        window.location.href = '/admin'
        return
      }

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || 'Could not load demo requests.')
      }

      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function updateStatus(id: string, status: Status) {
    setSavingId(id)
    setError('')

    try {
      const current = data?.requests.find((item) => item.id === id)

      const res = await fetch('/api/admin/demo-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          notes: current?.notes || '',
        }),
      })

      const json = await res.json()

      if (!res.ok) {
        throw new Error(json.error || 'Could not update request.')
      }

      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update request.')
    } finally {
      setSavingId(null)
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    window.location.href = '/admin'
  }

  const filtered = useMemo(() => {
    const rows = data?.requests || []
    const q = query.trim().toLowerCase()

    if (!q) return rows

    return rows.filter((item) =>
      [item.businessName, item.ownerName, item.mobile, item.status]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [data, query])

  return (
    <main style={page}>
      <header style={header}>
        <div style={headerInner}>
          <div style={brand}>
            <img
              src="/Logooo.png"
              alt="Orbitly"
              style={{ width: 38, height: 38, objectFit: 'contain' }}
            />
            <div>
              <div style={brandName}>Orbitly</div>
              <div style={brandSub}>Admin Control Center</div>
            </div>
          </div>

          <div style={actions}>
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
        <Link href="/admin/dashboard" style={backLink}>
          <ArrowLeft size={15} />
          Back to Dashboard
        </Link>

        <div style={hero}>
          <div>
            <div style={eyebrow}>LEAD MANAGEMENT</div>
            <h1 style={title}>Demo Requests</h1>
            <p style={subtitle}>
              Every business that submits the Book a Demo form appears here.
            </p>
          </div>

          <div style={newBadge}>
            <Clock3 size={15} />
            {data?.newCount ?? 0} new requests
          </div>
        </div>

        {error ? <div style={errorBox}>{error}</div> : null}

        <div style={statsGrid}>
          <Stat label="Total requests" value={data?.total} />
          <Stat label="New" value={data?.byStatus.new} tone="new" />
          <Stat label="Contacted" value={data?.byStatus.contacted} />
          <Stat label="Demo booked" value={data?.byStatus.demo_booked} />
          <Stat label="Closed" value={data?.byStatus.closed} />
        </div>

        <div style={panel}>
          <div style={tableHeader}>
            <div>
              <div style={panelTitle}>Incoming demo leads</div>
              <div style={panelSub}>
                Call the owner, then update the status so no lead gets missed.
              </div>
            </div>

            <div style={search}>
              <Search size={16} color={C.soft} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search business or owner"
                style={searchInput}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={table}>
              <thead>
                <tr>
                  <th style={th}>Business</th>
                  <th style={th}>Owner</th>
                  <th style={th}>Mobile</th>
                  <th style={th}>Requested</th>
                  <th style={th}>Status</th>
                  <th style={th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={empty}>
                      Loading demo requests…
                    </td>
                  </tr>
                ) : filtered.length ? (
                  filtered.map((item) => (
                    <tr key={item.id}>
                      <td style={td}>
                        <div style={personCell}>
                          <div style={avatar}>
                            <Building2 size={15} />
                          </div>
                          <div>
                            <div style={name}>{item.businessName}</div>
                            <div style={meta}>Demo request</div>
                          </div>
                        </div>
                      </td>

                      <td style={td}>
                        <div style={personCell}>
                          <User size={14} color={C.soft} />
                          <span style={name}>{item.ownerName}</span>
                        </div>
                      </td>

                      <td style={td}>
                        <a href={`tel:+91${item.mobile}`} style={phone}>
                          <Phone size={13} />
                          +91 {item.mobile}
                        </a>
                      </td>

                      <td style={td}>{formatDate(item.createdAt)}</td>

                      <td style={td}>
                        <StatusBadge status={item.status} />
                      </td>

                      <td style={td}>
                        <div style={statusActions}>
                          <button
                            disabled={savingId === item.id}
                            onClick={() => updateStatus(item.id, 'contacted')}
                            style={smallButton}
                          >
                            Contacted
                          </button>

                          <button
                            disabled={savingId === item.id}
                            onClick={() => updateStatus(item.id, 'demo_booked')}
                            style={smallButton}
                          >
                            Booked
                          </button>

                          <button
                            disabled={savingId === item.id}
                            onClick={() => updateStatus(item.id, 'closed')}
                            style={{ ...smallButton, color: C.green }}
                          >
                            Closed
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={empty}>
                      No demo requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value?: number
  tone?: 'new'
}) {
  return (
    <div style={stat}>
      <div style={statLabel}>{label}</div>
      <div style={{ ...statValue, color: tone === 'new' ? C.authority : C.midnight }}>
        {value ?? '—'}
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: Status }) {
  const config = {
    new: { label: 'New', color: C.authority, icon: Clock3 },
    contacted: { label: 'Contacted', color: C.amber, icon: Phone },
    demo_booked: { label: 'Demo booked', color: C.vivid, icon: CheckCircle2 },
    closed: { label: 'Closed', color: C.green, icon: XCircle },
  }[status]

  const Icon = config.icon

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '6px 9px',
        borderRadius: 999,
        background: `${config.color}12`,
        color: config.color,
        fontSize: 11.5,
        fontWeight: 800,
      }}
    >
      <Icon size={12} />
      {config.label}
    </span>
  )
}

function formatDate(value?: string) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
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

const brand: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const brandName: CSSProperties = {
  fontFamily: "'Sora', system-ui, sans-serif",
  fontWeight: 800,
  fontSize: 17,
}

const brandSub: CSSProperties = {
  marginTop: 2,
  fontSize: 10.5,
  color: C.muted,
  fontWeight: 600,
}

const actions: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 9,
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
  padding: '28px 24px 55px',
}

const backLink: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  color: C.authority,
  textDecoration: 'none',
  fontSize: 12.5,
  fontWeight: 700,
}

const hero: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-end',
  gap: 20,
  marginTop: 23,
  marginBottom: 24,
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
  lineHeight: 1.55,
}

const newBadge: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 12px',
  borderRadius: 999,
  background: 'rgba(124,58,237,.09)',
  color: C.authority,
  fontSize: 12,
  fontWeight: 800,
}

const errorBox: CSSProperties = {
  marginBottom: 18,
  padding: 12,
  borderRadius: 12,
  background: 'rgba(229,72,77,.08)',
  color: C.red,
  fontSize: 13,
}

const statsGrid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(5,minmax(0,1fr))',
  gap: 12,
  marginBottom: 22,
}

const stat: CSSProperties = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: 16,
}

const statLabel: CSSProperties = {
  fontSize: 11.5,
  color: C.muted,
  fontWeight: 600,
}

const statValue: CSSProperties = {
  marginTop: 5,
  fontFamily: "'Sora', system-ui, sans-serif",
  fontSize: 25,
  fontWeight: 800,
}

const panel: CSSProperties = {
  background: C.white,
  border: `1px solid ${C.border}`,
  borderRadius: 19,
  padding: 20,
}

const tableHeader: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 15,
  marginBottom: 17,
}

const panelTitle: CSSProperties = {
  fontFamily: "'Sora', system-ui, sans-serif",
  fontWeight: 800,
  fontSize: 15,
}

const panelSub: CSSProperties = {
  marginTop: 4,
  fontSize: 11.5,
  color: C.muted,
}

const search: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: 270,
  border: `1px solid ${C.border}`,
  borderRadius: 11,
  padding: '9px 11px',
}

const searchInput: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: 0,
  outline: 0,
  fontSize: 12.5,
  color: C.midnight,
}

const table: CSSProperties = {
  width: '100%',
  minWidth: 900,
  borderCollapse: 'collapse',
}

const th: CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  borderBottom: `1px solid ${C.border}`,
  fontSize: 10.5,
  textTransform: 'uppercase',
  letterSpacing: '.06em',
  color: C.muted,
  whiteSpace: 'nowrap',
}

const td: CSSProperties = {
  padding: '13px 12px',
  borderBottom: `1px solid ${C.border}`,
  fontSize: 12.5,
  color: C.midnight,
  whiteSpace: 'nowrap',
}

const personCell: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
}

const avatar: CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 10,
  display: 'grid',
  placeItems: 'center',
  background: 'rgba(124,58,237,.10)',
  color: C.authority,
  flexShrink: 0,
}

const name: CSSProperties = {
  fontSize: 12.5,
  fontWeight: 750,
  color: C.midnight,
}

const meta: CSSProperties = {
  marginTop: 3,
  fontSize: 10.5,
  color: C.muted,
}

const phone: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  color: C.authority,
  textDecoration: 'none',
  fontWeight: 700,
}

const statusActions: CSSProperties = {
  display: 'flex',
  gap: 6,
}

const smallButton: CSSProperties = {
  border: `1px solid ${C.border}`,
  borderRadius: 9,
  background: C.white,
  color: C.authority,
  padding: '7px 8px',
  fontSize: 10.5,
  fontWeight: 750,
  cursor: 'pointer',
}

const empty: CSSProperties = {
  padding: 35,
  textAlign: 'center',
  color: C.muted,
  fontSize: 13,
}

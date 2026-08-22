'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import {
  Building2, Users, Stamp, Gift, Clock3, TrendingUp,
  Search, LogOut, RefreshCw, ArrowUpRight, Phone,
  ShieldCheck, XCircle, CheckCircle2, Trash2
} from 'lucide-react'

type BusinessRow = {
  id: string
  name: string
  ownerName: string
  mobile?: string
  email?: string
  businessType?: string
  createdAt?: string
  customerCount: number
  approvedStamps: number
  pendingStamps: number
  rejectedStamps: number
  rewardsRedeemed: number
}

type Overview = {
  totals: {
    businesses: number
    customers: number
    approvedStamps: number
    pendingStamps: number
    rejectedStamps: number
    rewardsRedeemed: number
  }
  recentBusinesses: BusinessRow[]
  businesses: BusinessRow[]
}

const C = {
  midnight: '#2E1065',
  authority: '#6D28D9',
  vivid: '#7C3AED',
  soft: '#A78BFA',
  lavender: '#C4B5FD',
  border: '#E9E2F8',
  page: '#F7F5FC',
  white: '#FFFFFF',
  muted: '#6B7185',
  green: '#16A34A',
  amber: '#B45309',
  red: '#E5484D',
}

export default function AdminDashboardClient() {
  const [data, setData] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' })
      if (res.status === 401) {
        window.location.href = '/admin'
        return
      }
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Could not load admin data.')
      setData(json)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load admin data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    window.location.href = '/admin'
  }

  const filtered = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    if (!q) return data.businesses
    return data.businesses.filter((b) =>
      [b.name, b.ownerName, b.mobile, b.email, b.businessType]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [data, query])

  const totals = data?.totals

  return (
    <>
      <style>{responsiveCss}</style>
      <main style={page}>
      <header style={header}>
        <div style={headerInner}>
          <div style={brand}>
            <img src="/Logooo.png" alt="Orbitly" style={{ width: 38, height: 38, objectFit: 'contain' }} />
            <div>
              <div style={brandName}>Orbitly</div>
              <div style={brandSub}>Admin Control Center</div>
            </div>
          </div>

          <div style={headerActions}>
            <Link href="/admin/demo-requests" style={{textDecoration: 'none'}}>
              <button style={{...demoRequestsButton}} title="View demo requests">
                <Clock3 size={16} />
                Demo Requests
              </button>
            </Link>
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
        <div className="orbit-admin-hero" style={heroRow}>
          <div>
            <div style={eyebrow}>OVERVIEW</div>
            <h1 style={title}>Orbitly platform</h1>
            <p style={subtitle}>
              Monitor registered businesses, customer growth and loyalty activity from one place.
            </p>
          </div>

          <div style={securePill}>
            <ShieldCheck size={16} />
            Admin only
          </div>
        </div>

        {error ? <div style={errorBox}>{error}</div> : null}

        <div className="orbit-admin-metrics" style={metricGrid}>
          <Metric icon={<Building2 size={19} />} label="Businesses" value={totals?.businesses} />
          <Metric icon={<Users size={19} />} label="Customers" value={totals?.customers} />
          <Metric icon={<Stamp size={19} />} label="Approved stamps" value={totals?.approvedStamps} />
          <Metric icon={<Gift size={19} />} label="Rewards redeemed" value={totals?.rewardsRedeemed} />
          <Metric icon={<Clock3 size={19} />} label="Pending stamps" value={totals?.pendingStamps} tone="amber" />
          <Metric icon={<XCircle size={19} />} label="Rejected stamps" value={totals?.rejectedStamps} tone="red" />
        </div>

        <Link href="/admin/demo-requests" style={demoLink}>
          <div style={demoCard}>
            <div style={demoCardContent}>
              <Clock3 size={20} style={{color: C.authority}} />
              <div>
                <div style={demoCardTitle}>Demo Requests</div>
                <div style={demoCardSub}>Manage incoming demo booking leads</div>
              </div>
            </div>
            <ArrowUpRight size={18} style={{color: C.soft, flexShrink: 0}} />
          </div>
        </Link>

        <div className="orbit-admin-insights" style={insightGrid}>
          <div style={panel}>
            <div style={panelHeader}>
              <div>
                <div style={panelTitle}>Platform health</div>
                <div style={panelSub}>Current data from MongoDB</div>
              </div>
            </div>

            <div style={healthList}>
              <HealthRow
                label="Businesses with customer activity"
                value={
                  data
                    ? `${data.businesses.filter((b) => b.customerCount > 0).length} / ${data.businesses.length}`
                    : '—'
                }
              />
              <HealthRow
                label="Businesses with pending requests"
                value={
                  data
                    ? `${data.businesses.filter((b) => b.pendingStamps > 0).length}`
                    : '—'
                }
                tone="amber"
              />
              <HealthRow
                label="Average customers / business"
                value={
                  data && totals?.businesses
                    ? (totals.customers / totals.businesses).toFixed(1)
                    : '0.0'
                }
              />
            </div>
          </div>

          <div style={panel}>
            <div style={panelHeader}>
              <div>
                <div style={panelTitle}>Recently registered</div>
                <div style={panelSub}>Newest businesses in the system</div>
              </div>
              <Building2 size={18} color={C.soft} />
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {loading ? (
                <SkeletonRows />
              ) : data?.recentBusinesses.length ? (
                data.recentBusinesses.slice(0, 5).map((b) => (
                  <div key={b.id} style={recentRow}>
                    <div style={avatar}>{(b.name || '?').charAt(0).toUpperCase()}</div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={rowName}>{b.name}</div>
                      <div style={rowMeta}>{b.ownerName || 'Owner not set'}</div>
                    </div>
                    <div style={dateText}>{formatDate(b.createdAt)}</div>
                  </div>
                ))
              ) : (
                <Empty text="No businesses registered yet." />
              )}
            </div>
          </div>
        </div>

        <div style={{ ...panel, marginTop: 22 }}>
          <div className="orbit-admin-table-header" style={tableHeader}>
            <div>
              <div style={panelTitle}>All businesses</div>
              <div style={panelSub}>Customer and loyalty activity by business</div>
            </div>

            <div className="orbit-admin-search" style={searchWrap}>
              <Search size={16} color={C.soft} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search business or owner"
                style={searchInput}
              />
            </div>
          </div>

          <div style={tableScroll}>
            <table style={table}>
              <thead>
                <tr>
                  <th style={th}>Business</th>
                  <th style={th}>Owner</th>
                  <th style={th}>Customers</th>
                  <th style={th}>Approved</th>
                  <th style={th}>Pending</th>
                  <th style={th}>Rejected</th>
                  <th style={th}>Rewards</th>
                  <th style={th}>Registered</th>
                  <th style={th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} style={emptyCell}>Loading business data…</td></tr>
                ) : filtered.length ? (
                  filtered.map((b) => (
                    <tr key={b.id}>
                      <td style={td}>
                        <Link href={`/admin/businesses/${b.id}`} style={{textDecoration: 'none'}}>
                          <div style={{...businessCell, cursor: 'pointer'}}>
                            <div style={avatar}>{(b.name || '?').charAt(0).toUpperCase()}</div>
                            <div>
                              <div style={{...rowName, color: C.authority}}>{b.name || 'Unnamed business'}</div>
                              <div style={rowMeta}>{b.businessType || 'Business'}</div>
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td style={td}>
                        <div style={rowName}>{b.ownerName || '—'}</div>
                        {b.mobile ? (
                          <a href={`tel:${b.mobile}`} style={phoneLink}>
                            <Phone size={12} /> {b.mobile}
                          </a>
                        ) : null}
                      </td>
                      <td style={td}><strong>{b.customerCount}</strong></td>
                      <td style={td}><Badge tone="green"><CheckCircle2 size={12} />{b.approvedStamps}</Badge></td>
                      <td style={td}><Badge tone="amber"><Clock3 size={12} />{b.pendingStamps}</Badge></td>
                      <td style={td}><Badge tone="red"><XCircle size={12} />{b.rejectedStamps}</Badge></td>
                      <td style={td}><strong>{b.rewardsRedeemed}</strong></td>
                      <td style={td}>{formatDate(b.createdAt)}</td>
                      <td style={td}>
                        <Link href={`/admin/businesses/${b.id}`} style={{textDecoration: 'none'}}>
                          <button style={iconButton} title="View business details">
                            <ArrowUpRight size={14} />
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={9} style={emptyCell}>No matching businesses.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={footerNote}>
          <TrendingUp size={15} />
          Metrics are calculated from the registered Business, Customer and StampRequest records.
        </div>
      </section>
      </main>
    </>
  )
}

function Metric({
  icon, label, value, tone = 'violet'
}: {
  icon: React.ReactNode
  label: string
  value?: number
  tone?: 'violet' | 'amber' | 'red'
}) {
  const color = tone === 'amber' ? C.amber : tone === 'red' ? C.red : C.authority
  return (
    <div style={metricCard}>
      <div style={{ ...metricIcon, color, background: tone === 'violet' ? 'rgba(124,58,237,.10)' : `${color}15` }}>
        {icon}
      </div>
      <div style={metricLabel}>{label}</div>
      <div style={metricValue}>{value ?? '—'}</div>
    </div>
  )
}

function HealthRow({ label, value, tone }: { label: string; value: string; tone?: 'amber' }) {
  return (
    <div style={healthRow}>
      <div style={healthLabel}>{label}</div>
      <div style={{ ...healthValue, color: tone === 'amber' ? C.amber : C.midnight }}>{value}</div>
    </div>
  )
}

function Badge({ children, tone }: { children: React.ReactNode; tone: 'green' | 'amber' | 'red' }) {
  const color = tone === 'green' ? C.green : tone === 'amber' ? C.amber : C.red
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '5px 8px', borderRadius: 999,
      fontSize: 12, fontWeight: 700,
      color, background: `${color}12`,
    }}>
      {children}
    </span>
  )
}

function Empty({ text }: { text: string }) {
  return <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: C.muted }}>{text}</div>
}

function SkeletonRows() {
  return <>{[1,2,3].map((n) => <div key={n} style={{ height: 48, borderRadius: 12, background: C.page }} />)}</>
}

function formatDate(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const page: CSSProperties = {
  minHeight: '100vh',
  background: C.page,
  color: C.midnight,
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
}
const header: CSSProperties = {
  position: 'sticky', top: 0, zIndex: 20,
  background: 'rgba(255,255,255,.92)',
  backdropFilter: 'blur(16px)',
  borderBottom: `1px solid ${C.border}`,
}
const headerInner: CSSProperties = { maxWidth: 1320, margin: '0 auto', padding: '15px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }
const brand: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10 }
const brandName: CSSProperties = { fontFamily: "'Sora', system-ui, sans-serif", fontWeight: 800, fontSize: 17 }
const brandSub: CSSProperties = { marginTop: 2, fontSize: 10.5, color: C.muted, fontWeight: 600 }
const headerActions: CSSProperties = { display: 'flex', gap: 9, alignItems: 'center' }
const demoRequestsButton: CSSProperties = { display: 'flex', alignItems: 'center', gap: 7, border: `1.5px solid ${C.authority}`, borderRadius: 11, background: 'rgba(109,40,217,0.08)', padding: '9px 12px', color: C.authority, cursor: 'pointer', fontWeight: 700, fontSize: 12.5, transition: 'all 0.2s' }
const iconButton: CSSProperties = { width: 38, height: 38, borderRadius: 11, border: `1px solid ${C.border}`, background: C.white, display: 'grid', placeItems: 'center', cursor: 'pointer', color: C.authority }
const logoutButton: CSSProperties = { display: 'flex', alignItems: 'center', gap: 7, border: `1px solid ${C.border}`, borderRadius: 11, background: C.white, padding: '9px 12px', color: C.midnight, cursor: 'pointer', fontWeight: 700, fontSize: 12.5 }
const content: CSSProperties = { maxWidth: 1320, margin: '0 auto', padding: '34px 24px 55px' }
const heroRow: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, marginBottom: 25 }
const eyebrow: CSSProperties = { fontSize: 11, fontWeight: 800, letterSpacing: '.2em', color: C.vivid }
const title: CSSProperties = { margin: '7px 0 0', fontFamily: "'Sora', system-ui, sans-serif", fontSize: 'clamp(28px,4vw,42px)', letterSpacing: '-.035em' }
const subtitle: CSSProperties = { margin: '9px 0 0', fontSize: 13.5, color: C.muted, maxWidth: 610, lineHeight: 1.55 }
const securePill: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 11px', borderRadius: 999, background: 'rgba(124,58,237,.08)', color: C.authority, fontSize: 11.5, fontWeight: 800, whiteSpace: 'nowrap' }
const errorBox: CSSProperties = { marginBottom: 18, padding: 12, borderRadius: 12, background: 'rgba(229,72,77,.08)', color: C.red, fontSize: 13 }
const metricGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 12 }
const metricCard: CSSProperties = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 17, padding: 17, boxShadow: '0 15px 35px -30px rgba(76,29,149,.35)' }
const metricIcon: CSSProperties = { width: 37, height: 37, borderRadius: 11, display: 'grid', placeItems: 'center', marginBottom: 13 }
const metricLabel: CSSProperties = { fontSize: 11.5, color: C.muted, fontWeight: 600 }
const metricValue: CSSProperties = { marginTop: 3, fontFamily: "'Sora', system-ui, sans-serif", fontSize: 25, fontWeight: 800, color: C.midnight }
const demoLink: CSSProperties = { textDecoration: 'none', display: 'block', marginTop: 22 }
const demoCard: CSSProperties = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 17, padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 15px 35px -30px rgba(76,29,149,.35)' }
const demoCardContent: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12 }
const demoCardTitle: CSSProperties = { fontSize: 13.5, fontWeight: 800, color: C.midnight }
const demoCardSub: CSSProperties = { marginTop: 3, fontSize: 11.5, color: C.muted }
const insightGrid: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, marginTop: 22 }
const panel: CSSProperties = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 19, padding: 20, boxShadow: '0 20px 45px -38px rgba(76,29,149,.28)' }
const panelHeader: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 }
const panelTitle: CSSProperties = { fontFamily: "'Sora', system-ui, sans-serif", fontWeight: 800, fontSize: 15 }
const panelSub: CSSProperties = { marginTop: 4, fontSize: 11.5, color: C.muted }
const healthList: CSSProperties = { display: 'grid', gap: 10 }
const healthRow: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 13px', borderRadius: 12, background: C.page }
const healthLabel: CSSProperties = { fontSize: 12.5, color: C.muted }
const healthValue: CSSProperties = { fontSize: 13.5, fontWeight: 800 }
const recentRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0' }
const avatar: CSSProperties = { width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'rgba(124,58,237,.10)', color: C.authority, fontWeight: 800, fontSize: 13, flexShrink: 0 }
const rowName: CSSProperties = { fontSize: 12.5, fontWeight: 750, color: C.midnight }
const rowMeta: CSSProperties = { marginTop: 3, fontSize: 10.5, color: C.muted }
const dateText: CSSProperties = { fontSize: 10.5, color: C.muted, whiteSpace: 'nowrap' }
const tableHeader: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 15, marginBottom: 17 }
const searchWrap: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, width: 270, border: `1px solid ${C.border}`, borderRadius: 11, padding: '9px 11px' }
const searchInput: CSSProperties = { flex: 1, minWidth: 0, border: 0, outline: 0, fontSize: 12.5, color: C.midnight }
const tableScroll: CSSProperties = { overflowX: 'auto' }
const table: CSSProperties = { width: '100%', minWidth: 950, borderCollapse: 'collapse' }
const th: CSSProperties = { textAlign: 'left', padding: '10px 12px', borderBottom: `1px solid ${C.border}`, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: C.muted, whiteSpace: 'nowrap' }
const td: CSSProperties = { padding: '13px 12px', borderBottom: `1px solid ${C.border}`, fontSize: 12.5, color: C.midnight, whiteSpace: 'nowrap' }
const businessCell: CSSProperties = { display: 'flex', alignItems: 'center', gap: 9 }
const phoneLink: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4, color: C.authority, textDecoration: 'none', fontSize: 10.5 }
const emptyCell: CSSProperties = { padding: 30, textAlign: 'center', color: C.muted, fontSize: 13 }
const footerNote: CSSProperties = { display: 'flex', alignItems: 'center', gap: 7, marginTop: 17, fontSize: 11, color: C.muted }

const responsiveCss = `
@media (max-width: 1050px) {
  .orbit-admin-metrics { grid-template-columns: repeat(3, minmax(0,1fr)) !important; }
}
@media (max-width: 820px) {
  .orbit-admin-insights { grid-template-columns: 1fr !important; }
  .orbit-admin-hero { align-items: flex-start !important; flex-direction: column !important; }
}
@media (max-width: 620px) {
  .orbit-admin-metrics { grid-template-columns: repeat(2, minmax(0,1fr)) !important; }
  .orbit-admin-search { width: 100% !important; }
  .orbit-admin-table-header { align-items: stretch !important; flex-direction: column !important; }
}
`

if (typeof document !== 'undefined') {
  // CSS is injected once without requiring a separate global stylesheet.
  const id = 'orbit-admin-responsive'
  if (!document.getElementById(id)) {
    const style = document.createElement('style')
    style.id = id
    style.textContent = responsiveCss
    document.head.appendChild(style)
  }
}

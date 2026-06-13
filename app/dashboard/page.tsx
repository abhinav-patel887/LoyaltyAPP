'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutGrid, ClipboardList, Users, Star, Gift, BarChart3, Store, Settings as SettingsIcon,
  ChevronDown, Menu, ArrowRight, ArrowUpRight, LogOut, Coffee, SlidersHorizontal, type LucideIcon,
} from 'lucide-react'
import type { Business, Customer, StampRequest } from '@/lib/db'

/**
 * Orbitly — Owner Dashboard (redesigned to match the brand)
 * Keeps the original data logic (API, polling, approve/reject, redeem, settings).
 * Pure inline styles + a small <style> block. No Tailwind required.
 * Suggested path: app/dashboard/page.tsx   ·   Icons: npm i lucide-react
 */

const LOGO_SRC = '/Logooo.png'


interface DashData {
  business: Business
  stats: { totalCustomers: number; todayScans: number; totalRewards: number; returningRate: number }
  customers: Customer[]
  pending: StampRequest[]
  activity: StampRequest[]
}

/* ---------------------------------- Theme ---------------------------------- */

const authority = '#6D28D9'
const vivid = '#7C3AED'
const lavenderTint = 'rgba(124,58,237,0.10)'
const DARK = '#1B1533'
const MUT = '#6B7185'
const LINE = '#ECEAF4'
const PAGE = '#F7F6FB'
const SURFACE = '#FFFFFF'
const GREEN = '#16A34A'
const GREENBG = 'rgba(22,163,74,0.12)'
const DANGER = '#E5484D'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

type ViewKey = 'dashboard' | 'requests' | 'customers' | 'loyalty' | 'rewards' | 'analytics' | 'profile' | 'settings'
const NAV: ReadonlyArray<{ key: ViewKey; label: string; Icon: LucideIcon }> = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutGrid },
  { key: 'requests', label: 'Stamp Requests', Icon: ClipboardList },
  { key: 'customers', label: 'Customers', Icon: Users },
  { key: 'loyalty', label: 'Loyalty Program', Icon: Star },
  { key: 'rewards', label: 'Rewards', Icon: Gift },
  { key: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { key: 'profile', label: 'Business Profile', Icon: Store },
  { key: 'settings', label: 'Settings', Icon: SettingsIcon },
]

/* Placeholder trend figures — wire these to real period-over-period data later. */
const TRENDS = ['+18.5%', '+22.1%', '+15.5%', '+12.7%'] as const

/* --------------------------------- Helpers --------------------------------- */

const AVATAR_COLORS = ['#7C3AED', '#6D28D9', '#9333EA', '#8B5CF6', '#A855F7', '#6366F1']
function initialOf(name?: string, fallback?: string) {
  const s = (name || fallback || '?').trim()
  return (s[0] || '?').toUpperCase()
}
function avatarColor(seed?: string) {
  const s = seed || ''
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}
function timeAgo(iso?: string) {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  const m = Math.floor(ms / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} hr ago`
  return `${Math.floor(h / 24)} d ago`
}

function useBrandFonts() {
  useEffect(() => {
    const id = 'orbitly-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id; link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'
    document.head.appendChild(link)
  }, [])
}

/* ----------------------------------- Page ---------------------------------- */

export default function Dashboard() {
  useBrandFonts()
  const router = useRouter()
  const [data, setData] = useState<DashData | null>(null)
  const [view, setView] = useState<ViewKey>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [billAmounts, setBillAmounts] = useState<Record<string, string>>({})
  const [settingsForm, setSettingsForm] = useState({ name: '', stampGoal: 3, minAmount: 200, rewardText: '', address: '' })
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [qrUrl, setQrUrl] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function showToast(msg: string, type: 'success' | 'error') {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ msg, type })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('biz_token') : null

  const fetchData = useCallback(async () => {
    if (!token) { router.push('/login'); return }
    try {
      const res = await fetch('/api/business', { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 401) { router.push('/login'); return }
      const d = await res.json()
      setSettingsForm(prev => prev.name ? prev : { name: d.business.name, stampGoal: d.business.stampGoal, minAmount: d.business.minAmount, rewardText: d.business.rewardText, address: d.business.address || '' })
      setData(d)
      setQrUrl(`${window.location.origin}/scan/${d.business.id}`)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [token, router])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { const iv = setInterval(fetchData, 5000); return () => clearInterval(iv) }, [fetchData])

  async function resolve(requestId: string, action: 'approved' | 'rejected') {
    const bill = parseInt(billAmounts[requestId] || '0')
    if (action === 'approved' && bill < (data?.business.minAmount || 200)) return
    setActionLoading(requestId)
    const req = data?.pending.find(r => r.id === requestId)
    try {
      await fetch('/api/stamps', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ requestId, action, billAmount: bill }),
      })
      await fetchData()
      showToast(action === 'approved'
        ? `Stamp confirmed for ${req?.customerName || req?.customerPhone || 'customer'}`
        : `Request rejected for ${req?.customerName || req?.customerPhone || 'customer'}`, action === 'approved' ? 'success' : 'error')
    } finally { setActionLoading(null) }
  }

  async function redeem(customerId: string) {
    const amountStr = window.prompt('How much did the customer save today? (₹)')
    if (amountStr === null) return
    const savedAmount = parseInt(amountStr, 10)
    if (isNaN(savedAmount) || savedAmount < 0) { showToast('Please enter a valid amount', 'error'); return }
    setActionLoading(customerId)
    try {
      await fetch('/api/stamps/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ customerId, savedAmount }),
      })
      await fetchData()
      showToast(`Reward redeemed (₹${savedAmount} saved)`, 'success')
    } finally { setActionLoading(null) }
  }

  async function saveSettings() {
    await fetch('/api/business', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(settingsForm),
    })
    setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2500)
    await fetchData()
  }

  function signOut() { localStorage.removeItem('biz_token'); router.push('/login') }
  function go(v: ViewKey) { setView(v); setSidebarOpen(false) }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE }}>
      <DashStyles />
      <div style={{ textAlign: 'center' }}>
        <div className="dash-spinner" style={{ margin: '0 auto 14px' }} />
        <p style={{ color: MUT, fontSize: 14, fontFamily: fontBody }}>Loading dashboard…</p>
      </div>
    </div>
  )
  if (!data) return null

  const { business, stats, customers, pending, activity } = data
  const minAmt = business.minAmount
  const totalStamps = customers.reduce((s, c) => s + (c.stamps || 0), 0)
  const avgStamps = customers.length ? Math.round(totalStamps / customers.length) : 0
  const statCards = [
    { label: 'Total Customers', value: stats.totalCustomers.toLocaleString('en-IN') },
    { label: 'Total Stamps', value: totalStamps.toLocaleString('en-IN') },
    { label: 'Rewards Redeemed', value: stats.totalRewards.toLocaleString('en-IN') },
    { label: 'Repeat Visits', value: `${stats.returningRate}%` },
  ]
  const heading = NAV.find(n => n.key === view)?.label ?? 'Dashboard'

  return (
    <div className="dash-shell" style={{ minHeight: '100vh', background: PAGE, fontFamily: fontBody }}>
      <DashStyles />

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 22, right: 22, zIndex: 9999,
          background: toast.type === 'success' ? GREEN : DANGER, color: '#fff',
          padding: '13px 20px', borderRadius: 12, boxShadow: '0 12px 32px rgba(0,0,0,0.20)',
          fontSize: 14.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, maxWidth: 340,
          animation: 'toastIn .3s cubic-bezier(.34,1.56,.64,1)',
        }}>
          {toast.type === 'success' ? '🎉' : '⚠️'} {toast.msg}
        </div>
      )}

      {/* Mobile overlay */}
      {sidebarOpen && <div className="dash-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`dash-side ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '22px 22px 11px' }}>
          <img
            src={LOGO_SRC}
            alt="Orbitly"
            style={{ height: 50, width: 'auto', display: 'block' }}
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
          />
          <span style={{ fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: DARK }}>
            Orbitly
          </span>
        </div>
        <nav style={{ padding: '14px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {NAV.map(({ key, label, Icon }) => {
            const active = view === key
            return (
              <button key={key} className="dash-nav" onClick={() => go(key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: active ? lavenderTint : 'transparent', color: active ? authority : MUT,
                  fontFamily: fontBody, fontSize: 15, fontWeight: active ? 600 : 500, textAlign: 'left', width: '100%',
                }}>
                <Icon size={19} strokeWidth={2} style={{ color: active ? authority : MUT, flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{label}</span>
                {key === 'requests' && pending.length > 0 && (
                  <span style={{ background: DANGER, color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 999, minWidth: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 6px' }}>{pending.length}</span>
                )}
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Main */}
      <div className="dash-main">
        {/* Top bar */}
        <header className="dash-topbar">
          <button className="dash-burger" aria-label="Menu" onClick={() => setSidebarOpen(true)}>
            <Menu size={22} style={{ color: DARK }} />
          </button>
          <div style={{ flex: 1 }} />
          <div style={{ position: 'relative' }}>
            <button onClick={() => setMenuOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 12 }}>
              <Avatar name={business.name} size={36} />
              <span className="dash-bizname" style={{ fontSize: 15, fontWeight: 600, color: DARK }}>{business.name}</span>
              <ChevronDown size={18} style={{ color: MUT }} />
            </button>
            {menuOpen && (
              <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', background: SURFACE, border: `1px solid ${LINE}`, borderRadius: 12, boxShadow: '0 16px 40px -12px rgba(16,24,40,0.18)', minWidth: 170, overflow: 'hidden', zIndex: 200 }}>
                <button onClick={signOut} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer', fontFamily: fontBody, fontSize: 14, fontWeight: 600, color: DANGER, textAlign: 'left' }}>
                  <LogOut size={17} /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <div className="dash-content">
          <h1 style={{ fontFamily: fontDisplay, margin: '0 0 24px', fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em', color: DARK }}>{heading}</h1>


          {/* -------------------- DASHBOARD -------------------- */}
          {view === 'dashboard' && (
            <>
              <div className="dash-stats">
                {statCards.map((s, i) => (
                  <div key={s.label} className="dash-card" style={{ padding: '22px 24px' }}>
                    <div style={{ fontSize: 14.5, color: MUT, marginBottom: 8 }}>{s.label}</div>
                    <div style={{ fontFamily: fontDisplay, fontSize: 30, fontWeight: 800, color: DARK, letterSpacing: '-0.02em' }}>{s.value}</div>
                    <div style={{ marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22, borderRadius: 999, background: GREENBG }}>
                        <ArrowUpRight size={13} strokeWidth={2.6} style={{ color: GREEN }} />
                      </span>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: GREEN }}>{TRENDS[i]}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="dash-grid" style={{ marginTop: 22 }}>
                {/* Stamp Requests */}
                <div className="dash-card" style={{ padding: '24px 26px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                    <h2 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 20, fontWeight: 800, color: DARK }}>Stamp Requests</h2>
                    <SlidersHorizontal size={20} style={{ color: MUT }} />
                  </div>

                  {pending.length === 0 ? (
                    <EmptyState title="All clear" body="No pending stamp requests right now." />
                  ) : (
                    <div>
                      {pending.slice(0, 3).map((req, i) => (
                        <RequestRow key={req.id} req={req} minAmt={minAmt} divider={i < Math.min(pending.length, 3) - 1}
                          bill={billAmounts[req.id] || ''} onBill={(v) => setBillAmounts(p => ({ ...p, [req.id]: v }))}
                          loading={actionLoading === req.id} onApprove={() => resolve(req.id, 'approved')} onReject={() => resolve(req.id, 'rejected')} />
                      ))}
                    </div>
                  )}

                  <button onClick={() => go('requests')} style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', fontFamily: fontBody, fontSize: 15, fontWeight: 700, color: authority, padding: 0 }}>
                    View all requests <ArrowRight size={17} strokeWidth={2.4} />
                  </button>
                </div>

                {/* Program Overview */}
                <div className="dash-card" style={{ padding: '24px 26px' }}>
                  <h2 style={{ fontFamily: fontDisplay, margin: '0 0 18px', fontSize: 20, fontWeight: 800, color: DARK }}>Program Overview</h2>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: 14, background: lavenderTint, flexShrink: 0 }}>
                      <Coffee size={22} strokeWidth={2} style={{ color: authority }} />
                    </span>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: DARK }}>{business.name}</div>
                      <div style={{ fontSize: 14, color: MUT }}>Buy ₹{business.minAmount} or more</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 20 }}>
                    <Ring value={avgStamps} goal={business.stampGoal} />
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: DARK }}>{avgStamps}/{business.stampGoal}</div>
                      <div style={{ fontSize: 14, color: MUT }}>Avg. stamps collected</div>
                    </div>
                  </div>

                  <div style={{ background: lavenderTint, borderRadius: 14, padding: '14px 16px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: authority, marginBottom: 4 }}>Reward</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: DARK }}>{business.rewardText}</div>
                    <div style={{ fontSize: 13.5, color: MUT, marginTop: 2 }}>on your {business.stampGoal}th stamp</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* -------------------- STAMP REQUESTS (full) -------------------- */}
          {view === 'requests' && (
            <>
              <div className="dash-card" style={{ padding: '24px 26px' }}>
                {pending.length === 0 ? (
                  <EmptyState title="All clear" body="No pending stamp requests right now." />
                ) : (
                  pending.map((req, i) => (
                    <RequestRow key={req.id} req={req} minAmt={minAmt} divider={i < pending.length - 1}
                      bill={billAmounts[req.id] || ''} onBill={(v) => setBillAmounts(p => ({ ...p, [req.id]: v }))}
                      loading={actionLoading === req.id} onApprove={() => resolve(req.id, 'approved')} onReject={() => resolve(req.id, 'rejected')} />
                  ))
                )}
              </div>

              {activity.length > 0 && (
                <div style={{ marginTop: 22 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: MUT, margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Recent activity</h3>
                  <div className="dash-card" style={{ overflow: 'hidden' }}>
                    {activity.slice(0, 8).map((a, i) => (
                      <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 20px', borderBottom: i < Math.min(activity.length, 8) - 1 ? `1px solid ${LINE}` : 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Avatar name={a.customerName} fallback={a.customerPhone} size={34} />
                          <div>
                            <span style={{ fontSize: 14.5, fontWeight: 600, color: DARK }}>{a.customerName || a.customerPhone}</span>
                            {a.billAmount ? <span style={{ fontSize: 13, color: MUT, marginLeft: 8 }}>₹{a.billAmount}</span> : null}
                          </div>
                        </div>
                        <span style={{ fontSize: 12.5, fontWeight: 700, padding: '3px 10px', borderRadius: 999, color: a.status === 'approved' ? GREEN : DANGER, background: a.status === 'approved' ? GREENBG : 'rgba(229,72,77,0.12)' }}>{a.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* -------------------- CUSTOMERS -------------------- */}
          {view === 'customers' && (
            <div className="dash-card" style={{ overflow: 'hidden' }}>
              {customers.length === 0 ? (
                <EmptyState title="No customers yet" body="Share your QR code to get your first loyal customer." />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <div style={{ minWidth: 560 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 80px 90px 120px', padding: '12px 20px', borderBottom: `1px solid ${LINE}`, background: '#FBFAFE' }}>
                      {['Customer', 'Stamps', 'Visits', 'Redeemed', ''].map(h => (
                        <span key={h} style={{ fontSize: 12, fontWeight: 700, color: MUT, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</span>
                      ))}
                    </div>
                    {customers.map((c, i) => {
                      const hasReward = c.stamps >= business.stampGoal
                      return (
                        <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '1fr 110px 80px 90px 120px', alignItems: 'center', padding: '13px 20px', borderBottom: i < customers.length - 1 ? `1px solid ${LINE}` : 'none' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <Avatar name={c.name} fallback={c.phone} size={36} />
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14.5, color: DARK }}>{c.name || 'Customer'}</div>
                              <div style={{ fontSize: 12.5, color: MUT }}>{c.phone}</div>
                            </div>
                          </div>
                          <div>
                            <div style={{ display: 'flex', gap: 3 }}>
                              {Array.from({ length: business.stampGoal }, (_, j) => (
                                <span key={j} style={{ width: 8, height: 8, borderRadius: '50%', background: j < c.stamps ? authority : LINE }} />
                              ))}
                            </div>
                            <div style={{ fontSize: 12, color: MUT, marginTop: 4 }}>{c.stamps}/{business.stampGoal}</div>
                          </div>
                          <div style={{ fontSize: 14, color: DARK }}>{c.totalVisits}</div>
                          <div style={{ fontSize: 14, color: DARK }}>{c.redeemed}</div>
                          <div>
                            {hasReward ? (
                              <button className="dash-approve" onClick={() => redeem(c.id)} disabled={actionLoading === c.id}>
                                {actionLoading === c.id ? '…' : 'Redeem →'}
                              </button>
                            ) : (
                              <span style={{ fontSize: 12.5, color: MUT }}>{c.lastVisit ? new Date(c.lastVisit).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'No visits'}</span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* -------------------- BUSINESS PROFILE / SETTINGS -------------------- */}
          {(view === 'settings' || view === 'profile') && (
            <div className="dash-settings">
              <div className="dash-card" style={{ padding: '26px 28px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <Field label="Business name"><input className="dash-input" value={settingsForm.name} onChange={e => setSettingsForm(p => ({ ...p, name: e.target.value }))} /></Field>
                  <Field label="Address"><input className="dash-input" placeholder="e.g. Shop 4, Kondapur Main Road" value={settingsForm.address} onChange={e => setSettingsForm(p => ({ ...p, address: e.target.value }))} /></Field>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Stamps needed">
                      <select className="dash-input" value={settingsForm.stampGoal} onChange={e => setSettingsForm(p => ({ ...p, stampGoal: parseInt(e.target.value) }))}>
                        {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} visits</option>)}
                      </select>
                    </Field>
                    <Field label="Minimum bill (₹)">
                      <select className="dash-input" value={settingsForm.minAmount} onChange={e => setSettingsForm(p => ({ ...p, minAmount: parseInt(e.target.value) }))}>
                        {[100, 150, 200, 300, 500].map(n => <option key={n} value={n}>₹{n}</option>)}
                      </select>
                    </Field>
                  </div>
                  <Field label="Reward text"><input className="dash-input" placeholder="e.g. ₹200 off your next bill" value={settingsForm.rewardText} onChange={e => setSettingsForm(p => ({ ...p, rewardText: e.target.value }))} /></Field>
                  <button className="dash-grad" style={{ alignSelf: 'flex-start', minWidth: 150 }} onClick={saveSettings}>
                    {settingsSaved ? '✓ Saved' : 'Save changes'}
                  </button>
                </div>
              </div>

              {/* QR card */}
              <div className="dash-card" style={{ padding: '24px', textAlign: 'center', height: 'fit-content' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: MUT, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 14 }}>Your QR code</div>
                {qrUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrUrl)}&bgcolor=FFFFFF&color=2E1065&margin=2`} alt="QR Code" width={180} height={180} style={{ borderRadius: 12, display: 'block', margin: '0 auto 14px' }} />
                )}
                <div style={{ fontSize: 14, fontWeight: 600, color: DARK, marginBottom: 4 }}>{business.name}</div>
                <div style={{ fontSize: 12, color: MUT, marginBottom: 14, wordBreak: 'break-all' }}>{qrUrl}</div>
                <a href={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrUrl)}&bgcolor=FFFFFF&color=2E1065&margin=4`} download="orbitly-qr.png" className="dash-outline">Download to print</a>
              </div>
            </div>
          )}

          {/* -------------------- PLACEHOLDERS -------------------- */}
          {(view === 'loyalty' || view === 'rewards' || view === 'analytics') && (
            <div className="dash-card" style={{ padding: '64px 24px', textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, margin: '0 auto 14px', borderRadius: 16, background: lavenderTint }}>
                {view === 'loyalty' ? <Star size={26} style={{ color: authority }} /> : view === 'rewards' ? <Gift size={26} style={{ color: authority }} /> : <BarChart3 size={26} style={{ color: authority }} />}
              </div>
              <div style={{ fontFamily: fontDisplay, fontSize: 19, fontWeight: 800, color: DARK }}>{heading}</div>
              <div style={{ fontSize: 14.5, color: MUT, marginTop: 6 }}>This section is coming soon.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------- Sub-pieces -------------------------------- */

function RequestRow({ req, minAmt, divider, bill, onBill, loading, onApprove, onReject }: {
  req: StampRequest; minAmt: number; divider: boolean; bill: string; onBill: (v: string) => void; loading: boolean; onApprove: () => void; onReject: () => void
}) {
  const amt = parseInt(bill || '0')
  const qualifies = amt >= minAmt
  return (
    <div className="dash-req" style={{ borderBottom: divider ? `1px solid ${LINE}` : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <Avatar name={req.customerName} fallback={req.customerPhone} size={42} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: DARK }}>{req.customerName || 'Customer'}</div>
          <div style={{ fontSize: 13, color: MUT }}>Requested {timeAgo(req.createdAt)}</div>
        </div>
      </div>

      <div className="dash-req-bill">
        <span style={{ fontSize: 14, color: MUT }}>Bill Amount: ₹</span>
        <input className="dash-bill-input" type="number" inputMode="numeric" min={0} placeholder={`${minAmt}`} value={bill} onChange={e => onBill(e.target.value)} />
        {amt > 0 && (qualifies
          ? <span style={{ fontSize: 12, fontWeight: 600, color: GREEN }}>✓</span>
          : <span style={{ fontSize: 12, fontWeight: 600, color: DANGER }}>&lt; ₹{minAmt}</span>)}
      </div>

      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button className="dash-approve" onClick={onApprove} disabled={!qualifies || loading}>{loading ? '…' : 'Approve'}</button>
        <button className="dash-reject" onClick={onReject} disabled={loading}>Reject</button>
      </div>
    </div>
  )
}

function Avatar({ name, fallback, size = 40 }: { name?: string; fallback?: string; size?: number }) {
  return (
    <span style={{ width: size, height: size, borderRadius: '50%', background: avatarColor(name || fallback), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: Math.round(size * 0.42), flexShrink: 0, fontFamily: fontDisplay }}>
      {initialOf(name, fallback)}
    </span>
  )
}

function Ring({ value, goal, size = 116, stroke = 11 }: { value: number; goal: number; size?: number; stroke?: number }) {
  const pct = goal ? Math.min(value / goal, 1) : 0
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} style={{ flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={LINE} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#orbRing)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <defs>
        <linearGradient id="orbRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={authority} />
          <stop offset="100%" stopColor={vivid} />
        </linearGradient>
      </defs>
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.2} fontWeight="800" fill={DARK} fontFamily={fontDisplay}>{value}/{goal}</text>
    </svg>
  )
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
      <div style={{ fontFamily: fontDisplay, fontSize: 17, fontWeight: 700, color: DARK }}>{title}</div>
      <div style={{ fontSize: 14, color: MUT, marginTop: 6 }}>{body}</div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: DARK, marginBottom: 7 }}>{label}</label>
      {children}
    </div>
  )
}

function OrbitMark() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 36, width: 36, borderRadius: 11, background: `linear-gradient(135deg, #4C1D95, ${vivid})` }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill="#DDD6FE" />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke="#DDD6FE" strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  )
}

function DashStyles() {
  return (
    <>
    <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
    <style>{`
      @keyframes toastIn { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }
      @keyframes dashSpin { to { transform:rotate(360deg); } }
      .dash-spinner { width:34px; height:34px; border-radius:50%; border:3px solid ${LINE}; border-top-color:${authority}; animation:dashSpin .7s linear infinite; }

      .dash-shell { display:flex; }
      .dash-overlay { position:fixed; inset:0; background:rgba(15,6,24,0.4); z-index:90; }
      .dash-side {
        width:260px; flex-shrink:0; background:${SURFACE}; border-right:1px solid ${LINE};
        position:sticky; top:0; height:100vh; overflow-y:auto;
      }
      .dash-main { flex:1; min-width:0; }
      .dash-topbar { display:flex; align-items:center; gap:12px; height:72px; padding:0 28px; background:${SURFACE}; border-bottom:1px solid ${LINE}; position:sticky; top:0; z-index:80; }
      .dash-content { padding:30px 28px 60px; max-width:1180px; }
      .dash-burger { display:none; background:none; border:none; cursor:pointer; padding:4px; }

      .dash-nav:hover { background:${lavenderTint}; }
      .dash-card { background:${SURFACE}; border:1px solid ${LINE}; border-radius:18px; box-shadow:0 1px 2px rgba(16,24,40,0.04); }

      .dash-stats { display:grid; grid-template-columns:repeat(4, 1fr); gap:18px; }
      .dash-grid { display:grid; grid-template-columns:1fr; gap:22px; }
      .dash-settings { display:grid; grid-template-columns:1fr; gap:22px; }

      .dash-req { display:flex; align-items:center; gap:16px; padding:16px 2px; flex-wrap:wrap; }
      .dash-req-bill { display:flex; align-items:center; gap:6px; margin-left:auto; }
      .dash-bill-input { width:74px; padding:7px 10px; border:1px solid ${LINE}; border-radius:9px; font-size:14px; font-family:${fontBody}; color:${DARK}; outline:none; }
      .dash-bill-input:focus { border-color:${authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }

      .dash-approve { padding:8px 18px; border-radius:9px; border:none; cursor:pointer; font-family:${fontBody}; font-size:14px; font-weight:600; color:#fff; background:${authority}; transition:background-color .15s ease, opacity .15s ease; }
      .dash-approve:hover:not(:disabled) { background:${vivid}; }
      .dash-approve:disabled { opacity:.45; cursor:not-allowed; }
      .dash-reject { padding:8px 18px; border-radius:9px; cursor:pointer; font-family:${fontBody}; font-size:14px; font-weight:600; color:${authority}; background:#fff; border:1px solid ${authority}; transition:background-color .15s ease; }
      .dash-reject:hover:not(:disabled) { background:${lavenderTint}; }
      .dash-reject:disabled { opacity:.5; cursor:not-allowed; }

      .dash-input { 
        width:100%; padding:11px 14px; border:1px solid ${LINE}; border-radius:11px; 
        font-size:15px; font-family:${fontBody};   /* ← already there, good */
        color:${DARK}; background:#fff; outline:none; 
      }
      .dash-input:focus { border-color:${authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }
      .dash-grad { 
        padding:12px 22px; border-radius:12px; border:none; cursor:pointer; 
        font-family:${fontDisplay};   /* ← must be fontDisplay (Sora), not fontBody */
        font-size:15px; font-weight:700; color:#fff; 
        background:linear-gradient(120deg, ${authority}, ${vivid}); 
        box-shadow:0 12px 28px -12px rgba(124,58,237,0.55); 
      }
      .dash-outline { display:inline-block; width:100%; padding:11px; border-radius:11px; border:1px solid ${authority}; color:${authority}; background:#fff; text-decoration:none; font-size:14px; font-weight:600; box-sizing:border-box; }
      .dash-outline:hover { background:${lavenderTint}; }

      @media (min-width:1000px) {
        .dash-grid { grid-template-columns:1fr 400px; }
        .dash-settings { grid-template-columns:1fr 300px; align-items:start; }
      }
      @media (max-width:720px) {
        .dash-stats { grid-template-columns:repeat(2, 1fr); }
      }
      @media (max-width:960px) {
        .dash-side { position:fixed; top:0; left:0; z-index:100; transform:translateX(-100%); transition:transform .25s ease; }
        .dash-side.open { transform:translateX(0); box-shadow:0 0 60px rgba(0,0,0,0.2); }
        .dash-burger { display:inline-flex; }
        .dash-bizname { display:none; }
      }
    `}</style>
    </>
  )
}
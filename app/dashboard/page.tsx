'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutGrid, ClipboardList, Users, Star, Gift, BarChart3, Store, Settings as SettingsIcon,
  ChevronDown, Menu, ArrowRight, ArrowUpRight, ArrowDownRight, LogOut, Coffee, SlidersHorizontal,
  IndianRupee, Calendar, TrendingUp, CreditCard, type LucideIcon,
} from 'lucide-react'
import type { Business, Customer, StampRequest, OwnerAnalyticsV1 } from '@/lib/types'

/**
 * Orbitly — Owner Dashboard (redesigned to match the brand)
 * Keeps the original data logic (API, polling, approve/reject, redeem, settings).
 * Pure inline styles + a small <style> block. No Tailwind required.
 * Suggested path: app/dashboard/page.tsx   ·   Icons: npm i lucide-react
 */

interface DashData {
  business: Business
  stats: { totalCustomers: number; todayScans: number; totalRewards: number; returningRate: number }
  analytics: OwnerAnalyticsV1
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
const LOGO_SRC = '/Logooo.png';

type ViewKey = 'dashboard' | 'requests' | 'customers' | 'loyalty' | 'rewards' | 'analytics' | 'profile' | 'settings'
const NAV: ReadonlyArray<{ key: ViewKey; label: string; Icon: LucideIcon }> = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutGrid },
  { key: 'requests', label: 'Stamp Requests', Icon: ClipboardList },
  { key: 'customers', label: 'Customers', Icon: Users },
  { key: 'loyalty', label: 'Loyalty Program', Icon: Star },
  { key: 'rewards', label: 'Rewards', Icon: Gift },
  { key: 'analytics', label: 'Billing & Sales', Icon: IndianRupee },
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
  const [logoError, setLogoError] = useState(false)
  const [data, setData] = useState<DashData | null>(null)
  const [view, setView] = useState<ViewKey>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [billAmounts, setBillAmounts] = useState<Record<string, string>>({})
  const [savedAmounts, setSavedAmounts] = useState<Record<string, string>>({})
  const [settingsForm, setSettingsForm] = useState({ name: '', stampGoal: 3, minAmount: 200, rewardText: '', address: '' })
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [qrUrl, setQrUrl] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Store token in a ref so fetchData can always read the latest value
  // without it being a useCallback dependency (avoids redirect race on first render).
  const tokenRef = useRef<string | null>(null)

  function showToast(msg: string, type: 'success' | 'error') {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ msg, type })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }

  const fetchData = useCallback(async () => {
    const token = tokenRef.current
    if (!token) { router.push('/login'); return }
    try {
      const res = await fetch('/api/business', { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 401) {
        localStorage.removeItem('biz_token')
        router.push('/login')
        return
      }
      const d = await res.json()
      setSettingsForm(prev => prev.name ? prev : { name: d.business.name, stampGoal: d.business.stampGoal, minAmount: d.business.minAmount, rewardText: d.business.rewardText, address: d.business.address || '' })
      setData(d)
      setQrUrl(`${window.location.origin}/scan/${d.business.id}`)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [router])

  // ── Run ONCE after hydration to read the persisted token, then start fetching.
  // This prevents a false redirect to /login on page reload because localStorage
  // is only available after client-side hydration.
  useEffect(() => {
    const stored = localStorage.getItem('biz_token')
    tokenRef.current = stored
    setAuthChecked(true)
    if (!stored) {
      router.push('/login')
    } else {
      fetchData()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Poll every 5 s, but only after auth has been confirmed.
  useEffect(() => {
    if (!authChecked || !tokenRef.current) return
    const iv = setInterval(fetchData, 5000)
    return () => clearInterval(iv)
  }, [authChecked, fetchData])

  async function resolve(requestId: string, action: 'approved' | 'rejected') {
    const token = tokenRef.current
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

  async function resolveRedeem(requestId: string, action: 'approved' | 'rejected') {
    const token = tokenRef.current
    const saved = parseInt(savedAmounts[requestId] || '0')
    if (action === 'approved' && (isNaN(saved) || saved < 0)) return
    setActionLoading(requestId)
    const req = data?.pending.find(r => r.id === requestId)
    try {
      await fetch('/api/redeem', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ requestId, action, savedAmount: saved }),
      })
      await fetchData()
      showToast(action === 'approved'
        ? `Reward redeemed for ${req?.customerName || req?.customerPhone || 'customer'} (₹${saved} saved)`
        : `Redemption declined for ${req?.customerName || req?.customerPhone || 'customer'}`, action === 'approved' ? 'success' : 'error')
    } finally { setActionLoading(null) }
  }

  async function redeem(customerId: string) {
    const token = tokenRef.current
    // Manual override — lets the owner redeem on the spot for a walk-in
    // customer who didn't tap "Redeem" on their own screen.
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
    const token = tokenRef.current
    await fetch('/api/business', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(settingsForm),
    })
    setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2500)
    await fetchData()
  }

  function signOut() { localStorage.removeItem('biz_token'); tokenRef.current = null; router.push('/login') }
  function go(v: ViewKey) { setView(v); setSidebarOpen(false) }

  // Don't render anything until we've read localStorage (avoids flicker/redirect race)
  if (!authChecked) return null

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
  // Same event table, two flavors — split by type (older docs have no `type`,
  // which always means a stamp request).
  const stampPending = pending.filter(r => (r.type || 'stamp') === 'stamp')
  const redeemPending = pending.filter(r => r.type === 'redeem')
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '22px 22px 10px' }}>
          
          <img src={LOGO_SRC} alt="Orbitly" style={{
                height: 50,
                width: 56,
                display: 'block'
              }} onError={() => setLogoError(true)} />
          {/* Remove this span if your logo.png already includes the wordmark */}
          <span style={{ fontFamily: fontDisplay, fontSize: 21, fontWeight: 800, letterSpacing: '-0.02em', color: DARK }}>Orbitly</span>
        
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

                  {stampPending.length === 0 ? (
                    <EmptyState title="All clear" body="No pending stamp requests right now." />
                  ) : (
                    <div>
                      {stampPending.slice(0, 3).map((req, i) => (
                        <RequestRow key={req.id} req={req} minAmt={minAmt} divider={i < Math.min(stampPending.length, 3) - 1}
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

              {/* Redemption Requests — only takes up space on the dashboard when there's something to act on */}
              {redeemPending.length > 0 && (
                <div className="dash-card" style={{ padding: '24px 26px', marginTop: 22 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                    <h2 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 20, fontWeight: 800, color: DARK }}>Redemption Requests</h2>
                    <Gift size={20} style={{ color: MUT }} />
                  </div>
                  {redeemPending.slice(0, 3).map((req, i) => (
                    <RedeemRequestRow key={req.id} req={req} rewardText={business.rewardText} divider={i < Math.min(redeemPending.length, 3) - 1}
                      saved={savedAmounts[req.id] || ''} onSaved={(v) => setSavedAmounts(p => ({ ...p, [req.id]: v }))}
                      loading={actionLoading === req.id} onApprove={() => resolveRedeem(req.id, 'approved')} onReject={() => resolveRedeem(req.id, 'rejected')} />
                  ))}
                  {redeemPending.length > 3 && (
                    <button onClick={() => go('requests')} style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', fontFamily: fontBody, fontSize: 15, fontWeight: 700, color: authority, padding: 0 }}>
                      View all requests <ArrowRight size={17} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* -------------------- STAMP REQUESTS (full) -------------------- */}
          {view === 'requests' && (
            <>
              {redeemPending.length > 0 && (
                <div className="dash-card" style={{ padding: '24px 26px', marginBottom: 22 }}>
                  <h2 style={{ fontFamily: fontDisplay, margin: '0 0 18px', fontSize: 20, fontWeight: 800, color: DARK }}>Redemption Requests</h2>
                  {redeemPending.map((req, i) => (
                    <RedeemRequestRow key={req.id} req={req} rewardText={business.rewardText} divider={i < redeemPending.length - 1}
                      saved={savedAmounts[req.id] || ''} onSaved={(v) => setSavedAmounts(p => ({ ...p, [req.id]: v }))}
                      loading={actionLoading === req.id} onApprove={() => resolveRedeem(req.id, 'approved')} onReject={() => resolveRedeem(req.id, 'rejected')} />
                  ))}
                </div>
              )}

              <div className="dash-card" style={{ padding: '24px 26px' }}>
                <h2 style={{ fontFamily: fontDisplay, margin: '0 0 18px', fontSize: 20, fontWeight: 800, color: DARK }}>Stamp Requests</h2>
                {stampPending.length === 0 ? (
                  <EmptyState title="All clear" body="No pending stamp requests right now." />
                ) : (
                  stampPending.map((req, i) => (
                    <RequestRow key={req.id} req={req} minAmt={minAmt} divider={i < stampPending.length - 1}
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
                            {a.type === 'redeem'
                              ? (a.savedAmount ? <span style={{ fontSize: 13, color: MUT, marginLeft: 8 }}>₹{a.savedAmount} saved</span> : null)
                              : (a.billAmount ? <span style={{ fontSize: 13, color: MUT, marginLeft: 8 }}>₹{a.billAmount}</span> : null)}
                            <span style={{ fontSize: 11, fontWeight: 700, color: authority, background: lavenderTint, borderRadius: 999, padding: '2px 8px', marginLeft: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              {a.type === 'redeem' ? 'redeem' : 'stamp'}
                            </span>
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

          {/* -------------------- BILLING & SALES -------------------- */}
          {view === 'analytics' && data.analytics && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Stats Highlights */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
                {/* Today's Sales */}
                <div className="dash-card" style={{ padding: '22px 24px', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: MUT }}>Today's Sales</span>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, background: 'rgba(22,163,74,0.08)' }}>
                      <IndianRupee size={16} style={{ color: GREEN }} />
                    </span>
                  </div>
                  <div style={{ fontFamily: fontDisplay, fontSize: 28, fontWeight: 800, color: DARK, letterSpacing: '-0.02em' }}>
                    ₹{(data.analytics.billingToday || 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    {(() => {
                      const today = data.analytics.billingToday || 0
                      const yest = data.analytics.billingYesterday || 0
                      const diff = today - yest
                      const pct = yest ? Math.round((diff / yest) * 100) : 0
                      if (pct > 0) {
                        return (
                          <>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 8px', borderRadius: 999, background: GREENBG, color: GREEN, fontWeight: 700, fontSize: 12 }}>
                              <ArrowUpRight size={13} strokeWidth={3} /> +{pct}%
                            </span>
                            <span style={{ color: MUT }}>vs yesterday</span>
                          </>
                        )
                      } else if (pct < 0) {
                        return (
                          <>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 8px', borderRadius: 999, background: 'rgba(229,72,77,0.08)', color: DANGER, fontWeight: 700, fontSize: 12 }}>
                              <ArrowDownRight size={13} strokeWidth={3} /> {pct}%
                            </span>
                            <span style={{ color: MUT }}>vs yesterday</span>
                          </>
                        )
                      } else {
                        return <span style={{ color: MUT, fontWeight: 600 }}>Equal to yesterday</span>
                      }
                    })()}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: MUT }}>
                    <strong>{data.analytics.countToday || 0}</strong> sales approved today
                  </div>
                </div>

                {/* Yesterday's Sales */}
                <div className="dash-card" style={{ padding: '22px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: MUT }}>Yesterday's Sales</span>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, background: 'rgba(107,113,133,0.08)' }}>
                      <Calendar size={16} style={{ color: MUT }} />
                    </span>
                  </div>
                  <div style={{ fontFamily: fontDisplay, fontSize: 28, fontWeight: 800, color: DARK, letterSpacing: '-0.02em' }}>
                    ₹{(data.analytics.billingYesterday || 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, color: MUT }}>
                    <strong>{data.analytics.countYesterday || 0}</strong> transactions yesterday
                  </div>
                </div>

                {/* Weekly Sales */}
                <div className="dash-card" style={{ padding: '22px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: MUT }}>This Week</span>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, background: 'rgba(109,40,217,0.08)' }}>
                      <TrendingUp size={16} style={{ color: authority }} />
                    </span>
                  </div>
                  <div style={{ fontFamily: fontDisplay, fontSize: 28, fontWeight: 800, color: DARK, letterSpacing: '-0.02em' }}>
                    ₹{(data.analytics.billingThisWeek || 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, color: MUT }}>
                    <strong>{data.analytics.countThisWeek || 0}</strong> transactions last 7 days
                  </div>
                </div>

                {/* Monthly Sales */}
                <div className="dash-card" style={{ padding: '22px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: MUT }}>This Month</span>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 10, background: 'rgba(124,58,237,0.08)' }}>
                      <CreditCard size={16} style={{ color: vivid }} />
                    </span>
                  </div>
                  <div style={{ fontFamily: fontDisplay, fontSize: 28, fontWeight: 800, color: DARK, letterSpacing: '-0.02em' }}>
                    ₹{(data.analytics.billingThisMonth || 0).toLocaleString('en-IN')}
                  </div>
                  <div style={{ marginTop: 10, fontSize: 13, color: MUT }}>
                    <strong>{data.analytics.countThisMonth || 0}</strong> transactions last 30 days
                  </div>
                </div>
              </div>

              {/* Chart and Detail Row */}
              <div className="dash-grid" style={{ marginTop: 0 }}>
                {/* Custom Daily Sales Chart */}
                <div className="dash-card" style={{ padding: '24px 26px' }}>
                  <h3 style={{ fontFamily: fontDisplay, margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: DARK }}>Last 7 Days Sales Trend</h3>
                  
                  {/* Chart Visualizer */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, margin: '10px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: 200, paddingBottom: 10, borderBottom: `1.5px solid ${LINE}`, gap: 10 }}>
                      {data.analytics.weeklyScans.map((day: any) => {
                        const maxRev = Math.max(...data.analytics.weeklyScans.map((d: any) => d.revenue || 0), 1)
                        const pctHeight = day.revenue ? Math.round((day.revenue / maxRev) * 100) : 0
                        return (
                          <div key={day.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }} className="chart-bar-group">
                            <div className="chart-bar-tooltip" style={{
                              position: 'absolute', bottom: `${pctHeight + 6}%`, background: DARK, color: '#fff', padding: '6px 10px', borderRadius: 8, fontSize: 11,
                              fontWeight: 700, pointerEvents: 'none', transition: 'all 0.15s ease', opacity: 0, zIndex: 100, whiteSpace: 'nowrap',
                              boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                            }}>
                              ₹{(day.revenue || 0).toLocaleString('en-IN')} ({day.count} scans)
                            </div>
                            <div style={{
                              width: '80%', maxWidth: 40, height: `${pctHeight}%`, background: `linear-gradient(180deg, ${vivid}, ${authority})`,
                              borderRadius: '6px 6px 0 0', cursor: 'pointer', transition: 'height 0.3s ease, transform 0.2s ease', position: 'relative'
                            }} className="chart-bar" />
                            <span style={{ fontSize: 12, fontWeight: 700, color: MUT, marginTop: 8 }}>{day.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                  
                  {/* List breakdown */}
                  <div style={{ display: 'grid', gap: 8, marginTop: 20 }}>
                    {data.analytics.weeklyScans.map((day: any) => (
                      <div key={day.date} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: PAGE }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: DARK }}>{day.label} ({day.date})</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          <span style={{ fontSize: 13, color: MUT }}>{day.count} customer visits</span>
                          <span style={{ fontSize: 14, fontWeight: 800, color: authority }}>₹{(day.revenue || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional POS Metrics / Ticket details */}
                <div className="dash-card" style={{ padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <h3 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 18, fontWeight: 800, color: DARK }}>Sales Efficiency</h3>

                  {/* Avg ticket */}
                  <div style={{ background: lavenderTint, borderRadius: 16, padding: '18px' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: authority, marginBottom: 6 }}>Average Order Value (AOV)</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: DARK }}>₹{data.analytics.avgBill || 0}</div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: MUT }}>Mean billing amount across all approved stamps.</p>
                  </div>

                  {/* Stamp thresholds */}
                  <div style={{ border: `1px solid ${LINE}`, borderRadius: 16, padding: '16px 18px' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: MUT, marginBottom: 6 }}>Loyalty Stamp Settings</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${LINE}` }}>
                      <span style={{ fontSize: 14, color: MUT }}>Minimum Bill Limit:</span>
                      <strong style={{ fontSize: 14, color: DARK }}>₹{business.minAmount}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 0' }}>
                      <span style={{ fontSize: 14, color: MUT }}>Target Stamp Goal:</span>
                      <strong style={{ fontSize: 14, color: DARK }}>{business.stampGoal} Visits</strong>
                    </div>
                  </div>

                  {/* Life time statistics */}
                  <div style={{ border: `1px solid ${LINE}`, borderRadius: 16, padding: '16px 18px' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: MUT, marginBottom: 6 }}>Lifetime Revenue Generated</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${LINE}` }}>
                      <span style={{ fontSize: 14, color: MUT }}>Total Sales:</span>
                      <strong style={{ fontSize: 14, color: GREEN }}>₹{(data.analytics.totalSpend || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 0' }}>
                      <span style={{ fontSize: 14, color: MUT }}>Total Customer Discounts:</span>
                      <strong style={{ fontSize: 14, color: DANGER }}>₹{(data.analytics.totalSaved || 0).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transactions Ledger */}
              <div className="dash-card" style={{ padding: '24px 26px' }}>
                <h3 style={{ fontFamily: fontDisplay, margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: DARK }}>Recent Sales Ledger</h3>
                {(() => {
                  const sales = activity.filter(a => (a.type || 'stamp') === 'stamp' && a.status === 'approved')
                  if (sales.length === 0) {
                    return <EmptyState title="No transactions yet" body="Approved stamp transactions will appear in this ledger." />
                  }
                  return (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
                        <thead>
                          <tr style={{ borderBottom: `1.5px solid ${LINE}` }}>
                            <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: MUT }}>Customer</th>
                            <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: MUT }}>Date & Time</th>
                            <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: MUT }}>Stamps Issued</th>
                            <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: MUT }}>Bill Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sales.slice(0, 10).map((a, i) => (
                            <tr key={a.id} style={{ borderBottom: i < sales.length - 1 ? `1px solid ${LINE}` : 'none' }}>
                              <td style={{ padding: '12px 12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <Avatar name={a.customerName} fallback={a.customerPhone} size={32} />
                                  <div>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: DARK }}>{a.customerName || 'Customer'}</div>
                                    <div style={{ fontSize: 11.5, color: MUT }}>{a.customerPhone}</div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '12px 12px', fontSize: 13, color: DARK }}>
                                {new Date(a.resolvedAt || a.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at{' '}
                                {new Date(a.resolvedAt || a.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td style={{ padding: '12px 12px' }}>
                                <span style={{ background: lavenderTint, color: authority, padding: '3px 9px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                                  +1 Stamp
                                </span>
                              </td>
                              <td style={{ padding: '12px 12px', textAlign: 'right', fontSize: 14, fontWeight: 800, color: GREEN }}>
                                + ₹{(a.billAmount || 0).toLocaleString('en-IN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                })()}
              </div>
            </div>
          )}

          {/* -------------------- PLACEHOLDERS -------------------- */}
          {(view === 'loyalty' || view === 'rewards') && (
            <div className="dash-card" style={{ padding: '64px 24px', textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, margin: '0 auto 14px', borderRadius: 16, background: lavenderTint }}>
                {view === 'loyalty' ? <Star size={26} style={{ color: authority }} /> : <Gift size={26} style={{ color: authority }} />}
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

      <div className="dash-req-bill" style={{ whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 14, color: MUT, whiteSpace: 'nowrap' }}>Bill Amount: ₹</span>
        <input className="dash-bill-input" type="number" inputMode="numeric" min={0} placeholder={`${minAmt}`} value={bill} onChange={e => onBill(e.target.value)} />
        {amt > 0 && (qualifies
          ? <span style={{ fontSize: 12, fontWeight: 600, color: GREEN, whiteSpace: 'nowrap' }}>✓</span>
          : <span style={{ fontSize: 12, fontWeight: 600, color: DANGER, whiteSpace: 'nowrap' }}>&lt; ₹{minAmt}</span>)}
      </div>

      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button className="dash-approve" onClick={onApprove} disabled={!qualifies || loading}>{loading ? '…' : 'Approve'}</button>
        <button className="dash-reject" onClick={onReject} disabled={loading}>Reject</button>
      </div>
    </div>
  )
}

/** Same row shape as RequestRow, but for a "customer wants to redeem their
 *  reward" request: an amount-saved input instead of a bill input, and the
 *  reward text shown up front so the cashier knows what they're honoring. */
function RedeemRequestRow({ req, rewardText, divider, saved, onSaved, loading, onApprove, onReject }: {
  req: StampRequest; rewardText: string; divider: boolean; saved: string; onSaved: (v: string) => void; loading: boolean; onApprove: () => void; onReject: () => void
}) {
  const amt = parseInt(saved || '0')
  const valid = saved !== '' && !isNaN(amt) && amt >= 0
  return (
    <div className="dash-req" style={{ borderBottom: divider ? `1px solid ${LINE}` : 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <Avatar name={req.customerName} fallback={req.customerPhone} size={42} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: DARK }}>{req.customerName || 'Customer'}</div>
          <div style={{ fontSize: 13, color: MUT }}>Wants to redeem: <strong style={{ color: authority }}>{rewardText}</strong> · {timeAgo(req.createdAt)}</div>
        </div>
      </div>

      <div className="dash-req-bill" style={{ whiteSpace: 'nowrap' }}>
        <span style={{ fontSize: 14, color: MUT, whiteSpace: 'nowrap' }}>Saved: ₹</span>
        <input className="dash-bill-input" type="number" inputMode="numeric" min={0} placeholder="0" value={saved} onChange={e => onSaved(e.target.value)} />
      </div>

      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button className="dash-approve" onClick={onApprove} disabled={!valid || loading}>{loading ? '…' : 'Approve'}</button>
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
      .dash-req-bill { display:flex; align-items:center; gap:6px; margin-left:auto; white-space:nowrap; flex-shrink:0; }
      .dash-bill-input { width:74px; padding:7px 10px; border:1px solid ${LINE}; border-radius:9px; font-size:14px; font-family:${fontBody}; color:${DARK}; outline:none; }
      .dash-bill-input:focus { border-color:${authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }

      .dash-approve { padding:8px 18px; border-radius:9px; border:none; cursor:pointer; font-family:${fontBody}; font-size:14px; font-weight:600; color:#fff; background:${authority}; transition:background-color .15s ease, opacity .15s ease; }
      .dash-approve:hover:not(:disabled) { background:${vivid}; }
      .dash-approve:disabled { opacity:.45; cursor:not-allowed; }
      .dash-reject { padding:8px 18px; border-radius:9px; cursor:pointer; font-family:${fontBody}; font-size:14px; font-weight:600; color:${authority}; background:#fff; border:1px solid ${authority}; transition:background-color .15s ease; }
      .dash-reject:hover:not(:disabled) { background:${lavenderTint}; }
      .dash-reject:disabled { opacity:.5; cursor:not-allowed; }

      .dash-input { width:100%; padding:11px 14px; border:1px solid ${LINE}; border-radius:11px; font-size:15px; font-family:${fontBody}; color:${DARK}; background:#fff; outline:none; }
      .dash-input:focus { border-color:${authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }
      .dash-grad { padding:12px 22px; border-radius:12px; border:none; cursor:pointer; font-family:${fontDisplay}; font-size:15px; font-weight:700; color:#fff; background:linear-gradient(120deg, ${authority}, ${vivid}); box-shadow:0 12px 28px -12px rgba(124,58,237,0.55); }
      .dash-outline { display:inline-block; width:100%; padding:11px; border-radius:11px; border:1px solid ${authority}; color:${authority}; background:#fff; text-decoration:none; font-size:14px; font-weight:600; box-sizing:border-box; }
      .dash-outline:hover { background:${lavenderTint}; }

      .chart-bar-group:hover .chart-bar-tooltip { opacity: 1 !important; transform: translateY(-4px); }
      .chart-bar:hover { transform: scaleY(1.03); filter: brightness(1.15); box-shadow: 0 4px 12px rgba(124,58,237,0.3); }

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
  )
}
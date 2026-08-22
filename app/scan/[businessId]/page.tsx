'use client'
import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import type { Business, Customer, StampRequest } from '@/lib/types'

/**
 * Orbitly — Customer Scan / Stamp Card (mobile-only)
 * Path: app/scan/[businessId]/page.tsx
 *
 * Entry: ONE screen — mobile number only. If that number already has a
 * record at this business, it logs straight into the stamp card (no OTP,
 * no password). If it's a new number, a name field appears on the SAME
 * screen — submit once and you're in.
 *
 * Tabs, in order: History | My Stamps | My Clubs  (My Stamps is default)
 *
 * Color palette matches the owner dashboard (app/dashboard/page.tsx) so the
 * brand looks identical across both surfaces.
 *
 * IMPORTANT: every sub-component below is declared at MODULE scope (outside
 * ScanPage). Previously several of them (Frame, BrandHeader, GradButton,
 * ErrorText, Badge, EmptyState, BottomNav, OrbitMark, RegisterStyles) were
 * declared *inside* ScanPage's function body. That meant React saw a brand
 * new function identity for each of them on every re-render (e.g. every
 * keystroke in the phone input), which forced React to unmount + remount
 * the underlying DOM nodes instead of just updating them. Since `.orb-rise`
 * replays a CSS mount animation, that remount is exactly what caused the
 * business logo/name to visibly "jump" on every keystroke. Keeping these
 * at module scope gives them a stable identity across renders, so React
 * updates them in place and the animation only plays once, on real mount.
 */

const colors = {
  midnight: '#1B1533',      // primary text — same as dashboard's DARK
  iconDark: '#4C1D95',      // dark stop for gradients
  authority: '#6D28D9',     // dashboard's `authority`
  vivid: '#7C3AED',         // dashboard's `vivid`
  soft: '#A78BFA',
  lavender: '#C4B5FD',
  lightLavender: '#DDD6FE',
  lavenderWhite: '#F7F6FB', // same as dashboard's PAGE
  white: '#FFFFFF',
} as const
const bodyMuted = '#6B7185'                // same as dashboard's MUT
const iconTint = 'rgba(124,58,237,0.10)'   // same as dashboard's lavenderTint
const danger = '#E5484D'                   // same as dashboard's DANGER
const green = '#16A34A'                    // same as dashboard's GREEN
const amber = '#B45309'
const amberBg = 'rgba(180,83,9,0.10)'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'

/** Path to the Orbitly logo image, served from /public. */
const LOGO_SRC = '/Logooo.png'

type CustomerWithBusiness = Customer & { business: Business | undefined }
interface CustomerData {
  customer: Customer
  business: Business
  pending: StampRequest | null
  history: StampRequest[]
  allBusinesses: CustomerWithBusiness[]
  totalSaved: number
}
type Tab = 'history' | 'stamps' | 'clubs'

function useBrandFonts() {
  useEffect(() => {
    const id = 'orbitly-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = FONTS_HREF
    document.head.appendChild(link)
  }, [])
}

export default function ScanPage() {
  useBrandFonts()
  const { businessId } = useParams<{ businessId: string }>()

  // ── Entry screen state ──
  const [phone, setPhone] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [needsName, setNeedsName] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [earlyBiz, setEarlyBiz] = useState<Business | null>(null)

  // ── Card state (post-entry) ──
  const [entered, setEntered] = useState(false)
  const [token, setToken] = useState('')
  const [data, setData] = useState<CustomerData | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [newStamp, setNewStamp] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('stamps')
  const [justUnlocked, setJustUnlocked] = useState(false)
  const [redeeming, setRedeeming] = useState(false)
  const [redeemed, setRedeemed] = useState(false)

  // ── Logo (falls back to the OrbitMark icon if the image fails to load) ──
  const [logoError, setLogoError] = useState(false)

  useEffect(() => {
    if (businessId && businessId !== 'demo') {
      fetch(`/api/business?id=${businessId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.business) setEarlyBiz(d.business) })
        .catch(() => {})
    }
  }, [businessId])

  const fetchCard = useCallback(async (t: string) => {
    const res = await fetch('/api/customer', { headers: { Authorization: `Bearer ${t}` } })
    if (!res.ok) return
    const d = await res.json()
    setData(d)
  }, [])

  // Poll while a stamp OR redeem request is pending
  useEffect(() => {
    if (!entered || !data?.pending || !token) return
    const iv = setInterval(async () => {
      const res = await fetch('/api/customer', { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) return
      const d = await res.json()
      const prevStamps = data?.customer?.stamps ?? 0
      const prevRedeemed = data?.customer?.redeemed ?? 0
      if (d.customer.stamps > prevStamps) {
        setNewStamp(true)
        setTimeout(() => setNewStamp(false), 2000)
      }
      // The pending request we were watching just resolved. If it was a
      // redemption and it went through (redeemed count went up), show the
      // confirmation. If it was rejected, redeemed stays flat — say nothing,
      // the reward card will just quietly return to its unlocked/locked state.
      if (data?.pending?.type === 'redeem' && !d.pending && d.customer.redeemed > prevRedeemed) {
        setRedeemed(true)
        setTimeout(() => setRedeemed(false), 2500)
      }
      setData(d)
    }, 3000)
    return () => clearInterval(iv)
  }, [entered, data?.pending, token, data?.customer?.stamps, data?.customer?.redeemed])

  // ── Single-screen entry: mobile (+ name if new) ──
  async function handleContinue() {
    setError('')
    const cleaned = phone.replace(/\D/g, '').slice(-10)
    if (!/^[6-9]\d{9}$/.test(cleaned)) { setError('Enter a valid 10-digit mobile number'); return }
    if (needsName && !nameInput.trim()) { setError('Please enter your name'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/customer/identify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleaned, businessId, name: needsName ? nameInput.trim() : undefined }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Something went wrong')

      if (d.isNew) {
        // First time we see this number — reveal the name field on this same screen.
        setNeedsName(true)
        return
      }

      setToken(d.token)
      setEntered(true)
      await fetchCard(d.token)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function requestStamp() {
    if (!token || requesting) return
    setRequesting(true)
    setError('')
    try {
      const res = await fetch('/api/stamps', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      await fetchCard(token)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed') }
    finally { setRequesting(false) }
  }

  // Creates a pending redemption request — POST /api/redeem — same
  // pending → approved/rejected lifecycle as requestStamp() above. The
  // "✓ Reward redeemed" confirmation fires later, from the polling effect,
  // once the business actually approves it.
  async function redeemReward() {
    if (!token || redeeming) return
    setRedeeming(true)
    setError('')
    try {
      const res = await fetch('/api/redeem', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Could not request redemption')
      await fetchCard(token)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed') }
    finally { setRedeeming(false) }
  }

  const customer = data?.customer
  const business = data?.business
  const stamps = customer?.stamps ?? 0
  const goal = business?.stampGoal ?? 3
  const hasReward = stamps >= goal
  const pending = data?.pending ?? null
  const pendingIsRedeem = pending?.type === 'redeem'
  const isDemo = businessId === 'demo'
  const totalSaved = data?.totalSaved ?? 0
  const displayBiz = business || earlyBiz

  // Plays the lock-opening animation once, right when the last stamp lands.
  useEffect(() => {
    if (!hasReward) return
    setJustUnlocked(true)
    const t = setTimeout(() => setJustUnlocked(false), 1100)
    return () => clearTimeout(t)
  }, [hasReward])

  if (isDemo) return (
    <Frame>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px 22px' }}>
        <BrandHeader logoError={logoError} setLogoError={setLogoError} />
        <div style={{ background: colors.white, borderRadius: 20, padding: '36px 24px', textAlign: 'center', boxShadow: '0 30px 70px -36px rgba(76,29,149,0.32)', marginTop: 26 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 52, height: 52, borderRadius: '50%', background: iconTint, marginBottom: 14 }}>
            <OrbitMark size={26} />
          </span>
          <h3 style={{ fontFamily: fontDisplay, fontSize: 21, fontWeight: 800, color: colors.midnight, margin: '0 0 8px' }}>Demo mode</h3>
          <p style={{ fontSize: 14, color: bodyMuted, lineHeight: 1.6, margin: 0 }}>This is what customers see after scanning your QR code. Log in as a business to get your real QR.</p>
        </div>
      </div>
    </Frame>
  )

  /* ───────────────────────── Entry screen (mobile [+ name]) ───────────────────────── */
  if (!entered) return (
    <Frame>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px 22px' }}>
        <BrandHeader logoError={logoError} setLogoError={setLogoError} />

        {displayBiz && (
          <div className="orb-rise" style={{ textAlign: 'center', margin: '18px 0 4px' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: 16,
              background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})`, boxShadow: '0 14px 28px -12px rgba(124,58,237,0.55)',
              fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, color: colors.white, marginBottom: 12,
            }}>
              {displayBiz.name.charAt(0)}
            </span>
            <p style={{ fontFamily: fontDisplay, fontSize: 25, fontWeight: 800, color: colors.midnight, margin: 0, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{displayBiz.name}</p>
            {displayBiz.address && <p style={{ fontSize: 12.5, color: bodyMuted, margin: '5px 0 0' }}>{displayBiz.address}</p>}
          </div>
        )}

        <div style={{ background: colors.white, borderRadius: 22, padding: '28px 24px', marginTop: 22, boxShadow: '0 30px 70px -36px rgba(76,29,149,0.32)', border: `1px solid ${colors.lavenderWhite}` }}>
          <h1 style={{ fontFamily: fontDisplay, fontSize: 23, fontWeight: 800, letterSpacing: '-0.02em', textAlign: 'center', color: colors.midnight, margin: '0 0 6px' }}>
            {needsName ? "What's your name?" : 'Earn your reward'}
          </h1>
          <p style={{ color: bodyMuted, fontSize: 13.5, lineHeight: 1.6, textAlign: 'center', margin: '0 0 22px' }}>
            {needsName ? `So ${displayBiz?.name || 'we'} can greet you personally` : 'Enter your mobile number to view your stamp card'}
          </p>

          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: colors.midnight, marginBottom: 7 }}>Mobile Number</label>
          <div className="orb-field" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 14, border: `1px solid ${colors.lavender}`, background: needsName ? colors.lavenderWhite : colors.white }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: colors.midnight, flexShrink: 0 }}>+91</span>
            <span style={{ width: 1, height: 20, background: colors.lavender, flexShrink: 0 }} />
            <input
              className="orb-input" inputMode="numeric" placeholder="Mobile number" value={phone} maxLength={10}
              autoFocus={!needsName} disabled={needsName}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              onKeyDown={(e) => e.key === 'Enter' && !needsName && handleContinue()}
              style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15.5, color: colors.midnight, fontFamily: fontBody }}
            />
            {needsName && (
              <button onClick={() => { setNeedsName(false); setError('') }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: colors.authority, fontFamily: fontBody, flexShrink: 0 }}>Edit</button>
            )}
          </div>

          {needsName && (
            <div className="orb-rise" style={{ marginTop: 14 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: colors.midnight, marginBottom: 7 }}>Your Name</label>
              <div className="orb-field" style={{ padding: '12px 16px', borderRadius: 14, border: `1px solid ${colors.lavender}`, background: colors.white }}>
                <input
                  className="orb-input" placeholder="Enter your full name" value={nameInput} autoFocus
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
                  style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: 15.5, color: colors.midnight, fontFamily: fontBody }}
                />
              </div>
            </div>
          )}

          {error && <ErrorText>{error}</ErrorText>}

          <GradButton onClick={handleContinue} loading={loading} loadingText={needsName ? 'Saving…' : 'Checking…'}>
            {needsName ? 'Get my stamp card →' : 'Continue →'}
          </GradButton>
        </div>

        <p style={{ textAlign: 'center', fontSize: 11.5, color: bodyMuted, marginTop: 18 }}>No OTP, no password — just your number.</p>
      </div>
    </Frame>
  )

  /* ───────────────────────── Card (main) screen ───────────────────────── */
  return (
    <div style={{ minHeight: '100vh', width: '100%', maxWidth: 430, margin: '0 auto', background: colors.white, fontFamily: fontBody, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <RegisterStyles />

      <div style={{ padding: '14px 18px', background: colors.white, borderBottom: `1px solid ${colors.lightLavender}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {!logoError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={LOGO_SRC} alt="Orbitly" style={{ height: 35, width: 35, borderRadius: 6, objectFit: 'cover', display: 'block' }} onError={() => setLogoError(true)} />
          ) : (
            <OrbitMark size={24} />
          )}
          <span style={{ fontFamily: fontDisplay, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', color: colors.midnight }}>Orbitly</span>
        </div>
        <span style={{
          width: 32, height: 32, borderRadius: '50%', background: iconTint, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: fontDisplay, fontWeight: 700, fontSize: 12.5, color: colors.authority,
        }}>
          {(customer?.name || 'M').charAt(0).toUpperCase()}
        </span>
      </div>

      <div style={{ flex: 1, padding: '28px 24px 100px', overflowY: 'auto' }}>
        {totalSaved > 0 && (
          <div className="orb-rise" style={{ background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})`, borderRadius: 16, padding: '14px 18px', marginBottom: 16 }}>
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.7)', marginBottom: 4, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Saved here so far</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: fontDisplay, fontSize: 25, color: colors.white, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>₹{totalSaved.toLocaleString('en-IN')}</span>
              <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>
                across {customer?.redeemed || 0} reward{(customer?.redeemed || 0) !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        )}

        {activeTab === 'stamps' && (
          <div className="orb-rise">
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontFamily: fontDisplay, fontSize: 25, fontWeight: 800, color: colors.midnight, margin: '10px 0 0', letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {business?.name || 'Your card'}
                </p>
                <p style={{ fontSize: 14, fontWeight: 700, color: bodyMuted, margin: '10px 0 0', letterSpacing: '0.02em' }}>
                   Buy ₹{business?.minAmount ?? 0} or more  <br /> <span style={{ marginTop: 5, display: 'inline-block' }}> to get a stamp</span>
                </p>
              </div>
            </div>

            <div style={{ borderRadius: 20, padding: '30px 15px', marginBottom: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(goal, 4)}, 1fr)`, gap: 12, marginBottom: 18 }}>
                {Array.from({ length: goal }, (_, i) => {
                  const filled = i < stamps
                  const isPending = !filled && pending && i === stamps
                  return (
                    <div key={i} className={filled && newStamp && i === stamps - 1 ? 'orb-stamp-pop' : ''} style={{
                      width: 60, height: 60, marginBottom: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: filled ? `linear-gradient(135deg, ${colors.vivid}, ${colors.iconDark})` : isPending ? amberBg : 'transparent',
                      border: filled ? 'none' : isPending ? `1.5px dashed ${amber}` : `1.5px dashed ${colors.lavender}`,
                    }}>
                      {filled ? <GiftIcon size={25} color={colors.white} />
                        : isPending ? <span className="orb-spin" style={{ width: 13, height: 13, borderRadius: '50%', border: '2px solid rgba(180,83,9,0.25)', borderTopColor: amber, display: 'block' }} />
                        : null}
                    </div>
                  )
                })}
              </div>

              <div style={{ fontSize: 13, fontWeight: 700, color: colors.midnight, textAlign: 'center', marginBottom: 15 }}>
                {stamps} / {goal} stamps collected
              </div>
              <div style={{ height: 7, background: colors.lavenderWhite, borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: 99, width: `${Math.min((stamps / goal) * 100, 100)}%`, transition: 'width .5s ease', background: hasReward ? green : `linear-gradient(90deg, ${colors.authority}, ${colors.vivid})` }} />
              </div>
            </div>

            <div style={{
              position: 'relative', borderRadius: 16, padding: '14px 16px', marginTop: 20, marginBottom: 20,
              display: 'flex', alignItems: 'center', gap: 13, background: colors.white,
              border: hasReward ? `1px solid ${green}` : `1px solid ${colors.lightLavender}`,
              opacity: hasReward ? 1 : 0.62, transition: 'opacity .4s ease, border-color .4s ease',
            }}>
              {justUnlocked && <span className="orb-unlock-glow" style={{ position: 'absolute', inset: 0, borderRadius: 16, pointerEvents: 'none' }} />}
              <span className={justUnlocked ? 'orb-unlock-pop' : ''} style={{
                width: 40, height: 40, borderRadius: 11, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: hasReward ? 'rgba(22,163,74,0.12)' : iconTint,
                color: hasReward ? green : colors.authority, transition: 'background .4s ease, color .4s ease',
              }}>
                <LockIcon size={19} unlocked={hasReward} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: hasReward ? green : colors.vivid, marginBottom: 2 }}>
                  {hasReward ? 'Reward unlocked' : 'Reward'}
                </div>
                <div style={{ fontFamily: fontDisplay, fontSize: 15, fontWeight: 700, color: colors.midnight, lineHeight: 1.3 }}>
                  {business?.rewardText || 'Loyalty reward'}
                </div>
                <div style={{ fontSize: 12, color: bodyMuted, marginTop: 2 }}>
                  {pendingIsRedeem ? 'Redemption requested — waiting for the cashier'
                    : hasReward ? 'Ready — tap below to request redemption'
                    : pending ? 'Waiting for the cashier to confirm your purchase'
                    : `on your ${goal}${goal === 1 ? 'st' : goal === 2 ? 'nd' : goal === 3 ? 'rd' : 'th'} stamp`}
                </div>
              </div>
            </div>

            {!hasReward && !pending && (
              <GradButton onClick={requestStamp} loading={requesting} loadingText="Requesting…">Request stamp →</GradButton>
            )}
            {hasReward && !redeemed && !pendingIsRedeem && (
              <RedeemButton onClick={redeemReward} loading={redeeming} />
            )}
            {pendingIsRedeem && (
              <div className="orb-rise" style={{
                marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                padding: '14px', borderRadius: 14, background: amberBg, color: amber,
                fontFamily: fontDisplay, fontSize: 14.5, fontWeight: 700,
              }}>
                <span className="orb-spin" style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(180,83,9,0.25)', borderTopColor: amber, display: 'inline-block' }} />
                Waiting for the cashier
              </div>
            )}
            {redeemed && (
              <div className="orb-rise" style={{
                marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '14px', borderRadius: 14, background: 'rgba(22,163,74,0.10)', color: green,
                fontFamily: fontDisplay, fontSize: 15, fontWeight: 700,
              }}>
                ✓ Reward redeemed
              </div>
            )}
            {error && <ErrorText center>{error}</ErrorText>}
            <p style={{ fontSize: 12, color: bodyMuted, textAlign: 'center', lineHeight: 1.6, marginTop: 14 }}>
              {customer?.totalVisits ? `${customer.totalVisits} total visit${customer.totalVisits !== 1 ? 's' : ''}` : 'Your first visit'}
              {customer?.redeemed ? ` · ${customer.redeemed} reward${customer.redeemed > 1 ? 's' : ''} earned` : ''}
            </p>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="orb-rise">
            {!data?.history?.length ? (
              <EmptyState icon={<ClockIcon />} title="No history yet" body={`Your stamp activity at ${business?.name || 'this business'} will appear here`} />
            ) : (
              <div style={{ background: colors.white, borderRadius: 18, overflow: 'hidden', boxShadow: '0 18px 40px -30px rgba(76,29,149,0.25)' }}>
                <div style={{ padding: '13px 16px', borderBottom: `1px solid ${colors.lightLavender}`, background: colors.lavenderWhite }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: colors.vivid, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Stamp history at {business?.name}
                  </span>
                </div>
                {data.history.map((h, i) => (
                  <div key={h.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: i < data.history.length - 1 ? `1px solid ${colors.lavenderWhite}` : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 34, height: 34, borderRadius: 10, background: h.status === 'approved' ? 'rgba(22,163,74,0.10)' : 'rgba(229,72,77,0.10)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0, color: h.status === 'approved' ? green : danger }}>
                        {h.status === 'approved' ? '✓' : '✗'}
                      </span>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: h.status === 'approved' ? green : danger }}>{h.status === 'approved' ? 'Stamp added' : 'Rejected'}</div>
                        <div style={{ fontSize: 12, color: bodyMuted, marginTop: 1 }}>
                          {new Date(h.resolvedAt || h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {' · '}{new Date(h.resolvedAt || h.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                    {h.billAmount ? <div style={{ fontSize: 13.5, fontWeight: 600, color: colors.midnight }}>₹{h.billAmount}</div> : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'clubs' && (
          <div className="orb-rise">
            {!data?.allBusinesses?.length ? (
              <EmptyState icon={<StoreIcon />} title="No clubs yet" body="Visit more businesses to see them here" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.allBusinesses.map((cb) => {
                  const biz = cb.business
                  if (!biz) return null
                  const cbGoal = biz.stampGoal ?? 3
                  const isCurrentBiz = biz.id === businessId
                  return (
                    <div key={cb.id} style={{ background: colors.white, borderRadius: 16, padding: '16px 18px', border: isCurrentBiz ? `2px solid ${colors.authority}` : `1px solid ${colors.lightLavender}`, boxShadow: '0 14px 34px -28px rgba(76,29,149,0.25)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span style={{ width: 42, height: 42, borderRadius: 12, background: isCurrentBiz ? `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` : colors.lavenderWhite, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: fontDisplay, fontSize: 17, fontWeight: 800, color: isCurrentBiz ? colors.white : colors.authority, flexShrink: 0 }}>
                          {biz.name.charAt(0)}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700, fontSize: 14.5, color: colors.midnight, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{biz.name}</span>
                            {isCurrentBiz && <Badge tone="violet">Here</Badge>}
                          </div>
                          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                            {Array.from({ length: cbGoal }, (_, j) => (
                              <span key={j} style={{ width: 9, height: 9, borderRadius: '50%', background: j < cb.stamps ? green : colors.lightLavender, display: 'inline-block' }} />
                            ))}
                            <span style={{ fontSize: 11.5, color: bodyMuted, marginLeft: 5 }}>{cb.stamps} of {cbGoal}</span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: colors.midnight }}>{cb.totalVisits} visit{cb.totalVisits !== 1 ? 's' : ''}</div>
                          {cb.redeemed > 0 && <div style={{ fontSize: 11.5, color: green, marginTop: 1 }}>{cb.redeemed} reward{cb.redeemed > 1 ? 's' : ''}</div>}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  )
}

/* ───────────────────────── Shared bits (module scope — stable identity across renders) ───────────────────────── */

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', width: '100%', maxWidth: 430, margin: '0 auto', background: `linear-gradient(180deg, ${colors.white}, ${colors.lavenderWhite})`, fontFamily: fontBody }}>
      <RegisterStyles />
      {children}
    </div>
  )
}

/**
 * Title-card lockup: small Orbitly wordmark, a muted "presents" eyebrow,
 * then the host business as the actual hero. Used once, on first entry —
 * the same beat a streaming or ticketing app uses before handing the
 * screen over to the actual show/venue.
 */
function BrandHeader({ logoError, setLogoError }: { logoError: boolean; setLogoError: (v: boolean) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {!logoError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={LOGO_SRC}
            alt="Orbitly"
            style={{ height: 40, width: 40, borderRadius: 6, objectFit: 'cover', display: 'block' }}
            onError={() => setLogoError(true)}
          />
        ) : (
          <OrbitMark size={24} />
        )}
        <span style={{ fontFamily: fontDisplay, fontSize: 15, fontWeight: 700, letterSpacing: '-0.01em', color: colors.midnight }}>Orbitly</span>
      </div>
      <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.18em', textTransform: 'uppercase', color: colors.soft, marginTop: 5 }}>
        presents
      </span>
    </div>
  )
}

function GradButton({ onClick, loading, loadingText, children }: { onClick: () => void; loading: boolean; loadingText: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={loading} className="orb-grad-btn" style={{
      marginTop: 20, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      padding: '14px', borderRadius: 14, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
      fontFamily: fontDisplay, fontSize: 15.5, fontWeight: 700, color: colors.white,
      background: `linear-gradient(120deg, ${colors.authority}, ${colors.vivid} 60%, ${colors.soft})`,
      boxShadow: '0 14px 34px -14px rgba(124,58,237,0.6)', opacity: loading ? 0.75 : 1,
    }}>
      {loading && <span className="orb-spin" style={{ width: 15, height: 15, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', display: 'inline-block' }} />}
      {loading ? loadingText : children}
    </button>
  )
}

/** Green "Redeem reward" CTA — visually distinct from the violet GradButton so it reads as the payoff moment. */
function RedeemButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <button onClick={onClick} disabled={loading} className="orb-grad-btn" style={{
      marginTop: 20, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      padding: '14px', borderRadius: 14, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
      fontFamily: fontDisplay, fontSize: 15.5, fontWeight: 700, color: colors.white,
      background: `linear-gradient(120deg, #15803D, ${green} 60%, #4ADE80)`,
      boxShadow: '0 14px 34px -14px rgba(22,163,74,0.55)', opacity: loading ? 0.75 : 1,
    }}>
      {loading && <span className="orb-spin" style={{ width: 15, height: 15, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', display: 'inline-block' }} />}
      {loading ? 'Redeeming…' : 'Redeem reward →'}
    </button>
  )
}

function ErrorText({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <p style={{ color: danger, fontSize: 13, marginTop: 10, textAlign: center ? 'center' : 'left', fontWeight: 500 }}>{children}</p>
}

function Badge({ tone, children }: { tone: 'green' | 'amber' | 'violet'; children: React.ReactNode }) {
  const map = {
    green: { bg: 'rgba(22,163,74,0.10)', fg: green },
    amber: { bg: amberBg, fg: amber },
    violet: { bg: iconTint, fg: colors.authority },
  }[tone]
  return <span style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: map.bg, color: map.fg, whiteSpace: 'nowrap' }}>{children}</span>
}

function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div style={{ background: colors.white, borderRadius: 18, padding: '46px 24px', textAlign: 'center', border: `1px solid ${colors.lightLavender}` }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: '50%', background: iconTint, color: colors.authority, marginBottom: 14 }}>{icon}</span>
      <div style={{ fontWeight: 700, fontSize: 15, color: colors.midnight, marginBottom: 5 }}>{title}</div>
      <div style={{ fontSize: 13.5, color: bodyMuted }}>{body}</div>
    </div>
  )
}

function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const items: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'history', label: 'History', icon: <ClockIcon /> },
    {
      key: 'stamps', label: 'My Stamps', icon: (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={LOGO_SRC}
          alt="Orbitly"
          style={{ height: 40, width: 40, display: 'block' }}
        />
      ),
    },
    { key: 'clubs', label: 'My Clubs', icon: <StoreIcon /> },
  ]
  return (
    <div style={{ position: 'sticky', bottom: 0, left: 0, right: 0, background: colors.white, borderTop: `1px solid ${colors.lightLavender}`, display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '8px 10px 14px', boxShadow: '0 -10px 30px -24px rgba(76,29,149,0.3)' }}>
      {items.map((it) => {
        const isActive = active === it.key
        const isCenter = it.key === 'stamps'
        return (
          <button key={it.key} onClick={() => onChange(it.key)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', flex: 1, fontFamily: fontBody, padding: 0 }}>
            <span style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: isCenter ? 56 : 26, height: isCenter ? 56 : 26, borderRadius: '50%',
              background: isCenter ? `linear-gradient(135deg, ${colors.white}, ${colors.white})` : 'transparent',
              marginTop: isCenter ? -22 : 0, boxShadow: isCenter ? '0 10px 24px -8px rgba(124,58,237,0.55)' : 'none',
              color: isActive && !isCenter ? colors.authority : colors.soft, transition: 'all .15s ease',
            }}>
              {isCenter ? it.icon : <span style={{ color: isActive ? colors.authority : colors.soft, display: 'flex' }}>{it.icon}</span>}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: isActive ? colors.authority : bodyMuted, marginTop: isCenter ? 2 : 0 }}>{it.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function ClockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function StoreIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M4 9.5 5 4h14l1 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 11v8h14v-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 19v-4h4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
/** Small gift-box mark used for a filled/earned stamp and the reward badge. */
function GiftIcon({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="8" width="18" height="4" rx="1" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M5 12h14v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 8v13" stroke={color} strokeWidth="2" />
      <path d="M12 8c-1.4 0-4-.6-4-2.75A2.25 2.25 0 0 1 10.25 3C12 3 12 6.2 12 8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 8c1.4 0 4-.6 4-2.75A2.25 2.25 0 0 0 13.75 3C12 3 12 6.2 12 8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
/**
 * Padlock mark for the reward card. `unlocked` swings the shackle open —
 * paired with the `.orb-unlock-pop` / `.orb-unlock-glow` classes (applied
 * by the caller) for the "click, pop, glow" moment when the last stamp lands.
 */
function LockIcon({ size = 20, unlocked = false }: { size?: number; unlocked?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="5" y="11" width="14" height="9" rx="2.2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="15.5" r="1.4" fill="currentColor" />
      {unlocked ? (
        <path
          d="M8.5 11V7a3.5 3.5 0 0 1 6.7-1.4"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ transformOrigin: '8.5px 11px', transition: 'transform .5s cubic-bezier(.34,1.56,.64,1)' }}
        />
      ) : (
        <path d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}
function OrbitMark({ size = 30, stroke = colors.white, fill = colors.white }: { size?: number; stroke?: string; fill?: string }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: size, height: size, borderRadius: '50%', background: fill === 'none' ? 'transparent' : `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` }}>
      <svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill={fill === 'none' ? stroke : colors.lightLavender} />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke={fill === 'none' ? stroke : colors.lightLavender} strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  )
}

function RegisterStyles() {
  return (
    <style>{`
      @keyframes orbRise { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
      .orb-rise { animation: orbRise .45s cubic-bezier(.22,1,.36,1); }
      @keyframes orbStampPop { 0% { transform:scale(0.6); } 60% { transform:scale(1.12); } 100% { transform:scale(1); } }
      .orb-stamp-pop { animation: orbStampPop .5s ease; }
      @keyframes orbUnlockPop { 0% { transform:scale(0.8) rotate(-8deg); } 45% { transform:scale(1.18) rotate(6deg); } 70% { transform:scale(0.96) rotate(-2deg); } 100% { transform:scale(1) rotate(0); } }
      .orb-unlock-pop { animation: orbUnlockPop .6s cubic-bezier(.34,1.56,.64,1); }
      @keyframes orbUnlockGlow { 0% { box-shadow:0 0 0 0 rgba(22,163,74,0.45); opacity:1; } 100% { box-shadow:0 0 0 22px rgba(22,163,74,0); opacity:0; } }
      .orb-unlock-glow { animation: orbUnlockGlow .9s ease-out; }
      @keyframes orbSpin { to { transform: rotate(360deg); } }
      .orb-spin { animation: orbSpin .7s linear infinite; }
      .orb-field { transition: border-color .15s ease, box-shadow .15s ease; }
      .orb-field:focus-within { box-shadow:0 0 0 3px rgba(124,58,237,0.15); border-color:${colors.authority}; }
      .orb-input::placeholder { color: rgba(46,16,101,0.4); }
      .orb-input:disabled { color: ${colors.midnight}; opacity: 0.7; }
      .orb-grad-btn { transition: transform .2s ease, filter .2s ease; }
      .orb-grad-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
    `}</style>
  )
}
'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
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
 */

const colors = {
  deepViolet: '#0D0618', midnight: '#2E1065', iconDark: '#4C1D95', authority: '#6D28D9',
  vivid: '#7C3AED', soft: '#A78BFA', lavender: '#C4B5FD', lightLavender: '#DDD6FE',
  aiGradientEnd: '#E9D5FF', lavenderWhite: '#F5F0FF', white: '#FFFFFF', cardDark: '#130A2A',
} as const
const bodyMuted = 'rgba(46,16,101,0.66)'
const iconTint = 'rgba(124,58,237,0.10)'
const danger = '#E5484D'
const green = '#16A34A'
const amber = '#B45309'
const amberBg = 'rgba(180,83,9,0.10)'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"
const FONTS_HREF = 'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'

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
    link.id = id; link.rel = 'stylesheet'; link.href = FONTS_HREF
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

  // Poll while a stamp request is pending
  useEffect(() => {
    if (!entered || !data?.pending || !token) return
    const iv = setInterval(async () => {
      const res = await fetch('/api/customer', { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) return
      const d = await res.json()
      const prevStamps = data?.customer?.stamps ?? 0
      if (d.customer.stamps > prevStamps) {
        setNewStamp(true)
        setTimeout(() => setNewStamp(false), 2000)
      }
      setData(d)
    }, 3000)
    return () => clearInterval(iv)
  }, [entered, data?.pending, token, data?.customer?.stamps])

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

  const customer = data?.customer
  const business = data?.business
  const stamps = customer?.stamps ?? 0
  const goal = business?.stampGoal ?? 3
  const hasReward = stamps >= goal
  const pending = data?.pending ?? null
  const isDemo = businessId === 'demo'
  const totalSaved = data?.totalSaved ?? 0
  const displayBiz = business || earlyBiz

  /* ───────────────────────── Shared shells ───────────────────────── */

  function Frame({ children }: { children: React.ReactNode }) {
    return (
      <div style={{ minHeight: '100vh', width: '100%', maxWidth: 430, margin: '0 auto', background: `linear-gradient(180deg, ${colors.white}, ${colors.lavenderWhite})`, fontFamily: fontBody }}>
        <RegisterStyles />
        {children}
      </div>
    )
  }

  function BrandHeader() {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <OrbitMark />
        <span style={{ fontFamily: fontDisplay, fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight }}>Orbitly</span>
      </div>
    )
  }

  if (isDemo) return (
    <Frame>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px 22px' }}>
        <BrandHeader />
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
        <BrandHeader />

        {displayBiz && (
          <div style={{ textAlign: 'center', margin: '22px 0 6px' }}>
            <p style={{ fontFamily: fontDisplay, fontSize: 21, fontWeight: 800, color: colors.midnight, margin: 0, letterSpacing: '-0.02em' }}>{displayBiz.name}</p>
            {displayBiz.address && <p style={{ fontSize: 12.5, color: bodyMuted, margin: '4px 0 0' }}>{displayBiz.address}</p>}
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
    <div style={{ minHeight: '100vh', width: '100%', maxWidth: 430, margin: '0 auto', background: colors.lavenderWhite, fontFamily: fontBody, display: 'flex', flexDirection: 'column' }}>
      <RegisterStyles />

      <div style={{ padding: '18px 20px 14px', background: colors.white, borderBottom: `1px solid ${colors.lightLavender}` }}>
        <BrandHeader />
      </div>

      <div style={{ flex: 1, padding: '18px 16px 90px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 16 }}>
          <p style={{ fontFamily: fontDisplay, fontSize: 23, fontWeight: 800, color: colors.midnight, margin: 0, letterSpacing: '-0.02em' }}>
            Hi, {customer?.name || 'there'} 👋
          </p>
          {business && <p style={{ fontSize: 13.5, color: bodyMuted, margin: '4px 0 0' }}>at <b style={{ color: colors.authority }}>{business.name}</b></p>}
        </div>

        {totalSaved > 0 && (
          <div className="orb-rise" style={{ background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})`, borderRadius: 18, padding: '16px 18px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginBottom: 4, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>Total saved here</div>
              <div style={{ fontFamily: fontDisplay, fontSize: 27, color: colors.white, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>₹{totalSaved.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.9)', marginTop: 5, fontWeight: 500 }}>
                Across {customer?.redeemed || 0} reward{(customer?.redeemed || 0) !== 1 ? 's' : ''} earned 🎉
              </div>
            </div>
            <span style={{ fontSize: 30 }}>💰</span>
          </div>
        )}

        {activeTab === 'stamps' && (
          <div className="orb-rise">
            <div style={{ background: colors.white, borderRadius: 20, padding: '22px 20px', marginBottom: 14, boxShadow: '0 24px 60px -36px rgba(76,29,149,0.28)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: 12.5, color: bodyMuted, marginBottom: 2 }}>Your stamps</div>
                  <div style={{ fontFamily: fontDisplay, fontSize: 25, fontWeight: 800, color: colors.midnight, letterSpacing: '-0.02em' }}>
                    {stamps}<span style={{ color: bodyMuted, fontSize: 16, fontWeight: 600 }}>/{goal}</span>
                  </div>
                </div>
                {hasReward && <Badge tone="green">Reward ready!</Badge>}
                {pending && !hasReward && <Badge tone="amber">Waiting for cashier…</Badge>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(goal, 5)}, 1fr)`, gap: 10, marginBottom: 18 }}>
                {Array.from({ length: goal }, (_, i) => {
                  const filled = i < stamps
                  const isPending = !filled && pending && i === stamps
                  return (
                    <div key={i} className={filled && newStamp && i === stamps - 1 ? 'orb-stamp-pop' : ''} style={{
                      aspectRatio: '1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: filled ? `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` : isPending ? amberBg : colors.lavenderWhite,
                      border: filled ? 'none' : isPending ? `2px dashed ${amber}` : `2px dashed ${colors.lavender}`,
                      transition: 'all .3s ease',
                    }}>
                      {filled ? <OrbitMark size={18} stroke={colors.white} fill="none" />
                        : isPending ? <span className="orb-spin" style={{ width: 14, height: 14, borderRadius: '50%', border: `2px solid rgba(180,83,9,0.25)`, borderTopColor: amber, display: 'block' }} />
                        : <span style={{ fontSize: 12, color: colors.soft, fontWeight: 700 }}>{i + 1}</span>}
                    </div>
                  )
                })}
              </div>

              <div style={{ height: 8, background: colors.lavenderWhite, borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: 99, width: `${Math.min((stamps / goal) * 100, 100)}%`, transition: 'width .5s ease', background: hasReward ? green : `linear-gradient(90deg, ${colors.authority}, ${colors.vivid})` }} />
              </div>
              <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: colors.midnight, textAlign: 'center' }}>
                {stamps} / {goal} Stamps Collected
              </div>
              <div style={{ marginTop: 6, fontSize: 12.5, color: bodyMuted, textAlign: 'center', lineHeight: 1.5 }}>
                {hasReward ? 'Show this screen to the cashier to redeem'
                  : pending ? 'Waiting for cashier to confirm your purchase'
                  : `${goal - stamps} more visit${goal - stamps !== 1 ? 's' : ''} to earn your reward`}
              </div>
            </div>

            <div className={hasReward ? 'orb-rise' : ''} style={{
              borderRadius: 18, padding: '16px 18px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 14,
              background: hasReward ? `linear-gradient(135deg, ${colors.authority}, ${colors.vivid})` : colors.white,
              boxShadow: hasReward ? 'none' : '0 18px 40px -30px rgba(76,29,149,0.25)',
              border: hasReward ? 'none' : `1px solid ${colors.lightLavender}`,
            }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, borderRadius: 12, background: hasReward ? 'rgba(255,255,255,0.18)' : iconTint, flexShrink: 0, fontSize: 22 }}>🎁</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: hasReward ? 'rgba(255,255,255,0.75)' : colors.vivid, marginBottom: 2 }}>Reward</div>
                <div style={{ fontFamily: fontDisplay, fontSize: 15.5, fontWeight: 700, color: hasReward ? colors.white : colors.midnight, lineHeight: 1.3 }}>
                  {business?.rewardText || 'Loyalty reward'}
                </div>
                <div style={{ fontSize: 12, color: hasReward ? 'rgba(255,255,255,0.8)' : bodyMuted, marginTop: 3 }}>
                  {hasReward ? 'Ask the cashier to scan and redeem' : `Unlocks on your ${goal}${ordinalSuffix(goal)} stamp`}
                </div>
              </div>
            </div>

            {!hasReward && !pending && (
              <GradButton onClick={requestStamp} loading={requesting} loadingText="Requesting…">Request stamp →</GradButton>
            )}
            {error && <ErrorText center>{error}</ErrorText>}
            <p style={{ fontSize: 12, color: bodyMuted, textAlign: 'center', lineHeight: 1.6, marginTop: 10 }}>
              {customer?.totalVisits ? `${customer.totalVisits} total visit${customer.totalVisits !== 1 ? 's' : ''}` : 'Your first visit!'}
              {customer?.redeemed ? ` · ${customer.redeemed} reward${customer.redeemed > 1 ? 's' : ''} earned` : ''}
            </p>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="orb-rise">
            {!data?.history?.length ? (
              <EmptyState icon="📋" title="No history yet" body={`Your stamp activity at ${business?.name || 'this business'} will appear here`} />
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
              <EmptyState icon="🏪" title="No clubs yet" body="Visit more businesses to see them here" />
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

/* ───────────────────────── Shared bits ───────────────────────── */

function ordinalSuffix(n: number) {
  const s = ['th', 'st', 'nd', 'rd']; const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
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

function EmptyState({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div style={{ background: colors.white, borderRadius: 18, padding: '46px 24px', textAlign: 'center', boxShadow: '0 18px 40px -30px rgba(76,29,149,0.25)' }}>
      <div style={{ fontSize: 30, marginBottom: 10 }}>{icon}</div>
      <div style={{ fontWeight: 700, fontSize: 15, color: colors.midnight, marginBottom: 5 }}>{title}</div>
      <div style={{ fontSize: 13.5, color: bodyMuted }}>{body}</div>
    </div>
  )
}

function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const items: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'history', label: 'History', icon: <ClockIcon /> },
    { key: 'stamps', label: 'My Stamps', icon: <OrbitMark size={22} stroke={active === 'stamps' ? colors.white : colors.authority} /> },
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
              width: isCenter ? 46 : 26, height: isCenter ? 46 : 26, borderRadius: '50%',
              background: isCenter ? `linear-gradient(135deg, ${colors.authority}, ${colors.vivid})` : 'transparent',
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
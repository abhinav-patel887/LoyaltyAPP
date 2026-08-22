'use client'

import { useEffect, useState, type CSSProperties, type ChangeEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Mail, Lock, Eye, EyeOff, Check, type LucideIcon } from 'lucide-react'

/**
 * Orbitly — Sign In (business login)
 * Centered single-column login, same design language as the landing/register pages.
 * Pure inline styles + a small <style> block. No Tailwind required.
 *
 * Suggested path: app/login/page.tsx
 * Assets (drop into /public): logo.png   ·   Icons: npm i lucide-react
 */

/* ---------------------------------- Brand ---------------------------------- */

const colors = {
  deepViolet: '#0D0618',
  midnight: '#2E1065',
  iconDark: '#4C1D95',
  authority: '#6D28D9',
  vivid: '#7C3AED',
  soft: '#A78BFA',
  lavender: '#C4B5FD',
  lightLavender: '#DDD6FE',
  lavenderWhite: '#F5F0FF',
  white: '#FFFFFF',
} as const

const bodyMuted = 'rgba(46,16,101,0.66)'
const iconTint = 'rgba(124,58,237,0.10)'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

const routes = { home: '/', register: '/register', forgot: '/forgot-password', dashboard: '/dashboard' } as const

const LOGO_SRC = '/Logooo.png'
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'

/* ----------------------------------- Hook ---------------------------------- */

function useBrandFonts(): void {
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

/* ----------------------------------- Page ---------------------------------- */

export default function Login() {
  useBrandFonts()
  const router = useRouter()
  const [logoError, setLogoError] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')
  // true while we check for an existing session (avoids flashing the login form)
  const [checkingSession, setCheckingSession] = useState(true)

  const wrap: CSSProperties = { maxWidth: 1180, margin: '0 auto', width: '100%' }

  // ── If the user already has a valid token, send them straight to the dashboard.
  // We do this inside useEffect so it only runs on the client (localStorage is
  // not available during SSR / the first render pass).
  useEffect(() => {
    const token = localStorage.getItem('biz_token')
    if (token) {
      router.replace(routes.dashboard)
    } else {
      setCheckingSession(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!email.trim() || !password) {
      setFormError('Please enter your email and password.')
      return
    }
    setLoading(true)
    try {
      // Adjust the endpoint/response shape to match your backend if different.
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      if (!res.ok) {
        setFormError('Invalid email or password.')
        return
      }
      const data = await res.json()
      if (data?.token) localStorage.setItem('biz_token', data.token)
      router.push(routes.dashboard)
    } catch {
      setFormError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Don't render the login form while we're checking for an existing session
  if (checkingSession) return null

  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: `linear-gradient(180deg, ${colors.white}, ${colors.lavenderWhite})`,
        fontFamily: fontBody,
      }}
    >
      <LoginStyles />
      <AmbientGlow />

      {/* ============================== Top bar ============================== */}
      <header style={{ ...wrap, position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '26px 28px' }}>
        <Link href={routes.home} style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
          {logoError ? <OrbitMark /> : <img src={LOGO_SRC} alt="Orbitly" style={{ height: 50, width: 56, display: 'block' }} onError={() => setLogoError(true)} />}
          <span style={{ fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight }}>Orbitly</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="orb-have-acc" style={{ fontSize: 14, color: bodyMuted }}>New to Orbitly?</span>
          <Link href={routes.register} className="orb-signin" style={{ fontSize: 14, fontWeight: 600, color: colors.authority, textDecoration: 'none', border: `1px solid ${colors.lavender}`, borderRadius: 10, padding: '8px 18px' }}>
            Create account
          </Link>
        </div>
      </header>

      {/* ============================== Card ============================== */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 24px 64px' }}>
        <div className="orb-rise" style={{ width: '100%', maxWidth: 440 }}>
          <form
            onSubmit={handleSubmit}
            style={{ background: colors.white, borderRadius: 24, padding: '38px 34px', boxShadow: '0 40px 90px -40px rgba(76,29,149,0.35)', border: `1px solid ${colors.lavenderWhite}` }}
          >
            {/* Secure-login badge */}
            {/* <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, margin: '0 auto', borderRadius: 16, background: `linear-gradient(135deg, ${colors.authority}, ${colors.vivid})`, boxShadow: '0 12px 28px -10px rgba(124,58,237,0.6)' }}>
              <Lock size={24} strokeWidth={2.2} style={{ color: '#fff' }} />
            </span> */}

            <h1 style={{ fontFamily: fontDisplay, margin: '20px 0 0', fontSize: 27, fontWeight: 800, textAlign: 'center', letterSpacing: '-0.02em', color: colors.midnight }}>
              Welcome back
            </h1>
            <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: 14.5, color: bodyMuted }}>
              Sign in to manage your loyalty program.
            </p>

            {/* Email */}
            <div style={{ marginTop: 26 }}>
              <label style={labelStyle}>Email Address</label>
              <div className="orb-field" style={fieldStyle}>
                <Mail size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                <input
                  className="orb-input"
                  style={inputInner}
                  type="email"
                  placeholder="you@business.com"
                  value={email}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginTop: 18 }}>
              <label style={labelStyle}>Password</label>
              <div className="orb-field" style={fieldStyle}>
                <Lock size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                <input
                  className="orb-input"
                  style={inputInner}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                  style={{ display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: colors.soft, padding: 0, flexShrink: 0 }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember + forgot */}
            <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setRemember((r) => !r)} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: fontBody }}>
                <span style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, borderRadius: 5,
                  border: `1.5px solid ${remember ? colors.authority : colors.lavender}`,
                  background: remember ? colors.authority : colors.white, transition: 'all .15s ease',
                }}>
                  {remember && <Check size={13} strokeWidth={3} style={{ color: '#fff' }} />}
                </span>
                <span style={{ fontSize: 14, color: colors.midnight }}>Remember me</span>
              </button>
              <Link href={routes.forgot} className="orb-link" style={{ fontSize: 14 }}>Forgot password?</Link>
            </div>

            {formError && (
              <div style={{ marginTop: 16, padding: '11px 14px', borderRadius: 11, background: 'rgba(229,72,77,0.10)', border: '1px solid rgba(229,72,77,0.30)', color: '#E5484D', fontSize: 13.5, fontWeight: 500 }}>
                {formError}
              </div>
            )}

            <button type="submit" className="orb-grad-btn" style={{ ...gradBtn, opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }} disabled={loading}>
              {loading ? 'Signing in…' : <>Sign In <ArrowRight size={18} strokeWidth={2.4} /></>}
            </button>

            <p style={{ margin: '20px 0 0', textAlign: 'center', fontSize: 14, color: bodyMuted }}>
              Don&rsquo;t have an account? <Link href={routes.register} className="orb-link">Create one</Link>
            </p>
          </form>

          <p style={{ margin: '22px 0 0', textAlign: 'center', fontSize: 12.5, color: 'rgba(46,16,101,0.45)' }}>
            © {new Date().getFullYear()} Orbitly · Made for local businesses in Hyderabad
          </p>
        </div>
      </div>
    </main>
  )
}

/* ------------------------------- Shared style ------------------------------ */

const labelStyle: CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: colors.midnight, marginBottom: 8 }
const fieldStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, border: `1px solid ${colors.lavender}`, background: colors.white }
const inputInner: CSSProperties = { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: colors.midnight, fontFamily: fontBody }
const gradBtn: CSSProperties = {
  marginTop: 24, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '15px', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: fontDisplay, fontSize: 16, fontWeight: 700, color: '#fff',
  background: `linear-gradient(120deg, ${colors.authority}, ${colors.vivid} 60%, ${colors.soft})`,
}

/* ------------------------------- Sub-pieces -------------------------------- */

function AmbientGlow() {
  return (
    <div aria-hidden style={{ pointerEvents: 'none', position: 'absolute', inset: 0, zIndex: 0 }}>
      <div style={{ position: 'absolute', left: -160, top: -120, height: 600, width: 600, borderRadius: '50%', background: `radial-gradient(circle, ${colors.vivid}1f, ${colors.vivid}00 62%)` }} />
      <div style={{ position: 'absolute', right: -120, bottom: -140, height: 560, width: 560, borderRadius: '50%', background: `radial-gradient(circle, ${colors.lightLavender}88, ${colors.lightLavender}00 66%)` }} />
    </div>
  )
}

function OrbitMark() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 40, width: 40, borderRadius: 12, background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill={colors.lightLavender} />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke={colors.lightLavender} strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  )
}

function LoginStyles() {
  return (
    <style>{`
      @keyframes orbRise { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
      .orb-rise { opacity:0; animation: orbRise .7s cubic-bezier(.22,1,.36,1) forwards; }

      .orb-field { transition: border-color .15s ease, box-shadow .15s ease; }
      .orb-field:focus-within { border-color:${colors.authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }
      .orb-input::placeholder { color: rgba(46,16,101,0.4); }

      .orb-grad-btn { transition: transform .2s ease, box-shadow .2s ease, filter .2s ease; }
      .orb-grad-btn:hover { transform: translateY(-1px); filter: brightness(1.05); box-shadow:0 18px 40px -12px rgba(124,58,237,0.7); }

      .orb-link { color:${colors.authority}; font-weight:600; text-decoration:none; }
      .orb-link:hover { text-decoration:underline; }
      .orb-signin { transition: background-color .2s ease, border-color .2s ease; }
      .orb-signin:hover { background:${iconTint}; border-color:${colors.authority}; }

      .orb-have-acc { display:none; }
      @media (min-width:560px) { .orb-have-acc { display:inline; } }
    `}</style>
  )
}
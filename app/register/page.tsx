'use client'

import { useEffect, useState, type CSSProperties, type ChangeEvent } from 'react'
import Link from 'next/link'
import {
  ArrowRight, ChevronDown, Building2, User, Phone, Mail, Lock, Eye, EyeOff,
  CheckCircle2, Zap, QrCode, BarChart3, ShieldCheck, Star, Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * Orbitly — Create Business Account (post "Get Started")
 * Same design language as the landing page. Pure inline styles + a small
 * <style> block. No Tailwind required.
 *
 * Suggested path: app/register/page.tsx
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
const danger = '#E5484D'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

const routes = { home: '/', login: '/login' } as const

const features: ReadonlyArray<{ Icon: LucideIcon; title: string; body: string }> = [
  { Icon: CheckCircle2, title: 'No setup fees', body: 'Get started completely free.' },
  { Icon: Zap, title: 'Launch in under 5 minutes', body: 'Quick and simple onboarding.' },
  { Icon: QrCode, title: 'QR-based loyalty system', body: 'Easy for you and your customers.' },
  { Icon: BarChart3, title: 'Real-time customer insights', body: 'Track visits, rewards and more.' },
  { Icon: ShieldCheck, title: 'Cancel anytime', body: 'No long-term contracts.' },
]

const businessTypes = ['☕ Cafe', '🍔 Restaurant', '🛍️ Retail', '💇 Salon', '🍰Bakery', '⋯ Other'] as const

const LOGO_SRC = '/Logooo.png'
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'

/* --------------------------------- Validation ------------------------------ */

const isValidMobile = (v: string) => /^[6-9]\d{9}$/.test(v.trim())            // 10 digits, starts 6–9
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const isStrongPassword = (v: string) =>
  v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v)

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

export default function Register() {
  useBrandFonts()
  const [logoError, setLogoError] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)

  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [mobile, setMobile] = useState('')
  const [businessType, setBusinessType] = useState<string>('☕ Cafe')
  const [otherType, setOtherType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const wrap: CSSProperties = { maxWidth: 1180, margin: '0 auto', width: '100%' }

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err: Record<string, string> = {}

    if (step === 1) {
      if (!businessName.trim()) err.businessName = 'Business name is required.'
      if (!ownerName.trim()) err.ownerName = 'Owner name is required.'
      if (!isValidMobile(mobile)) err.mobile = 'Enter a valid 10-digit number.'
      if (businessType === '⋯ Other' && !otherType.trim()) err.otherType = 'Please tell us your business type.'
      setErrors(err)
      if (Object.keys(err).length) return
      setStep(2)
      return
    }

    if (!isValidEmail(email)) err.email = 'Enter a valid email address.'
    if (!isStrongPassword(password)) err.password = 'Use 8+ chars with upper, lower, a number & a symbol.'
    setErrors(err)
    if (Object.keys(err).length) return
    // TODO: wire up to your signup API
    // payload: { businessName, ownerName, mobile, businessType: businessType === '⋯ Other' ? otherType : businessType, email, password }
  }

  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        background: `linear-gradient(180deg, ${colors.white}, ${colors.lavenderWhite})`,
        fontFamily: fontBody,
      }}
    >
      <RegisterStyles />
      <AmbientGlow />

      {/* ============================== Top bar ============================== */}
      <header style={{ ...wrap, position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px' }}>
        <Link href={routes.home} style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
          {logoError ? <OrbitMark /> : <img src={LOGO_SRC} alt="Orbitly" style={{ height: 50, width: 56, display: 'block' }} onError={() => setLogoError(true)} />}
          <span style={{ fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight }}>Orbitly</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="orb-have-acc" style={{ fontSize: 14, color: bodyMuted }}>Already have an account?</span>
          <Link href={routes.login} className="orb-signin" style={{ fontSize: 14, fontWeight: 600, color: colors.authority, textDecoration: 'none', border: `1px solid ${colors.lavender}`, borderRadius: 10, padding: '8px 18px' }}>
            Sign In
          </Link>
        </div>
      </header>

      {/* =============================== Body =============================== */}
      <div className="orb-reg" style={{ ...wrap, position: 'relative', zIndex: 10, padding: '36px 28px 36px' }}>
        {/* ---- Left — marketing ---- */}
        <div className="orb-left">
          <p className="orb-rise" style={{ margin: 15,marginLeft:5, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', color: colors.vivid, animationDelay: '0.05s', gap: '1.2em', display: 'flex' }}>
            {['Stamp.', 'Collect.', 'Redeem.', 'Repeat.'].map(w => <span key={w}>{w}</span>)}
          </p>
          <h1 className="orb-rise" style={{ fontFamily: fontDisplay, margin: '14px 0 0', fontSize: 'clamp(34px, 4.6vw, 52px)', fontWeight: 800, lineHeight: 1.07, letterSpacing: '-0.03em', color: colors.midnight, animationDelay: '0.13s' }}>
            Start building customer loyalty in <span style={{ color: colors.authority }}>minutes.</span>
          </h1>
          <p className="orb-rise" style={{ margin: '18px 0 0', fontSize: 16, lineHeight: 1.6, color: bodyMuted, maxWidth: 430, animationDelay: '0.22s' }}>
            Join hundreds of local businesses using Orbitly to increase repeat customers and reward loyalty effortlessly.
          </p>

          <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {features.map((f, i) => {
              const { Icon } = f
              return (
                <div key={f.title} className="orb-rise" style={{ display: 'flex', gap: 14, alignItems: 'center', animationDelay: `${0.3 + i * 0.07}s` }}>
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: '50%', background: iconTint, flexShrink: 0 }}>
                    <Icon size={19} strokeWidth={2} style={{ color: colors.authority }} />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: colors.midnight }}>{f.title}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 13.5, color: bodyMuted }}>{f.body}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ---- Right — form card ---- */}
        <div className="orb-rise" style={{ animationDelay: '0.2s' }}>
          <form
            onSubmit={handleSubmit}
            style={{ background: colors.white, borderRadius: 22, padding: '28px 30px', boxShadow: '0 40px 90px -40px rgba(76,29,149,0.35)', border: `1px solid ${colors.lavenderWhite}` }}
          >
            <h2 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 24, fontWeight: 800, textAlign: 'center', color: colors.midnight }}>Create Business Account</h2>
            <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: 14, color: bodyMuted }}>Step {step} of 2</p>

            {step === 1 ? (
              <>
                <TextField label="Business Name" Icon={Building2} value={businessName} placeholder="Enter your business name" error={errors.businessName}
                  onChange={(v) => { setBusinessName(v); clearError('businessName') }} />
                <TextField label="Owner Name" Icon={User} value={ownerName} placeholder="Enter owner full name" error={errors.ownerName}
                  onChange={(v) => { setOwnerName(v); clearError('ownerName') }} />

                {/* Mobile number */}
                <div style={{ marginTop: 14 }}>
                  <label style={labelStyle}>Mobile Number</label>
                  <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.mobile ? danger : colors.lavender }}>
                    <Phone size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 15, fontWeight: 500, color: colors.midnight, flexShrink: 0 }}>
                      +91 <ChevronDown size={14} style={{ color: colors.soft }} />
                    </span>
                    <span style={{ width: 1, height: 22, background: colors.lavender, flexShrink: 0 }} />
                    <input
                      className="orb-input"
                      style={inputInner}
                      placeholder="Enter mobile number"
                      inputMode="numeric"
                      value={mobile}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); clearError('mobile') }}
                    />
                  </div>
                  {errors.mobile && <p style={errorStyle}>{errors.mobile}</p>}
                </div>

                {/* Business type */}
                <div style={{ marginTop: 14 }}>
                  <label style={labelStyle}>Business Type <span style={{ color: bodyMuted, fontWeight: 500 }}>(Optional)</span></label>
                  <div className="orb-types" style={{ marginTop: 4 }}>
                    {businessTypes.map((t) => {
                      const active = businessType === t
                      return (
                        <button
                          key={t}
                          type="button"
                          className="orb-type-btn"
                          onClick={() => { setBusinessType(t); clearError('otherType') }}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '11px 8px', borderRadius: 12, cursor: 'pointer',
                            fontSize: 14, fontWeight: 600, fontFamily: fontBody,
                            border: `1px solid ${active ? colors.authority : colors.lavender}`,
                            background: active ? iconTint : colors.white,
                            color: active ? colors.authority : colors.midnight,
                          }}
                        >
                          {t}
                        </button>
                      )
                    })}
                  </div>

                  {/* "Other" — specify */}
                  {businessType === '⋯ Other' && (
                    <div style={{ marginTop: 12 }}>
                      <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.otherType ? danger : colors.lavender }}>
                        <input
                          className="orb-input"
                          style={inputInner}
                          placeholder="Tell us your business type"
                          value={otherType}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => { setOtherType(e.target.value); clearError('otherType') }}
                        />
                      </div>
                      {errors.otherType && <p style={errorStyle}>{errors.otherType}</p>}
                    </div>
                  )}
                </div>

                <button type="submit" className="orb-grad-btn" style={gradBtn}>
                  Continue <ArrowRight size={18} strokeWidth={2.4} />
                </button>

                <p style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 13, lineHeight: 1.6, color: bodyMuted }}>
                  By continuing, you agree to our <Link href="#" className="orb-link">Terms of Service</Link> and <Link href="#" className="orb-link">Privacy Policy</Link>.
                </p>
              </>
            ) : (
              <>
                <TextField label="Email Address" Icon={Mail} value={email} placeholder="you@business.com" type="email" error={errors.email}
                  onChange={(v) => { setEmail(v); clearError('email') }} />

                {/* Password with show/hide */}
                <div style={{ marginTop: 18 }}>
                  <label style={labelStyle}>Create Password</label>
                  <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.password ? danger : colors.lavender }}>
                    <Lock size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                    <input
                      className="orb-input"
                      style={inputInner}
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a password"
                      value={password}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => { setPassword(e.target.value); clearError('password') }}
                    />
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((s) => !s)}
                      style={{ display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: colors.soft, padding: 0, flexShrink: 0 }}>
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password
                    ? <p style={errorStyle}>{errors.password}</p>
                    : <p style={{ margin: '6px 0 0', fontSize: 12.5, color: bodyMuted }}>Min 8 characters with upper &amp; lowercase, a number and a symbol.</p>}
                </div>

                <button type="submit" className="orb-grad-btn" style={gradBtn}>
                  Create Account <ArrowRight size={18} strokeWidth={2.4} />
                </button>
                <button type="button" onClick={() => { setErrors({}); setStep(1) }}
                  style={{ margin: '14px auto 0', display: 'block', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: colors.authority, fontFamily: fontBody }}>
                  ← Back
                </button>
              </>
            )}
          </form>

          {/* Trusted-by card — only on Step 2 */}
          {step === 2 && (
            <div className="orb-rise" style={{ marginTop: 20, background: colors.lavenderWhite, borderRadius: 18, padding: '22px 24px', textAlign: 'center', border: `1px solid ${colors.white}` }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: colors.midnight }}>Trusted by local businesses</p>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <span style={{ display: 'flex', gap: 2 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={18} strokeWidth={0} fill="currentColor" style={{ color: colors.authority }} />
                  ))}
                </span>
                <span style={{ fontSize: 18, fontWeight: 800, color: colors.midnight }}>4.9/5</span>
              </div>
              <div className="orb-stats" style={{ marginTop: 18 }}>
                <Stat Icon={Building2} value="500+" label="Businesses" />
                <Stat Icon={Users} value="12K+" label="Customers Rewarded" />
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

/* ------------------------------- Shared style ------------------------------ */

const labelStyle: CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: colors.midnight, marginBottom: 7 }
const fieldStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 12, border: `1px solid ${colors.lavender}`, background: colors.white }
const inputInner: CSSProperties = { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: colors.midnight, fontFamily: fontBody }
const errorStyle: CSSProperties = { margin: '6px 0 0', fontSize: 12.5, fontWeight: 500, color: danger }
const gradBtn: CSSProperties = {
  marginTop: 20, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '14px', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: fontDisplay, fontSize: 16, fontWeight: 700, color: '#fff',
  background: `linear-gradient(120deg, ${colors.authority}, ${colors.vivid} 60%, ${colors.soft})`,
  boxShadow: '0 14px 34px -12px rgba(124,58,237,0.6)',
}

function TextField({ label, Icon, value, onChange, placeholder, type = 'text', error }: {
  label: string; Icon: LucideIcon; value: string; onChange: (v: string) => void; placeholder: string; type?: string; error?: string
}) {
  return (
    <div style={{ marginTop: 14 }}>
      <label style={labelStyle}>{label}</label>
      <div className="orb-field" style={{ ...fieldStyle, borderColor: error ? danger : colors.lavender }}>
        <Icon size={18} style={{ color: colors.soft, flexShrink: 0 }} />
        <input
          className="orb-input"
          style={inputInner}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        />
      </div>
      {error && <p style={errorStyle}>{error}</p>}
    </div>
  )
}

function Stat({ Icon, value, label }: { Icon: LucideIcon; value: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 10, background: colors.white }}>
        <Icon size={18} strokeWidth={2} style={{ color: colors.authority }} />
      </span>
      <div style={{ textAlign: 'left' }}>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: colors.midnight, lineHeight: 1.1 }}>{value}</p>
        <p style={{ margin: 0, fontSize: 12, color: bodyMuted }}>{label}</p>
      </div>
    </div>
  )
}

function AmbientGlow() {
  return (
    <div aria-hidden style={{ pointerEvents: 'none', position: 'absolute', inset: 0, zIndex: 0 }}>
      <div style={{ position: 'absolute', left: -160, top: -120, height: 620, width: 620, borderRadius: '50%', background: `radial-gradient(circle, ${colors.vivid}1f, ${colors.vivid}00 62%)` }} />
      <div style={{ position: 'absolute', right: -120, bottom: -140, height: 560, width: 560, borderRadius: '50%', background: `radial-gradient(circle, ${colors.lightLavender}88, ${colors.lightLavender}00 66%)` }} />
    </div>
  )
}

function OrbitMark() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 38, width: 38, borderRadius: 12, background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill={colors.lightLavender} />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke={colors.lightLavender} strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  )
}

function RegisterStyles() {
  return (
    <style>{`
      @keyframes orbRise { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
      .orb-rise { opacity:0; animation: orbRise .7s cubic-bezier(.22,1,.36,1) forwards; }

      .orb-field { transition: border-color .15s ease, box-shadow .15s ease; }
      .orb-field:focus-within { box-shadow:0 0 0 3px rgba(124,58,237,0.15); }
      .orb-input::placeholder { color: rgba(46,16,101,0.4); }

      .orb-type-btn { transition: border-color .15s ease, background-color .15s ease, color .15s ease; }
      .orb-type-btn:hover { border-color:${colors.vivid}; }

      .orb-grad-btn { transition: transform .2s ease, box-shadow .2s ease, filter .2s ease; }
      .orb-grad-btn:hover { transform: translateY(-1px); filter: brightness(1.05); box-shadow:0 18px 40px -12px rgba(124,58,237,0.7); }

      .orb-link { color:${colors.authority}; font-weight:600; text-decoration:none; }
      .orb-link:hover { text-decoration:underline; }
      .orb-signin { transition: background-color .2s ease, border-color .2s ease; }
      .orb-signin:hover { background:${iconTint}; border-color:${colors.authority}; }

      /* Layout — mobile first */
      .orb-reg { display:grid; grid-template-columns:1fr; gap:40px; align-items:start; }
      .orb-types { display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; }
      .orb-stats { display:flex; gap:28px; justify-content:center; flex-wrap:wrap; }
      .orb-have-acc { display:none; }

      @media (min-width:560px) {
        .orb-types { grid-template-columns:repeat(3, 1fr); }
        .orb-have-acc { display:inline; }
      }
      @media (min-width:980px) {
        .orb-reg { grid-template-columns:1.1fr 0.9fr; gap:60px; align-items:start; }
      }
    `}</style>
  )
}
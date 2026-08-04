'use client'

import { useEffect, useState, type CSSProperties, type ChangeEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import emailjs from "@emailjs/browser";
import {
  ArrowRight, ChevronDown, Building2, User, Phone, Mail, Lock, Eye, EyeOff,
  CheckCircle2, Zap, QrCode, BarChart3, ShieldCheck, Star, Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * Orbitly — Create Business Account (email-OTP flow)
 * Step 1: business details · Step 2: email + password (sends code) · Step 3: verify code → dashboard
 * Suggested path: app/(auth)/register/page.tsx   ·   Icons: npm i lucide-react
 */

const colors = {
  deepViolet: '#0D0618', midnight: '#2E1065', iconDark: '#4C1D95', authority: '#6D28D9',
  vivid: '#7C3AED', soft: '#A78BFA', lavender: '#C4B5FD', lightLavender: '#DDD6FE',
  lavenderWhite: '#F5F0FF', white: '#FFFFFF',
} as const

const bodyMuted = 'rgba(46,16,101,0.66)'
const iconTint = 'rgba(124,58,237,0.10)'
const danger = '#E5484D'
const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

const routes = { home: '/', login: '/login', dashboard: '/dashboard' } as const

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

const isValidMobile = (v: string) => /^[6-9]\d{9}$/.test(v.trim())
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const isStrongPassword = (v: string) =>
  v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v)

function useBrandFonts() {
  useEffect(() => {
    const id = 'orbitly-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id; link.rel = 'stylesheet'; link.href = FONTS_HREF
    document.head.appendChild(link)
  }, [])
}

export default function Register() {
  useBrandFonts()
  const router = useRouter()
  const [logoError, setLogoError] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3>(1)

  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [mobile, setMobile] = useState('')
  const [businessType, setBusinessType] = useState<string>('☕ Cafe')
  const [otherType, setOtherType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [otp, setOtp] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }; delete next[key]; return next
    })
  }

  function registerPayload() {
    return {
      businessName: businessName.trim(),
      ownerName: ownerName.trim(),
      mobile,
      businessType: businessType === '⋯ Other' ? otherType.trim() : businessType.replace(/^\S+\s+/, ''),
      email: email.trim(),
      password,
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    const err: Record<string, string> = {}

    // ── Step 1: details ──
    if (step === 1) {
      if (!businessName.trim()) err.businessName = 'Business name is required.'
      if (!ownerName.trim()) err.ownerName = 'Owner name is required.'
      if (!isValidMobile(mobile)) err.mobile = 'Enter a valid 10-digit number starting with 6–9.'
      if (businessType === '⋯ Other' && !otherType.trim()) err.otherType = 'Please tell us your business type.'
      setErrors(err)
      if (Object.keys(err).length) return
      setStep(2)
      return
    }

    // ── Step 2: email + password → send OTP ──
    if (step === 2) {
      if (!isValidEmail(email)) err.email = 'Enter a valid email address.'
      if (!isStrongPassword(password)) err.password = 'Use 8+ chars with upper, lower, a number & a symbol.'
      setErrors(err)
      if (Object.keys(err).length) return

      setLoading(true)
      try {
        const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registerPayload()),
      });

const data = await res.json();

  if (!res.ok) {
    setFormError(data.error || "Could not start registration.");
    return;
  }

  try {
    await emailjs.send(
      process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
      process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
      {
        to_email: data.email,
        to_name: data.businessName,
        otp: data.otp,
      },
      process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!
      
    );

    setOtp("");
    setStep(3);
  } catch (err) {
    console.error(err);
    setFormError("Failed to send verification email. Please try again.");
    return;
  }
    } catch {
      setFormError('Something went wrong. Please try again.')
    } finally { setLoading(false) }
    return
  }
  
    // ── Step 3: verify code → create account ──
    if (!/^\d{6}$/.test(otp)) { setFormError('Enter the 6-digit code.'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setFormError(data.error || 'Invalid or expired code.'); return }
      if (data.token) localStorage.setItem('biz_token', data.token)
      router.push(routes.dashboard)
    } catch {
      setFormError('Something went wrong. Please try again.')
    } finally { setLoading(false) }
  }

  async function resendCode() {
    setFormError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerPayload()),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || 'Could not resend the code.');
        return;
      }

      await emailjs.send(
        process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
        {
          to_email: data.email,
          otp: data.otp,
        },
        process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!
      );
    } catch (err) {
      console.error(err);
      setFormError('Could not resend the verification email.');
    } finally {
      setLoading(false);
    }
  }

const title =
  step === 3 ? "Verify your email" : "Create Business Account";

const subtitle =
  step === 3 ? (
    <>
      Enter the 6-digit code sent to{" "}
      <b style={{ color: colors.midnight }}>{email}</b>
    </>
  ) : (
    `Step ${step} of 2`
  );

  return (
    <main style={{ position: 'relative', minHeight: '100vh', width: '100%', overflow: 'hidden', background: `linear-gradient(180deg, ${colors.white}, ${colors.lavenderWhite})`, fontFamily: fontBody }}>
      <RegisterStyles />
      <AmbientGlow />

      {/* Top bar */}
      <header style={{ ...wrap, position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px' }}>
        <Link href={routes.home} style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
          {logoError ? <OrbitMark /> : <img src={LOGO_SRC} alt="Orbitly" style={{ height: 38, width: 'auto', display: 'block' }} onError={() => setLogoError(true)} />}
          <span style={{ fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight }}>Orbitly</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="orb-have-acc" style={{ fontSize: 14, color: bodyMuted }}>Already have an account?</span>
          <Link href={routes.login} className="orb-signin" style={{ fontSize: 14, fontWeight: 600, color: colors.authority, textDecoration: 'none', border: `1px solid ${colors.lavender}`, borderRadius: 10, padding: '8px 18px' }}>Sign In</Link>
        </div>
      </header>

      <div className="orb-reg" style={{ ...wrap, position: 'relative', zIndex: 10, padding: '6px 28px 36px' }}>
        {/* Left — marketing */}
        <div className="orb-left">
          <p className="orb-rise" style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', color: colors.vivid, animationDelay: '0.05s' }}>Stamp. Collect. Redeem. Repeat.</p>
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

        {/* Right — form card */}
        <div className="orb-rise" style={{ animationDelay: '0.2s' }}>
          <form onSubmit={handleSubmit} style={{ background: colors.white, borderRadius: 22, padding: '28px 30px', boxShadow: '0 40px 90px -40px rgba(76,29,149,0.35)', border: `1px solid ${colors.lavenderWhite}` }}>
            <h2 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 24, fontWeight: 800, textAlign: 'center', color: colors.midnight }}>{title}</h2>
            <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: 14, color: bodyMuted }}>{subtitle}</p>

            {step === 1 && (
              <>
                <TextField label="Business Name" Icon={Building2} value={businessName} placeholder="Enter your business name" error={errors.businessName} onChange={(v) => { setBusinessName(v); clearError('businessName') }} />
                <TextField label="Owner Name" Icon={User} value={ownerName} placeholder="Enter owner full name" error={errors.ownerName} onChange={(v) => { setOwnerName(v); clearError('ownerName') }} />
                <div style={{ marginTop: 14 }}>
                  <label style={labelStyle}>Mobile Number</label>
                  <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.mobile ? danger : colors.lavender }}>
                    <Phone size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 15, fontWeight: 500, color: colors.midnight, flexShrink: 0 }}>+91 <ChevronDown size={14} style={{ color: colors.soft }} /></span>
                    <span style={{ width: 1, height: 22, background: colors.lavender, flexShrink: 0 }} />
                    <input className="orb-input" style={inputInner} placeholder="Enter mobile number" inputMode="numeric" value={mobile} onChange={(e: ChangeEvent<HTMLInputElement>) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); clearError('mobile') }} />
                  </div>
                  {errors.mobile && <p style={errorStyle}>{errors.mobile}</p>}
                </div>
                <div style={{ marginTop: 14 }}>
                  <label style={labelStyle}>Business Type <span style={{ color: bodyMuted, fontWeight: 500 }}>(Optional)</span></label>
                  <div className="orb-types" style={{ marginTop: 4 }}>
                    {businessTypes.map((t) => {
                      const active = businessType === t
                      return (
                        <button key={t} type="button" className="orb-type-btn" onClick={() => { setBusinessType(t); clearError('otherType') }}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '11px 8px', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: fontBody, border: `1px solid ${active ? colors.authority : colors.lavender}`, background: active ? iconTint : colors.white, color: active ? colors.authority : colors.midnight }}>
                          {t}
                        </button>
                      )
                    })}
                  </div>
                  {businessType === '⋯ Other' && (
                    <div style={{ marginTop: 12 }}>
                      <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.otherType ? danger : colors.lavender }}>
                        <input className="orb-input" style={inputInner} placeholder="Tell us your business type" value={otherType} onChange={(e: ChangeEvent<HTMLInputElement>) => { setOtherType(e.target.value); clearError('otherType') }} />
                      </div>
                      {errors.otherType && <p style={errorStyle}>{errors.otherType}</p>}
                    </div>
                  )}
                </div>

                <SubmitButton loading={loading}>Continue</SubmitButton>
                <p style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 13, lineHeight: 1.6, color: bodyMuted }}>
                  By continuing, you agree to our <Link href="#" className="orb-link">Terms of Service</Link> and <Link href="#" className="orb-link">Privacy Policy</Link>.
                </p>
              </>
            )}

            {step === 2 && (
              <>
                <TextField label="Email Address" Icon={Mail} value={email} placeholder="you@business.com" type="email" error={errors.email} onChange={(v) => { setEmail(v); clearError('email') }} />
                <div style={{ marginTop: 18 }}>
                  <label style={labelStyle}>Create Password</label>
                  <div className="orb-field" style={{ ...fieldStyle, borderColor: errors.password ? danger : colors.lavender }}>
                    <Lock size={18} style={{ color: colors.soft, flexShrink: 0 }} />
                    <input className="orb-input" style={inputInner} type={showPassword ? 'text' : 'password'} placeholder="Create a password" value={password} onChange={(e: ChangeEvent<HTMLInputElement>) => { setPassword(e.target.value); clearError('password') }} />
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((s) => !s)} style={{ display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: colors.soft, padding: 0, flexShrink: 0 }}>
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password ? <p style={errorStyle}>{errors.password}</p> : <p style={{ margin: '6px 0 0', fontSize: 12.5, color: bodyMuted }}>Min 8 characters with upper &amp; lowercase, a number and a symbol.</p>}
                </div>

                {formError && <ErrorBanner>{formError}</ErrorBanner>}
                <SubmitButton loading={loading}>{loading ? 'Sending code…' : 'Create Account'}</SubmitButton>
                <button type="button" onClick={() => { setFormError(''); setStep(1) }} style={backBtn}>← Back</button>
              </>
            )}

            {step === 3 && (
              <>
                <div style={{ marginTop: 22 }}>
                  <input
                    className="orb-otp" inputMode="numeric" autoFocus placeholder="••••••"
                    value={otp} onChange={(e: ChangeEvent<HTMLInputElement>) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setFormError('') }}
                  />
                </div>
                <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 12.5, color: bodyMuted }}>
                  We've sent a verification code to <strong>{email}</strong>. Please check your inbox and spam folder.
                </p>

                {formError && <ErrorBanner>{formError}</ErrorBanner>}
                <SubmitButton loading={loading}>{loading ? 'Verifying…' : 'Verify & Create Account'}</SubmitButton>

                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
                  <button type="button" onClick={() => { setFormError(''); setStep(2) }} style={{ ...backBtn, margin: 0 }}>← Back</button>
                  <button type="button" onClick={resendCode} disabled={loading} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: fontBody, fontSize: 14, fontWeight: 600, color: colors.authority }}>Resend code</button>
                </div>
              </>
            )}
          </form>

          {/* Trusted-by — only on Step 2 */}
          {step === 2 && (
            <div className="orb-rise" style={{ marginTop: 20, background: colors.lavenderWhite, borderRadius: 18, padding: '22px 24px', textAlign: 'center', border: `1px solid ${colors.white}` }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: colors.midnight }}>Trusted by local businesses</p>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <span style={{ display: 'flex', gap: 2 }}>{Array.from({ length: 5 }).map((_, i) => (<Star key={i} size={18} strokeWidth={0} fill="currentColor" style={{ color: colors.authority }} />))}</span>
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

const wrap: CSSProperties = { maxWidth: 1180, margin: '0 auto', width: '100%' }
const labelStyle: CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: colors.midnight, marginBottom: 7 }
const fieldStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 12, border: `1px solid ${colors.lavender}`, background: colors.white }
const inputInner: CSSProperties = { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: colors.midnight, fontFamily: fontBody }
const errorStyle: CSSProperties = { margin: '6px 0 0', fontSize: 12.5, fontWeight: 500, color: danger }
const gradBtn: CSSProperties = {
  marginTop: 20, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '14px', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: fontDisplay, fontSize: 16, fontWeight: 700, color: '#fff',
  background: `linear-gradient(120deg, ${colors.authority}, ${colors.vivid} 60%, ${colors.soft})`, boxShadow: '0 14px 34px -12px rgba(124,58,237,0.6)',
}
const backBtn: CSSProperties = { margin: '14px auto 0', display: 'block', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: colors.authority, fontFamily: fontBody }

function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" className="orb-grad-btn" disabled={loading} style={{ ...gradBtn, opacity: loading ? 0.75 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
      {children}{!loading && <ArrowRight size={18} strokeWidth={2.4} />}
    </button>
  )
}

function ErrorBanner({ children }: { children: React.ReactNode }) {
  return <div style={{ marginTop: 16, padding: '11px 14px', borderRadius: 11, background: 'rgba(229,72,77,0.10)', border: '1px solid rgba(229,72,77,0.30)', color: danger, fontSize: 13.5, fontWeight: 500 }}>{children}</div>
}

function TextField({ label, Icon, value, onChange, placeholder, type = 'text', error }: { label: string; Icon: LucideIcon; value: string; onChange: (v: string) => void; placeholder: string; type?: string; error?: string }) {
  return (
    <div style={{ marginTop: 14 }}>
      <label style={labelStyle}>{label}</label>
      <div className="orb-field" style={{ ...fieldStyle, borderColor: error ? danger : colors.lavender }}>
        <Icon size={18} style={{ color: colors.soft, flexShrink: 0 }} />
        <input className="orb-input" style={inputInner} type={type} placeholder={placeholder} value={value} onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)} />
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
      .orb-grad-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); box-shadow:0 18px 40px -12px rgba(124,58,237,0.7); }
      .orb-link { color:${colors.authority}; font-weight:600; text-decoration:none; }
      .orb-link:hover { text-decoration:underline; }
      .orb-signin { transition: background-color .2s ease, border-color .2s ease; }
      .orb-signin:hover { background:${iconTint}; border-color:${colors.authority}; }
      .orb-otp {
        width:100%; box-sizing:border-box; text-align:center; letter-spacing:12px; font-size:26px; font-weight:700;
        font-family:${fontDisplay}; color:${colors.midnight}; padding:14px 10px; border:1px solid ${colors.lavender};
        border-radius:14px; outline:none; background:#fff;
      }
      .orb-otp:focus { border-color:${colors.authority}; box-shadow:0 0 0 3px rgba(124,58,237,0.15); }
      .orb-otp::placeholder { color:${colors.lavender}; letter-spacing:12px; }
      .orb-reg { display:grid; grid-template-columns:1fr; gap:40px; align-items:start; }
      .orb-types { display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; }
      .orb-stats { display:flex; gap:28px; justify-content:center; flex-wrap:wrap; }
      .orb-have-acc { display:none; }
      @media (min-width:560px) { .orb-types { grid-template-columns:repeat(3, 1fr); } .orb-have-acc { display:inline; } }
      @media (min-width:980px) { .orb-reg { grid-template-columns:1.1fr 0.9fr; gap:60px; align-items:start; } }
    `}</style>
  )
}
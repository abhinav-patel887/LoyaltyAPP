'use client'

import { useEffect, useState, Fragment, type CSSProperties } from 'react'
import Link from 'next/link'
import {
  ArrowRight, Play, ShieldCheck, ChevronDown,
  QrCode, ShoppingBag, UserRound, Gift,
  Share2, Inbox, Gauge, BadgeCheck, CheckCircle2,
  Mail, Phone, type LucideIcon,
} from 'lucide-react'

/**
 * Orbitly — Landing page (App Router)
 * Pure inline styles + a small <style> block for hover/animation/responsive.
 * No Tailwind required.
 *
 * Assets (drop into /public): logo.png, hero-phones.png, dashboard.png
 * Icons: npm i lucide-react
 */

/* ---------------------------------- Brand ---------------------------------- */

const colors = {
  deepViolet: '#0D0618',
  midnight: '#2E1065',      // headline / dark text
  iconDark: '#4C1D95',
  authority: '#6D28D9',     // primary / CTA
  vivid: '#7C3AED',         // accents / hover
  soft: '#A78BFA',
  lavender: '#C4B5FD',      // borders / dot separators
  lightLavender: '#DDD6FE',
  lavenderWhite: '#F5F0FF', // light surfaces
  white: '#FFFFFF',
  cardDark: '#130A2A',
} as const

const bodyMuted = 'rgba(46,16,101,0.68)'
const iconTint = 'rgba(124,58,237,0.10)'

const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

const routes = { home: '/', login: '/login', register:'/register', demo: '/demo', customer: '/customer-preview' } as const
const navLinks: ReadonlyArray<{ label: string; href: string }> = [
  { label: 'Product', href: '#product' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'For Businesses', href: '#for-businesses' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Book a Demo', href: '/demo' },
]

const steps: ReadonlyArray<{ Icon: LucideIcon; title: string; body: string }> = [
  { Icon: QrCode, title: '1. Scan', body: 'Customer scans the business QR code.' },
  { Icon: ShoppingBag, title: '2. Purchase', body: 'They make a purchase of the X amount.' },
  { Icon: UserRound, title: '3. Get Stamp', body: 'Business owner approves and awards a stamp.' },
  { Icon: Gift, title: '4. Redeem', body: 'Collect Y stamps and redeem Z reward.' },
]

const features: ReadonlyArray<{ Icon: LucideIcon; title: string; body: string }> = [
  { Icon: Share2, title: 'Custom Loyalty Programs', body: 'Set your purchase amount, total stamps, and rewards—your way.' },
  { Icon: Inbox, title: 'Real-time Stamp Requests', body: 'Approve or reject stamp requests instantly from your dashboard.' },
  { Icon: Gauge, title: 'Customer Insights', body: 'Track customer visits, redemptions, and program performance.' },
  { Icon: BadgeCheck, title: 'Easy & Contactless', body: 'QR-based, digital, and effortless for both you and your customers.' },
]

const ctaPoints = ['Free 30-day trial', 'No credit card required', 'Cancel anytime'] as const

const LOGO_SRC = '/Logooo.png'
const MOCKUP_SRC = '/hero-phones.png'
const DASHBOARD_SRC = '/dashboard.png'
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

export default function Home() {
  useBrandFonts()
  const [logoError, setLogoError] = useState(false)
  const [mockupError, setMockupError] = useState(false)
  const [dashboardError, setDashboardError] = useState(false)

  const wrap: CSSProperties = { maxWidth: 1200, margin: '0 auto', width: '100%' }

  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        background: colors.white,
        fontFamily: fontBody,
      }}
    >
      <GlobalStyles />
      <AmbientGlow />

      {/* ============================== Navbar ============================== */}
      <header
        style={{
          ...wrap,
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '22px 24px',
        }}
      >
        <Link href={routes.home} style={{ display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
          {logoError ? (
            <OrbitMark />
          ) : (
            <img
              src={LOGO_SRC}
              alt="Orbitly"
              style={{
                height: 50,
                width: 56,
                display: 'block'
              }}
              onError={() => setLogoError(true)}
            />
          )}
          {/* Remove this span if logo.png already includes the wordmark */}
          <span style={{ fontFamily: fontDisplay, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight }}>
            Orbitly
          </span>
        </Link>

        <nav className="orb-nav-links" style={{ alignItems: 'center', gap: 34, color: colors.midnight }}>
          {navLinks.map((link) => (
            <Link key={link.label} href={link.href} className="orb-nav-link" style={navLinkStyle}>
              {link.label}
            </Link>
          ))}
          {/* <button type="button" className="orb-nav-link" style={{ ...navLinkStyle, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
            Resources <ChevronDown size={16} strokeWidth={2.2} />
          </button> */}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href={routes.login} className="orb-login" style={{ fontSize: 15, fontWeight: 600, color: colors.midnight, textDecoration: 'none' }}>
            Business login
          </Link>
          <Link
            href={routes.register}
            className="orb-cta"
            style={{ borderRadius: 12, padding: '10px 20px', fontSize: 15, fontWeight: 600, color: '#fff', background: colors.authority, textDecoration: 'none' }}
          >
            Get started
          </Link>
        </div>
      </header>

      {/* =============================== Hero =============================== */}
      <section className="orb-hero" style={{ ...wrap, position: 'relative', zIndex: 10, padding: '40px 24px 80px' }}>
        {/* Left — copy */}
        <div style={{ maxWidth: 560 }}>
          <p className="orb-rise" style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', color: colors.vivid, animationDelay: '0.05s', display: 'flex', gap: '1.5em' }}>
            {['Stamp.', 'Collect.', 'Redeem.', 'Repeat.'].map(w => <span key={w}>{w}</span>)}
          </p>

          <h1
            className="orb-rise"
            style={{ fontFamily: fontDisplay, margin: '18px 0 0', fontSize: 'clamp(40px, 6vw, 60px)', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', color: colors.midnight, animationDelay: '0.15s' }}
          >
            Loyalty that brings customers back.{' '}
            <span style={{ color: colors.authority }}>Every time.</span>
          </h1>

          <p className="orb-rise" style={{ margin: '24px 0 0', fontSize: 18, lineHeight: 1.65, color: bodyMuted, maxWidth: 480, animationDelay: '0.28s' }}>
            Orbitly is a stamp-based loyalty platform that turns every purchase into a step closer to a reward.
            Simple for customers. Powerful for businesses.
          </p>

          <div className="orb-rise" style={{ marginTop: 36, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, animationDelay: '0.4s' }}>
            <Link
              href={routes.login}
              className="orb-cta"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 10, borderRadius: 12, padding: '16px 28px', fontSize: 16, fontWeight: 600, color: '#fff', background: colors.authority, textDecoration: 'none' }}
            >
              Start 30 days free trial
              <ArrowRight size={19} strokeWidth={2.4} />
            </Link>

            <Link href={routes.customer} className="orb-demo" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, borderRadius: 12, padding: '16px 28px', fontSize: 16, fontWeight: 600, color: '#fff', background: colors.authority, textDecoration: 'none' }}
            >
              <span style={{ fontSize: 16, fontWeight: 600, }}>See customer view</span>
            </Link>
          </div>

          <div className="orb-rise" style={{ marginTop: 36, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: bodyMuted, animationDelay: '0.52s' }}>
            <ShieldCheck size={18} strokeWidth={2} style={{ color: colors.vivid }} />
            No setup fees. Cancel anytime.
          </div>
        </div>

        {/* Right — app mockup */}
        <div className="orb-rise orb-mockup-wrap" style={{ position: 'relative', animationDelay: '0.3s' }}>
          <div className="orb-float">
            {mockupError ? (
              <MockupPlaceholder />
            ) : (
              <img
                src={MOCKUP_SRC}
                alt="Orbitly app preview"
                style={{ width: '100%', maxWidth: 460, display: 'block', filter: 'drop-shadow(0 30px 50px rgba(76,29,149,0.25))' }}
                onError={() => setMockupError(true)}
              />
            )}
          </div>
        </div>
      </section>

      {/* ============================ How it works =========================== */}
      <HowItWorks wrap={wrap} />

      {/* ========================= Built for businesses ====================== */}
      <BuiltForBusinesses wrap={wrap} dashboardError={dashboardError} onDashboardError={() => setDashboardError(true)} />

      {/* ==================== Final CTA + footer (merged) =================== */}
      <FinalCta wrap={wrap} />
    </main>
  )
}

/* ---------------------------- How it works section ------------------------- */

function HowItWorks({ wrap }: { wrap: CSSProperties }) {
  const badge: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
    borderRadius: '50%',
    background: iconTint,
  }

  return (
    <section
      id="how-it-works"
      style={{
        position: 'relative',
        zIndex: 10,
        padding: '90px 24px 110px',
        background: `linear-gradient(180deg, ${colors.white} 55%, ${colors.lavenderWhite})`,
      }}
    >
      <div style={{ ...wrap, textAlign: 'center' }}>
        <p className="orb-rise" style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', color: colors.vivid }}>
          How it works
        </p>
        <h2 className="orb-rise" style={{ fontFamily: fontDisplay, margin: '14px 0 0', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 800, letterSpacing: '-0.02em', color: colors.midnight, animationDelay: '0.08s' }}>
          Loyalty in 4 simple steps
        </h2>

        <div className="orb-steps" style={{ marginTop: 56 }}>
          {steps.map((s, i) => {
            const { Icon } = s
            return (
              <Fragment key={s.title}>
                <div className="orb-step orb-rise" style={{ animationDelay: `${0.12 + i * 0.1}s` }}>
                  <div style={badge}>
                    <Icon size={26} strokeWidth={2} style={{ color: colors.authority }} />
                  </div>
                  <h3 style={{ margin: '18px 0 0', fontSize: 17, fontWeight: 700, color: colors.midnight }}>{s.title}</h3>
                  <p style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.6, color: bodyMuted }}>{s.body}</p>
                </div>

                {i < steps.length - 1 && (
                  <div className="orb-connector" aria-hidden>
                    <span style={{ flex: 1, borderTop: `2px dotted ${colors.lavender}` }} />
                    <ArrowRight size={16} strokeWidth={2.5} style={{ color: colors.lavender, flexShrink: 0 }} />
                  </div>
                )}
              </Fragment>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ------------------------ Built for businesses section --------------------- */

function BuiltForBusinesses({
  wrap,
  dashboardError,
  onDashboardError,
}: {
  wrap: CSSProperties
  dashboardError: boolean
  onDashboardError: () => void
}) {
  const badge: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 12,
    background: iconTint,
    flexShrink: 0,
  }

  return (
    <section id="for-businesses" style={{ position: 'relative', zIndex: 10, padding: '70px 20px 100px', background: colors.lavenderWhite }}>
      <div className="orb-biz" style={{ ...wrap }}>
        {/* Left — copy + features */}
        <div className="orb-biz-text">
          <p className="orb-rise" style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', color: colors.vivid }}>
            Built for businesses
          </p>
          <h2 className="orb-rise" style={{ fontFamily: fontDisplay, margin: '14px 0 0', fontSize: 'clamp(30px, 4vw, 35px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em', color: colors.midnight, animationDelay: '0.06s' }}>
            Everything you need to build lasting relationships
          </h2>
          <p className="orb-rise" style={{ margin: '20px 0 0', fontSize: 15, lineHeight: 1.6, color: bodyMuted, maxWidth: 440, animationDelay: '0.12s' }}>
            Orbitly helps you increase footfall, boost repeat purchases, and grow customer loyalty—all from one powerful dashboard.
          </p>

          <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 26 }}>
            {features.map((f, i) => {
              const { Icon } = f
              return (
                <div key={f.title} className="orb-rise" style={{ display: 'flex', gap: 16, alignItems: 'flex-start', animationDelay: `${0.18 + i * 0.08}s` }}>
                  <div style={badge}>
                    <Icon size={20} strokeWidth={2} style={{ color: colors.authority }} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: colors.midnight }}>{f.title}</h3>
                    <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.55, color: bodyMuted }}>{f.body}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right — dashboard image (used as-is) */}
        <div className="orb-biz-visual orb-rise" style={{ animationDelay: '0.2s' }}>
          {dashboardError ? (
            <DashboardPlaceholder />
          ) : (
            <img
              src={DASHBOARD_SRC}
              alt="Orbitly business dashboard"
              style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover', objectPosition: 'center right', borderRadius: 18, boxShadow: '0 40px 80px -30px rgba(76,29,149,0.35)' }}
              onError={onDashboardError}
            />
          )}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ Final CTA band ----------------------------- */

function FinalCta({ wrap }: { wrap: CSSProperties }) {
  const socials: ReadonlyArray<{ Icon: (props: { size?: number }) => React.ReactElement; label: string; href: string }> = [
    { Icon: FacebookIcon, label: 'Facebook', href: '#' },
    { Icon: InstagramIcon, label: 'Instagram', href: '#' },
    { Icon: LinkedinIcon, label: 'LinkedIn', href: '#' },
    { Icon: YoutubeIcon, label: 'YouTube', href: '#' },
  ]

  const heading: CSSProperties = { margin: 0, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', color: colors.lavender }
  const contactLink: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'rgba(255,255,255,0.78)', textDecoration: 'none' }

  return (
    <section
      style={{
        position: 'relative',
        zIndex: 10,
        padding: '56px 24px 28px',
        background: `radial-gradient(circle at 38% 45%, rgba(124,58,237,0.28), rgba(124,58,237,0) 60%), linear-gradient(135deg, ${colors.deepViolet}, ${colors.cardDark} 55%, ${colors.deepViolet})`,
      }}
    >
      <div className="orb-cta-band" style={{ ...wrap }}>
        {/* Left — headline */}
        <div>
          <h2 style={{ fontFamily: fontDisplay, margin: 0, fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.02em', color: colors.white }}>
            Loyal customers aren&rsquo;t found.
            <br />
            <span style={{ color: colors.vivid }}>They&rsquo;re earned.</span>
          </h2>
          <p style={{ margin: '16px 0 0', fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,0.62)', maxWidth: 360 }}>
            Join 500+ businesses keeping customers coming back — with Orbitly
          </p>
        </div>

        {/* Right — two rows */}
        <div className="orb-cta-right" style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>
          {/* Row 1 — actions + trust points (compact) */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 50 }}>
              <Link
                href={routes.register}
                className="orb-cta-grad"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 11, padding: '11px 20px',
                  fontSize: 14, fontWeight: 600, color: '#fff', textDecoration: 'none',
                  background: `linear-gradient(120deg, ${colors.authority}, ${colors.vivid} 55%, ${colors.soft})`,
                  boxShadow: '0 12px 30px -12px rgba(124,58,237,0.6)',
                }}
              >
                Get Started for Free
                <ArrowRight size={16} strokeWidth={2.4} />
              </Link>

              <Link href={routes.demo} className="orb-demo" style={{ display: 'inline-flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: colors.white }}>Book a Demo</span>
                <span
                  className="orb-demo-circle"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 999, border: '2px solid rgba(255,255,255,0.35)', color: colors.white, transition: 'all .2s ease' }}
                >
                  <Play size={12} strokeWidth={0} fill="currentColor" style={{ marginLeft: 2 }} />
                </span>
              </Link>
            </div>

            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 26 }}>
              {ctaPoints.map((point) => (
                <span key={point} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>
                  <CheckCircle2 size={14} strokeWidth={2} style={{ color: colors.soft }} />
                  {point}
                </span>
              ))}
            </div>
          </div>

          {/* Row 2 — Follow us | Contact, side by side */}
          <div className="orb-foot-cols">
            <div>
              <p style={heading}>Follow us</p>
              <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
                {socials.map(({ Icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="orb-social"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 999, border: '1px solid rgba(255,255,255,0.18)', color: '#fff', textDecoration: 'none' }}
                  >
                    <Icon size={15} />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <p style={heading}>Contact</p>
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
                <a href="mailto:orbitly@gmail.com" className="orb-footer-link" style={contactLink}>
                  <Mail size={15} strokeWidth={2} style={{ color: colors.soft }} />
                  orbitly@gmail.com
                </a>
                <a href="tel:+919542712738" className="orb-footer-link" style={contactLink}>
                  <Phone size={15} strokeWidth={2} style={{ color: colors.soft }} />
                  +91 9542712738
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom copyright — full width */}
      <div style={{ ...wrap, marginTop: 40, paddingTop: 22, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', alignItems: 'center', display: 'flex', justifyContent: 'center' }}>
          © {new Date().getFullYear()} Orbitly · All Rights Reserved
        </span>
      </div>
    </section>
  )
}

/* ------------------------------- Shared style ------------------------------ */

const navLinkStyle: CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: 'inherit',
  textDecoration: 'none',
}

/* ------------------------------- Sub-pieces -------------------------------- */

function GlobalStyles() {
  return (
    <style>{`
      @keyframes orbRise { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
      @keyframes orbFloat { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-12px); } }
      .orb-rise { opacity:0; animation: orbRise .75s cubic-bezier(.22,1,.36,1) forwards; }
      .orb-float { animation: orbFloat 6.5s ease-in-out infinite; }

      .orb-cta { transition: transform .25s ease, box-shadow .25s ease, background-color .25s ease; }
      .orb-cta:hover { transform: translateY(-2px); background-color:${colors.vivid} !important; box-shadow: 0 18px 40px -12px rgba(109,40,217,.55); }

      .orb-cta-grad { transition: transform .25s ease, box-shadow .25s ease, filter .25s ease; }
      .orb-cta-grad:hover { transform: translateY(-2px); filter: brightness(1.06); box-shadow: 0 18px 46px -12px rgba(124,58,237,.7); }

      .orb-nav-link { position:relative; transition: color .2s ease; }
      .orb-nav-link:hover { color:${colors.vivid}; }
      .orb-nav-link::after { content:''; position:absolute; left:0; bottom:-6px; height:2px; width:0; background:${colors.authority}; transition:width .25s ease; border-radius:2px; }
      .orb-nav-link:hover::after { width:100%; }

      .orb-demo:hover .orb-demo-circle { background:${colors.authority}; color:#fff; border-color:${colors.authority}; }

      .orb-social { transition: background-color .2s ease, border-color .2s ease, transform .2s ease; }
      .orb-social:hover { background:${colors.authority}; border-color:${colors.authority}; transform:translateY(-2px); }
      .orb-footer-link { transition: color .2s ease; }
      .orb-footer-link:hover { color:#fff; }

      /* Hero layout — mobile first */
      .orb-nav-links { display:none; }
      .orb-login { display:none; }
      .orb-hero { display:grid; grid-template-columns:1fr; gap:48px; align-items:center; }
      .orb-mockup-wrap { display:flex; justify-content:center; }

      /* How-it-works layout — mobile first (stacked, no connectors) */
      .orb-steps { display:flex; flex-direction:column; align-items:center; gap:44px; }
      .orb-step { display:flex; flex-direction:column; align-items:center; text-align:center; max-width:260px; }
      .orb-connector { display:none; }

      /* Built-for-businesses layout — mobile first (stacked) */
      .orb-biz { display:flex; flex-direction:column; gap:48px; align-items:center; }
      .orb-biz-text { width:100%; max-width:560px; }
      .orb-biz-visual { width:100%; }

      /* Final CTA + footer — mobile first (stacked) */
      .orb-cta-band { display:flex; flex-direction:column; gap:40px; align-items:flex-start; }
      .orb-cta-right { width:100%; }
      .orb-foot-cols { display:flex; flex-direction:column; gap:24px; align-items:flex-start; }

      @media (min-width:1024px) {
        .orb-nav-links { display:flex; }

        /* Hero — two columns, image to the RIGHT of the text */
        .orb-hero { grid-template-columns:1fr 1fr; gap:24px; }
        .orb-mockup-wrap { justify-content:flex-end; }

        /* Dashboard section — left as you set it */
        .orb-biz { flex-direction:row; align-items:stretch; gap:48px; }
        .orb-biz-text { flex:0 0 37%; max-width:none; }
        .orb-biz-visual { flex:1 1 0; display:flex; align-items:stretch; }

        .orb-biz { flex-direction:row; align-items:center; gap:56px; }
        .orb-biz-text { flex:0 0 42%; max-width:none; }
        .orb-biz-visual { flex:1 1 0; }

        /* CTA + footer side-by-side */
        .orb-cta-band { flex-direction:row; align-items:flex-start; justify-content:space-between; gap:80px; }
        .orb-cta-right { width:auto; }
        .orb-foot-cols { flex-direction:row; gap:64px; align-items:flex-start; }
      }

      @media (min-width:768px) {
        .orb-steps { flex-direction:row; align-items:flex-start; justify-content:center; gap:0; }
        .orb-step { flex:1 1 0; max-width:220px; }
        .orb-connector { display:flex; align-items:center; gap:6px; flex:1 1 0; min-width:40px; margin-top:31px; }
      }
    `}</style>
  )
}

function AmbientGlow() {
  return (
    <div aria-hidden style={{ pointerEvents: 'none', position: 'absolute', inset: 0, zIndex: 0 }}>
      <div style={{ position: 'absolute', right: -160, top: -80, height: 760, width: 760, borderRadius: '50%', background: `radial-gradient(circle, ${colors.vivid}26, ${colors.vivid}00 62%)` }} />
      <div style={{ position: 'absolute', right: 32, top: 176, height: 460, width: 460, borderRadius: '50%', background: `radial-gradient(circle, ${colors.lightLavender}99, ${colors.lightLavender}00 66%)` }} />
    </div>
  )
}

/** Fallback brand mark — shown only if logo.png is missing. */
function OrbitMark() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 36, width: 36, borderRadius: 12, background: `linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid})` }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill={colors.lightLavender} />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke={colors.lightLavender} strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  )
}

/** Fallback device placeholder — shown only if hero-phones.png is missing. */
function MockupPlaceholder() {
  return (
    <div style={{ position: 'relative', height: 520, width: 300 }}>
      <div style={{ position: 'absolute', right: 0, top: 24, height: 480, width: 230, transform: 'rotate(-6deg)', borderRadius: 36, background: `linear-gradient(160deg, ${colors.cardDark}, ${colors.deepViolet})` }} />
      <div style={{ position: 'absolute', left: 0, top: 0, display: 'flex', flexDirection: 'column', height: 500, width: 250, transform: 'rotate(3deg)', borderRadius: 38, border: '4px solid #fff', background: colors.white, boxShadow: '0 30px 60px -20px rgba(109,40,217,.45)' }}>
        <div style={{ margin: '12px auto 0', height: 6, width: 64, borderRadius: 999, background: colors.lavender }} />
        <div style={{ padding: '20px 20px 0' }}>
          <p style={{ margin: 0, fontFamily: fontDisplay, fontSize: 14, fontWeight: 700, color: colors.midnight }}>Your Cafe ☕</p>
          <p style={{ margin: '4px 0 0', fontSize: 11, color: bodyMuted }}>Buy ₹300 or more to get a stamp</p>
          <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ aspectRatio: '1 / 1', borderRadius: 999, background: i < 7 ? colors.authority : colors.lavenderWhite, border: i < 7 ? 'none' : `1px solid ${colors.lavender}` }} />
            ))}
          </div>
          <p style={{ margin: '16px 0 0', fontSize: 11, fontWeight: 500, color: bodyMuted }}>7 / 10 Stamps Collected</p>
          <div style={{ marginTop: 8, height: 6, width: '100%', overflow: 'hidden', borderRadius: 999, background: colors.lavenderWhite }}>
            <div style={{ height: '100%', width: '70%', borderRadius: 999, background: colors.authority }} />
          </div>
        </div>
        <div style={{ margin: 'auto 20px 24px', borderRadius: 16, padding: 12, background: colors.lavenderWhite }}>
          <p style={{ margin: 0, fontSize: 10, fontWeight: 600, color: colors.authority }}>REWARD</p>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: colors.midnight }}>Get 1 Free Coffee</p>
        </div>
      </div>
      <p style={{ position: 'absolute', bottom: -28, left: '50%', transform: 'translateX(-50%)', fontSize: 12, color: colors.soft }}>replace with hero-phones.png</p>
    </div>
  )
}

/** Fallback dashboard placeholder — shown only if dashboard.png is missing. */
function DashboardPlaceholder() {
  return (
    <div style={{ width: '100%', aspectRatio: '16 / 10', borderRadius: 18, background: colors.white, border: `1px solid ${colors.lavender}`, boxShadow: '0 40px 80px -30px rgba(76,29,149,0.30)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 13, color: colors.soft }}>replace with dashboard.png</span>
    </div>
  )
}

/* ------------------------- Social icons (inline SVG) ----------------------- */
/* lucide-react removed brand logos, so these are simple inline SVGs. */

function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89.76 0 1.56.13 1.56.13v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
    </svg>
  )
}

function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function LinkedinIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  )
}

function YoutubeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M23.5 6.2a3 3 0 0 0-2.11-2.12C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.39.53A3 3 0 0 0 .5 6.2C0 8.07 0 12 0 12s0 3.93.5 5.8a3 3 0 0 0 2.11 2.12c1.89.53 9.39.53 9.39.53s7.5 0 9.39-.53a3 3 0 0 0 2.11-2.12C24 15.93 24 12 24 12s0-3.93-.5-5.8zM9.6 15.6V8.4l6.27 3.6L9.6 15.6z" />
    </svg>
  )
}

/* (Footer content is merged into FinalCta above.) */
'use client'

import { useEffect, useState, type CSSProperties, type ChangeEvent } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  User,
  Phone,
  CheckCircle2,
} from 'lucide-react'

/* ───────────────────────── Brand ───────────────────────── */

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

const LOGO_SRC = '/Logooo.png'

const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'

/* ───────────────────────── Fonts ───────────────────────── */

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

/* ───────────────────────── Page ───────────────────────── */

export default function BookDemoPage() {
  useBrandFonts()

  const [logoError, setLogoError] = useState(false)

  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [mobile, setMobile] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const wrap: CSSProperties = {
    maxWidth: 1180,
    margin: '0 auto',
    width: '100%',
  }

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

    const nextErrors: Record<string, string> = {}

    if (!businessName.trim()) {
      nextErrors.businessName = 'Business name is required.'
    }

    if (!ownerName.trim()) {
      nextErrors.ownerName = 'Owner name is required.'
    }

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit mobile number.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setLoading(true)

    fetch('/api/book-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessName, ownerName, mobile }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false)
        if (data.ok) {
          setSubmitted(true)
        } else {
          setErrors({ form: data.error || 'Submission failed. Try again.' })
        }
      })
      .catch(() => {
        setLoading(false)
        setErrors({ form: 'Network error. Try again.' })
      })
  }

  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        background: `linear-gradient(
          180deg,
          ${colors.white} 0%,
          ${colors.lavenderWhite} 100%
        )`,
        fontFamily: fontBody,
      }}
    >
      <GlobalStyles />
      <AmbientGlow />

      {/* ───────────────────── Header ───────────────────── */}

      <header
        style={{
          ...wrap,
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '22px 28px',
        }}
      >
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            textDecoration: 'none',
          }}
        >
          {!logoError ? (
            <img
              src={LOGO_SRC}
              alt="Orbitly"
              style={{
                height: 50,
                width: 56,
                objectFit: 'contain',
                display: 'block',
              }}
              onError={() => setLogoError(true)}
            />
          ) : (
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: colors.authority,
              }}
            />
          )}

          <span
            style={{
              fontFamily: fontDisplay,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: colors.midnight,
            }}
          >
            Orbitly
          </span>
        </Link>

        <Link
          href="/"
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: colors.authority,
            textDecoration: 'none',
          }}
        >
          ← Back to Home
        </Link>
      </header>

      {/* ───────────────────── Main ───────────────────── */}

      <section
        style={{
          ...wrap,
          position: 'relative',
          zIndex: 10,
          padding: '42px 28px 80px',
        }}
      >
        <div
          className="demo-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 460px',
            gap: 80,
            alignItems: 'center',
            maxWidth: 1080,
            margin: '0 auto',
          }}
        >
          {/* ───────────────── Left ───────────────── */}

          <div>
            <p
              className="orb-rise"
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.22em',
                color: colors.vivid,
              }}
            >
              Let's grow your business
            </p>

            <h1
              className="orb-rise"
              style={{
                fontFamily: fontDisplay,
                margin: '16px 0 0',
                fontSize: 'clamp(38px, 5vw, 58px)',
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: '-0.035em',
                color: colors.midnight,
              }}
            >
              See how Orbitly can bring your{' '}
              <span style={{ color: colors.authority }}>
                customers back.
              </span>
            </h1>

            <p
              className="orb-rise"
              style={{
                margin: '20px 0 0',
                fontSize: 16,
                lineHeight: 1.65,
                color: bodyMuted,
                maxWidth: 500,
              }}
            >
              Book a quick demo and see how Orbitly helps local businesses
              turn everyday purchases into repeat customers through simple
              digital loyalty.
            </p>

            <div
              style={{
                marginTop: 30,
                display: 'flex',
                flexDirection: 'column',
                gap: 17,
              }}
            >
              <DemoPoint
                title="Simple QR-based loyalty"
                body="Customers scan, collect stamps and earn rewards."
              />

              <DemoPoint
                title="Know your repeat customers"
                body="See meaningful customer and loyalty activity."
              />

              <DemoPoint
                title="Built for local businesses"
                body="Easy to start without complicated setup."
              />
            </div>

            {/* Direct call */}

            <div
              style={{
                marginTop: 32,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '15px 18px',
                borderRadius: 16,
                background: 'rgba(124,58,237,0.06)',
                border: `1px solid ${colors.lightLavender}`,
                maxWidth: 420,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: iconTint,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Phone
                  size={19}
                  strokeWidth={2}
                  style={{ color: colors.authority }}
                />
              </div>

              <div style={{ flex: 1 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: bodyMuted,
                  }}
                >
                  Prefer to talk now?
                </p>

                <a
                  href="tel:+919542712738"
                  style={{
                    display: 'inline-block',
                    marginTop: 2,
                    fontSize: 15,
                    fontWeight: 700,
                    color: colors.midnight,
                    textDecoration: 'none',
                  }}
                >
                  +91 9542712738
                </a>
              </div>

              <a
                href="tel:+919542712738"
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: colors.authority,
                  textDecoration: 'none',
                }}
              >
                Call
              </a>
            </div>
          </div>

          {/* ───────────────── Form ───────────────── */}

          <div
            className="orb-rise"
            style={{
              animationDelay: '0.15s',
            }}
          >
            {!submitted ? (
              <form
                onSubmit={handleSubmit}
                style={{
                  background: colors.white,
                  borderRadius: 24,
                  padding: '34px 32px',
                  boxShadow:
                    '0 40px 90px -40px rgba(76,29,149,0.38)',
                  border: `1px solid ${colors.lavenderWhite}`,
                }}
              >
                <div
                  style={{
                    textAlign: 'center',
                    marginBottom: 26,
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      margin: '0 auto 14px',
                      borderRadius: 14,
                      background: iconTint,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Phone
                      size={22}
                      style={{ color: colors.authority }}
                    />
                  </div>

                  <h2
                    style={{
                      fontFamily: fontDisplay,
                      margin: 0,
                      fontSize: 25,
                      fontWeight: 800,
                      color: colors.midnight,
                    }}
                  >
                    Book a Demo
                  </h2>

                  <p
                    style={{
                      margin: '7px 0 0',
                      fontSize: 14,
                      lineHeight: 1.5,
                      color: bodyMuted,
                    }}
                  >
                    Tell us a little about your business.
                    <br />
                    We'll get in touch with you.
                  </p>

                  {errors.form && (
                   <p style={{
                     margin: '12px 0 0',
                     fontSize: 13,
                     color: danger,
                   }}>
                     {errors.form}
                   </p>
                  )}
                </div>

                <TextField
                  label="Business Name"
                  Icon={Building2}
                  value={businessName}
                  placeholder="Enter your business name"
                  error={errors.businessName}
                  onChange={(value) => {
                    setBusinessName(value)
                    clearError('businessName')
                  }}
                />

                <TextField
                  label="Owner Name"
                  Icon={User}
                  value={ownerName}
                  placeholder="Enter owner's full name"
                  error={errors.ownerName}
                  onChange={(value) => {
                    setOwnerName(value)
                    clearError('ownerName')
                  }}
                />

                <div style={{ marginTop: 18 }}>
                  <label style={labelStyle}>
                    Mobile Number
                  </label>

                  <div
                    style={{
                      ...fieldStyle,
                      borderColor: errors.mobile
                        ? danger
                        : colors.lavender,
                    }}
                  >
                    <Phone
                      size={18}
                      style={{
                        color: colors.soft,
                        flexShrink: 0,
                      }}
                    />

                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        color: colors.midnight,
                      }}
                    >
                      +91
                    </span>

                    <span
                      style={{
                        width: 1,
                        height: 22,
                        background: colors.lavender,
                      }}
                    />

                    <input
                      style={inputInner}
                      placeholder="Enter mobile number"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={(
                        e: ChangeEvent<HTMLInputElement>
                      ) => {
                        setMobile(
                          e.target.value
                            .replace(/\D/g, '')
                            .slice(0, 10)
                        )

                        clearError('mobile')
                      }}
                    />
                  </div>

                  {errors.mobile && (
                    <p style={errorStyle}>
                      {errors.mobile}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: 24,
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: '15px',
                    borderRadius: 14,
                    border: 'none',
                    cursor: loading
                      ? 'not-allowed'
                      : 'pointer',
                    fontFamily: fontDisplay,
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#fff',
                    background: `linear-gradient(
                      120deg,
                      ${colors.authority},
                      ${colors.vivid} 60%,
                      ${colors.soft}
                    )`,
                    boxShadow:
                      '0 14px 34px -12px rgba(124,58,237,0.6)',
                    opacity: loading ? 0.75 : 1,
                  }}
                >
                  {loading
                    ? 'Submitting…'
                    : 'Book My Demo'}

                  {!loading && (
                    <ArrowRight size={18} />
                  )}
                </button>

                <p
                  style={{
                    margin: '15px 0 0',
                    textAlign: 'center',
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: bodyMuted,
                  }}
                >
                  No commitment. We'll simply call you to
                  understand your business.
                </p>
              </form>
            ) : (
              <SuccessCard
                businessName={businessName}
                ownerName={ownerName}
              />
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

/* ───────────────────────── Components ───────────────────────── */

function TextField({
  label,
  Icon,
  value,
  onChange,
  placeholder,
  error,
}: {
  label: string
  Icon: typeof Building2
  value: string
  onChange: (value: string) => void
  placeholder: string
  error?: string
}) {
  return (
    <div style={{ marginTop: 18 }}>
      <label style={labelStyle}>{label}</label>

      <div
        style={{
          ...fieldStyle,
          borderColor: error
            ? danger
            : colors.lavender,
        }}
      >
        <Icon
          size={18}
          style={{
            color: colors.soft,
            flexShrink: 0,
          }}
        />

        <input
          style={inputInner}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>

      {error && (
        <p style={errorStyle}>
          {error}
        </p>
      )}
    </div>
  )
}

function DemoPoint({
  title,
  body,
}: {
  title: string
  body: string
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
      }}
    >
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          background: iconTint,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <CheckCircle2
          size={18}
          style={{ color: colors.authority }}
        />
      </span>

      <div>
        <p
          style={{
            margin: 0,
            fontSize: 14.5,
            fontWeight: 700,
            color: colors.midnight,
          }}
        >
          {title}
        </p>

        <p
          style={{
            margin: '3px 0 0',
            fontSize: 13,
            lineHeight: 1.45,
            color: bodyMuted,
          }}
        >
          {body}
        </p>
      </div>
    </div>
  )
}

function SuccessCard({
  businessName,
  ownerName,
}: {
  businessName: string
  ownerName: string
}) {
  return (
    <div
      style={{
        background: colors.white,
        borderRadius: 24,
        padding: '46px 32px',
        textAlign: 'center',
        boxShadow:
          '0 40px 90px -40px rgba(76,29,149,0.38)',
        border: `1px solid ${colors.lavenderWhite}`,
      }}
    >
      <div
        style={{
          width: 62,
          height: 62,
          margin: '0 auto 20px',
          borderRadius: '50%',
          background: 'rgba(124,58,237,0.10)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CheckCircle2
          size={32}
          style={{ color: colors.authority }}
        />
      </div>

      <h2
        style={{
          fontFamily: fontDisplay,
          margin: 0,
          fontSize: 26,
          fontWeight: 800,
          color: colors.midnight,
        }}
      >
        Demo Request Received
      </h2>

      <p
        style={{
          margin: '12px auto 0',
          maxWidth: 340,
          fontSize: 14,
          lineHeight: 1.6,
          color: bodyMuted,
        }}
      >
        Thanks, {ownerName}. We've received your
        request for{' '}
        <strong style={{ color: colors.midnight }}>
          {businessName}
        </strong>
        .
      </p>

      <div
        style={{
          marginTop: 25,
          padding: '15px 18px',
          borderRadius: 14,
          background: colors.lavenderWhite,
          fontSize: 13,
          color: bodyMuted,
        }}
      >
        We'll contact you shortly on your mobile
        number.
      </div>

      <a
        href="tel:+919542712738"
        style={{
          marginTop: 18,
          width: '100%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          padding: '14px',
          borderRadius: 14,
          background: colors.midnight,
          color: colors.white,
          textDecoration: 'none',
          fontFamily: fontDisplay,
          fontSize: 15,
          fontWeight: 700,
        }}
      >
        <Phone size={17} />
        Call Orbitly Now
      </a>
    </div>
  )
}

/* ───────────────────────── Styles ───────────────────────── */

const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: colors.midnight,
  marginBottom: 7,
}

const fieldStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '12px 14px',
  borderRadius: 12,
  border: `1px solid ${colors.lavender}`,
  background: colors.white,
}

const inputInner: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  fontSize: 15,
  color: colors.midnight,
  fontFamily: fontBody,
}

const errorStyle: CSSProperties = {
  margin: '6px 0 0',
  fontSize: 12.5,
  fontWeight: 500,
  color: danger,
}

/* ───────────────────────── Glow ───────────────────────── */

function AmbientGlow() {
  return (
    <div
      aria-hidden
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        inset: 0,
        zIndex: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -160,
          top: -120,
          height: 620,
          width: 620,
          borderRadius: '50%',
          background: `radial-gradient(
            circle,
            ${colors.vivid}1f,
            ${colors.vivid}00 62%
          )`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          right: -120,
          bottom: -140,
          height: 560,
          width: 560,
          borderRadius: '50%',
          background: `radial-gradient(
            circle,
            ${colors.soft}20,
            ${colors.soft}00 62%
          )`,
        }}
      />
    </div>
  )
}

/* ───────────────────────── Global CSS ───────────────────────── */

function GlobalStyles() {
  return (
    <style jsx global>{`
      * {
        box-sizing: border-box;
      }

      html {
        scroll-behavior: smooth;
      }

      body {
        margin: 0;
        padding: 0;
      }

      input::placeholder {
        color: rgba(46, 16, 101, 0.38);
      }

      input:focus {
        outline: none;
      }

      button,
      input {
        font-family: inherit;
      }

      .orb-rise {
        animation: orbRise 0.55s ease both;
      }

      @keyframes orbRise {
        from {
          opacity: 0;
          transform: translateY(10px);
        }

        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @media (max-width: 820px) {
        .demo-grid {
          grid-template-columns: 1fr !important;
          gap: 42px !important;
          max-width: 560px !important;
        }
      }

      @media (max-width: 520px) {
        header {
          padding-left: 18px !important;
          padding-right: 18px !important;
        }

        section {
          padding-left: 18px !important;
          padding-right: 18px !important;
        }

        .demo-grid {
          gap: 32px !important;
        }
      }
    `}</style>
  )
}
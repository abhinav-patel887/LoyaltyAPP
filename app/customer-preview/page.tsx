'use client'

import React from 'react'

/**
 * Orbitly — Static Customer View
 *
 * Purpose:
 * - Purely static customer-facing preview for desktop/web.
 * - Matches the customer stamp-card UI from the mobile mockup.
 * - No API calls, authentication, QR scanning, routing, or backend logic.
 *
 * Suggested location:
 * app/customer-preview/page.tsx
 */

const colors = {
  midnight: '#1B1533',
  iconDark: '#4C1D95',
  authority: '#6D28D9',
  vivid: '#7C3AED',
  soft: '#A78BFA',
  lavender: '#C4B5FD',
  lightLavender: '#DDD6FE',
  lavenderWhite: '#F7F6FB',
  white: '#FFFFFF',
  muted: '#6B7185',
  green: '#16A34A',
} as const

const fontDisplay = "'Sora', system-ui, sans-serif"
const fontBody = "'Plus Jakarta Sans', system-ui, sans-serif"

const LOGO_SRC = '/Logooo.png'

// Static values matching the supplied mockup.
const businessName = 'Your Cafe'
const minimumAmount = 300
const stamps = 7
const goal = 10
const rewardText = 'Get 1 Free Coffee'
const totalVisits = 12
const rewardsEarned = 0

export default function CustomerPreviewPage() {
  return (
    <main className="orbitly-desktop">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

        * {
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          padding: 0;
          min-height: 100%;
        }

        body {
          background: #f1eff7;
        }

        button {
          font: inherit;
        }

        .orbitly-desktop {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px;
          background:
            radial-gradient(circle at 50% 15%, rgba(124,58,237,0.08), transparent 34%),
            linear-gradient(180deg, #faf9fd 0%, #f1eff7 100%);
          font-family: ${fontBody};
          color: ${colors.midnight};
        }

        /*
         * Desktop presentation:
         * The customer UI keeps the exact mobile content width so the
         * experience remains visually identical to the supplied mockup,
         * while the surrounding desktop canvas provides breathing room.
         */
        .customer-shell {
          width: min(430px, calc(100vw - 40px));
          min-height: min(860px, calc(100vh - 48px));
          max-height: calc(100vh - 48px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: ${colors.white};
          border: 1px solid rgba(76,29,149,0.08);
          border-radius: 28px;
          box-shadow:
            0 45px 100px -45px rgba(76,29,149,0.38),
            0 18px 45px -30px rgba(27,21,51,0.22);
        }

        .topbar {
          height: 76px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 22px;
          background: ${colors.white};
          border-bottom: 1px solid ${colors.lightLavender};
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .brand-logo {
          width: 38px;
          height: 38px;
          object-fit: cover;
          border-radius: 7px;
          display: block;
        }

        .brand-name {
          font-family: ${fontDisplay};
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }

        .profile {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(124,58,237,0.10);
          color: ${colors.authority};
          font-family: ${fontDisplay};
          font-size: 13px;
          font-weight: 700;
        }

        .content {
          flex: 1;
          overflow-y: auto;
          padding: 30px 24px 34px;
          scrollbar-width: thin;
        }

        .saved-card {
          margin-bottom: 18px;
          padding: 15px 18px;
          border-radius: 16px;
          background: linear-gradient(135deg, ${colors.iconDark}, ${colors.vivid});
          color: white;
        }

        .saved-label {
          margin-bottom: 4px;
          color: rgba(255,255,255,0.72);
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .saved-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
        }

        .saved-amount {
          font-family: ${fontDisplay};
          font-size: 25px;
          line-height: 1.1;
          font-weight: 800;
          letter-spacing: -0.02em;
        }

        .saved-copy {
          color: rgba(255,255,255,0.78);
          font-size: 12.5px;
          font-weight: 500;
        }

        .heading {
          margin: 10px 0 0;
          overflow: hidden;
          color: ${colors.midnight};
          font-family: ${fontDisplay};
          font-size: 25px;
          font-weight: 800;
          line-height: 1.2;
          letter-spacing: -0.025em;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .rule {
          margin: 10px 0 0;
          color: ${colors.muted};
          font-size: 14px;
          font-weight: 700;
          line-height: 1.45;
          letter-spacing: 0.015em;
        }

        .stamp-area {
          margin-top: 20px;
          padding: 22px 8px 14px;
          border-radius: 20px;
        }

        .stamp-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          justify-items: center;
          gap: 16px 8px;
          margin-bottom: 22px;
        }

        .stamp {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .stamp.filled {
          background: linear-gradient(135deg, ${colors.vivid}, ${colors.iconDark});
        }

        .stamp.empty {
          background: transparent;
          border: 1.5px dashed ${colors.lavender};
        }

        .stamp-number {
          color: rgba(255,255,255,0.9);
          font-family: ${fontDisplay};
          font-size: 12px;
          font-weight: 700;
        }

        .progress-label {
          margin-bottom: 15px;
          color: ${colors.midnight};
          text-align: center;
          font-size: 13px;
          font-weight: 700;
        }

        .progress-track {
          height: 7px;
          overflow: hidden;
          border-radius: 99px;
          background: ${colors.lavenderWhite};
        }

        .progress-value {
          height: 100%;
          width: 70%;
          border-radius: 99px;
          background: linear-gradient(90deg, ${colors.authority}, ${colors.vivid});
        }

        .reward {
          display: flex;
          align-items: center;
          gap: 13px;
          margin: 20px 0;
          padding: 15px 16px;
          border: 1px solid ${colors.lightLavender};
          border-radius: 16px;
          background: ${colors.white};
        }

        .reward-icon {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          background: rgba(124,58,237,0.10);
          color: ${colors.authority};
        }

        .reward-meta {
          margin-bottom: 2px;
          color: ${colors.vivid};
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .reward-title {
          color: ${colors.midnight};
          font-family: ${fontDisplay};
          font-size: 15px;
          font-weight: 700;
          line-height: 1.3;
        }

        .reward-subtitle {
          margin-top: 2px;
          color: ${colors.muted};
          font-size: 12px;
        }

        .stats {
          margin-top: 15px;
          color: ${colors.muted};
          text-align: center;
          font-size: 12px;
          line-height: 1.6;
        }

        .bottom-nav {
          height: 78px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-around;
          padding: 8px 12px 13px;
          background: ${colors.white};
          border-top: 1px solid ${colors.lightLavender};
          box-shadow: 0 -10px 30px -24px rgba(76,29,149,0.3);
        }

        .nav-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          border: 0;
          background: none;
          color: ${colors.muted};
          cursor: default;
        }

        .nav-icon {
          width: 26px;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .nav-item.active {
          color: ${colors.authority};
        }

        .center-nav {
          width: 56px;
          height: 56px;
          margin-top: -22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          box-shadow: 0 10px 24px -8px rgba(124,58,237,0.55);
        }

        .nav-label {
          font-size: 11px;
          font-weight: 600;
        }

        @media (max-width: 700px) {
          .orbitly-desktop {
            padding: 0;
            background: white;
          }

          .customer-shell {
            width: 100%;
            min-height: 100vh;
            max-height: none;
            border: 0;
            border-radius: 0;
            box-shadow: none;
          }

          .topbar {
            height: 70px;
          }

          .content {
            padding-top: 26px;
          }
        }
      `}</style>

      <section className="customer-shell" aria-label="Orbitly customer view">
        <header className="topbar">
          <div className="brand">
            <img
              src={LOGO_SRC}
              alt="Orbitly"
              className="brand-logo"
            />
            <span className="brand-name">Orbitly</span>
          </div>

          <div className="profile" aria-label="Customer profile">
            A
          </div>
        </header>

        <div className="content">
          <div className="heading">{businessName} ☕</div>

          <p className="rule">
            Buy ₹{minimumAmount} or more
            <br />
            <span>to get a stamp</span>
          </p>

          <div className="stamp-area">
            <div className="stamp-grid">
              {Array.from({ length: goal }, (_, index) => {
                const filled = index < stamps

                return (
                  <div
                    key={index}
                    className={`stamp ${filled ? 'filled' : 'empty'}`}
                    aria-label={filled ? `Stamp ${index + 1} collected` : `Stamp ${index + 1} empty`}
                  >
                    {filled && <GiftIcon size={25} />}
                  </div>
                )
              })}
            </div>

            <div className="progress-label">
              {stamps} / {goal} Stamps Collected
            </div>

            <div className="progress-track">
              <div className="progress-value" />
            </div>
          </div>

          <div className="reward">
            <span className="reward-icon">
              <GiftIcon size={22} color={colors.midnight} />
            </span>

            <div>
              <div className="reward-meta">Reward</div>
              <div className="reward-title">{rewardText}</div>
              <div className="reward-subtitle">on your {goal}th stamp</div>
            </div>
          </div>

          <div className="stats">
            {totalVisits} total visits
            {rewardsEarned > 0 ? ` · ${rewardsEarned} rewards earned` : ''}
          </div>
        </div>

        <nav className="bottom-nav" aria-label="Customer navigation">
          <button className="nav-item" type="button">
            <span className="nav-icon">
              <ClockIcon />
            </span>
            <span className="nav-label">History</span>
          </button>

          <button className="nav-item active" type="button">
            <span className="center-nav">
              <img
                src={LOGO_SRC}
                alt=""
                style={{ width: 40, height: 40, objectFit: 'contain' }}
              />
            </span>
            <span className="nav-label">My Stamps</span>
          </button>

          <button className="nav-item" type="button">
            <span className="nav-icon">
              <StoreIcon />
            </span>
            <span className="nav-label">My Clubs</span>
          </button>
        </nav>
      </section>
    </main>
  )
}

function GiftIcon({
  size = 20,
  color = colors.white,
}: {
  size?: number
  color?: string
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="8"
        width="18"
        height="4"
        rx="1"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M5 12h14v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12 8v13" stroke={color} strokeWidth="2" />
      <path
        d="M12 8c-1.4 0-4-.6-4-2.75A2.25 2.25 0 0 1 10.25 3C12 3 12 6.2 12 8Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12 8c1.4 0 4-.6 4-2.75A2.25 2.25 0 0 0 13.75 3C12 3 12 6.2 12 8Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 7v5l3.5 2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function StoreIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 9.5 5 4h14l1 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 11v8h14v-8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 19v-4h4v4" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
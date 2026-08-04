import React, { useEffect, useState } from "react";
import { ArrowRight, Play, ShieldCheck, ChevronDown } from "lucide-react";

/**
 * Orbitly — Hero Section
 * React + Tailwind (uses lucide-react for icons)
 *
 * ASSETS: drop these into your project (e.g. /public or import them):
 *   - logo.png   → brand mark in the navbar
 *   - mockup.png → the two-phone app mockup on the right
 *
 * COLORS: full brand blueprint below. Light hero per the reference.
 * (For a dark page variant, swap the page bg to C.deepViolet and flip text colors.)
 */

const C = {
  deepViolet: "#0D0618",     // Dark backgrounds, page bg
  midnight: "#2E1065",       // Dark text on light bg
  iconDark: "#4C1D95",       // Icon gradient start
  authority: "#6D28D9",      // Primary colour, CTA buttons
  vivid: "#7C3AED",          // Hover states, accents
  soft: "#A78BFA",           // Arc, secondary text
  lavender: "#C4B5FD",       // Dot separator, borders
  lightLavender: "#DDD6FE",  // Icon core, highlights
  aiGradientEnd: "#E9D5FF",  // Wordmark .ai accent
  lavenderWhite: "#F5F0FF",  // Light bg, card surfaces
  white: "#FFFFFF",          // Wordmark on dark bg
  cardDark: "#130A2A",       // Card backgrounds
};

const BODY_MUTED = "rgba(46,16,101,0.68)"; // Midnight Purple, softened for body copy

const LOGO_SRC = '/Logooo.png';
const MOCKUP_SRC = "mockup.png";

export default function Hero() {
  const [logoError, setLogoError] = useState(false);
  const [mockupError, setMockupError] = useState(false);

  useEffect(() => {
    const id = "orbitly-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const display = { fontFamily: "'Sora', system-ui, sans-serif" };
  const body = { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" };

  const navLinks = ["Product", "How It Works", "For Businesses", "Pricing"];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-white" style={body}>
      <style>{`
        @keyframes orbRise { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes orbFloat { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-12px); } }
        .orb-rise { opacity:0; animation: orbRise .75s cubic-bezier(.22,1,.36,1) forwards; }
        .orb-float { animation: orbFloat 6.5s ease-in-out infinite; }
        .orb-cta { transition: transform .25s ease, box-shadow .25s ease, background-color .25s ease; }
        .orb-cta:hover { transform: translateY(-2px); background-color:${C.vivid}; box-shadow: 0 18px 40px -12px rgba(109,40,217,.55); }
        .orb-nav-link { position:relative; transition: color .2s ease; }
        .orb-nav-link:hover { color:${C.vivid}; }
        .orb-nav-link::after { content:''; position:absolute; left:0; bottom:-6px; height:2px; width:0; background:${C.authority}; transition:width .25s ease; border-radius:2px; }
        .orb-nav-link:hover::after { width:100%; }
        .orb-demo:hover .orb-demo-circle { background:${C.authority}; color:#fff; border-color:${C.authority}; }
      `}</style>

      {/* Ambient background glow — lavender highlights */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        <div
          className="absolute -right-40 -top-20 h-[760px] w-[760px] rounded-full"
          style={{ background: `radial-gradient(circle, ${C.vivid}26, ${C.vivid}00 62%)` }}
        />
        <div
          className="absolute right-8 top-44 h-[460px] w-[460px] rounded-full"
          style={{ background: `radial-gradient(circle, ${C.lightLavender}99, ${C.lightLavender}00 66%)` }}
        />
      </div>

      {/* ============== NAVBAR ============== */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="#" className="flex items-center gap-2.5">
          {!logoError ? (
            <img src={LOGO_SRC} alt="Orbitly" className="h-8 w-auto" onError={() => setLogoError(true)} />
          ) : (
            <OrbitMark />
          )}
          {/* Remove this span if your logo.png already includes the wordmark */}
          <span className="text-xl font-extrabold tracking-tight" style={{ ...display, color: C.midnight }}>
            Orbitly
          </span>
        </a>

        <nav className="hidden items-center gap-9 lg:flex" style={{ color: C.midnight }}>
          {navLinks.map((link) => (
            <a key={link} href="#" className="orb-nav-link text-[15px] font-medium">
              {link}
            </a>
          ))}
          <button className="orb-nav-link flex items-center gap-1 text-[15px] font-medium">
            Resources <ChevronDown size={16} strokeWidth={2.4} />
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <a href="#" className="hidden text-[15px] font-semibold sm:block" style={{ color: C.midnight }}>
            Log in
          </a>
          <a
            href="#"
            className="orb-cta rounded-xl px-5 py-2.5 text-[15px] font-semibold text-white"
            style={{ backgroundColor: C.authority }}
          >
            Get Started
          </a>
        </div>
      </header>

      {/* ============== HERO ============== */}
      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-2 lg:gap-6 lg:px-10 lg:pt-16">
        {/* ---- Left: copy ---- */}
        <div className="max-w-xl">
          <p
            className="orb-rise text-[13px] font-bold uppercase tracking-[0.22em]"
            style={{ color: C.vivid, animationDelay: ".05s" }}
          >
            Stamp. Collect. Redeem. Repeat.
          </p>

          <h1
            className="orb-rise mt-5 text-5xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl"
            style={{ ...display, color: C.midnight, animationDelay: ".15s" }}
          >
            Loyalty that brings customers back.{" "}
            <span style={{ color: C.authority }}>Every time.</span>
          </h1>

          <p
            className="orb-rise mt-6 text-lg leading-relaxed"
            style={{ color: BODY_MUTED, animationDelay: ".28s" }}
          >
            Orbitly is a stamp-based loyalty platform that turns every purchase into a
            step closer to a reward. Simple for customers. Powerful for businesses.
          </p>

          <div className="orb-rise mt-9 flex flex-wrap items-center gap-5" style={{ animationDelay: ".4s" }}>
            <a
              href="#"
              className="orb-cta inline-flex items-center gap-2.5 rounded-xl px-7 py-4 text-base font-semibold text-white"
              style={{ backgroundColor: C.authority }}
            >
              Get Started for Free
              <ArrowRight size={19} strokeWidth={2.4} />
            </a>

            <a href="#" className="orb-demo inline-flex items-center gap-3">
              <span
                className="orb-demo-circle flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors"
                style={{ borderColor: C.lavender, color: C.midnight }}
              >
                <Play size={16} strokeWidth={0} fill="currentColor" className="ml-0.5" />
              </span>
              <span className="text-base font-semibold" style={{ color: C.midnight }}>
                Book a Demo
              </span>
            </a>
          </div>

          <div
            className="orb-rise mt-9 flex items-center gap-2 text-sm"
            style={{ color: BODY_MUTED, animationDelay: ".52s" }}
          >
            <ShieldCheck size={18} strokeWidth={2} style={{ color: C.vivid }} />
            No setup fees. Cancel anytime.
          </div>
        </div>

        {/* ---- Right: app mockup ---- */}
        <div className="orb-rise relative flex justify-center lg:justify-end" style={{ animationDelay: ".3s" }}>
          <div className="orb-float">
            {!mockupError ? (
              <img
                src={MOCKUP_SRC}
                alt="Orbitly app preview"
                className="w-full max-w-lg drop-shadow-2xl"
                onError={() => setMockupError(true)}
              />
            ) : (
              <MockupPlaceholder />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---------- Inline fallback: brand mark (icon gradient #4C1D95 → #DDD6FE) ---------- */
function OrbitMark() {
  return (
    <span
      className="flex h-9 w-9 items-center justify-center rounded-xl"
      style={{ background: `linear-gradient(135deg, ${C.iconDark}, ${C.vivid})` }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4" fill={C.lightLavender} />
        <ellipse cx="12" cy="12" rx="10" ry="5" stroke={C.lightLavender} strokeWidth="2" transform="rotate(-30 12 12)" />
      </svg>
    </span>
  );
}

/* ---------- Inline fallback: device placeholder (shown only if mockup.png is missing) ---------- */
function MockupPlaceholder() {
  return (
    <div className="relative h-[520px] w-[300px]">
      <div
        className="absolute right-0 top-6 h-[480px] w-[230px] -rotate-6 rounded-[2.2rem]"
        style={{ background: `linear-gradient(160deg, ${C.cardDark}, ${C.deepViolet})` }}
      />
      <div
        className="absolute left-0 top-0 flex h-[500px] w-[250px] rotate-3 flex-col rounded-[2.4rem] border-4 border-white shadow-2xl"
        style={{ background: C.white, boxShadow: "0 30px 60px -20px rgba(109,40,217,.45)" }}
      >
        <div className="mx-auto mt-3 h-1.5 w-16 rounded-full" style={{ background: C.lavender }} />
        <div className="px-5 pt-5">
          <p className="text-sm font-bold" style={{ fontFamily: "'Sora',sans-serif", color: C.midnight }}>
            Your Cafe ☕
          </p>
          <p className="mt-1 text-[11px]" style={{ color: BODY_MUTED }}>
            Buy ₹300 or more to get a stamp
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-full"
                style={{ background: i < 7 ? C.authority : C.lavenderWhite, border: i < 7 ? "none" : `1px solid ${C.lavender}` }}
              />
            ))}
          </div>
          <p className="mt-4 text-[11px] font-medium" style={{ color: BODY_MUTED }}>
            7 / 10 Stamps Collected
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: C.lavenderWhite }}>
            <div className="h-full rounded-full" style={{ width: "70%", background: C.authority }} />
          </div>
        </div>
        <div className="mt-auto mb-6 mx-5 rounded-2xl p-3" style={{ background: C.lavenderWhite }}>
          <p className="text-[10px] font-semibold" style={{ color: C.authority }}>REWARD</p>
          <p className="text-[12px] font-bold" style={{ color: C.midnight }}>Get 1 Free Coffee</p>
        </div>
      </div>
      <p className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-xs" style={{ color: C.soft }}>
        replace with mockup.png
      </p>
    </div>
  );
}
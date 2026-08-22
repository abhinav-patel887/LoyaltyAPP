'use client'


import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LockKeyhole, ArrowRight, ShieldCheck } from 'lucide-react'


const colors = {
  midnight: '#2E1065',
  authority: '#6D28D9',
  vivid: '#7C3AED',
  soft: '#A78BFA',
  lavender: '#C4B5FD',
  lightLavender: '#DDD6FE',
  lavenderWhite: '#F5F0FF',
  white: '#FFFFFF',
  danger: '#E5484D',
}


export default function AdminLoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)


  useEffect(() => {
    let mounted = true
    fetch('/api/admin/overview', { method: 'GET', cache: 'no-store' })
      .then((res) => { if (mounted && res.ok) router.replace('/admin/dashboard') })
      .catch(() => {})
    return () => { mounted = false }
  }, [router])


  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Enter admin username and password.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || 'Invalid credentials.')
        return
      }
      router.replace('/admin/dashboard')
    } catch {
      setError('Could not connect.')
    } finally {
      setLoading(false)
    }
  }


  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', position: 'relative', background: colors.white, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ position: 'absolute', top: -260, left: -260, width: 620, height: 620, borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,.16), transparent 65%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: -240, right: -240, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,.18), transparent 65%)', pointerEvents: 'none' }} />
      
      <div style={{ position: 'relative', width: '100%', maxWidth: 430, background: colors.white, border: '1px solid ' + colors.lightLavender, borderRadius: 26, padding: '38px 34px' }}>
        <div style={{ width: 58, height: 58, margin: '0 auto 18px', borderRadius: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', background: colors.lavenderWhite }}>
          <img src='/Logooo.png' alt='Orbitly' style={{ width: 44, height: 44, objectFit: 'contain' }} />
        </div>
        
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.2em', color: colors.vivid }}>ORBITLY ADMIN</div>
          <h1 style={{ fontSize: 30, margin: '8px 0', fontWeight: 800, color: colors.midnight }}>Admin Access</h1>
          <p style={{ fontSize: 13.5, color: 'rgba(46,16,101,.64)', margin: 0 }}>Control center for Orbitly data</p>
        </div>
        
        <form onSubmit={submit}>
          <label style={{ display: 'block', marginBottom: 7, fontSize: 13, fontWeight: 700, color: colors.midnight }}>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder='Admin username' style={{ width: '100%', boxSizing: 'border-box', border: '1px solid ' + colors.lavender, borderRadius: 13, padding: '13px 14px', fontSize: 14 }} disabled={loading} />
          
          <label style={{ display: 'block', marginTop: 16, marginBottom: 7, fontSize: 13, fontWeight: 700, color: colors.midnight }}>Password</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, border: '1px solid ' + colors.lavender, borderRadius: 13, padding: '0 13px' }}>
            <LockKeyhole size={17} color={colors.soft} />
            <input type='password' value={password} onChange={(e) => setPassword(e.target.value)} placeholder='Admin password' style={{ flex: 1, border: 0, outline: 0, padding: '13px 0', fontSize: 14, background: 'transparent' }} disabled={loading} />
          </div>
          
          {error && <p style={{ fontSize: 12.5, color: colors.danger, margin: '9px 0 0' }}>{error}</p>}
          
          <button type='submit' disabled={loading} style={{ width: '100%', marginTop: 22, border: 0, borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, color: colors.white, fontWeight: 700, background: 'linear-gradient(120deg, ' + colors.authority + ', ' + colors.vivid + ')', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.75 : 1 }}>
            {loading ? 'Checking...' : 'Enter Admin'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>
        
        <div style={{ marginTop: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5, color: 'rgba(46,16,101,.55)' }}>
          <ShieldCheck size={16} color={colors.authority} />
          <span>Admin credentials are server-side only.</span>
        </div>
      </div>
    </main>
  )
}

import { useState, useRef } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabaseClient'

export default function Login() {
  const router = useRouter()
  const emailRef = useRef()
  const passwordRef = useRef()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const email = emailRef.current?.value || ''
    const password = passwordRef.current?.value || ''

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError('Email o contraseña incorrectos')
      setLoading(false)
      return
    }

    localStorage.removeItem('crm_demo')
    router.push('/dashboard')
  }

  return (
    <div style={styles.page}>
      <div style={styles.grid}></div>

      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.hexagon}>🏍</div>
          <div style={styles.brand} className="bebas">MotosLlera</div>
          <div style={styles.subtitle} className="mono">PANEL DE GESTIÓN</div>
        </div>

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label} className="mono">EMAIL</label>
            <input
              ref={emailRef}
              style={styles.input}
              type="email"
              defaultValue=""
              placeholder="admin@motosllera.es"
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label} className="mono">CONTRASEÑA</label>
            <input
              ref={passwordRef}
              style={styles.input}
              type="password"
              defaultValue=""
              placeholder="••••••••"
              required
            />
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <button style={{...styles.btn, opacity: loading ? 0.7 : 1}} type="submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar al panel →'}
          </button>
        </form>

        <div style={styles.footer} className="mono">
          Acceso restringido · Solo personal autorizado
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    position: 'relative',
    padding: '20px',
  },
  grid: {
    position: 'fixed',
    inset: 0,
    backgroundImage: 'linear-gradient(rgba(245,158,11,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(245,158,11,0.04) 1px,transparent 1px)',
    backgroundSize: '40px 40px',
    pointerEvents: 'none',
  },
  card: {
    background: 'var(--bg3)',
    border: '1px solid var(--border)',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '420px',
    position: 'relative',
  },
  logo: {
    textAlign: 'center',
    marginBottom: '40px',
  },
  hexagon: {
    width: '56px',
    height: '56px',
    background: 'var(--orange)',
    clipPath: 'polygon(20% 0%,80% 0%,100% 50%,80% 100%,20% 100%,0% 50%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px',
    margin: '0 auto 12px',
  },
  brand: {
    fontSize: '32px',
    color: 'var(--orange)',
    lineHeight: 1,
  },
  subtitle: {
    fontSize: '10px',
    color: 'var(--text3)',
    letterSpacing: '0.4em',
    marginTop: '4px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '9px',
    color: 'var(--text3)',
    letterSpacing: '0.3em',
  },
  input: {
    background: 'var(--bg4)',
    border: '1px solid var(--border2)',
    color: 'var(--text)',
    padding: '12px 14px',
    fontFamily: 'Rajdhani, sans-serif',
    fontSize: '15px',
    outline: 'none',
    width: '100%',
    transition: 'border-color 0.2s',
  },
  error: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.3)',
    color: '#ef4444',
    padding: '10px 14px',
    fontSize: '13px',
  },
  btn: {
    background: 'var(--orange)',
    border: 'none',
    color: '#000',
    padding: '14px',
    fontFamily: 'Rajdhani, sans-serif',
    fontSize: '15px',
    fontWeight: '700',
    letterSpacing: '0.05em',
    cursor: 'pointer',
    transition: 'background 0.2s',
    width: '100%',
    textTransform: 'uppercase',
  },
  footer: {
    marginTop: '28px',
    textAlign: 'center',
    fontSize: '10px',
    color: 'var(--text3)',
    letterSpacing: '0.1em',
  },
}

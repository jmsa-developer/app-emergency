'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { useAuth } from '@/hooks/useAuth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const { user } = useAuth()
  const supabase = createClient()

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.email_confirmed_at) {
        router.push('/reportar')
      } else {
        router.push('/verificar-correo')
      }
    }
  }, [user, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        if (error.message === 'Invalid login credentials') {
          setErrorMsg('Credenciales inválidas. Por favor, verifica tu correo y contraseña.')
        } else {
          setErrorMsg(error.message)
        }
        setLoading(false)
        return
      }

      if (data?.user) {
        if (data.user.email_confirmed_at) {
          router.push('/reportar')
        } else {
          router.push('/verificar-correo')
        }
      }
    } catch (err: any) {
      setErrorMsg('Ocurrió un error inesperado al intentar iniciar sesión.')
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-container">
      {/* Background visual glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="auth-card animate-fade-in-up">
        <div className="auth-header">
          <span className="auth-icon">🔐</span>
          <h1 id="login-heading" className="auth-title">
            Iniciar Sesión
          </h1>
          <p className="auth-subtitle">
            Ingresa para reportar o administrar registros de afectados
          </p>
        </div>

        {errorMsg && (
          <div
            className="auth-alert auth-alert-danger animate-shake"
            role="alert"
            id="login-error-alert"
          >
            <span className="shrink-0 text-base">⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleLogin} aria-labelledby="login-heading">
          <div className="auth-form-group">
            <label htmlFor="email-address" className="auth-label">
              Correo Electrónico
            </label>
            <input
              id="email-address"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-input"
              placeholder="ejemplo@correo.com"
              disabled={loading}
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="password" className="auth-label">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="auth-input"
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-lg flex justify-center items-center gap-2 cursor-pointer font-bold relative overflow-hidden"
            id="login-submit-btn"
          >
            {loading ? (
              <>
                <span className="animate-spin inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                Iniciando sesión...
              </>
            ) : (
              'Entrar al Sistema'
            )}
          </button>
        </form>

        <div className="auth-footer">
          ¿No tienes cuenta?{' '}
          <Link
            href="/registro"
            className="auth-link"
            id="link-to-register"
          >
            Regístrate aquí
          </Link>
        </div>
      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.2s ease-in-out 2;
        }
      `}</style>
    </div>
  )
}

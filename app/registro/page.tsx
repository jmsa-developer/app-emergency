'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { useAuth } from '@/hooks/useAuth'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const { user } = useAuth()
  const supabase = createClient()

  // Redirect if already logged in and verified
  useEffect(() => {
    if (user) {
      if (user.email_confirmed_at) {
        router.push('/reportar')
      } else {
        router.push('/verificar-correo')
      }
    }
  }, [user, router])

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.')
      return
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/iniciar-sesion`,
        },
      })

      if (error) {
        setErrorMsg(error.message)
        setLoading(false)
        return
      }

      if (data?.user) {
        setSuccessMsg(
          'Registro inicial exitoso. Te hemos enviado un enlace de confirmación a tu correo electrónico. Por favor, revísalo para verificar tu cuenta.'
        )
        // Clear fields
        setEmail('')
        setPassword('')
        setConfirmPassword('')
        
        // Wait a few seconds then redirect to verification notice
        setTimeout(() => {
          router.push('/verificar-correo')
        }, 5000)
      }
    } catch (err: any) {
      setErrorMsg('Ocurrió un error inesperado al intentar registrar el usuario.')
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-container">
      {/* Background visual glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="auth-card animate-fade-in-up">
        <div className="auth-header">
          <span className="auth-icon">📝</span>
          <h1 id="register-heading" className="auth-title">
            Crear Cuenta
          </h1>
          <p className="auth-subtitle">
            Regístrate para reportar personas o colaborar en la búsqueda
          </p>
        </div>

        {errorMsg && (
          <div
            className="auth-alert auth-alert-danger animate-shake"
            role="alert"
            id="register-error-alert"
          >
            <span className="shrink-0 text-base">⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            className="auth-alert auth-alert-success"
            role="alert"
            id="register-success-alert"
          >
            <span className="shrink-0 text-base">✅</span>
            <span>{successMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleRegister} aria-labelledby="register-heading">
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
              disabled={loading || !!successMsg}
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
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="auth-input"
              placeholder="Mínimo 6 caracteres"
              disabled={loading || !!successMsg}
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="confirm-password" className="auth-label">
              Confirmar Contraseña
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="auth-input"
              placeholder="Repite la contraseña"
              disabled={loading || !!successMsg}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !!successMsg}
            className="w-full btn-primary py-3 rounded-lg flex justify-center items-center gap-2 cursor-pointer font-bold relative overflow-hidden"
            id="register-submit-btn"
          >
            {loading ? (
              <>
                <span className="animate-spin inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                Registrando cuenta...
              </>
            ) : (
              'Registrarse'
            )}
          </button>
        </form>

        <div className="auth-footer">
          ¿Ya tienes una cuenta?{' '}
          <Link
            href="/iniciar-sesion"
            className="auth-link"
            id="link-to-login"
          >
            Inicia sesión aquí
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

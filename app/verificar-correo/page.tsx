'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { useAuth } from '@/hooks/useAuth'

export default function VerifyEmailPage() {
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const router = useRouter()
  const { user, isVerified } = useAuth()
  const supabase = createClient()

  // Redirect if user is verified
  useEffect(() => {
    if (user && isVerified) {
      router.push('/reportar')
    }
  }, [user, isVerified, router])

  const handleRefreshStatus = async () => {
    setRefreshing(true)
    setErrorMsg(null)
    setInfoMsg(null)

    try {
      // Force refreshing session from Supabase API to get updated email_confirmed_at
      const { data: { user: updatedUser }, error } = await supabase.auth.getUser()

      if (error) {
        setErrorMsg('Error al consultar el estado del usuario. Inténtalo de nuevo.')
        setRefreshing(false)
        return
      }

      if (updatedUser?.email_confirmed_at) {
        setInfoMsg('¡Correo verificado con éxito! Redirigiéndote...')
        setTimeout(() => {
          router.push('/reportar')
        }, 1500)
      } else {
        setErrorMsg('Tu correo electrónico todavía no ha sido verificado. Por favor, comprueba tu bandeja de entrada o spam.')
      }
    } catch (err) {
      setErrorMsg('Error al actualizar el estado.')
    } finally {
      setRefreshing(false)
    }
  }

  const handleResendEmail = async () => {
    if (!user?.email) {
      setErrorMsg('No se detectó un correo electrónico de sesión activa.')
      return
    }

    setResending(true)
    setErrorMsg(null)
    setInfoMsg(null)

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/iniciar-sesion`,
        },
      })

      if (error) {
        setErrorMsg(error.message)
        setResending(false)
        return
      }

      setInfoMsg('Se ha enviado un nuevo enlace de confirmación a tu correo.')
    } catch (err) {
      setErrorMsg('Error al intentar reenviar el correo.')
    } finally {
      setResending(false)
    }
  }

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/iniciar-sesion')
    } catch (err) {
      setErrorMsg('Error al cerrar sesión.')
    }
  }

  return (
    <div className="verify-page-container min-h-[calc(100vh-var(--navbar-height)-60px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Background visual glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-md w-full space-y-8 glass-card animate-fade-in-up p-8 sm:p-10 relative z-10 text-center">
        <div>
          <span className="text-5xl block mb-4 filter drop-shadow-[0_0_12px_rgba(249,115,22,0.4)]">
            ✉️
          </span>
          <h1 id="verify-heading" className="text-3xl font-extrabold text-white tracking-tight">
            Confirma tu Correo
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed text-sm">
            Para garantizar la autenticidad del registro de afectados, debes confirmar tu cuenta. 
            Te enviamos un enlace de verificación a:
            {user?.email && (
              <strong className="block text-orange-400 mt-1 select-all font-mono text-sm">
                {user.email}
              </strong>
            )}
          </p>
        </div>

        {errorMsg && (
          <div
            className="p-4 bg-red-950/40 border border-red-500/50 rounded-lg text-red-200 text-sm flex items-start gap-2 text-left"
            role="alert"
            id="verify-error-alert"
          >
            <span className="shrink-0 text-base">⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div
            className="p-4 bg-orange-950/40 border border-orange-500/50 rounded-lg text-orange-200 text-sm flex items-start gap-2 text-left animate-pulse"
            role="alert"
            id="verify-info-alert"
          >
            <span className="shrink-0 text-base">ℹ️</span>
            <span>{infoMsg}</span>
          </div>
        )}

        <div className="pt-4 space-y-3">
          <button
            onClick={handleRefreshStatus}
            disabled={refreshing || resending}
            className="w-full btn-primary py-3 rounded-lg flex justify-center items-center gap-2 cursor-pointer font-bold"
            id="btn-refresh-status"
          >
            {refreshing ? (
              <>
                <span className="animate-spin inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                Comprobando estado...
              </>
            ) : (
              'Ya lo confirmé, continuar'
            )}
          </button>

          <button
            onClick={handleResendEmail}
            disabled={refreshing || resending}
            className="w-full btn-secondary py-3 rounded-lg flex justify-center items-center gap-2 cursor-pointer font-semibold"
            id="btn-resend-email"
          >
            {resending ? (
              <>
                <span className="animate-spin inline-block w-5 h-5 border-2 border-slate-400/30 border-t-slate-400 rounded-full" />
                Reenviando correo...
              </>
            ) : (
              'Reenviar enlace de verificación'
            )}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-800">
          <button
            onClick={handleSignOut}
            className="text-sm text-slate-400 hover:text-red-400 transition-colors underline underline-offset-4 decoration-slate-600 hover:decoration-red-500/50"
            id="btn-sign-out-verify"
          >
            Cerrar sesión / Registrar otra cuenta
          </button>
        </div>
      </div>

      <style jsx>{`
        .glass-card {
          background: rgba(30, 41, 59, 0.45);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-md);
        }
      `}</style>
    </div>
  )
}

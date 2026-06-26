import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'

export default async function ReportarPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // 1. Guard Clause: If user is not authenticated, redirect to Iniciación de Sesión
  if (!user) {
    redirect('/iniciar-sesion')
  }

  // 2. Guard Clause: If user email is not confirmed, redirect to verificación wall
  if (!user.email_confirmed_at) {
    redirect('/verificar-correo')
  }

  // 3. User is fully authenticated and verified
  return (
    <div className="main-container py-12">
      {/* Background visual glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div 
        className="max-w-2xl mx-auto p-8 sm:p-10 relative z-10 animate-fade-in-up"
        style={{
          background: 'rgba(30, 41, 59, 0.45)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div className="text-center mb-8">
          <span className="text-5xl block mb-2 filter drop-shadow-[0_0_8px_rgba(22,163,74,0.5)]">
            ✅
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Acceso Autorizado
          </h1>
          <p className="mt-2 text-slate-400">
            Tu cuenta está verificada y estás listo para registrar reportes
          </p>
        </div>

        <div className="space-y-6 text-slate-300 leading-relaxed text-sm sm:text-base border-t border-slate-800 pt-6">
          <p>
            Has superado la barrera de verificación de correo electrónico. Ahora puedes 
            ingresar nuevos reportes sobre personas afectadas o desaparecidas a causa del sismo.
          </p>

          <div className="p-4 bg-orange-950/20 border border-orange-500/30 rounded-lg text-orange-200 text-xs sm:text-sm">
            <strong>Nota de Desarrollo:</strong> El formulario completo de carga rápida (Módulo 4) 
            con optimización de fotos y compresión local será integrado en este bloque a continuación.
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Link
              href="/"
              className="flex-1 btn-secondary py-3 text-center rounded-lg font-semibold block"
            >
              Volver al Inicio
            </Link>
            <div className="flex-1 p-[1px] rounded-lg bg-gradient-to-r from-orange-500 to-amber-500">
              <button
                disabled
                className="w-full py-[11px] text-center bg-slate-900 text-slate-400 rounded-[7px] font-semibold block cursor-not-allowed"
              >
                Formulario en Desarrollo...
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

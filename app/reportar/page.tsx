import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ReportForm from './ReportForm'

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

  // 3. User is fully authenticated and verified - render the form component
  return <ReportForm user={user} />
}


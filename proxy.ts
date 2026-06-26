import { type NextRequest, NextResponse } from 'next/server'

/**
 * Proxy global de Next.js 16+.
 * Reemplaza el antiguo middleware.ts. 
 * Debe exportarse como "proxy" (export function proxy) o como default.
 *
 * Cuando Supabase esté configurado en .env.local, descomenta el bloque
 * de updateSession para activar el refresco de sesión.
 */
export async function proxy(request: NextRequest) {
  // ── ACTIVADO - Supabase configurado ──────────────────────────────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (supabaseUrl && supabaseKey && !supabaseUrl.includes('tu-proyecto')) {
    const { updateSession } = await import('@/utils/supabase/middleware')
    return await updateSession(request)
  }
  // ─────────────────────────────────────────────────────────────────────────

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

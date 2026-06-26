import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/database'
import { cookies } from 'next/headers'

/**
 * Cliente de Supabase para uso en el servidor.
 * Usar en: Server Components, Server Actions, Route Handlers.
 * Lee las cookies de la sesión actual de forma automática.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // El método `setAll` fue llamado desde un Server Component.
            // Puede ignorarse si existe middleware que refresca las sesiones.
          }
        },
      },
    }
  )
}

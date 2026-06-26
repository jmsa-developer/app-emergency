'use client'

import { useAuthContext } from '@/context/AuthContext'

/**
 * Hook personalizado para acceder de forma rápida al estado de autenticación actual:
 * - user: Objeto de usuario de Supabase Auth
 * - role: Rol del usuario de base de datos ('user', 'moderator', 'admin')
 * - isVerified: Indica si el correo electrónico ha sido confirmado
 * - loading: Indica si se está cargando el estado inicial
 */
export function useAuth() {
  return useAuthContext()
}

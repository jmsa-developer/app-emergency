'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { UserRole } from '@/constants/schema'
import type { User } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  role: UserRole | null
  isVerified: boolean
  loading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  isVerified: false,
  loading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [isVerified, setIsVerified] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)

  const supabase = createClient()

  useEffect(() => {
    async function fetchUserAndRole(sessionUser: User | null) {
      if (!sessionUser) {
        setUser(null)
        setRole(null)
        setIsVerified(false)
        setLoading(false)
        return
      }

      setUser(sessionUser)
      setIsVerified(!!sessionUser.email_confirmed_at)

      // Fetch user profile from public.users to get their role
      try {
        const { data, error } = await (supabase as any)
          .from('users')
          .select('role')
          .eq('id', sessionUser.id)
          .single()

        if (data && !error) {
          setRole(data.role as UserRole)
        } else {
          setRole(UserRole.USER) // Default role if not found or trigger hasn't finished
        }
      } catch (err) {
        console.error('Error fetching user role profile:', err)
        setRole(UserRole.USER)
      } finally {
        setLoading(false)
      }
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchUserAndRole(session?.user ?? null)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        fetchUserAndRole(session?.user ?? null)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])

  return (
    <AuthContext.Provider value={{ user, role, isVerified, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuthContext = () => useContext(AuthContext)

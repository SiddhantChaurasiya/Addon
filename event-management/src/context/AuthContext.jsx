import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [organization, setOrganization] = useState(null)
  const [loading, setLoading] = useState(true)

  async function fetchOrganization(userId) {
    if (!userId) {
      setOrganization(null)
      return null
    }
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Error fetching organization:', error)
      setOrganization(null)
      return null
    }
    setOrganization(data)
    return data
  }

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!active) return
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      if (currentSession?.user) {
        await fetchOrganization(currentSession.user.id)
      }
      if (active) setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        await fetchOrganization(nextSession.user.id)
      } else {
        setOrganization(null)
      }
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setUser(null)
    setOrganization(null)
  }

  const refreshOrganization = async () => {
    if (user?.id) {
      return fetchOrganization(user.id)
    }
    return null
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        organization,
        loading,
        signOut,
        refreshOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}

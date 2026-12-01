'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import liff from '@line/liff'
import { supabase } from '@/lib/supabase'

const UserContext = createContext()

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isMockMode, setIsMockMode] = useState(false)
  const syncUserWithSupabase = async (profile) => {
  const { data: existingUser, error } = await supabase
      .from('users')
      .select('*')
      .eq('line_user_id', profile.userId)
      .single()

    if (existingUser) {
      setUser(existingUser)
      return existingUser
    }

    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert([
        {
          line_user_id: profile.userId,
          display_name: profile.displayName,
          picture_url: profile.pictureUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + profile.userId,
          role: 'user',
          total_points: 0,
          lifetime_points: 0,
          current_streak: 0,
        },
      ])
      .select()
      .single()

    if (!insertError && newUser) {
      setUser(newUser)
      return newUser
    }
  }

  const refreshUser = async () => {
    if (!user?.line_user_id) return
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('line_user_id', user.line_user_id)
      .single()
    if (data) setUser(data)
  }

  const switchMockRole = async (role = 'user') => {
    setLoading(true)
    const mockProfile = {
      userId: `mock_${role}_001`,
      displayName: role === 'admin' ? 'Admin ผู้ดูแลระบบ' : role === 'watcher' ? 'Watcher ทีมตรวจจุด' : 'น้องนักศึกษา รักษ์โลก',
      pictureUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${role}`,
    }
    const synced = await syncUserWithSupabase(mockProfile)
    if (synced && synced.role !== role) {
      const { data: updated } = await supabase
        .from('users')
        .update({ role })
        .eq('line_user_id', mockProfile.userId)
        .select()
        .single()
      if (updated) setUser(updated)
    }
    setIsMockMode(true)
    setLoading(false)
  }

  useEffect(() => {
    const initAuth = async () => {
      const liffId = process.env.NEXT_PUBLIC_LIFF_ID

      if (!liffId) {
        await switchMockRole('user')
        return
      }

      try {
        await liff.init({ liffId })
        if (!liff.isLoggedIn()) {
          liff.login()
          return
        }
        const profile = await liff.getProfile()
        await syncUserWithSupabase(profile)
      } catch (err) {
        console.error('LIFF Error, fallback to mock mode:', err)
        await switchMockRole('user')
      } finally {
        setLoading(false)
      }
    }

    initAuth()
  }, [])

  return (
    <UserContext.Provider value={{ user, loading, isMockMode, refreshUser, switchMockRole }}>
      {children}
    </UserContext.Provider>
  )
}

export const useUser = () => useContext(UserContext)
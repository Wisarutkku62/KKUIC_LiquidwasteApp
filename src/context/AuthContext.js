'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedUserId = localStorage.getItem('waste_liquid_user_id');
        if (savedUserId) {
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', savedUserId)
            .single();

          if (data && !error) {
            setUser(data);
          } else {
            localStorage.removeItem('waste_liquid_user_id');
          }
        }
      } catch (err) {
        console.error('Auth init error:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

    const login = async (username, password) => {
    const cleanId = username.trim().toLowerCase();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('line_user_id', cleanId)
      .single();

    if (error || !data) {
      throw new Error('ไม่พบบัญชีผู้ใช้งานนี้ กรุณาตรวจสอบรหัสหรือสมัครสมาชิกใหม่');
    }

    if (data.password && data.password !== password) {
      throw new Error('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }

    setUser(data);
    localStorage.setItem('waste_liquid_user_id', data.id);
    return data;
  };

  const register = async ({ username, password, displayName, role, passcode }) => {
    const cleanId = username.trim().toLowerCase();

    if (!password || password.length < 4) {
      throw new Error('กรุณาตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร');
    }

    if (role === 'watcher' && passcode !== 'WATCHER2026') {
      throw new Error('รหัสยืนยันตำแหน่ง "ผู้ตรวจจุด (Watcher)" ไม่ถูกต้อง');
    }
    if (role === 'admin' && passcode !== 'ADMIN2026') {
      throw new Error('รหัสยืนยันตำแหน่ง "ผู้ดูแลระบบ (Admin)" ไม่ถูกต้อง');
    }

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('line_user_id', cleanId)
      .maybeSingle();

    if (existing) {
      throw new Error('รหัสนักศึกษา / ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ');
    }

    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert([
        {
          line_user_id: cleanId,
          password: password,
          display_name: displayName.trim(),
          role: role,
          total_points: 0,
          lifetime_points: 0,
        },
      ])
      .select()
      .single();

    if (insertError) {
      throw new Error(`สมัครสมาชิกไม่สำเร็จ: ${insertError.message}`);
    }

    return newUser;
  };
  const refreshUser = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    if (data) setUser(data);
  };
  const logout = () => {
    setUser(null);
    localStorage.removeItem('waste_liquid_user_id');
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
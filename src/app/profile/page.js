'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [personalStats, setPersonalStats] = useState({ totalScans: 0, totalLiquidMl: 0 });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    } else if (user) {
      setNewName(user.display_name || user.username || '');
      fetchUserSummary(user);
    }
  }, [user, loading, router]);

const fetchUserSummary = async (currentUser) => {
    try {
      const { data, error } = await supabase
        .from('user_logs')
        .select('*');

      if (error) {
        console.error('Supabase error:', error.message);
        return;
      }

      if (data) {
        const myLogs = data.filter(
          (item) =>
            item.user_id === currentUser.id ||
            item.uid === currentUser.id ||
            item.username === currentUser.username ||
            item.student_id === currentUser.username
        );

        const totalLiquidMl = myLogs.reduce(
          (sum, item) =>
            sum + (Number(item.liquid_ml ?? item.volume_ml ?? item.liquid_volume ?? 0) || 0),
          0
        );

        setPersonalStats({
          totalScans: myLogs.length,
          totalLiquidMl,
        });
      }
    } catch (err) {
      console.error('Error loading summary:', err);
    }
  };

  const getEcoTier = (points = 0) => {
    if (points >= 500) return { title: 'Zero Waste Hero', icon: '👑', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' };
    if (points >= 200) return { title: 'ผู้พิทักษ์สายน้ำ', icon: '🌊', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300' };
    if (points >= 50) return { title: 'นักแยกน้ำตัวจริง', icon: '🌿', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' };
    return { title: 'มือใหม่รักษ์โลก', icon: '🌱', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' };
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') return { label: 'แอดมินระบบ', icon: '🛡️' };
    if (role === 'watcher') return { label: 'ผู้ตรวจจุดคัดแยก', icon: '🔍' };
    return { label: 'นักศึกษา / ผู้ใช้งานทั่วไป', icon: '🎓' };
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !user) return;

    setSaving(true);
    setToast({ type: '', text: '' });
    try {
      const { error } = await supabase
        .from('users')
        .update({ display_name: newName.trim() })
        .eq('id', user.id);

      if (error) throw error;

      const updatedUser = { ...user, display_name: newName.trim() };
      localStorage.setItem('waste_app_user', JSON.stringify(updatedUser));
      setIsEditingName(false);
      setToast({ type: 'success', text: 'อัปเดตชื่อที่แสดงเรียบร้อยแล้ว (รีเฟรชเพื่ออัปเดตทุกหน้า)' });
    } catch (err) {
      setToast({ type: 'error', text: 'ไม่สามารถบันทึกชื่อได้: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 flex justify-center">
        <div className="w-full max-w-md space-y-4 mt-6 animate-pulse">
          <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  const tier = getEcoTier(user.points || 0);
  const roleInfo = getRoleBadge(user.role);
  const initialLetter = (user.display_name || user.username || 'U').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
      <div className="bg-emerald-600 dark:bg-emerald-900 text-white pt-6 pb-16 px-4 rounded-b-3xl shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 px-3 py-2 rounded-xl transition active:scale-95"
          >
            &larr; หน้าหลัก
          </Link>
          <h1 className="text-base font-extrabold tracking-tight">โปรไฟล์ของฉัน</h1>
          <Link
            href="/dashboard"
            className="text-xs font-bold bg-white/15 hover:bg-white/25 px-3 py-2 rounded-xl transition active:scale-95"
          >
            สถิติ &rarr;
          </Link>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-12 space-y-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 text-center">
          <div className="w-20 h-20 rounded-full bg-linear-to-br from-emerald-500 to-teal-600 text-white text-3xl font-extrabold flex items-center justify-center mx-auto shadow-md ring-4 ring-white dark:ring-slate-900">
            {initialLetter}
          </div>

          <div className="mt-3">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${tier.color}`}>
              <span>{tier.icon}</span>
              <span>{tier.title}</span>
            </span>
          </div>

          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-2">
            {newName || user.username}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            @{user.username} • {roleInfo.icon} {roleInfo.label}
          </p>

          <div className="grid grid-cols-3 gap-2 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {user.points || 0}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">แต้มสะสม</div>
            </div>
            <div className="border-x border-slate-100 dark:border-slate-800">
              <div className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                {personalStats.totalScans}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">ครั้งที่เทแยก</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-sky-600 dark:text-sky-400">
                {(personalStats.totalLiquidMl / 1000).toFixed(1)} L
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">น้ำที่แยกได้</div>
            </div>
          </div>
        </div>

        {toast.text && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-bold border ${
              toast.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-600 dark:text-red-300'
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            การตั้งค่าและรูปแบบการแสดงผล
          </h3>

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg">
                {theme === 'dark' ? '🌙' : '☀️'}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  โหมดมืด (Dark Mode)
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {theme === 'dark' ? 'เปิดใช้งานโหมดถนอมสายตาอยู่' : 'กำลังใช้โหมดสว่างปกติ'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="สลับโหมดมืด-สว่าง"
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 flex items-center ${
                theme === 'dark' ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-md block transition-transform duration-300" />
            </button>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg">
                  ✏️
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    แก้ไขชื่อที่แสดง
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    ชื่อที่จะปรากฏบนหน้าหลักและอันดับสถิติ
                  </div>
                </div>
              </div>

              {!isEditingName && (
                <button
                  type="button"
                  onClick={() => setIsEditingName(true)}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline px-2 py-1"
                >
                  แก้ไข
                </button>
              )}
            </div>

            {isEditingName && (
              <form onSubmit={handleSaveName} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="กรอกชื่อที่ต้องการแสดง"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-base sm:text-sm focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition active:scale-95"
                >
                  {saving ? '...' : 'บันทึก'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingName(false);
                    setNewName(user.display_name || user.username);
                  }}
                  className="px-3 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl transition active:scale-95"
                >
                  ยกเลิก
                </button>
              </form>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3.5 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 font-bold text-sm rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition active:scale-95"
        >
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}
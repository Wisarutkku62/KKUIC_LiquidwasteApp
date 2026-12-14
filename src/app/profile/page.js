'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { getRankInfo } from '@/lib/gamification';
import { supabase } from '@/lib/supabase';
import RankIcon from '@/components/RankIcon';
import { Camera, GraduationCap, Moon, Pencil, Search, ShieldCheck, Sun } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  const { user, logout, loading, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [personalStats, setPersonalStats] = useState({ totalScans: 0, totalLiquidMl: 0 });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    } else if (user) {
      setNewName(user.display_name || user.username || '');
      setAvatarPreview(user.picture_url || '');
      fetchUserSummary(user);
    }
  }, [user, loading, router]);

  const fetchUserSummary = async (currentUser) => {
    try {
      const { data, error } = await supabase.from('user_logs').select('*');
      if (error || !data) return;

      const myLogs = data.filter(
        (item) =>
          item.user_id === currentUser.id ||
          item.uid === currentUser.id ||
          (currentUser.username &&
            (item.username === currentUser.username || item.student_id === currentUser.username))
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
    } catch (err) {
      console.error('Error loading summary:', err);
    }
  };

  const resizeImageToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxSize = 256;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = reject;
        img.src = event.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      setToast({ type: 'error', text: 'กรุณาเลือกไฟล์รูปภาพเท่านั้น' });
      return;
    }

    setUploadingAvatar(true);
    setToast({ type: '', text: '' });

    try {
      const compressedDataUrl = await resizeImageToDataUrl(file);
      const { error } = await supabase
        .from('users')
        .update({ picture_url: compressedDataUrl })
        .eq('id', user.id);

      if (error) throw error;

      setAvatarPreview(compressedDataUrl);
      const updatedUser = { ...user, picture_url: compressedDataUrl };
      localStorage.setItem('waste_app_user', JSON.stringify(updatedUser));
      if (refreshUser) await refreshUser();

      setToast({ type: 'success', text: 'อัปเดตรูปโปรไฟล์เรียบร้อยแล้ว' });
    } catch (err) {
      setToast({ type: 'error', text: 'อัปโหลดรูปไม่สำเร็จ: ' + err.message });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') return { label: 'แอดมินระบบ', icon: ShieldCheck };
    if (role === 'watcher') return { label: 'ผู้ตรวจจุดคัดแยก', icon: Search };
    return { label: 'นักศึกษา / ผู้ใช้งานทั่วไป', icon: GraduationCap };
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
      if (refreshUser) await refreshUser();
      setIsEditingName(false);
      setToast({ type: 'success', text: 'อัปเดตชื่อที่แสดงเรียบร้อยแล้ว' });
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

  const { currentRank } = getRankInfo(user.lifetime_points || 0);
  const roleInfo = getRoleBadge(user.role);
  const RoleIcon = roleInfo.icon;
  const ThemeIcon = theme === 'dark' ? Moon : Sun;
  const initialLetter = (newName || user.display_name || user.username || 'U').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
      <div className="bg-emerald-700 dark:bg-emerald-950 text-white pt-6 pb-16 px-4 rounded-b-3xl shadow-md border-b border-transparent dark:border-emerald-900/50">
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
          <div className="relative w-24 h-24 mx-auto">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="เปลี่ยนรูปโปรไฟล์"
              className="group relative w-24 h-24 rounded-full overflow-hidden bg-linear-to-br from-emerald-600 to-teal-700 dark:from-emerald-800 dark:to-teal-900 text-white text-3xl font-extrabold flex items-center justify-center shadow-md ring-4 ring-white dark:ring-slate-900 transition-transform active:scale-95"
            >
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="รูปโปรไฟล์"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initialLetter}</span>
              )}
              <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white">
                {uploadingAvatar ? '...' : 'เปลี่ยนรูป'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="อัปโหลดรูปโปรไฟล์"
              className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-emerald-700 dark:bg-emerald-800 text-white shadow-md ring-2 ring-white dark:ring-slate-900 hover:bg-emerald-800 transition active:scale-90"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>

          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
            แตะที่รูปเพื่ออัปโหลดรูปโปรไฟล์ใหม่
          </p>

          <div className="mt-2.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${currentRank.bg} ${currentRank.color}`}>
              <RankIcon rank={currentRank} className="h-3.5 w-3.5" />
              <span>{currentRank.name}</span>
            </span>
          </div>

          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-2">
            {newName || user.display_name || user.username}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {user.username ? `@${user.username} • ` : ''}
            <RoleIcon className="inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" /> {roleInfo.label}
          </p>

          <div className="grid grid-cols-3 gap-2 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {user.total_points || 0}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">แต้มสะสม</div>
            </div>
            <div className="border-x border-slate-100 dark:border-slate-800">
              <div className="text-lg font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                {personalStats.totalScans}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">ครั้งที่เทแยก</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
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
                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/70 border-red-200 dark:border-red-800 text-red-600 dark:text-red-300'
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            การตั้งค่าและรูปแบบการแสดงผล
          </h3>

          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Pencil className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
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
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline px-2 py-1"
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
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-base sm:text-sm focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-800 dark:hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition active:scale-95"
                >
                  {saving ? '...' : 'บันทึก'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingName(false);
                    setNewName(user.display_name || user.username || '');
                  }}
                  className="px-3 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl transition active:scale-95"
                >
                  ยกเลิก
                </button>
              </form>
            )}
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <ThemeIcon
                  className={`w-4 h-4 ${theme === 'dark' ? 'text-amber-400' : 'text-sky-600'}`}
                  aria-hidden="true"
                />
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
                theme === 'dark' ? 'bg-emerald-800 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-md block transition-transform duration-300" />
            </button>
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
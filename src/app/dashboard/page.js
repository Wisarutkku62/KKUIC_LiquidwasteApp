'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { getRankInfo } from '@/lib/gamification';
import RankIcon from '@/components/RankIcon';
import {
  ArrowLeft,
  User,
  Globe,
  Droplets,
  Leaf,
  Recycle,
  Sparkles,
  BarChart3,
  History,
  QrCode,
  MapPin,
  Trophy,
  Users,
  RefreshCw,
  Sun,
  Moon,
} from 'lucide-react';

const CARBON_FACTOR_PER_LITER = 0.28;

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('personal');
  const [fetching, setFetching] = useState(true);
  const [personalData, setPersonalData] = useState({
    totalScans: 0,
    totalLiters: 0,
    co2SavedKg: 0,
    dailyChart: [],
    recentLogs: [],
  });
  const [globalData, setGlobalData] = useState({
    totalScans: 0,
    totalLiters: 0,
    co2SavedKg: 0,
    totalUsers: 0,
    leaderboard: [],
  });

  const fetchDashboardData = useCallback(async (currentUser) => {
    try {
      const [logsRes, usersRes] = await Promise.all([
        supabase.from('user_logs').select('*').order('created_at', { ascending: false }),
        supabase.from('users').select('id, username, display_name, lifetime_points, total_points, role'),
      ]);

      const allLogs = logsRes.data || [];
      const allUsers = usersRes.data || [];
      const myLogs = allLogs.filter(
        (item) =>
          item.user_id === currentUser.id ||
          item.uid === currentUser.id ||
          item.username === currentUser.username ||
          item.student_id === currentUser.username
      );

      const getMl = (item) => Number(item.liquid_ml ?? item.volume_ml ?? item.liquid_volume ?? 0) || 0;
      const myTotalMl = myLogs.reduce((sum, item) => sum + getMl(item), 0);
      const myTotalLiters = myTotalMl / 1000;
      const myCo2Saved = myTotalLiters * CARBON_FACTOR_PER_LITER;
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const dateKey = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('th-TH', { weekday: 'short' });
        const dayLogs = myLogs.filter((log) => (log.created_at || '').startsWith(dateKey));
        const liters = dayLogs.reduce((sum, item) => sum + getMl(item), 0) / 1000;

        return {
          date: dateKey,
          label,
          count: dayLogs.length,
          liters: Number(liters.toFixed(2)),
          isToday: i === 6,
        };
      });

      setPersonalData({
        totalScans: myLogs.length,
        totalLiters: myTotalLiters,
        co2SavedKg: myCo2Saved,
        dailyChart: last7Days,
        recentLogs: myLogs.slice(0, 8),
      });

      const globalTotalMl = allLogs.reduce((sum, item) => sum + getMl(item), 0);
      const globalTotalLiters = globalTotalMl / 1000;
      const globalCo2Saved = globalTotalLiters * CARBON_FACTOR_PER_LITER;
      const sortedLeaderboard = [...allUsers]
        .sort((a, b) => (b.lifetime_points || 0) - (a.lifetime_points || 0))
        .slice(0, 5);

      setGlobalData({
        totalScans: allLogs.length,
        totalLiters: globalTotalLiters,
        co2SavedKg: globalCo2Saved,
        totalUsers: allUsers.length,
        leaderboard: sortedLeaderboard,
      });
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchDashboardData(user);
    }
  }, [user, authLoading, router, fetchDashboardData]);

  const formatThaiDateTime = (dateString) => {
    if (!dateString) return 'ไม่ระบุเวลา';
    const d = new Date(dateString);
    return d.toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (authLoading || !user) {
    return (
      <main className="min-h-dvh bg-slate-50 dark:bg-slate-950 pb-16">
        <div className="h-44 bg-emerald-700/90 dark:bg-emerald-950 animate-pulse" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-4 animate-pulse motion-reduce:animate-none">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </main>
    );
  }

  const equivalentTreeDays = Math.max(1, Math.round((personalData.co2SavedKg / 0.025) || 0));
  const maxChartLiters = Math.max(
    0.5,
    ...personalData.dailyChart.map((day) => day.liters)
  );
  const weekTotalLiters = personalData.dailyChart.reduce((sum, day) => sum + day.liters, 0);

  return (
    <main className="min-h-dvh bg-slate-50 dark:bg-slate-950 pb-16 transition-colors duration-300">
      <header className="relative overflow-hidden bg-linear-to-br from-emerald-700 via-emerald-600 to-teal-700 dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 dark:border-b dark:border-emerald-900/50 text-white pt-6 pb-8 px-4 shadow-md">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
        <div className="relative max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>หน้าหลัก</span>
            </Link>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
                title={theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 p-2 text-xs font-bold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFetching(true);
                  fetchDashboardData(user);
                }}
                disabled={fetching}
                aria-label="รีเฟรชข้อมูลสถิติ"
                title="รีเฟรชข้อมูล"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 p-2 text-xs font-bold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${fetching ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
              </button>

              <Link
                href="/profile"
                aria-label="โปรไฟล์"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">โปรไฟล์</span>
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100">
              สรุปผลกระทบต่อสิ่งแวดล้อม
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight">
              สถิติการแยกน้ำลดคาร์บอน
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-emerald-50">
              ติดตามปริมาณการแยกของเหลวและผลลัพธ์ที่ช่วยลดการปล่อยคาร์บอน
            </p>
          </div>

          <div
            role="tablist"
            aria-label="เลือกมุมมองสถิติ"
            className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/20 p-1.5 backdrop-blur-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'personal'}
              onClick={() => setActiveTab('personal')}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                activeTab === 'personal'
                  ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>สถิติของฉัน</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'global'}
              onClick={() => setActiveTab('global')}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                activeTab === 'global'
                  ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>สถิติภาพรวมทั้งระบบ</span>
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {fetching ? (
          <div className="space-y-5 animate-pulse">
            <div className="flex justify-between items-center px-1">
              <div className="space-y-2">
                <div className="h-5 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-7 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            </div>

            <div className="h-20 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : (
          <div
            key={activeTab}
            className="space-y-5 animate-[fadeSlideUp_0.3s_ease-out] motion-reduce:animate-none"
          >
            {activeTab === 'personal' ? (
              <>
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                      ผลงานรักษ์โลกของ {user.display_name || user.username}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ข้อมูลสะสมจากการบันทึกเทแยกของเหลวทั้งหมดของคุณ
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    {user.lifetime_points || 0} pts
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        จำนวนครั้งที่เทแยก
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Recycle className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {personalData.totalScans}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">ครั้ง</span>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        ปริมาณน้ำที่แยกได้
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                        <Droplets className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
                      {personalData.totalLiters.toFixed(2)}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">ลิตร</span>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        ลดคาร์บอนสะสม
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Leaf className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {personalData.co2SavedKg.toFixed(2)}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">kg CO₂e</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 bg-linear-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 p-5 flex items-center gap-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 dark:bg-emerald-800 text-white shadow-xs">
                    <Sparkles className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      ผลลัพธ์เชิงบวกต่อสิ่งแวดล้อมของคุณ
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {personalData.totalScans > 0
                        ? `การแยกน้ำของคุณช่วยลดก๊าซเรือนกระจกได้เทียบเท่าต้นไม้ใหญ่ดูดซับคาร์บอนนาน ${equivalentTreeDays} วัน`
                        : 'เริ่มบันทึกการเทแยกน้ำครั้งแรกวันนี้ เพื่อสร้างสถิติลดคาร์บอนของคุณ!'}
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <BarChart3 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                          ความถี่การเทแยกน้ำ 7 วันล่าสุด
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          แสดงปริมาณน้ำที่แยกได้รายวัน (ลิตร)
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      รวมสัปดาห์นี้ {weekTotalLiters.toFixed(2)} L
                    </span>
                  </div>

                  <div
                    role="img"
                    aria-label={`ปริมาณน้ำที่แยกได้ 7 วันล่าสุด: ${personalData.dailyChart
                      .map((day) => `${day.label} ${day.liters} ลิตร`)
                      .join(', ')}`}
                    className="mt-6 grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4"
                  >
                    {personalData.dailyChart.map((day) => {
                      const heightPercent = day.liters > 0
                        ? Math.max(14, Math.round((day.liters / maxChartLiters) * 100))
                        : 6;

                      return (
                        <div key={day.date} className="flex flex-col items-center h-full justify-end">
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5 tabular-nums">
                            {day.liters > 0 ? `${day.liters}L` : '-'}
                          </span>

                          <div className="w-full max-w-10 h-28 bg-slate-100 dark:bg-slate-800/80 rounded-2xl flex items-end p-1 overflow-hidden">
                            <div
                              style={{ height: `${heightPercent}%` }}
                              className={`w-full rounded-xl transition-all duration-500 ${
                                day.liters > 0
                                  ? day.isToday
                                    ? 'bg-linear-to-t from-emerald-600 to-teal-400'
                                    : 'bg-emerald-500/80 dark:bg-emerald-500/70'
                                  : 'bg-slate-200 dark:bg-slate-700/60'
                              }`}
                            />
                          </div>

                          <span
                            className={`mt-2 text-xs font-bold ${
                              day.isToday
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {day.isToday ? 'วันนี้' : day.label}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {day.count} ครั้ง
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <History className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                          ประวัติการเทแยกน้ำล่าสุดของฉัน
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          แสดงรายการบันทึกล่าสุด 8 ครั้ง
                        </p>
                      </div>
                    </div>
                  </div>

                  {personalData.recentLogs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        ยังไม่มีประวัติการเทแยกน้ำของฉัน
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        กดปุ่มด้านล่างเพื่อสแกนและบันทึกการเทแยกน้ำครั้งแรก
                      </p>
                      <Link
                        href="/scan"
                        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-900 dark:hover:bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        <span>ไปหน้าบันทึกการเทแยกน้ำ</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {personalData.recentLogs.map((log, index) => {
                        const ml = Number(log.liquid_ml ?? log.volume_ml ?? log.liquid_volume ?? 0) || 0;
                        const points = Number(log.points_earned ?? log.points ?? 10) || 0;
                        const station = log.station_name || log.location || 'จุดคัดแยกของเหลว';

                        return (
                          <div
                            key={log.id || index}
                            className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
                                <Droplets className="h-5 w-5" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                  <span className="truncate">{station}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                  {formatThaiDateTime(log.created_at)}
                                </p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xs sm:text-sm font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
                                {ml > 0 ? `${ml} ml` : 'บันทึกสำเร็จ'}
                              </p>
                              <span className="inline-block mt-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                +{points} pts
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="px-1">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                    ภาพรวมความสำเร็จของโครงการทั้งหมด
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    พลังความร่วมมือจากสมาชิกทุกคนในระบบ Zero Liquid Waste
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        ผู้ร่วมโครงการ
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                        <Users className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {globalData.totalUsers}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">คน</span>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        เทแยกรวมทั้งหมด
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Recycle className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {globalData.totalScans}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">ครั้ง</span>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        ปริมาณน้ำรวม
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                        <Droplets className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
                      {globalData.totalLiters.toFixed(1)}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">ลิตร</span>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        ลดคาร์บอนรวม
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Leaf className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {globalData.co2SavedKg.toFixed(1)}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">kg</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs transition-colors">
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="grid h-9 w-9 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        อันดับผู้ร่วมรักษ์โลกสูงสุด (Top 5)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        จัดอันดับจากแต้มสะสมตลอดกาลของสมาชิก
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {globalData.leaderboard.map((member, idx) => {
                      const rankInfo = getRankInfo(member.lifetime_points || 0);
                      const isMe = member.id === user.id || member.username === user.username;
                      const medalStyles = [
                        'bg-amber-400 text-amber-950',
                        'bg-slate-300 text-slate-900',
                        'bg-orange-300 text-orange-950',
                      ];

                      return (
                        <div
                          key={member.id || idx}
                          className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 border transition-colors ${
                            isMe
                              ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40'
                              : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-xs font-extrabold tabular-nums ${
                                medalStyles[idx] || 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {member.display_name || member.username}
                                </p>
                                {isMe && (
                                  <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                    คุณ
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                <RankIcon rank={rankInfo.currentRank} className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                                {rankInfo.currentRank.name}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {(member.lifetime_points || 0).toLocaleString()} pts
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
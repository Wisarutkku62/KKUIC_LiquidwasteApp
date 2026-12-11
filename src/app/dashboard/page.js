'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, User, Globe } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <main className="min-h-dvh bg-slate-50 dark:bg-slate-950 p-4 flex items-center justify-center">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">กำลังโหลดหน้าสถิติ...</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50 dark:bg-slate-950 pb-16 transition-colors duration-300">
      {/* Header */}
      <header className="bg-emerald-700 dark:bg-emerald-950 text-white pt-6 pb-8 px-4 shadow-md">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold transition active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>หน้าหลัก</span>
            </Link>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
              สถิติการแยกน้ำลดคาร์บอน
            </h1>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold transition active:scale-95"
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">โปรไฟล์</span>
            </Link>
          </div>

          {/* Segmented Tab Switcher */}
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
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-[0.98] ${
                activeTab === 'personal'
                  ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <User className="w-4 h-4" />
              <span>สถิติของฉัน</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'global'}
              onClick={() => setActiveTab('global')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-[0.98] ${
                activeTab === 'global'
                  ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-emerald-100 hover:bg-white/10'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>สถิติภาพรวมทั้งระบบ</span>
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-4xl mx-auto px-4 mt-6">
        {activeTab === 'personal' ? (
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              พื้นที่แสดงสถิติส่วนตัวของ {user.display_name || user.username}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              (พร้อมเชื่อมต่อข้อมูลใน Commit 2)
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              พื้นที่แสดงสถิติภาพรวมทั้งโครงการ
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              (พร้อมเชื่อมต่อข้อมูลใน Commit 2 & 6)
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
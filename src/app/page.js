'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { getRankInfo } from '@/lib/gamification'
import { Flame, Award, Coins, QrCode, Gift, BarChart3, ShieldCheck, LogOut } from 'lucide-react'
import Link from 'next/link'

export default function HomePage() {
  const router = useRouter()
  const { user, loading, logout, refreshUser } = useAuth()
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    } else if (user) {
      refreshUser()
    }
  }, [loading, user?.id])

  if (loading || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-emerald-50 px-4">
        <div
          role="status"
          className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white px-5 py-4 text-emerald-900 shadow-sm"
        >
          <span
            aria-hidden="true"
            className="h-8 w-8 shrink-0 animate-spin rounded-full border-[3px] border-emerald-600 border-t-transparent motion-reduce:animate-none"
          />
          <p className="text-sm font-semibold">กำลังเชื่อมต่อข้อมูลรักษ์โลก...</p>
        </div>
      </main>
    )
  }

  const { currentRank, nextRank, progress, pointsToNext } = getRankInfo(user.lifetime_points || 0)
  const roleLabel = {
    user: { text: 'นักศึกษา', badge: 'bg-white/20 text-white' },
    watcher: { text: 'ผู้ตรวจจุด', badge: 'bg-amber-300 text-amber-950' },
    admin: { text: 'แอดมิน', badge: 'bg-violet-200 text-violet-950' },
  }[user.role] || { text: 'สมาชิก', badge: 'bg-white/20 text-white' }
  const avatarUrl =
    user.picture_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.display_name || 'User')}&background=ffffff&color=059669&bold=true`

  return (
    <main className="min-h-dvh bg-slate-50 pb-12">
      <header className="relative overflow-hidden bg-linear-to-br from-emerald-700 via-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-950/10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
        <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)] lg:items-end">
            <div className="flex min-w-0 items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <img
                  src={avatarUrl}
                  alt={`รูปโปรไฟล์ของ ${user.display_name || 'สมาชิก'}`}
                  className="h-16 w-16 shrink-0 rounded-2xl border-2 border-white/80 bg-white object-cover shadow-md sm:h-20 sm:w-20"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-emerald-100">แดชบอร์ดของคุณ</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${roleLabel.badge}`}>
                      {roleLabel.text}
                    </span>
                  </div>
                  <h1 className="mt-1 truncate text-xl font-extrabold tracking-tight sm:text-2xl">
                    {user.display_name || 'สมาชิก'}
                  </h1>
                  <span
                    className={`mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${currentRank.bg} ${currentRank.color}`}
                  >
                    {currentRank.badge} {currentRank.name}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:bg-white/25"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">ออกจากระบบ</span>
                <span className="sm:hidden">ออก</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-sm text-emerald-50">
                  <Coins className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>แต้มแลกของรางวัล</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums">
                  {user.total_points || 0} <span className="text-sm font-medium text-emerald-100">pts</span>
                </p>
              </div>

              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-sm text-emerald-50">
                  <Flame className="h-4 w-4 shrink-0 text-orange-300" aria-hidden="true" />
                  <span>ทำต่อเนื่อง</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums">
                  {user.current_streak || 0} <span className="text-sm font-medium text-emerald-100">วัน</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto -mt-4 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/50 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-slate-900">ความก้าวหน้าของแรงค์</h2>
                <p className="mt-0.5 text-sm text-slate-500">แต้มสะสมตลอดกาล</p>
              </div>
            </div>
            <p className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold tabular-nums text-slate-700">
              {user.lifetime_points || 0} pts
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-500">แรงค์ปัจจุบัน</p>
              <p className={`mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${currentRank.bg} ${currentRank.color}`}>
                <span aria-hidden="true">{currentRank.badge}</span>
                <span className="break-words">{currentRank.name}</span>
              </p>
            </div>
            <div className="min-w-0 rounded-2xl bg-slate-50 p-3.5 text-right">
              <p className="text-xs font-medium text-slate-500">
                {nextRank ? 'แรงค์ถัดไป' : 'สถานะ'}
              </p>
              {nextRank ? (
                <p className={`mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${nextRank.bg} ${nextRank.color}`}>
                  <span aria-hidden="true">{nextRank.badge}</span>
                  <span className="break-words">{nextRank.name}</span>
                </p>
              ) : (
                <p className="mt-1.5 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                  แรงค์สูงสุดแล้ว
                </p>
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex flex-col gap-1.5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="font-semibold text-slate-800">
                {nextRank ? `อีก ${pointsToNext} pts สู่ ${nextRank.name}` : 'คุณถึงแรงค์สูงสุดแล้ว'}
              </p>
              <p className="text-xs font-bold tabular-nums text-emerald-800">{progress}%</p>
            </div>
            <div
              role="progressbar"
              aria-label="ความคืบหน้าของแรงค์"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-valuetext={
                nextRank
                  ? `${progress}% และอีก ${pointsToNext} แต้มสู่แรงค์ ${nextRank.name}`
                  : 'ถึงแรงค์สูงสุดแล้ว'
              }
              className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums text-slate-500">
              <span>{currentRank.minPoints} pts</span>
              <span>{nextRank ? `${nextRank.minPoints} pts` : 'แรงค์สูงสุด'}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-2 max-w-5xl space-y-3 p-4 sm:px-6 lg:px-8">
        <h2 className="text-sm font-bold text-slate-700 px-1">เมนูใช้งาน</h2>

        <Link
          href="/scan"
          className="flex items-center justify-between bg-emerald-600 hover:bg-emerald-700 text-white p-4 rounded-2xl shadow-sm transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2.5 rounded-xl">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold">บันทึกการเทแยกน้ำ</p>
              <p className="text-xs text-emerald-100">ถ่ายรูปรับแต้ม + อัพแรงค์</p>
            </div>
          </div>
          <span className="text-lg font-bold">→</span>
        </Link>

        <Link
          href="/rewards"
          className="flex items-center justify-between bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl shadow-sm transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 text-amber-600 p-2.5 rounded-xl">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-slate-800">แลกของรางวัล</p>
              <p className="text-xs text-slate-500">ใช้แต้มแลกของที่ระลึก / คูปอง</p>
            </div>
          </div>
          <span className="text-slate-400">→</span>
        </Link>

        {(user.role === 'watcher' || user.role === 'admin') && (
          <Link
            href="/watcher"
            className="flex items-center justify-between bg-sky-50 hover:bg-sky-100 border border-sky-200 p-4 rounded-2xl transition"
          >
            <div className="flex items-center gap-3">
              <div className="bg-sky-600 text-white p-2.5 rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-sky-900">เมนูทีม Watchers</p>
                <p className="text-xs text-sky-700">บันทึกปริมาตรน้ำและตรวจความสะอาด</p>
              </div>
            </div>
            <span className="text-sky-600 font-bold">→</span>
          </Link>
        )}

        <Link
          href="/dashboard"
          className="flex items-center justify-between bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl shadow-sm transition"
        >
          <div className="flex items-center gap-3">
            <div className="bg-teal-100 text-teal-600 p-2.5 rounded-xl">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-slate-800">สถิติโครงการ (Realtime)</p>
              <p className="text-xs text-slate-500">ดูยอดลดคาร์บอนและกิจกรรมสด</p>
            </div>
          </div>
          <span className="text-slate-400">→</span>
        </Link>
      </section>
    </main>
  )
}
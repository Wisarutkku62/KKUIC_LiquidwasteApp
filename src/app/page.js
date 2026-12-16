'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useDialog } from '@/context/DialogContext'
import { getRankInfo } from '@/lib/gamification'
import RankIcon from '@/components/RankIcon'
import {
  ArrowRight,
  Flame,
  Award,
  Coins,
  QrCode,
  Gift,
  BarChart3,
  ShieldCheck,
  LogOut,
  User,
  Sun,
  Moon,
} from 'lucide-react'
import Link from 'next/link'

export default function HomePage() {
  const router = useRouter()
  const { user, loading, logout, refreshUser } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { confirm } = useDialog()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    } else if (user) {
      refreshUser()
    }
  }, [loading, user?.id])

  const handleLogout = async () => {
    const isConfirmed = await confirm({
      title: 'ยืนยันการออกจากระบบ',
      message: 'คุณต้องการออกจากระบบใช่หรือไม่?',
      confirmText: 'ออกจากระบบ',
      cancelText: 'ยกเลิก',
      variant: 'danger',
    })

    if (!isConfirmed) return

    logout()
    router.push('/login')
  }

  if (loading || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-emerald-50 px-4 dark:bg-slate-950">
        <div
          role="status"
          className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white px-5 py-4 text-emerald-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-300"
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
    <main className="min-h-dvh bg-slate-50 pb-12 transition-colors duration-300 dark:bg-slate-950">
      <header className="relative overflow-hidden bg-linear-to-br from-emerald-700 via-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-950/10 dark:border-b dark:border-emerald-900/50 dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
        <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-5 lg:grid-cols-[1fr_auto_1fr] lg:items-start lg:gap-x-6">
            <Link
              href="/profile"
              className="group order-1 flex min-w-0 items-center gap-4 rounded-2xl transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              title="ดูโปรไฟล์ของฉัน"
            >
              <img
                src={avatarUrl}
                alt={`รูปโปรไฟล์ของ ${user.display_name || 'สมาชิก'}`}
                className="h-16 w-16 shrink-0 rounded-2xl border-2 border-white/80 bg-white object-cover shadow-md transition-transform duration-200 group-hover:scale-105 sm:h-20 sm:w-20"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-emerald-100">แดชบอร์ดของคุณ</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${roleLabel.badge}`}>
                    {roleLabel.text}
                  </span>
                </div>
                <h1 className="mt-1 truncate text-xl font-extrabold tracking-tight group-hover:underline sm:text-2xl">
                  {user.display_name || 'สมาชิก'}
                </h1>
                <span
                  className={`mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${currentRank.bg} ${currentRank.color}`}
                >
                  <RankIcon rank={currentRank} className="h-3.5 w-3.5" />
                  {currentRank.name}
                </span>
              </div>
            </Link>

            <div className="order-2 flex shrink-0 items-center justify-end gap-2 lg:order-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
                title={theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-all duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/profile"
                aria-label="โปรไฟล์ของฉัน"
                title="โปรไฟล์ของฉัน"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">โปรไฟล์</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">ออก</span>
              </button>
            </div>

            <div className="order-3 col-span-2 grid grid-cols-2 gap-3 lg:order-2 lg:col-span-1">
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

      <section className="mx-auto mt-5 max-w-5xl px-4 sm:mt-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/50 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
                <Award className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-slate-100">ความก้าวหน้าของแรงค์</h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">แต้มสะสมตลอดกาล</p>
              </div>
            </div>
            <p className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {user.lifetime_points || 0} pts
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">แรงค์ปัจจุบัน</p>
              <p className={`mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${currentRank.bg} ${currentRank.color}`}>
                <RankIcon rank={currentRank} className="h-3.5 w-3.5 shrink-0" />
                <span className="wrap-break-word">{currentRank.name}</span>
              </p>
            </div>
            <div className="min-w-0 rounded-2xl bg-slate-50 p-3.5 text-right dark:bg-slate-800/70">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {nextRank ? 'แรงค์ถัดไป' : 'สถานะ'}
              </p>
              {nextRank ? (
                <p className={`mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${nextRank.bg} ${nextRank.color}`}>
                  <RankIcon rank={nextRank} className="h-3.5 w-3.5 shrink-0" />
                  <span className="wrap-break-word">{nextRank.name}</span>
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
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {nextRank ? `อีก ${pointsToNext} pts สู่ ${nextRank.name}` : 'คุณถึงแรงค์สูงสุดแล้ว'}
              </p>
              <p className="text-xs font-bold tabular-nums text-emerald-800 dark:text-emerald-400">{progress}%</p>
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
              className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 transition-[width] duration-500 motion-reduce:transition-none dark:from-emerald-600 dark:to-teal-600"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums text-slate-500 dark:text-slate-400">
              <span>{currentRank.minPoints} pts</span>
              <span>{nextRank ? `${nextRank.minPoints} pts` : 'แรงค์สูงสุด'}</span>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="home-actions-heading"
        className="mx-auto mt-2 max-w-5xl p-4 sm:px-6 lg:px-8"
      >
        <div className="mb-4">
          <h2 id="home-actions-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            เริ่มทำกิจกรรม
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            เลือกบันทึกกิจกรรม แลกรางวัล หรือดูภาพรวมโครงการ
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/scan"
            className="group flex min-h-32 items-center justify-between gap-4 rounded-3xl bg-emerald-700 p-5 text-white shadow-sm shadow-emerald-900/10 transition-all duration-150 hover:bg-emerald-800 active:scale-[0.99] active:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 dark:border dark:border-emerald-800/70 dark:bg-emerald-950/90 dark:hover:bg-emerald-900 sm:col-span-2 sm:p-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-white dark:bg-emerald-900/80 dark:text-emerald-300">
                <QrCode className="h-7 w-7" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold sm:text-lg">บันทึกการเทแยกน้ำ</h3>
                <p className="mt-1 text-sm leading-5 text-emerald-100 dark:text-emerald-200/80">
                  ถ่ายรูปกิจกรรมเพื่อรับแต้มและเพิ่มแรงค์
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/rewards"
            className="group flex min-h-28 items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-150 hover:border-amber-300 hover:bg-amber-50/50 active:scale-[0.99] active:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700/60 dark:hover:bg-slate-800/80 sm:p-5"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Gift className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 dark:text-slate-100">แลกของรางวัล</h3>
                <p className="mt-1 text-sm leading-5 text-slate-600 dark:text-slate-400">
                  ใช้แต้มแลกของที่ระลึกหรือคูปอง
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-amber-700 dark:group-hover:text-amber-400 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>

          {(user.role === 'watcher' || user.role === 'admin') && (
            <Link
              href="/watcher"
              className="group flex min-h-28 items-center justify-between gap-4 rounded-3xl border border-sky-200 bg-sky-50 p-4 transition-all duration-150 hover:border-sky-300 hover:bg-sky-100/70 active:scale-[0.99] active:bg-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:hover:border-sky-700 dark:hover:bg-sky-950/70 sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-700 text-white dark:bg-sky-900 dark:text-sky-200">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-sky-950 dark:text-sky-100">เมนูทีม Watchers</h3>
                  <p className="mt-1 text-sm leading-5 text-sky-800 dark:text-sky-300">
                    บันทึกปริมาตรน้ำและตรวจความสะอาด
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-sky-700 transition-transform group-hover:translate-x-1 dark:text-sky-400 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Link>
          )}

          <Link
            href="/dashboard"
            className="group flex min-h-28 items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-150 hover:border-teal-300 hover:bg-teal-50/50 active:scale-[0.99] active:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700/60 dark:hover:bg-slate-800/80 sm:p-5"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <BarChart3 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 dark:text-slate-100">สถิติโครงการ</h3>
                <p className="mt-1 text-sm leading-5 text-slate-600 dark:text-slate-400">
                  ดูยอดลดคาร์บอนและกิจกรรมล่าสุด
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-teal-700 dark:group-hover:text-teal-400 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>
    </main>
  )
}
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
      <div className="min-h-screen flex items-center justify-center bg-emerald-50">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-emerald-800 font-medium">กำลังเชื่อมต่อข้อมูลรักษ์โลก...</p>
        </div>
      </div>
    )
  }

  const { currentRank, nextRank, progress, pointsToNext } = getRankInfo(user.lifetime_points || 0)
  const roleLabel = {
    user: { text: 'นักศึกษา', badge: 'bg-white/20 text-white' },
    watcher: { text: '🔍 ผู้ตรวจจุด', badge: 'bg-amber-400 text-slate-900' },
    admin: { text: '🛡️ แอดมิน', badge: 'bg-purple-200 text-purple-900' },
  }[user.role] || { text: 'สมาชิก', badge: 'bg-white/20 text-white' }
  const avatarUrl =
    user.picture_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.display_name || 'User')}&background=ffffff&color=059669&bold=true`

  return (
    <main className="min-h-screen max-w-md mx-auto bg-slate-50 pb-24 shadow-sm">
      <header className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 rounded-b-3xl shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={avatarUrl}
              alt={user.display_name}
              className="w-14 h-14 rounded-full border-2 border-white/80 bg-white object-cover flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-emerald-100 text-xs">สวัสดีคุณ</p>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${roleLabel.badge}`}>
                  {roleLabel.text}
                </span>
              </div>
              <h1 className="text-lg font-bold truncate mt-0.5">{user.display_name}</h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold mt-1 ${currentRank.bg} ${currentRank.color}`}
              >
                {currentRank.badge} {currentRank.name}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="ออกจากระบบ"
            className="flex items-center gap-1 bg-white/15 hover:bg-white/25 border border-white/20 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-white transition flex-shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออก</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-6">
          <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-3.5 border border-white/20">
            <div className="flex items-center gap-1.5 text-emerald-100 text-xs">
              <Coins className="w-4 h-4 text-amber-300" />
              <span>แต้มแลกของรางวัล</span>
            </div>
            <p className="text-2xl font-extrabold mt-1">
              {user.total_points || 0} <span className="text-xs font-normal">pts</span>
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-3.5 border border-white/20">
            <div className="flex items-center gap-1.5 text-emerald-100 text-xs">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>ทำต่อเนื่อง (Streak)</span>
            </div>
            <p className="text-2xl font-extrabold mt-1">
              {user.current_streak || 0} <span className="text-xs font-normal">วัน</span>
            </p>
          </div>
        </div>
      </header>

      <section className="px-4 -mt-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Award className="w-4 h-4 text-emerald-600" />
              แต้มสะสมตลอดกาล: {user.lifetime_points || 0} pts
            </span>
            {nextRank ? (
              <span className="text-slate-500">อีก {pointsToNext} pts สู่ {nextRank.name}</span>
            ) : (
              <span className="text-amber-600 font-bold">แรงค์สูงสุดแล้ว!</span>
            )}
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>

      <section className="p-4 space-y-3 mt-2">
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
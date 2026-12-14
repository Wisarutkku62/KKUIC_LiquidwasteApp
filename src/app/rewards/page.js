'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useDialog } from '@/context/DialogContext';
import { getRankInfo } from '@/lib/gamification';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Coins,
  Gift,
  Leaf,
  LoaderCircle,
  Moon,
  PackageOpen,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';

export default function RewardsPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast, confirm } = useDialog();
  const [rewards, setRewards] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const [activeTab, setActiveTab] = useState('catalog');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const currentUserId = user?.line_user_id || user?.id;

  const fetchRewardsAndHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data: rewardsData, error: rewardsError } = await supabase
        .from('rewards')
        .select('*')
        .order('points_required', { ascending: true });

      if (rewardsError) throw rewardsError;
      setRewards(rewardsData || []);

      if (currentUserId) {
        const { data: historyData, error: historyError } = await supabase
          .from('redemptions')
          .select(`
            id,
            points_spent,
            redeem_code,
            is_claimed,
            created_at,
            rewards ( title, image_url )
          `)
          .eq('line_user_id', currentUserId)
          .order('created_at', { ascending: false });

        if (historyError) throw historyError;
        setRedemptions(historyData || []);
      }
    } catch (err) {
      console.error('Supabase Error Detail:', err?.message);
      setErrorMsg(`โหลดข้อมูลไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  const hasUser = Boolean(user);

  useEffect(() => {
    if (!authLoading && !hasUser) {
      router.push('/login');
    } else if (hasUser) {
      fetchRewardsAndHistory();
    }
  }, [authLoading, fetchRewardsAndHistory, hasUser, router]);

  const generateRedeemCode = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `ECO-${randomNum}`;
  };

  const handleRedeem = async (reward) => {
    if (!user || !currentUserId) {
      const msg = 'กรุณาล็อกอินก่อนทำการแลกของรางวัล';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    const currentPoints = user.total_points || 0;
    if (currentPoints < reward.points_required) {
      const msg = 'คะแนนสะสมของคุณไม่เพียงพอสำหรับการแลกของรางวัลนี้';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (reward.stock !== null && reward.stock <= 0) {
      const msg = 'ขออภัย ของรางวัลนี้หมดชั่วคราว';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    const confirmRedeem = await confirm({
      title: 'ยืนยันการแลกของรางวัล',
      message: `ต้องการใช้คะแนน ${Number(reward.points_required || 0).toLocaleString()} แต้ม เพื่อแลก "${reward.title}" ใช่หรือไม่?`,
      confirmText: 'ยืนยันแลกรางวัล',
      cancelText: 'ยกเลิก',
    });
    if (!confirmRedeem) return;

    setRedeemingId(reward.id);
    setErrorMsg('');

    try {
      const remainingPoints = currentPoints - reward.points_required;
      const newRedeemCode = generateRedeemCode();

      const { error: redeemError } = await supabase.from('redemptions').insert([
        {
          line_user_id: currentUserId,
          reward_id: reward.id,
          points_spent: reward.points_required,
          redeem_code: newRedeemCode,
          is_claimed: false,
        },
      ]);

      if (redeemError) throw redeemError;

      const { error: updateUserError } = await supabase
        .from('users')
        .update({ total_points: remainingPoints })
        .eq('id', user.id);

      if (updateUserError) throw updateUserError;

      if (reward.stock !== null && reward.stock !== undefined) {
        const { error: updateStockError } = await supabase
          .from('rewards')
          .update({ stock: Math.max(0, reward.stock - 1) })
          .eq('id', reward.id);

        if (updateStockError) throw updateStockError;
      }

      if (refreshUser) await refreshUser();
      await fetchRewardsAndHistory();

      const msg = `แลกสำเร็จ! รหัสรับของรางวัลของคุณคือ ${newRedeemCode}`;
      setSuccessMsg(msg);
      toast.success(msg);
      setActiveTab('history');
    } catch (err) {
      console.error('Error redeeming reward:', err?.message);
      const msg = err?.message || 'เกิดข้อผิดพลาดในการแลกของรางวัล กรุณาลองใหม่';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setRedeemingId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4 transition-colors duration-300 dark:bg-slate-950">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <LoaderCircle className="h-5 w-5 animate-spin text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <span role="status">กำลังตรวจสอบข้อมูลผู้ใช้งาน...</span>
        </div>
      </main>
    );
  }

  const { currentRank } = getRankInfo(user.lifetime_points || 0);
  const pointBalance = user.total_points || 0;

  return (
    <main className="relative min-h-dvh overflow-hidden bg-slate-50 px-4 pb-12 transition-colors duration-300 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl dark:bg-emerald-950/30" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl dark:bg-teal-950/30" />

      <div className="relative mx-auto max-w-6xl pt-4 sm:pt-8">
        <header className="relative overflow-hidden rounded-b-4xl bg-linear-to-br from-emerald-900 via-emerald-800 to-teal-700 px-5 py-6 text-white shadow-xl shadow-emerald-950/10 dark:border dark:border-emerald-900/50 dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 sm:rounded-3xl sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-white/10" />

          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 text-sm font-semibold text-emerald-50 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              กลับหน้าหลัก
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-emerald-50">
                <Recycle className="h-4 w-4" aria-hidden="true" />
                Eco Rewards
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
                title={theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="relative mt-8 grid gap-6 sm:mt-10 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-200 dark:text-emerald-300">
                <Leaf className="h-4 w-4" aria-hidden="true" />
                Rewards for a greener campus
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                ของรางวัลรักษ์โลก
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100 dark:text-emerald-200/80">
                แลกคะแนนสะสมเป็นของรางวัล และติดตามประวัติการแลกของคุณได้ที่นี่
              </p>
            </div>

            <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur sm:min-w-64 sm:p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-amber-200">
                <Coins className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-100 dark:text-emerald-200">
                  คะแนนของ {user.display_name || 'คุณ'}
                </p>
                <p className="mt-0.5 truncate text-2xl font-extrabold tracking-tight tabular-nums">
                  {pointBalance.toLocaleString()}
                  <span className="ml-1.5 text-sm font-semibold text-emerald-100 dark:text-emerald-200">แต้ม</span>
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-100 dark:text-emerald-200">
                  <Trophy className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                  ระดับ {currentRank.name}
                </p>
              </div>
            </div>
          </div>
        </header>

        <section className="mt-6 sm:mt-8" aria-label="รายการรางวัลและประวัติ">
          <div
            className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white/80 p-1.5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900/90"
            role="group"
            aria-label="เลือกหมวดรายการ"
          >
            <button
              type="button"
              aria-pressed={activeTab === 'catalog'}
              onClick={() => {
                setActiveTab('catalog');
                setSuccessMsg('');
              }}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                activeTab === 'catalog'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>ของรางวัล</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  activeTab === 'catalog'
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {rewards.length}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'history'}
              onClick={() => {
                setActiveTab('history');
                setSuccessMsg('');
              }}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                activeTab === 'history'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              <span>ประวัติการแลก</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  activeTab === 'history'
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {redemptions.length}
              </span>
            </button>
          </div>

          {errorMsg && (
            <div
              className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
              role="alert"
            >
              <p className="leading-6">{errorMsg}</p>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                aria-label="ปิดข้อความแจ้งเตือน"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:text-red-300 dark:hover:bg-red-900/50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {successMsg && (
            <div
              className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300"
              role="status"
              aria-live="polite"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{successMsg}</p>
                <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-400">
                  แสดงรหัสนี้เมื่อไปรับของรางวัล
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSuccessMsg('')}
                aria-label="ปิดข้อความแลกรางวัลสำเร็จ"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div
              className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
              role="status"
              aria-label={activeTab === 'catalog' ? 'กำลังโหลดของรางวัล' : 'กำลังโหลดประวัติ'}
              aria-busy="true"
            >
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="h-44 animate-pulse bg-slate-100 dark:bg-slate-800" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="h-3 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="h-3 w-4/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
              <span className="sr-only">กำลังโหลดข้อมูล...</span>
            </div>
          ) : activeTab === 'catalog' ? (
            rewards.length === 0 ? (
              <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <PackageOpen className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
                  ยังไม่มีของรางวัลในขณะนี้
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                  ลองกลับมาดูใหม่ภายหลัง หรือกลับไปทำกิจกรรมเพื่อสะสมคะแนนต่อ
                </p>
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-900 dark:hover:bg-emerald-800"
                >
                  <Leaf className="h-4 w-4" aria-hidden="true" />
                  กลับหน้าหลัก
                </button>
              </div>
            ) : (
              <div
                className="mt-5 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3"
                aria-busy={Boolean(redeemingId)}
              >
                {rewards.map((reward) => {
                  const canAfford =
                    Number(pointBalance) >= Number(reward.points_required || 0);
                  const hasStock = reward.stock !== null && reward.stock !== undefined;
                  const isOutOfStock = hasStock && reward.stock <= 0;
                  const isRedeeming = redeemingId === reward.id;
                  const pointsRequired = Number(reward.points_required || 0);

                  return (
                    <article
                      key={reward.id}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-300/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-slate-700"
                    >
                      <div className="relative aspect-4/3 overflow-hidden bg-emerald-50 dark:bg-slate-800">
                        {reward.image_url ? (
                          <Image
                            src={reward.image_url}
                            alt={reward.title || 'ของรางวัล'}
                            fill
                            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center bg-linear-to-br from-emerald-50 to-teal-100 text-emerald-700 dark:from-emerald-950/80 dark:to-teal-950/80 dark:text-emerald-400">
                            <Gift className="h-12 w-12" aria-hidden="true" />
                          </div>
                        )}
                        {hasStock && (
                          <span
                            className={`absolute left-3 top-3 inline-flex items-center rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${
                              isOutOfStock
                                ? 'bg-slate-900/85 text-white'
                                : 'bg-white/95 text-slate-700 dark:bg-slate-900/90 dark:text-slate-200'
                            }`}
                          >
                            {isOutOfStock ? 'หมดชั่วคราว' : `เหลือ ${reward.stock} ชิ้น`}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start gap-2">
                          <h2 className="min-w-0 flex-1 text-base font-bold leading-6 text-slate-900 dark:text-slate-100">
                            {reward.title}
                          </h2>
                          {canAfford && !isOutOfStock && (
                            <Sparkles
                              className="mt-1 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                          {reward.description ||
                            'ของรางวัลรักษ์โลกจากโครงการ Waste Liquid'}
                        </p>

                        <div className="mt-auto pt-5">
                          <div className="mb-3 flex items-end justify-between gap-3">
                            <div>
                              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">ใช้คะแนน</p>
                              <p className="mt-0.5 text-lg font-extrabold text-emerald-800 dark:text-emerald-400 tabular-nums">
                                {pointsRequired.toLocaleString()}
                                <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  แต้ม
                                </span>
                              </p>
                            </div>
                            {!canAfford && !isOutOfStock && (
                              <p className="text-right text-xs leading-5 text-slate-500 dark:text-slate-400 tabular-nums">
                                ขาดอีก{' '}
                                <span className="font-bold text-amber-700 dark:text-amber-400">
                                  {Math.max(
                                    0,
                                    pointsRequired - Number(pointBalance)
                                  ).toLocaleString()}
                                </span>{' '}
                                แต้ม
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford || isOutOfStock || isRedeeming}
                            onClick={() => handleRedeem(reward)}
                            aria-label={`แลกรางวัล ${reward.title}`}
                            aria-busy={isRedeeming}
                            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed ${
                              isOutOfStock || !canAfford
                                ? 'bg-slate-100 text-slate-500 disabled:bg-slate-100 dark:bg-slate-800 dark:text-slate-500 dark:disabled:bg-slate-800'
                                : 'bg-emerald-700 text-white shadow-sm shadow-emerald-700/15 hover:bg-emerald-800 active:bg-emerald-900 disabled:bg-slate-300 dark:border dark:border-emerald-700/60 dark:bg-emerald-900 dark:hover:bg-emerald-800'
                            }`}
                          >
                            {isRedeeming ? (
                              <>
                                <LoaderCircle
                                  className="h-4 w-4 animate-spin"
                                  aria-hidden="true"
                                />
                                กำลังดำเนินการ...
                              </>
                            ) : isOutOfStock ? (
                              'ของหมด'
                            ) : canAfford ? (
                              <>
                                <Gift className="h-4 w-4" aria-hidden="true" />
                                แลกรางวัล
                              </>
                            ) : (
                              'แต้มไม่พอ'
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : redemptions.length === 0 ? (
            <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-none">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Clock3 className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
                ยังไม่มีประวัติการแลกรางวัล
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                เมื่อคุณแลกรางวัลแล้ว รายการและรหัสรับของจะแสดงที่นี่
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-emerald-900 dark:hover:bg-emerald-800"
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                เลือกดูของรางวัล
              </button>
            </div>
          ) : (
            <ol className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {redemptions.map((item) => (
                <li
                  key={item.id}
                  className="flex min-w-0 items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/40 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-5"
                >
                  <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
                    {item.rewards?.image_url ? (
                      <Image
                        src={item.rewards.image_url}
                        alt={item.rewards.title || 'ของรางวัล'}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <Gift className="h-7 w-7" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="min-w-0 text-sm font-bold leading-5 text-slate-900 dark:text-slate-100">
                        {item.rewards?.title || 'ของรางวัล'}
                      </h2>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.is_claimed
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        }`}
                      >
                        {item.is_claimed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {item.is_claimed ? 'รับของแล้ว' : 'รอรับรางวัล'}
                      </span>
                    </div>
                    {item.redeem_code && (
                      <p className="mt-2 inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>รหัสรับของ:</span>
                        <code className="break-all font-mono">{item.redeem_code}</code>
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400 tabular-nums">
                      ใช้ไป {Number(item.points_spent || 0).toLocaleString()} แต้ม ·{' '}
                      <time dateTime={item.created_at}>
                        {new Date(item.created_at).toLocaleDateString('th-TH', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
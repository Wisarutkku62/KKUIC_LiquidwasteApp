'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Award,
  Clock3,
  ClipboardList,
  Droplets,
  Leaf,
  MapPin,
  Recycle,
  RefreshCw,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function DashboardPage() {
  const router = useRouter();

  const [stats, setStats] = useState({
    totalLiquidLiters: 0,
    totalCo2Saved: 0,
    totalCleanWasteKg: 0,
    totalLogsCount: 0,
    totalUsersCount: 0,
    avgCleanliness: 0,
    petKg: 0,
    ppKg: 0,
    aluminumKg: 0,
  });

  const [stationStats, setStationStats] = useState([
    { id: 1, name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)', liquid: 0, co2: 0, avgScore: 0, auditCount: 0 },
    { id: 2, name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)', liquid: 0, co2: 0, avgScore: 0, auditCount: 0 },
  ]);
  const [topUsers, setTopUsers] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const fetchSummaryStats = useCallback(async (isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) setLoading(true);
    setErrorMsg('');

    try {
      const { data: auditsData, error: auditsError } = await supabase
        .from('watcher_audits')
        .select('id, station_id, liquid_volume_liters, calculated_co2_saved, clean_pet_kg, clean_pp_kg, clean_aluminum_kg, cleanliness_score, created_at')
        .order('created_at', { ascending: false });

      if (auditsError) throw auditsError;
      const { count: logsCount, error: logsError } = await supabase
        .from('user_logs')
        .select('*', { count: 'exact', head: true });

      if (logsError) throw logsError;
      const { count: usersCount, error: usersCountError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      if (usersCountError) throw usersCountError;

      const { data: leaderboardData, error: leaderboardError } = await supabase
        .from('users')
        .select('id, display_name, lifetime_points, role')
        .order('lifetime_points', { ascending: false })
        .limit(5);

      if (leaderboardError) throw leaderboardError;
      const audits = auditsData || [];
      let sumLiquid = 0;
      let sumCo2 = 0;
      let sumPet = 0;
      let sumPp = 0;
      let sumAlu = 0;
      let sumScore = 0;
      let scoreCount = 0;

      const stMap = {
        1: { liquid: 0, co2: 0, scoreSum: 0, scoreCount: 0, auditCount: 0 },
        2: { liquid: 0, co2: 0, scoreSum: 0, scoreCount: 0, auditCount: 0 },
      };

      audits.forEach((item) => {
        const liq = parseFloat(item.liquid_volume_liters) || 0;
        const co2 = parseFloat(item.calculated_co2_saved) || 0;
        const pet = parseFloat(item.clean_pet_kg) || 0;
        const pp = parseFloat(item.clean_pp_kg) || 0;
        const alu = parseFloat(item.clean_aluminum_kg) || 0;
        const score = parseInt(item.cleanliness_score, 10) || 0;

        sumLiquid += liq;
        sumCo2 += co2;
        sumPet += pet;
        sumPp += pp;
        sumAlu += alu;

        if (score > 0) {
          sumScore += score;
          scoreCount += 1;
        }

        if (stMap[item.station_id]) {
          stMap[item.station_id].liquid += liq;
          stMap[item.station_id].co2 += co2;
          stMap[item.station_id].auditCount += 1;
          if (score > 0) {
            stMap[item.station_id].scoreSum += score;
            stMap[item.station_id].scoreCount += 1;
          }
        }
      });

      const sumWasteKg = sumPet + sumPp + sumAlu;

      setStats({
        totalLiquidLiters: Number(sumLiquid.toFixed(2)),
        totalCo2Saved: Number(sumCo2.toFixed(2)),
        totalCleanWasteKg: Number(sumWasteKg.toFixed(2)),
        totalLogsCount: logsCount || 0,
        totalUsersCount: usersCount || 0,
        avgCleanliness: scoreCount > 0 ? Number((sumScore / scoreCount).toFixed(1)) : 0,
        petKg: Number(sumPet.toFixed(2)),
        ppKg: Number(sumPp.toFixed(2)),
        aluminumKg: Number(sumAlu.toFixed(2)),
      });

      setStationStats([
        {
          id: 1,
          name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)',
          liquid: Number(stMap[1].liquid.toFixed(2)),
          co2: Number(stMap[1].co2.toFixed(2)),
          avgScore:
            stMap[1].scoreCount > 0
              ? Number((stMap[1].scoreSum / stMap[1].scoreCount).toFixed(1))
              : 0,
          auditCount: stMap[1].auditCount,
        },
        {
          id: 2,
          name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)',
          liquid: Number(stMap[2].liquid.toFixed(2)),
          co2: Number(stMap[2].co2.toFixed(2)),
          avgScore:
            stMap[2].scoreCount > 0
              ? Number((stMap[2].scoreSum / stMap[2].scoreCount).toFixed(1))
              : 0,
          auditCount: stMap[2].auditCount,
        },
      ]);

      setTopUsers(leaderboardData || []);
      setRecentActivities(audits.slice(0, 5));
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error loading dashboard stats:', err?.message);
      setErrorMsg(`โหลดข้อมูลสถิติไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummaryStats();

    const channel = supabase
      .channel('dashboard-live-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'watcher_audits' },
        () => fetchSummaryStats(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_logs' },
        () => fetchSummaryStats(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => fetchSummaryStats(true)
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSummaryStats]);

  const getPercent = (val) => {
    if (stats.totalCleanWasteKg <= 0) return 0;
    return Math.round((val / stats.totalCleanWasteKg) * 100);
  };

  const cardClass =
    'rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6';

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <header className="relative mt-0 overflow-hidden rounded-b-[2rem] bg-linear-to-br from-emerald-900 via-emerald-800 to-teal-700 text-white shadow-xl shadow-emerald-950/10 sm:mt-6 sm:rounded-3xl">
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 left-1/3 h-64 w-64 rounded-full bg-teal-300/10 blur-3xl" />
          <div className="relative flex flex-col gap-7 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-9">
            <div>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="mb-7 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 text-sm font-medium text-emerald-50 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                กลับหน้าหลัก
              </button>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">
                <Leaf className="h-4 w-4" aria-hidden="true" />
                Zero Liquid Waste · Project impact
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                สรุปผลโครงการ
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100 sm:text-base">
                ภาพรวมการคัดแยกขยะและเทแยกน้ำก่อนทิ้ง เพื่อสิ่งแวดล้อมที่ดีขึ้น
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
              <div
                className="inline-flex min-h-10 items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-bold tracking-wide text-white backdrop-blur"
                role="status"
                aria-live="polite"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isLive ? 'bg-emerald-300 motion-safe:animate-pulse' : 'bg-amber-300'
                  }`}
                />
                {isLive ? 'เชื่อมต่อข้อมูลสด' : 'กำลังเชื่อมต่อ...'}
              </div>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-100">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  อัปเดตล่าสุด{' '}
                  {lastUpdated.toLocaleTimeString('th-TH', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="space-y-6 pt-6 sm:pt-8">
          {errorMsg && (
            <div
              className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <p>{errorMsg}</p>
              <button
                type="button"
                onClick={() => fetchSummaryStats()}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-red-200 bg-white px-3.5 font-semibold text-red-800 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:self-auto"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                ลองอีกครั้ง
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6" role="status" aria-label="กำลังโหลดสถิติโครงการ">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-40 animate-pulse rounded-3xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
              <span className="sr-only">กำลังประมวลผลสถิติโครงการ...</span>
            </div>
          ) : (
            <div className="space-y-6" aria-busy={loading}>
              <section aria-label="ผลลัพธ์ภาพรวม" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <article className="rounded-3xl border border-sky-100 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-600">
                        ปริมาณน้ำที่แยกออก
                      </p>
                      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                        {stats.totalLiquidLiters.toLocaleString()}
                        <span className="ml-2 text-sm font-semibold text-slate-500">ลิตร</span>
                      </p>
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700">
                      <Droplets className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    ลดการปนเปื้อนน้ำเสียในถุงขยะรวม
                  </p>
                </article>

                <article className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-600">
                        ลดการปล่อยก๊าซเรือนกระจก
                      </p>
                      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                        {stats.totalCo2Saved.toLocaleString()}
                        <span className="ml-2 text-sm font-semibold text-slate-500">kgCO₂e</span>
                      </p>
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Leaf className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    คำนวณตามค่าสัมประสิทธิ์การรีไซเคิล TGO
                  </p>
                </article>

                <article className="rounded-3xl border border-amber-100 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-600">
                        บรรจุภัณฑ์สะอาดพร้อมรีไซเคิล
                      </p>
                      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                        {stats.totalCleanWasteKg.toLocaleString()}
                        <span className="ml-2 text-sm font-semibold text-slate-500">กก.</span>
                      </p>
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                      <Recycle className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    รวมขวด PET แก้ว PP และกระป๋องอะลูมิเนียม
                  </p>
                </article>
              </section>

              <section aria-label="สถิติการมีส่วนร่วม" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm shadow-slate-200/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
                    <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">บันทึกการเทแยกน้ำ</p>
                    <p className="mt-0.5 text-xl font-bold text-slate-900">
                      {stats.totalLogsCount.toLocaleString()}
                      <span className="ml-1.5 text-xs font-medium text-slate-500">ครั้ง</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm shadow-slate-200/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">ผู้เข้าร่วมโครงการ</p>
                    <p className="mt-0.5 text-xl font-bold text-slate-900">
                      {stats.totalUsersCount.toLocaleString()}
                      <span className="ml-1.5 text-xs font-medium text-slate-500">คน</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm shadow-slate-200/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                    <Star className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">คะแนนความสะอาดเฉลี่ย</p>
                    <p className="mt-0.5 text-xl font-bold text-slate-900">
                      {stats.avgCleanliness}
                      <span className="ml-1.5 text-xs font-medium text-slate-500">/ 5</span>
                    </p>
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <article className={`${cardClass} space-y-6`}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Recycle className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900">
                        บรรจุภัณฑ์สะอาดตามประเภท
                      </h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        สัดส่วนจากน้ำหนักที่คัดแยกได้จริง
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {[
                      {
                        label: 'ขวดพลาสติกใส (PET)',
                        value: stats.petKg,
                        color: 'bg-sky-500',
                        text: 'text-sky-700',
                      },
                      {
                        label: 'แก้วพลาสติก (PP)',
                        value: stats.ppKg,
                        color: 'bg-amber-500',
                        text: 'text-amber-700',
                      },
                      {
                        label: 'กระป๋องอะลูมิเนียม (Alu)',
                        value: stats.aluminumKg,
                        color: 'bg-emerald-500',
                        text: 'text-emerald-700',
                      },
                    ].map((item) => {
                      const percent = getPercent(item.value);
                      return (
                        <div key={item.label}>
                          <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                            <span className="font-medium text-slate-700">{item.label}</span>
                            <span className={`shrink-0 font-bold ${item.text}`}>
                              {item.value.toLocaleString()} กก. · {percent}%
                            </span>
                          </div>
                          <div
                            className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                            role="progressbar"
                            aria-label={`สัดส่วน${item.label}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
                    น้ำหนักรวม{' '}
                    <span className="font-bold text-slate-700">
                      {stats.totalCleanWasteKg.toLocaleString()} กิโลกรัม
                    </span>
                  </p>
                </article>

                <article className={`${cardClass} space-y-5`}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900">ผลลัพธ์รายจุดคัดแยก</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        ข้อมูลจากการเข้าตรวจวัดของทีม Watcher
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {stationStats.map((st) => (
                      <div
                        key={st.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-semibold leading-5 text-slate-800">
                            {st.name}
                          </h3>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            {st.avgScore}
                          </span>
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3">
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">แยกน้ำได้</p>
                            <p className="mt-1 text-sm font-bold text-sky-700">
                              {st.liquid.toLocaleString()}
                              <span className="ml-1 text-[10px] font-medium">ลิตร</span>
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">ลดคาร์บอน</p>
                            <p className="mt-1 text-sm font-bold text-emerald-700">
                              {st.co2.toLocaleString()}
                              <span className="ml-1 text-[10px] font-medium">kg</span>
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">ตรวจแล้ว</p>
                            <p className="mt-1 text-sm font-bold text-slate-700">
                              {st.auditCount.toLocaleString()}
                              <span className="ml-1 text-[10px] font-medium">ครั้ง</span>
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <article className={`${cardClass} space-y-5`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                        <Trophy className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="font-bold text-slate-900">Eco-Hero ประจำโครงการ</h2>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          จัดอันดับจากแต้มสะสมตลอดโครงการ
                        </p>
                      </div>
                    </div>
                    <Award className="mt-1 h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
                  </div>

                  {topUsers.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center">
                      <Users className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
                      <p className="mt-2 text-sm text-slate-500">ยังไม่มีข้อมูลผู้ใช้งาน</p>
                    </div>
                  ) : (
                    <ol className="space-y-2.5">
                      {topUsers.map((user, index) => {
                        const rankClass = [
                          'bg-amber-100 text-amber-800',
                          'bg-slate-200 text-slate-700',
                          'bg-orange-100 text-orange-800',
                          'bg-slate-100 text-slate-600',
                          'bg-slate-100 text-slate-600',
                        ][index];
                        return (
                          <li
                            key={user.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${rankClass}`}
                              >
                                {index + 1}
                              </span>
                              <span className="truncate text-sm font-semibold text-slate-700">
                                {user.display_name || 'ผู้ใช้งานทั่วไป'}
                              </span>
                            </div>
                            <span className="shrink-0 text-sm font-bold text-emerald-700">
                              {(user.lifetime_points || 0).toLocaleString()}
                              <span className="ml-1 text-xs font-medium text-slate-500">แต้ม</span>
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </article>

                <article className={`${cardClass} space-y-5`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-700">
                        <Activity className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="font-bold text-slate-900">ความเคลื่อนไหวล่าสุด</h2>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          บันทึกการเข้าตรวจวัด 5 รายการล่าสุด
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isLive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isLive ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {isLive ? 'สด' : 'รอการเชื่อมต่อ'}
                    </span>
                  </div>

                  {recentActivities.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center">
                      <Activity className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
                      <p className="mt-2 text-sm text-slate-500">ยังไม่มีรายการบันทึกผลตรวจ</p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {recentActivities.map((activity) => (
                        <li
                          key={activity.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700">
                                จุดที่ {activity.station_id}
                              </span>
                              <span className="text-xs font-medium text-slate-700">
                                แยกน้ำ {activity.liquid_volume_liters} ลิตร
                              </span>
                              <span className="text-xs text-slate-500">
                                ลด {activity.calculated_co2_saved} kg
                              </span>
                            </div>
                            <time
                              dateTime={activity.created_at}
                              className="mt-1.5 block text-[11px] text-slate-500"
                            >
                              {new Date(activity.created_at).toLocaleString('th-TH', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </time>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            {activity.cleanliness_score}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </section>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
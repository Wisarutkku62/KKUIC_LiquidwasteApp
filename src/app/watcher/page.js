'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Droplets,
  History,
  Leaf,
  LoaderCircle,
  RefreshCw,
  Recycle,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useDialog } from '@/context/DialogContext';

export default function WatcherAuditPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useDialog();
  const [stationId, setStationId] = useState(1);
  const [liquidLiters, setLiquidLiters] = useState('');
  const [petKg, setPetKg] = useState('');
  const [ppKg, setPpKg] = useState('');
  const [aluminumKg, setAluminumKg] = useState('');
  const [cleanlinessScore, setCleanlinessScore] = useState(5);
  const [notes, setNotes] = useState('');
  const [recentAudits, setRecentAudits] = useState([]);
  const [loadingAudits, setLoadingAudits] = useState(true);
  const [auditsError, setAuditsError] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const stations = [
    { id: 1, name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)' },
    { id: 2, name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)' },
  ];

  const hasAccess = user?.role === 'watcher' || user?.role === 'admin';

  const fetchRecentAudits = useCallback(async () => {
    setLoadingAudits(true);
    setAuditsError('');
    try {
      const { data, error } = await supabase
        .from('watcher_audits')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setRecentAudits(data || []);
    } catch (err) {
      console.error('Error fetching audits:', err?.message);
      setAuditsError(err?.message || 'ไม่สามารถโหลดประวัติการตรวจได้ กรุณาลองอีกครั้ง');
    } finally {
      setLoadingAudits(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (hasAccess) {
      fetchRecentAudits();
    }
  }, [authLoading, fetchRecentAudits, hasAccess, router, user]);

  const calculatedCo2 = useMemo(() => {
    const pet = parseFloat(petKg) || 0;
    const pp = parseFloat(ppKg) || 0;
    const alu = parseFloat(aluminumKg) || 0;
    const total = pet * 1.03 + pp * 1.01 + alu * 9.13;
    return Number(total.toFixed(2));
  }, [petKg, ppKg, aluminumKg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      const msg = 'ไม่พบข้อมูลผู้ใช้งาน กรุณาล็อกอินใหม่';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        watcher_line_id: user.line_user_id || null,
        station_id: parseInt(stationId, 10),
        liquid_volume_liters: parseFloat(liquidLiters) || 0,
        clean_pet_kg: parseFloat(petKg) || 0,
        clean_pp_kg: parseFloat(ppKg) || 0,
        clean_aluminum_kg: parseFloat(aluminumKg) || 0,
        cleanliness_score: parseInt(cleanlinessScore, 10),
        calculated_co2_saved: calculatedCo2,
        notes: notes.trim() || null,
      };

      const { error } = await supabase.from('watcher_audits').insert([payload]);
      if (error) throw error;

      const msg = `บันทึกผลตรวจจุดที่ ${stationId} สำเร็จ ลดคาร์บอนได้ ${calculatedCo2} kgCO2e`;
      setSuccessMsg(msg);
      toast.success(msg);

      setLiquidLiters('');
      setPetKg('');
      setPpKg('');
      setAluminumKg('');
      setCleanlinessScore(5);
      setNotes('');
      await fetchRecentAudits();
    } catch (err) {
      console.error('Error saving watcher audit:', err?.message);
      const msg = `บันทึกไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`;
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors duration-300">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 text-sm font-medium text-slate-600 dark:text-slate-300 shadow-sm">
          <LoaderCircle className="h-5 w-5 animate-spin text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span role="status">กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...</span>
        </div>
      </main>
    );
  }

  if (!hasAccess) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors duration-300">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 text-center shadow-xl shadow-slate-200/50 dark:shadow-black/40">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">
            Restricted access
          </p>
          <h1 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
            เฉพาะทีมงาน Watcher
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
            บัญชีของคุณ (สิทธิ์: {user.role || 'user'}) ไม่มีสิทธิ์เข้าถึงหน้าบันทึกการตรวจจุดทิ้งขยะ
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 text-sm font-bold text-white transition hover:bg-slate-800 dark:hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับหน้าหลัก
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50 dark:bg-slate-950 px-3 pb-8 sm:px-6 sm:pb-12 lg:px-8 transition-colors duration-300">
      <div className="mx-auto max-w-6xl pt-3 sm:pt-8">
        <header className="relative overflow-hidden rounded-b-4xl bg-linear-to-br from-sky-900 via-sky-800 to-cyan-700 dark:from-slate-900 dark:via-sky-950 dark:to-cyan-950 px-4 py-5 text-white shadow-xl shadow-sky-950/10 dark:border dark:border-sky-900/50 sm:rounded-3xl sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 text-sm font-semibold text-sky-50 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              กลับหน้าหลัก
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-sky-50">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                WATCHER AUDIT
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

          <div className="relative mt-6 grid gap-4 sm:mt-10 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-6">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-sky-200 dark:text-sky-300">
                <Leaf className="h-4 w-4" aria-hidden="true" />
                Station quality · Project impact
              </p>
              <h1 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                ตรวจจุดคัดแยก
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-sky-100 dark:text-sky-200/80">
                บันทึกปริมาณน้ำ ความสะอาด และวัสดุรีไซเคิลในแต่ละจุด
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur sm:p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-sky-100">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-sky-100 dark:text-sky-300">ผู้ตรวจประจำรายการ</p>
                <p className="mt-0.5 max-w-48 truncate text-sm font-bold text-white">
                  {user.display_name || 'เจ้าหน้าที่'}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-5">
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm shadow-slate-200/50 dark:shadow-none sm:p-6 transition-colors">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300">
                <Droplets className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">ข้อมูลการตรวจวัด</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">กรอกผลตรวจของจุดคัดแยก</p>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" aria-live="assertive" className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-bold">บันทึกไม่สำเร็จ</p>
                  <p className="mt-1 leading-5">{errorMsg}</p>
                </div>
              </div>
            )}

            {successMsg && (
              <div role="status" aria-live="polite" className="mb-4 flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/50 p-4 text-sm text-emerald-900 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-bold">ตรวจเรียบร้อยแล้ว</p>
                  <p className="mt-1 leading-5">{successMsg}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="watcher-station" className="mb-1.5 block text-sm leading-5 font-semibold text-slate-700 dark:text-slate-300">
                  1. จุดคัดแยกที่เข้าตรวจ (Station)
                </label>
                <select
                  id="watcher-station"
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-800 dark:text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                >
                  {stations.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="watcher-liquid-liters" className="mb-1.5 block text-sm leading-5 font-semibold text-slate-700 dark:text-slate-300">
                  2. ปริมาณน้ำที่เทแยกได้รวม (ลิตร)
                </label>
                <input
                  id="watcher-liquid-liters"
                  type="number"
                  step="0.1"
                  min="0"
                  inputMode="decimal"
                  placeholder="เช่น 12.5"
                  value={liquidLiters}
                  onChange={(e) => setLiquidLiters(e.target.value)}
                  required
                  className="min-h-12 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-800 dark:text-white transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                />
              </div>

              <fieldset className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                <legend className="px-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  3. น้ำหนักบรรจุภัณฑ์สะอาดที่คัดแยกได้ (กิโลกรัม)
                </legend>

                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3">
                  <div>
                    <label htmlFor="watcher-pet-kg" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">ขวดใส (PET)</label>
                    <input
                      id="watcher-pet-kg"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={petKg}
                      onChange={(e) => setPetKg(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-white transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                    />
                  </div>

                  <div>
                    <label htmlFor="watcher-pp-kg" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">แก้วพลาสติก (PP)</label>
                    <input
                      id="watcher-pp-kg"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={ppKg}
                      onChange={(e) => setPpKg(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-white transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                    />
                  </div>

                  <div className="min-[380px]:col-span-2 sm:col-span-1">
                    <label htmlFor="watcher-aluminum-kg" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">กระป๋อง (Alu)</label>
                    <input
                      id="watcher-aluminum-kg"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={aluminumKg}
                      onChange={(e) => setAluminumKg(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-white transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-200 dark:border-slate-700 pt-3 text-sm">
                  <span className="min-w-0 text-slate-500 dark:text-slate-400">ลดการปล่อยก๊าซเรือนกระจกได้:</span>
                  <output aria-live="polite" className="shrink-0 font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {calculatedCo2.toLocaleString()} kgCO2e
                  </output>
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-1.5 text-sm leading-5 font-semibold text-slate-700 dark:text-slate-300">
                  4. คะแนนความสะอาดและความเรียบร้อยของจุดทิ้ง (1 - 5)
                </legend>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      aria-label={`คะแนน ${score} จาก 5`}
                      aria-pressed={cleanlinessScore === score}
                      onClick={() => setCleanlinessScore(score)}
                      className={`min-h-12 rounded-xl border text-sm font-bold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                        cleanlinessScore === score
                          ? 'bg-sky-700 dark:bg-sky-800 text-white border-sky-700 dark:border-sky-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {score} ★
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="watcher-notes" className="mb-1.5 block text-sm leading-5 font-semibold text-slate-700 dark:text-slate-300">
                  5. หมายเหตุ / ปัญหาที่พบ (ถ้ามี)
                </label>
                <textarea
                  id="watcher-notes"
                  rows={2}
                  placeholder="เช่น ถังน้ำใกล้เต็ม, พบขยะปนเปื้อนเล็กน้อย..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 text-sm text-slate-800 dark:text-white transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-800 dark:bg-sky-900 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-sky-900 dark:hover:bg-sky-800 dark:border dark:border-sky-700/60 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-600 dark:disabled:text-slate-500 disabled:shadow-none"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    กำลังบันทึกผลตรวจ...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    บันทึกผลการตรวจสอบ
                  </>
                )}
              </button>
            </form>
          </section>

          <section aria-labelledby="watcher-history-heading" className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm shadow-slate-200/50 dark:shadow-none sm:p-6 transition-colors">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400">
                  <History className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="watcher-history-heading" className="font-bold text-slate-900 dark:text-white">
                    ประวัติการตรวจ
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">รายการตรวจล่าสุดของทีมงาน</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                ล่าสุด 10 รายการ
              </span>
            </div>

            {loadingAudits ? (
              <div role="status" aria-live="polite" className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-500 dark:text-slate-400">
                <LoaderCircle className="h-6 w-6 animate-spin text-sky-700 dark:text-sky-400" aria-hidden="true" />
                กำลังโหลดประวัติการตรวจ...
              </div>
            ) : auditsError ? (
              <div role="alert" className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-5 py-6 text-center">
                <ClipboardList className="h-8 w-8 text-red-600 dark:text-red-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold text-red-900 dark:text-red-300">โหลดประวัติไม่สำเร็จ</p>
                <p className="mt-1 max-w-sm text-xs leading-5 text-red-800 dark:text-red-400">{auditsError}</p>
                <button
                  type="button"
                  onClick={fetchRecentAudits}
                  disabled={loadingAudits}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white dark:bg-slate-800 px-4 text-sm font-bold text-red-800 dark:text-red-300 shadow-sm ring-1 ring-red-200 dark:ring-red-800/60 transition hover:bg-red-100 dark:hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  ลองโหลดอีกครั้ง
                </button>
              </div>
            ) : recentAudits.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 px-5 py-8 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">
                  <ClipboardList className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-800 dark:text-slate-200">ยังไม่มีประวัติการตรวจ</h3>
                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
                  รายการที่บันทึกสำเร็จจะแสดงที่นี่ พร้อมรายละเอียดปริมาณน้ำและวัสดุรีไซเคิล
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentAudits.map((audit) => {
                  const stationObj = stations.find((s) => s.id === audit.station_id);
                  return (
                    <li
                      key={audit.id}
                      className="space-y-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 p-4 transition hover:border-sky-200 dark:hover:border-sky-800 hover:bg-sky-50/30 dark:hover:bg-sky-950/30"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300">
                            <Recycle className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold leading-5 text-slate-900 dark:text-slate-100">
                              {stationObj ? stationObj.name : `จุดที่ ${audit.station_id}`}
                            </h3>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <History className="h-3.5 w-3.5" aria-hidden="true" />
                              {new Date(audit.created_at).toLocaleDateString('th-TH', {
                                day: 'numeric',
                                month: 'short',
                                year: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300" aria-label={`คะแนนความสะอาด ${audit.cleanliness_score} จาก 5`}>
                          {audit.cleanliness_score} ★
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-700/80 pt-3 text-xs">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <Droplets className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                          <span>น้ำ <strong className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">{audit.liquid_volume_liters} ลิตร</strong></span>
                        </div>
                        <div className="flex items-center justify-end gap-2 text-slate-600 dark:text-slate-400">
                          <Leaf className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                          <span>ลด CO₂ <strong className="font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">{audit.calculated_co2_saved} kg</strong></span>
                        </div>
                      </div>

                      {audit.notes && (
                        <p className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">หมายเหตุ:</span> {audit.notes}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Droplets,
  FileImage,
  LoaderCircle,
  MapPin,
  Moon,
  Recycle,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useDialog } from '@/context/DialogContext';

export default function ScanPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useDialog();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [locationId, setLocationId] = useState('point-1');
  const [estimatedVolume, setEstimatedVolume] = useState('250');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const dropPoints = [
    { id: 'point-1', name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)' },
    { id: 'point-2', name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)' },
    { id: 'point-3', name: 'จุดที่ 3: ลานกิจกรรมหน้าอาคารอำนวยการ' },
  ];

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, router, user]);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    e.target.value = '';
    if (!selectedFile) return;
    if (selectedFile.size > 5 * 1024 * 1024) {
      setErrorMsg('ขนาดไฟล์รูปภาพต้องไม่เกิน 5MB');
      return;
    }
    setErrorMsg('');
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  };

  const calculateNewStreak = (lastActivityDate, currentStreak) => {
    if (!lastActivityDate) return 1;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastDate = new Date(lastActivityDate);
    lastDate.setHours(0, 0, 0, 0);

    const diffTime = today - lastDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return currentStreak || 1;
    } else if (diffDays === 1) {
      return (currentStreak || 0) + 1;
    } else {
      return 1;
    }
  };
  const projectedStreak = calculateNewStreak(user?.last_activity_date, user?.current_streak);
  const pointsOnSubmit = 10 + (projectedStreak >= 3 ? 5 : 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('ไม่พบข้อมูลผู้ใช้งาน กรุณาล็อกอินใหม่');
      return;
    }
    if (!file) {
      setErrorMsg('กรุณาถ่ายรูปหรืออัปโหลดหลักฐานการเทแยกน้ำ');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('waste-logs')
        .upload(fileName, file);

      if (uploadError) throw uploadError;
      const { data: publicUrlData } = supabase.storage
        .from('waste-logs')
        .getPublicUrl(fileName);

      const imageUrl = publicUrlData.publicUrl;
      const basePoints = 10;
      const newStreak = calculateNewStreak(user.last_activity_date, user.current_streak);
      const streakBonus = newStreak >= 3 ? 5 : 0;
      const earnedPoints = basePoints + streakBonus;
      const updatedTotalPoints = (user.total_points || 0) + earnedPoints;
      const updatedLifetimePoints = (user.lifetime_points || 0) + earnedPoints;
      const todayStr = new Date().toISOString().split('T')[0];
      const { error: logError } = await supabase.from('user_logs').insert([
        {
          user_id: user.id,
          location_id: locationId,
          image_url: imageUrl,
          volume_ml: parseInt(estimatedVolume, 10),
          points_earned: earnedPoints,
        },
      ]);

      if (logError) throw logError;

      const { error: updateUserError } = await supabase
        .from('users')
        .update({
          total_points: updatedTotalPoints,
          lifetime_points: updatedLifetimePoints,
          current_streak: newStreak,
          last_activity_date: todayStr,
        })
        .eq('id', user.id);

      if (updateUserError) throw updateUserError;

      if (refreshUser) await refreshUser();
      toast.success(`บันทึกสำเร็จ! คุณได้รับ +${earnedPoints} แต้ม (ทำต่อเนื่อง: ${newStreak} วัน)`);
      router.push('/');
    } catch (err) {
      console.error('Error submitting waste log:', err);
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่');
    } finally {
      setLoading(false);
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

  return (
    <main className="relative min-h-dvh overflow-hidden bg-slate-50 px-3 pb-8 transition-colors duration-300 dark:bg-slate-950 sm:px-6 sm:pb-12 lg:px-8">
      <div className="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl dark:bg-emerald-950/30" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl dark:bg-teal-950/30" />

      <div className="relative mx-auto max-w-5xl pt-3 sm:pt-8">
        <header className="relative overflow-hidden rounded-b-4xl bg-linear-to-br from-emerald-900 via-emerald-800 to-teal-700 px-4 py-5 text-white shadow-xl shadow-emerald-950/10 dark:border dark:border-emerald-900/50 dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 sm:rounded-3xl sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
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
                Zero Liquid Waste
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
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-200 dark:text-emerald-300">
                <Droplets className="h-4 w-4" aria-hidden="true" />
                Make every drop count
              </p>
              <h1 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                บันทึกการเทแยกน้ำ
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100 dark:text-emerald-200/80">
                ส่งหลักฐาน เลือกจุดทิ้ง และรับแต้มสะสมจากกิจกรรมรักษ์โลก
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur sm:p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-300/15 text-amber-200">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-emerald-100 dark:text-emerald-200">แต้มที่ได้รับ</p>
                <p className="text-xl font-extrabold tabular-nums">
                  +{pointsOnSubmit}
                  <span className="ml-1 text-xs font-semibold text-emerald-100 dark:text-emerald-200">แต้ม</span>
                </p>
              </div>
            </div>
          </div>
        </header>

        {errorMsg && (
          <div
            className="mt-5 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
            role="alert"
            aria-live="assertive"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
              <p className="leading-6">{errorMsg}</p>
            </div>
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

        <form
          onSubmit={handleSubmit}
          aria-busy={loading}
          className="mt-4 space-y-4 sm:mt-6 sm:space-y-5"
        >
          <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <section
              aria-labelledby="evidence-heading"
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/50 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    ขั้นตอนที่ 1
                  </p>
                  <h2 id="evidence-heading" className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                    เพิ่มรูปหลักฐาน
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    ถ่ายภาพภาชนะหลังเทน้ำออกแล้ว
                  </p>
                </div>
              </div>

              {previewUrl ? (
                <div className="space-y-4">
                  <div className="relative aspect-4/3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    <Image
                      src={previewUrl}
                      alt="ตัวอย่างรูปหลักฐานการเทแยกน้ำ"
                      fill
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      unoptimized
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileImage className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      <span className="break-all text-xs font-medium leading-5 text-slate-700 dark:text-slate-200">
                        {file.name}
                      </span>
                    </div>
                    <div className="relative shrink-0">
                      <input
                        id="evidence-image"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className="peer sr-only"
                        aria-describedby="evidence-help"
                      />
                      <label
                        htmlFor="evidence-image"
                        className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        เปลี่ยนรูป
                      </label>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <input
                    id="evidence-image"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="peer sr-only"
                    aria-describedby="evidence-help"
                  />
                  <label
                    htmlFor="evidence-image"
                    className="flex min-h-52 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 px-4 py-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/25 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40 sm:min-h-64 sm:px-5 sm:py-8"
                  >
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-400">
                      <Camera className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span className="mt-4 text-sm font-bold text-slate-800 dark:text-slate-100 sm:text-base">
                      แตะเพื่อถ่ายรูปหรือเลือกรูปภาพ
                    </span>
                    <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      JPG หรือ PNG · ขนาดไม่เกิน 5MB
                    </span>
                  </label>
                </div>
              )}
              <p id="evidence-help" className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                ใช้ภาพที่เห็นภาชนะและจุดเทแยกน้ำได้ชัดเจน
              </p>
            </section>

            <div className="space-y-5">
              <section
                aria-labelledby="location-heading"
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/50 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6"
              >
                <div className="mb-4 flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      ขั้นตอนที่ 2
                    </p>
                    <h2 id="location-heading" className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                      เลือกจุดเทแยกน้ำ
                    </h2>
                  </div>
                </div>
                <label htmlFor="drop-point" className="sr-only">
                  จุดเทแยกน้ำ
                </label>
                <select
                  id="drop-point"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-emerald-500 dark:focus:bg-slate-800"
                >
                  {dropPoints.map((point) => (
                    <option key={point.id} value={point.id}>
                      {point.name}
                    </option>
                  ))}
                </select>
              </section>

              <section
                aria-labelledby="volume-heading"
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/50 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6"
              >
                <div className="mb-4 flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      ขั้นตอนที่ 3
                    </p>
                    <h2 id="volume-heading" className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                      ปริมาณน้ำโดยประมาณ
                    </h2>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'น้อย', volume: '~100 ml', value: '100' },
                    { label: 'ปานกลาง', volume: '~250 ml', value: '250' },
                    { label: 'มาก', volume: '~500 ml', value: '500' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={estimatedVolume === option.value}
                      onClick={() => setEstimatedVolume(option.value)}
                      className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-1.5 text-center transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        estimatedVolume === option.value
                          ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm dark:border-emerald-700 dark:bg-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className="text-xs font-bold">{option.label}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          estimatedVolume === option.value
                            ? 'text-emerald-100 dark:text-emerald-200'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {option.volume}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm shadow-slate-200/40 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  รับ {pointsOnSubmit} แต้มจากรายการนี้
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  โบนัสต่อเนื่องรวมอยู่ในคะแนนที่แสดงแล้ว
                </p>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !file}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-700/15 transition hover:bg-emerald-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none dark:border dark:border-emerald-700/60 dark:bg-emerald-900 dark:hover:bg-emerald-800 dark:disabled:border-transparent dark:disabled:bg-slate-800 dark:disabled:text-slate-500 sm:w-auto sm:min-w-56"
            >
              {loading ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                  กำลังบันทึกข้อมูล...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ยืนยันการเทแยกน้ำ
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
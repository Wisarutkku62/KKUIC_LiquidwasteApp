'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Leaf,
  Loader2,
  LockKeyhole,
  LogIn,
  Mail,
  Moon,
  Recycle,
  Send,
  ShieldCheck,
  Sun,
  UserPlus,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, register, resetPassword } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('user');
  const [watcherEmail, setWatcherEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [needStaffPasscode, setNeedStaffPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const errorSummaryRef = useRef(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMsg('');
    setFieldErrors({});
    setSuccessMsg('');
    setOtpSentMsg('');
    setPassword('');
    setConfirmPassword('');
    setRole('user');
    setWatcherEmail('');
    setPasscode('');
    setNeedStaffPasscode(false);
  };

  const handleSendOtp = async () => {
    setErrorMsg('');
    setOtpSentMsg('');
    setFieldErrors((prev) => ({ ...prev, 'watcher-email': undefined }));

    if (!watcherEmail.trim() || !watcherEmail.includes('@')) {
      setFieldErrors((prev) => ({
        ...prev,
        'watcher-email': 'กรุณากรอกอีเมลให้ถูกต้องก่อนกดรับรหัส OTP',
      }));
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch('/api/send-watcher-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: watcherEmail }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'ส่งรหัส OTP ไม่สำเร็จ');
      }

      setOtpSentMsg(data.message);
      setOtpCooldown(60);
    } catch (err) {
      setErrorMsg(err.message);
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});
    setSuccessMsg('');

    const validationErrors = {};
    if (!username.trim()) {
      validationErrors.username = 'กรุณากรอกรหัสนักศึกษา หรือ ชื่อผู้ใช้งาน';
    }

    if (!password) {
      validationErrors.password =
        mode === 'forgot' ? 'กรุณากรอกรหัสผ่านใหม่' : 'กรุณากรอกรหัสผ่าน';
    } else if (mode !== 'login' && password.length < 4) {
      validationErrors.password =
        mode === 'forgot'
          ? 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร'
          : 'รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร';
    }

    if (mode === 'register' && !displayName.trim()) {
      validationErrors['display-name'] =
        'กรุณากรอกชื่อ-นามสกุล หรือชื่อที่ต้องการแสดง';
    } else if (mode === 'forgot' && !displayName.trim()) {
      validationErrors['display-name'] =
        'กรุณากรอกชื่อ-นามสกุลที่เคยลงทะเบียนไว้เพื่อยืนยันตัวตน';
    }

    if (mode !== 'login' && password && password !== confirmPassword) {
      validationErrors['confirm-password'] =
        mode === 'forgot'
          ? 'รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน'
          : 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน';
    }

    if (mode === 'register' && role === 'watcher' && !passcode.trim()) {
      validationErrors['staff-passcode'] = 'กรุณากรอกรหัส OTP ที่ได้รับทางอีเมล';
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      const errorMessages = Object.values(validationErrors);
      setErrorMsg(
        errorMessages.length === 1
          ? errorMessages[0]
          : 'กรุณาตรวจสอบข้อมูลที่กรอกให้ถูกต้อง'
      );
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedInUser = await login(username, password);

        if (loggedInUser.role === 'watcher') {
          router.push('/watcher');
        } else if (loggedInUser.role === 'admin') {
          router.push('/dashboard');
        } else {
          router.push('/');
        }
      } else if (mode === 'register') {
        const safeRole = role === 'watcher' ? 'watcher' : 'user';

        await register({
          username,
          password,
          displayName,
          role: safeRole,
          passcode: safeRole === 'watcher' ? passcode : '',
        });

        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setRole('user');
        setWatcherEmail('');
        setPasscode('');
        setOtpSentMsg('');
        setSuccessMsg('สมัครสมาชิกเรียบร้อยแล้ว! กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบ');
      } else if (mode === 'forgot') {
        await resetPassword({
          username,
          displayName,
          newPassword: password,
          passcode,
        });

        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setPasscode('');
        setNeedStaffPasscode(false);
        setSuccessMsg('เปลี่ยนรหัสผ่านสำเร็จ! กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่');
      }
    } catch (err) {
      setErrorMsg(err.message);
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
      if (err.message.includes('รหัสยืนยัน') || err.message.includes('รหัสเชิญ')) {
        setNeedStaffPasscode(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-base font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800 sm:text-sm';
  const inputClassFor = (field) =>
    `${inputClass} ${
      fieldErrors[field]
        ? 'border-red-400 bg-red-50/50 focus:border-red-500 focus:ring-red-500/10 dark:border-red-800 dark:bg-red-950/30 dark:focus:border-red-500'
        : ''
    }`;

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 px-4 py-6 transition-colors duration-300 dark:bg-slate-950 sm:px-6 sm:py-10 lg:grid lg:place-items-center">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl dark:bg-emerald-950/30" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl dark:bg-teal-950/30" />

      <div className="relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-4xl border border-white bg-white shadow-2xl shadow-emerald-950/10 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50 lg:min-h-170 lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-emerald-900 via-emerald-800 to-teal-700 p-10 text-white dark:border-r dark:border-emerald-900/50 dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 lg:flex xl:p-12">
          <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-12 top-36 h-48 w-48 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-emerald-400/10 blur-2xl" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-white/10">
                <Droplets className="h-6 w-6 text-emerald-100" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold tracking-tight">Waste Liquid App</p>
                <p className="text-xs text-emerald-200 dark:text-emerald-300">Zero Liquid Waste</p>
              </div>
            </div>

            <div className="mt-20 max-w-sm">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100">
                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                เริ่มต้นการเปลี่ยนแปลงได้ทุกวัน
              </p>
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
                แยกวันนี้
                <br />
                เพื่อโลกที่ดีขึ้น
              </h2>
              <p className="mt-5 text-sm leading-7 text-emerald-100/90 dark:text-emerald-200/80">
                บันทึกการเทแยกน้ำ สะสมแต้ม และติดตามผลลัพธ์ของการร่วมกันลดขยะ
              </p>
            </div>
          </div>

          <div className="relative space-y-3">
            {[
              { icon: Recycle, label: 'จัดการขยะอย่างถูกวิธี' },
              { icon: CheckCircle2, label: 'ติดตามผลกระทบได้แบบเรียลไทม์' },
              { icon: ShieldCheck, label: 'บัญชีผู้ใช้แยกตามบทบาท' },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.label} className="flex items-center gap-3 text-sm text-emerald-50">
                  <Icon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  {feature.label}
                </div>
              );
            })}
            <p className="pt-4 text-[11px] text-emerald-200/70">
              ระบบจัดการขยะและการเทแยกน้ำก่อนทิ้ง
            </p>
          </div>
        </aside>

        <section className="relative px-5 py-7 sm:px-9 sm:py-9 lg:px-11 lg:py-12">
          <div className="mb-7 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
                <Droplets className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold tracking-tight text-slate-900 dark:text-white">Waste Liquid App</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Zero Liquid Waste</p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              title={theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
              className="ml-auto inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mb-6">
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                กลับเข้าสู่ระบบ
              </button>
            )}
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
              {mode === 'login'
                ? 'ยินดีต้อนรับกลับ'
                : mode === 'register'
                ? 'เริ่มต้นใช้งาน'
                : 'กู้คืนการเข้าถึง'}
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {mode === 'login'
                ? 'เข้าสู่ระบบ'
                : mode === 'register'
                ? 'สร้างบัญชีใหม่'
                : 'ตั้งรหัสผ่านใหม่'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'เข้าสู่ระบบเพื่อบันทึกกิจกรรมและติดตามคะแนนของคุณ'
                : mode === 'register'
                ? 'กรอกข้อมูลเพื่อเข้าร่วมโครงการ Zero Liquid Waste'
                : 'ยืนยันข้อมูลบัญชีเพื่อเปลี่ยนรหัสผ่าน'}
            </p>
          </div>

          {mode !== 'forgot' && (
            <div
              className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800"
              role="group"
              aria-label="เลือกการเข้าสู่ระบบหรือสมัครสมาชิก"
            >
              <button
                type="button"
                aria-pressed={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-11 rounded-xl px-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  mode === 'login'
                    ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                aria-pressed={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-11 rounded-xl px-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  mode === 'register'
                    ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                สมัครสมาชิก
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-red-600 dark:text-red-400" aria-hidden="true">
                *
              </span>{' '}
              จำเป็นต้องกรอก
            </p>

            {successMsg && (
              <div
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300"
                role="status"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                aria-labelledby="login-error-heading"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 focus:outline-2 focus:outline-offset-2 focus:outline-red-600 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
                role="alert"
              >
                <p id="login-error-heading">{errorMsg}</p>
                {Object.keys(fieldErrors).filter((k) => fieldErrors[k]).length > 1 && (
                  <ul className="mt-2 list-inside list-disc space-y-1">
                    {Object.entries(fieldErrors)
                      .filter(([, message]) => Boolean(message))
                      .map(([field, message]) => (
                        <li key={field}>
                          <a
                            href={`#${field}`}
                            className="underline underline-offset-2 hover:text-red-900 dark:hover:text-red-200"
                          >
                            {message}
                          </a>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                รหัสนักศึกษา / ชื่อบัญชีผู้ใช้{' '}
                <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                aria-invalid={Boolean(fieldErrors.username)}
                aria-describedby={fieldErrors.username ? 'username-error' : undefined}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="เช่น 663020123-4 หรือ watcher01"
                className={inputClassFor('username')}
              />
              {fieldErrors.username && (
                <p id="username-error" className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                  {fieldErrors.username}
                </p>
              )}
            </div>

            {(mode === 'register' || mode === 'forgot') && (
              <div>
                <label
                  htmlFor="display-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  {mode === 'forgot'
                    ? 'ชื่อ-นามสกุลที่เคยลงทะเบียนไว้ (เพื่อยืนยันตัวตน)'
                    : 'ชื่อ-นามสกุลที่ต้องการแสดง'}{' '}
                  <span className="text-red-600 dark:text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="display-name"
                  type="text"
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors['display-name'])}
                  aria-describedby={
                    fieldErrors['display-name'] ? 'display-name-error' : undefined
                  }
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="เช่น สมชาย ใจดี"
                  className={inputClassFor('display-name')}
                />
                {fieldErrors['display-name'] && (
                  <p id="display-name-error" className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                    {fieldErrors['display-name']}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                {mode === 'forgot' ? 'รหัสผ่านใหม่' : 'รหัสผ่าน'}{' '}
                <span className="text-red-600 dark:text-red-400" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'login'
                      ? 'กรอกรหัสผ่านของคุณ'
                      : 'ตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร'
                  }
                  className={`${inputClassFor('password')} pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 inline-flex min-h-10 -translate-y-1/2 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                  {showPassword ? 'ซ่อน' : 'แสดง'}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                  {fieldErrors.password}
                </p>
              )}

              {mode === 'login' && (
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="rounded-md text-sm font-semibold text-emerald-700 transition hover:text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    ลืมรหัสผ่าน?
                  </button>
                </div>
              )}
            </div>

            {(mode === 'register' || mode === 'forgot') && (
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  {mode === 'forgot' ? 'ยืนยันรหัสผ่านใหม่' : 'ยืนยันรหัสผ่าน'}{' '}
                  <span className="text-red-600 dark:text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors['confirm-password'])}
                  aria-describedby={
                    fieldErrors['confirm-password'] ? 'confirm-password-error' : undefined
                  }
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านอีกครั้ง"
                  className={inputClassFor('confirm-password')}
                />
                {fieldErrors['confirm-password'] && (
                  <p
                    id="confirm-password-error"
                    className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-400"
                  >
                    {fieldErrors['confirm-password']}
                  </p>
                )}
              </div>
            )}

            {mode === 'register' && (
              <fieldset>
                <legend className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  เลือกตำแหน่งผู้ใช้งาน
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'user', label: 'นักศึกษา', Icon: GraduationCap },
                    { id: 'watcher', label: 'ผู้ตรวจจุด', Icon: Eye },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={role === id}
                      onClick={() => setRole(id)}
                      className={`flex min-h-19 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        role === id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-600'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="text-xs font-semibold">{label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {((mode === 'register' && role === 'watcher') ||
              (mode === 'forgot' && needStaffPasscode)) && (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/70 dark:bg-amber-950/40">
                <div>
                  <label
                    htmlFor="watcher-email"
                    className="mb-1.5 block text-sm font-semibold text-amber-900 dark:text-amber-300"
                  >
                    อีเมลสถาบันสำหรับรับรหัส OTP{' '}
                    <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Mail
                        className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <input
                        id="watcher-email"
                        type="email"
                        autoComplete="email"
                        value={watcherEmail}
                        onChange={(e) => setWatcherEmail(e.target.value)}
                        placeholder="example@kkumail.com"
                        className="w-full rounded-xl border border-amber-300 bg-white py-3 pl-10 pr-3 text-sm font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 dark:border-amber-800/80 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp || otpCooldown > 0}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white transition hover:bg-amber-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-400 dark:bg-amber-700 dark:hover:bg-amber-600 dark:disabled:bg-slate-700"
                    >
                      {sendingOtp ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {otpCooldown > 0 ? `ส่งใหม่ (${otpCooldown}s)` : 'ขอรหัส OTP'}
                    </button>
                  </div>
                  {fieldErrors['watcher-email'] && (
                    <p className="mt-1 text-xs font-medium text-red-700 dark:text-red-400">
                      {fieldErrors['watcher-email']}
                    </p>
                  )}
                  {otpSentMsg && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {otpSentMsg}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="staff-passcode"
                    className="mb-1.5 block text-sm font-semibold text-amber-900 dark:text-amber-300"
                  >
                    รหัส OTP ที่ได้รับทางอีเมล{' '}
                    <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <input
                      id="staff-passcode"
                      type="text"
                      autoComplete="off"
                      aria-invalid={Boolean(fieldErrors['staff-passcode'])}
                      aria-describedby={
                        fieldErrors['staff-passcode'] ? 'staff-passcode-error' : undefined
                      }
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                      placeholder="เช่น WCH-123456"
                      className="w-full rounded-xl border border-amber-300 bg-white py-3 pl-10 pr-4 text-base font-medium uppercase tracking-wider text-slate-900 outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 dark:border-amber-800/80 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 sm:text-sm"
                    />
                  </div>
                  {fieldErrors['staff-passcode'] && (
                    <p
                      id="staff-passcode-error"
                      className="mt-1 text-xs font-medium text-red-700 dark:text-red-400"
                    >
                      {fieldErrors['staff-passcode']}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs leading-5 text-amber-800 dark:text-amber-400">
                    รหัส OTP มีอายุ 10 นาที และใช้ได้เพียง 1 ครั้งต่อการสมัคร
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/15 transition hover:bg-emerald-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none dark:border dark:border-emerald-700/60 dark:bg-emerald-900 dark:hover:bg-emerald-800 dark:disabled:border-transparent dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  กำลังดำเนินการ...
                </>
              ) : (
                <>
                  {mode === 'login' ? (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  ) : mode === 'register' ? (
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  )}
                  {mode === 'login'
                    ? 'เข้าสู่ระบบ'
                    : mode === 'register'
                    ? 'ยืนยันการสมัครสมาชิก'
                    : 'บันทึกรหัสผ่านใหม่'}
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
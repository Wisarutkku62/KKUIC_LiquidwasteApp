'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login, register, resetPassword } = useAuth();
  const [mode, setMode] = useState('login'); 
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('user'); 
  const [passcode, setPasscode] = useState('');
  const [needStaffPasscode, setNeedStaffPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMsg('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
    setPasscode('');
    setNeedStaffPasscode(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!username.trim()) {
      setErrorMsg('กรุณากรอกรหัสนักศึกษา หรือ ชื่อผู้ใช้งาน');
      return;
    }

    if (!password) {
      setErrorMsg(mode === 'forgot' ? 'กรุณากรอกรหัสผ่านใหม่' : 'กรุณากรอกรหัสผ่าน');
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
        if (!displayName.trim()) {
          throw new Error('กรุณากรอกชื่อ-นามสกุล หรือชื่อที่ต้องการแสดง');
        }
        if (password.length < 4) {
          throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
        }
        if (password !== confirmPassword) {
          throw new Error('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
        }

        await register({
          username,
          password,
          displayName,
          role,
          passcode,
        });

        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setPasscode('');
        setSuccessMsg('สมัครสมาชิกเรียบร้อยแล้ว! กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบ');
      } else if (mode === 'forgot') {
        if (!displayName.trim()) {
          throw new Error('กรุณากรอกชื่อ-นามสกุลที่เคยลงทะเบียนไว้เพื่อยืนยันตัวตน');
        }
        if (password.length < 4) {
          throw new Error('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
        }
        if (password !== confirmPassword) {
          throw new Error('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
        }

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
      if (err.message.includes('รหัสยืนยันตำแหน่ง')) {
        setNeedStaffPasscode(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {/* ส่วนหัว */}
        <div className="bg-emerald-600 p-6 text-center text-white">
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-2xl">
            💧
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">Waste Liquid App</h1>
          <p className="text-emerald-100 text-xs mt-1">
            ระบบจัดการขยะและการเทแยกน้ำก่อนทิ้ง
          </p>
        </div>

        {mode !== 'forgot' ? (
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 m-4 rounded-2xl">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2.5 text-xs font-bold rounded-xl transition ${
                mode === 'login'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2.5 text-xs font-bold rounded-xl transition ${
                mode === 'register'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              สมัครสมาชิกใหม่
            </button>
          </div>
        ) : (
          <div className="px-6 pt-5 pb-2 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-800">ตั้งรหัสผ่านใหม่</h2>
              <p className="text-xs text-slate-500">ยืนยันข้อมูลบัญชีเพื่อเปลี่ยนรหัสผ่าน</p>
            </div>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="text-xs font-bold text-emerald-600 hover:underline"
            >
              &larr; กลับเข้าสู่ระบบ
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="px-6 pb-8 pt-2 space-y-4">
          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold flex items-center gap-2">
              <span className="text-base">✅</span>
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              รหัสนักศึกษา / ชื่อบัญชีผู้ใช้ (Username)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="เช่น 663020123-4 หรือ admin01"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {(mode === 'register' || mode === 'forgot') && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {mode === 'forgot'
                  ? 'ชื่อ-นามสกุลที่เคยลงทะเบียนไว้ (เพื่อยืนยันตัวตน)'
                  : 'ชื่อ-นามสกุล (ที่จะแสดงบนระบบ)'}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="เช่น สมชาย ใจดี"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                {mode === 'forgot' ? 'รหัสผ่านใหม่ (New Password)' : 'รหัสผ่าน (Password)'}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  ลืมรหัสผ่าน?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'login'
                    ? 'กรอกรหัสผ่านของคุณ'
                    : 'ตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร'
                }
                className="w-full px-4 py-3 pr-16 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                {showPassword ? 'ซ่อน' : 'แสดง'}
              </button>
            </div>
          </div>

          {(mode === 'register' || mode === 'forgot') && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {mode === 'forgot' ? 'ยืนยันรหัสผ่านใหม่' : 'ยืนยันรหัสผ่าน (Confirm Password)'}
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="กรอกรหัสผ่านอีกครั้ง"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                เลือกตำแหน่งผู้ใช้งาน
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'user', label: 'นักศึกษา', icon: '🎓' },
                  { id: 'watcher', label: 'ผู้ตรวจจุด', icon: '🔍' },
                  { id: 'admin', label: 'แอดมิน', icon: '🛡️' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`p-3 rounded-xl border text-center transition ${
                      role === item.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 font-bold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-lg mb-1">{item.icon}</div>
                    <div className="text-xs">{item.label}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {((mode === 'register' && (role === 'watcher' || role === 'admin')) ||
            (mode === 'forgot' && needStaffPasscode)) && (
            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl space-y-1.5">
              <label className="block text-xs font-bold text-amber-800">
                รหัสยืนยันตำแหน่งเจ้าหน้าที่ (Watcher / Admin)
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="กรอกรหัสยืนยันสิทธิ์จากทีมงาน"
                className="w-full px-3.5 py-2.5 bg-white rounded-lg border border-amber-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[11px] text-amber-700">
                * สำหรับทดสอบ: ผู้ตรวจใช้ <code className="font-bold">WATCHER2026</code> / แอดมินใช้{' '}
                <code className="font-bold">ADMIN2026</code>
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-sm rounded-xl shadow-md transition mt-2"
          >
            {submitting
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
              ? 'เข้าสู่ระบบ'
              : mode === 'register'
              ? 'ยืนยันการสมัครสมาชิก'
              : 'บันทึกรหัสผ่านใหม่'}
          </button>
        </form>
      </div>
    </div>
  );
}
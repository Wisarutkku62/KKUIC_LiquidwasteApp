'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); 
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('user'); 
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim()) {
      setErrorMsg('กรุณากรอกรหัสนักศึกษา หรือ ชื่อผู้ใช้งาน');
      return;
    }

    setSubmitting(true);
    try {
      let loggedInUser;

      if (mode === 'login') {
        loggedInUser = await login(username);
      } else {
        if (!displayName.trim()) {
          throw new Error('กรุณากรอกชื่อ-นามสกุล หรือชื่อที่ต้องการแสดง');
        }
        loggedInUser = await register({
          username,
          displayName,
          role,
          passcode,
        });
      }

      if (loggedInUser.role === 'watcher') {
        router.push('/watcher');
      } else if (loggedInUser.role === 'admin') {
        router.push('/dashboard');
      } else {
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(err.message);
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

        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 m-4 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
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
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-2.5 text-xs font-bold rounded-xl transition ${
              mode === 'register'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            สมัครสมาชิกใหม่
          </button>
        </div>

        {/* ฟอร์ม */}
        <form onSubmit={handleSubmit} className="px-6 pb-8 space-y-4">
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
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ชื่อ-นามสกุล (ที่จะแสดงบนระบบ)
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="เช่น สมชาย ใจดี"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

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

              {(role === 'watcher' || role === 'admin') && (
                <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl space-y-1.5">
                  <label className="block text-xs font-bold text-amber-800">
                    รหัสยืนยันตำแหน่ง ({role === 'watcher' ? 'ผู้ตรวจจุด' : 'แอดมิน'})
                  </label>
                  <input
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="กรอกรหัสยืนยันสิทธิ์จากทีมงาน"
                    className="w-full px-3.5 py-2.5 bg-white rounded-lg border border-amber-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <p className="text-[11px] text-amber-700">
                    * สำหรับทดสอบ: ผู้ตรวจใช้ <code className="font-bold">WATCHER2026</code> / แอดมินใช้ <code className="font-bold">ADMIN2026</code>
                  </p>
                </div>
              )}
            </>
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
              : 'ยืนยันการสมัครสมาชิก'}
          </button>
        </form>
      </div>
    </div>
  );
}
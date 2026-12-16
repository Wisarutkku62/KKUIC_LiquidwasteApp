'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LogoutButton({ className = '' }) {
  const [showModal, setShowModal] = useState(false);
  const { logout } = useAuth();
  const router = useRouter();

  const handleConfirmLogout = async () => {
    setShowModal(false);
    await logout();
    router.push('/login');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={className || 'px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 rounded-lg transition'}
      >
        ออกจากระบบ
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">ยืนยันการออกจากระบบ</h3>
            <p className="mt-2 text-sm text-slate-300">
              คุณต้องการออกจากระบบใช่หรือไม่? หากออกแล้วจะต้องเข้าสู่ระบบใหม่อีกครั้ง
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-500 rounded-xl transition"
              >
                ออกจากระบบ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
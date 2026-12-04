'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function ScanPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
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
  }, [authLoading, user]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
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
      alert(`บันทึกสำเร็จ! คุณได้รับ +${earnedPoints} แต้ม (ทำต่อเนื่อง: ${newStreak} วัน)`);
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-slate-500 text-sm">
        กำลังตรวจสอบข้อมูลผู้ใช้งาน...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-20">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="text-slate-500 hover:text-slate-800 text-sm font-medium"
          >
            &larr; กลับหน้าหลัก
          </button>
          <h1 className="text-lg font-bold text-slate-800">บันทึกการเทแยกน้ำ</h1>
          <div className="w-12"></div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              1. ถ่ายรูปหลักฐานการเทน้ำออกจากภาชนะ
            </label>
            <div className="relative border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-xl p-4 text-center hover:bg-emerald-50 transition">
              {previewUrl ? (
                <div className="space-y-3">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-56 mx-auto rounded-lg object-cover shadow-sm"
                  />
                  <label className="inline-block px-4 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 cursor-pointer shadow-sm">
                    เปลี่ยนรูปภาพ
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : (
                <label className="cursor-pointer block py-6">
                  <div className="text-emerald-600 font-semibold mb-1">
                    + แตะเพื่อเปิดกล้องถ่ายรูป หรือเลือกรูปภาพ
                  </div>
                  <p className="text-xs text-slate-500">รองรับไฟล์ JPG, PNG (ไม่เกิน 5MB)</p>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              2. เลือกจุดเทแยกน้ำ
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {dropPoints.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              3. ปริมาณน้ำที่เทแยกโดยประมาณ
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'น้อย (~100 ml)', value: '100' },
                { label: 'ปานกลาง (~250 ml)', value: '250' },
                { label: 'มาก (~500 ml)', value: '500' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setEstimatedVolume(option.value)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition ${
                    estimatedVolume === option.value
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !file}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition"
          >
            {loading ? 'กำลังบันทึกข้อมูล...' : 'ยืนยันการเทแยกน้ำ (+10 แต้ม)'}
          </button>
        </form>
      </div>
    </div>
  );
}
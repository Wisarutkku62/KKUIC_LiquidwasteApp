'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function WatcherAuditPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [stationId, setStationId] = useState(1);
  const [liquidLiters, setLiquidLiters] = useState('');
  const [petKg, setPetKg] = useState('');
  const [ppKg, setPpKg] = useState('');
  const [aluminumKg, setAluminumKg] = useState('');
  const [cleanlinessScore, setCleanlinessScore] = useState(5);
  const [notes, setNotes] = useState('');
  const [recentAudits, setRecentAudits] = useState([]);
  const [loadingAudits, setLoadingAudits] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const stations = [
    { id: 1, name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)' },
    { id: 2, name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)' },
  ];

  const hasAccess = user?.role === 'watcher' || user?.role === 'admin';

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (hasAccess) {
      fetchRecentAudits();
    }
  }, [authLoading, user, hasAccess]);

  const fetchRecentAudits = async () => {
    setLoadingAudits(true);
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
    } finally {
      setLoadingAudits(false);
    }
  };

  const calculatedCo2 = useMemo(() => {
    const pet = parseFloat(petKg) || 0;
    const pp = parseFloat(ppKg) || 0;
    const alu = parseFloat(aluminumKg) || 0;
    const total = pet * 1.03 + pp * 1.01 + alu * 9.13;
    return Number(total.toFixed(2));
  }, [petKg, ppKg, aluminumKg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('ไม่พบข้อมูลผู้ใช้งาน กรุณาล็อกอินใหม่');
      return;
    }

    setLoading(true);
    setErrorMsg('');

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

      alert(`บันทึกผลตรวจจุดที่ ${stationId} สำเร็จ! (ลดคาร์บอนได้ ${calculatedCo2} kgCO2e)`);

      setLiquidLiters('');
      setPetKg('');
      setPpKg('');
      setAluminumKg('');
      setCleanlinessScore(5);
      setNotes('');
      await fetchRecentAudits();
    } catch (err) {
      console.error('Error saving watcher audit:', err?.message);
      setErrorMsg(`บันทึกไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-slate-500 text-sm">
        กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl p-6 text-center shadow-sm border border-slate-100">
          <div className="text-3xl mb-3">🔒</div>
          <h2 className="font-bold text-slate-800 text-base mb-1">เฉพาะทีมงาน Watcher</h2>
          <p className="text-xs text-slate-500 mb-5">
            บัญชีของคุณ (สิทธิ์: {user.role || 'user'}) ไม่มีสิทธิ์เข้าถึงหน้าบันทึกการตรวจจุดทิ้งขยะ
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="w-full py-2.5 bg-slate-800 text-white text-xs font-bold rounded-xl"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-20">
      <div className="max-w-md mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-slate-500 hover:text-slate-800 text-sm font-medium"
            >
              &larr; กลับหน้าหลัก
            </button>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-1 rounded-full font-bold">
              Watcher Audit
            </span>
          </div>

          <h1 className="text-lg font-bold text-slate-800 mb-1">บันทึกผลตรวจจุดคัดแยก</h1>
          <p className="text-xs text-slate-500 mb-5">
            ผู้ตรวจ: <span className="font-semibold text-slate-700">{user.display_name || 'เจ้าหน้าที่'}</span>
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                1. จุดคัดแยกที่เข้าตรวจ (Station)
              </label>
              <select
                value={stationId}
                onChange={(e) => setStationId(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {stations.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                2. ปริมาณน้ำที่เทแยกได้รวม (ลิตร)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="เช่น 12.5"
                value={liquidLiters}
                onChange={(e) => setLiquidLiters(e.target.value)}
                required
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                3. น้ำหนักบรรจุภัณฑ์สะอาดที่คัดแยกได้ (กิโลกรัม)
              </label>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="block text-[11px] text-slate-500 mb-1">ขวดใส (PET)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={petKg}
                    onChange={(e) => setPetKg(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm text-center"
                  />
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 mb-1">แก้วพลาสติก (PP)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={ppKg}
                    onChange={(e) => setPpKg(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm text-center"
                  />
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 mb-1">กระป๋อง (Alu)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={aluminumKg}
                    onChange={(e) => setAluminumKg(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm text-center"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-500">ลดการปล่อยก๊าซเรือนกระจกได้:</span>
                <span className="font-extrabold text-emerald-600">
                  {calculatedCo2.toLocaleString()} kgCO2e
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                4. คะแนนความสะอาดและความเรียบร้อยของจุดทิ้ง (1 - 5)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setCleanlinessScore(score)}
                    className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                      cleanlinessScore === score
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {score} ★
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                5. หมายเหตุ / ปัญหาที่พบ (ถ้ามี)
              </label>
              <textarea
                rows={2}
                placeholder="เช่น ถังน้ำใกล้เต็ม, พบขยะปนเปื้อนเล็กน้อย..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition"
            >
              {loading ? 'กำลังบันทึกผลตรวจ...' : 'บันทึกผลการตรวจสอบ'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-800">ประวัติการตรวจล่าสุด</h2>
            <span className="text-xs text-slate-400">10 รายการล่าสุด</span>
          </div>

          {loadingAudits ? (
            <p className="text-center py-6 text-xs text-slate-400">กำลังโหลดข้อมูล...</p>
          ) : recentAudits.length === 0 ? (
            <p className="text-center py-6 text-xs text-slate-400">ยังไม่มีประวัติการบันทึกผลตรวจ</p>
          ) : (
            <div className="space-y-3">
              {recentAudits.map((audit) => {
                const stationObj = stations.find((s) => s.id === audit.station_id);
                return (
                  <div
                    key={audit.id}
                    className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-slate-800">
                          {stationObj ? stationObj.name : `จุดที่ ${audit.station_id}`}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(audit.created_at).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[11px] font-bold flex-shrink-0">
                        {audit.cleanliness_score} ★
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                      <div className="text-slate-600">
                        น้ำที่แยกได้: <span className="font-bold text-sky-700">{audit.liquid_volume_liters} ลิตร</span>
                      </div>
                      <div className="text-right text-slate-600">
                        ลด CO2: <span className="font-bold text-emerald-600">{audit.calculated_co2_saved} kg</span>
                      </div>
                    </div>

                    {audit.notes && (
                      <p className="text-[11px] text-slate-500 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                        หมายเหตุ: {audit.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
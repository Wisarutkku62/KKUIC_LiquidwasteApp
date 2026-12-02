'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext'

export default function WatcherAuditPage(){
    const router = useRouter();
    const { user } = useUser();
    const [stationId, setStationId] = useState(1);
    const [liquidLiters, setLiquidLiters] = useState('');
    const [petKg, setPetKg] = useState('');
    const [ppKg, setPpKg] = useState('');
    const [aluminumKg, setAluminumKg] = useState('');
    const [cleanlinessScore, setCleanlinessScore] = useState(5);
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const stations = [
    { id: 1, name: 'Point1' },
    { id: 2, name: 'Point2' },
    { id: 3, name: 'Point3' },
  ];

    const calculatedCo2 = useMemo(() => {
    const pet = parseFloat(petKg) || 0;
    const pp = parseFloat(ppKg) || 0;
    const alu = parseFloat(aluminumKg) || 0;
    const total = pet * 1.03 + pp * 1.01 + alu * 9.13;
    return Number(total.toFixed(2));
  }, [petKg, ppKg, aluminumKg]);
  const hasAccess = user?.role === 'watcher' || user?.role === 'admin';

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
        watcher_line_id: user.line_user_id || user.id,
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

    } catch (err) {
      console.error('Error saving watcher audit:', err?.message);
      setErrorMsg(`บันทึกไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  };
  if (user && !hasAccess) {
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
}
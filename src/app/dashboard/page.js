'use.client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
    });

    const [loading, setloading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchSummaryStats();
}, []);

const fetchSummaryStats = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data: auditsData, error: auditsError } = await supabase
        .from('watcher_audits')
        .select('liquid_volume_liters, calculated_co2_saved, clean_pet_kg, clean_pp_kg, clean_aluminum_kg, cleanliness_score');

      if (auditsError) throw auditsError;

      const { count: logsCount, error: logsError } = await supabase
        .from('user_logs')
        .select('*', { count: 'exact', head: true });

      if (logsError) throw logsError;

      const { count: usersCount, error: usersError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      if (usersError) throw usersError;

      const audits = auditsData || [];
      let sumLiquid = 0;
      let sumCo2 = 0;
      let sumWasteKg = 0;
      let sumScore = 0;
      let scoreCount = 0;

      audits.forEach((item) => {
        sumLiquid += parseFloat(item.liquid_volume_liters) || 0;
        sumCo2 += parseFloat(item.calculated_co2_saved) || 0;
        sumWasteKg +=
          (parseFloat(item.clean_pet_kg) || 0) +
          (parseFloat(item.clean_pp_kg) || 0) +
          (parseFloat(item.clean_aluminum_kg) || 0);

          if (item.cleanliness_score) {
            sumScore += parseInt(item.cleanliness_score, 10);
            scoreCount += 1;
          }
        });

        setStats({
        totalLiquidLiters: Number(sumLiquid.toFixed(2)),
        totalCo2Saved: Number(sumCo2.toFixed(2)),
        totalCleanWasteKg: Number(sumWasteKg.toFixed(2)),
        totalLogsCount: logsCount || 0,
        totalUsersCount: usersCount || 0,
        avgCleanliness: scoreCount > 0 ? Number((sumScore / scoreCount).toFixed(1)) : 0,
      });
    } catch (err) {
      console.error('Error loading dashboard stats:', err?.message);
      setErrorMsg(`โหลดข้อมูลสถิติไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-slate-400 hover:text-white text-xs font-medium mb-2 inline-block"
            >
              &larr; กลับหน้าหลักแอปพลิเคชัน
            </button>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Waste Liquid Dashboard
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              สรุปผลสัมฤทธิ์โครงการคัดแยกขยะและเทแยกน้ำก่อนทิ้ง
            </p>
          </div>

          <button
            type="button"
            onClick={fetchSummaryStats}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 transition"
          >
            รีเฟรชข้อมูล
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 bg-red-950/60 border border-red-800 text-red-300 text-sm rounded-xl">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-slate-400 text-sm">
            กำลังประมวลผลสถิติโครงการ...
          </div>
        ) : (
          <div className="space-y-4">
            {/* การ์ด KPI หลัก 3 ใบ */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-sky-600 to-blue-700 rounded-2xl p-5 shadow-lg">
                <p className="text-sky-100 text-xs font-semibold uppercase tracking-wider">
                  ปริมาณน้ำที่แยกออกจากขยะ
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold">
                    {stats.totalLiquidLiters.toLocaleString()}
                  </span>
                  <span className="text-sm text-sky-100 font-medium">ลิตร</span>
                </div>
                <p className="text-[11px] text-sky-200/80 mt-2">
                  ลดการปนเปื้อนน้ำเสียในถุงขยะรวม
                </p>
              </div>

              <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 shadow-lg">
                <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">
                  ลดการปล่อยก๊าซเรือนกระจก
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold">
                    {stats.totalCo2Saved.toLocaleString()}
                  </span>
                  <span className="text-sm text-emerald-100 font-medium">kgCO2e</span>
                </div>
                <p className="text-[11px] text-emerald-200/80 mt-2">
                  คำนวณตามค่าสัมประสิทธิ์การรีไซเคิล TGO
                </p>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 shadow-lg">
                <p className="text-amber-100 text-xs font-semibold uppercase tracking-wider">
                  บรรจุภัณฑ์สะอาดพร้อมรีไซเคิล
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold">
                    {stats.totalCleanWasteKg.toLocaleString()}
                  </span>
                  <span className="text-sm text-amber-100 font-medium">กิโลกรัม</span>
                </div>
                <p className="text-[11px] text-amber-100/80 mt-2">
                  รวมขวด PET, แก้ว PP และกระป๋องอะลูมิเนียม
                </p>
              </div>
            </div>

            {/* การ์ดสถิติย่อย 3 ใบ */}
            <div className="grid grid-cols-3 gap-3 md:gap-4">
              <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 text-center">
                <p className="text-xs text-slate-400">จำนวนครั้งที่เทแยกน้ำ</p>
                <p className="text-2xl font-extrabold text-white mt-1">
                  {stats.totalLogsCount.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-slate-400">ครั้ง</span>
                </p>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 text-center">
                <p className="text-xs text-slate-400">ผู้เข้าร่วมโครงการ</p>
                <p className="text-2xl font-extrabold text-white mt-1">
                  {stats.totalUsersCount.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-slate-400">คน</span>
                </p>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 text-center">
                <p className="text-xs text-slate-400">คะแนนความสะอาดเฉลี่ย</p>
                <p className="text-2xl font-extrabold text-amber-400 mt-1">
                  {stats.avgCleanliness} <span className="text-sm">/ 5 ★</span>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

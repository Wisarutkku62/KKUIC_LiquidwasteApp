'use client';

import { useState, useEffect, useCallback } from 'react';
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
    petKg: 0,
    ppKg: 0,
    aluminumKg: 0,
  });

  const [stationStats, setStationStats] = useState([
    { id: 1, name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)', liquid: 0, co2: 0, avgScore: 0, auditCount: 0 },
    { id: 2, name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)', liquid: 0, co2: 0, avgScore: 0, auditCount: 0 },
  ]);
  const [topUsers, setTopUsers] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const fetchSummaryStats = useCallback(async (isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) setLoading(true);
    setErrorMsg('');

    try {
      const { data: auditsData, error: auditsError } = await supabase
        .from('watcher_audits')
        .select('id, station_id, liquid_volume_liters, calculated_co2_saved, clean_pet_kg, clean_pp_kg, clean_aluminum_kg, cleanliness_score, created_at')
        .order('created_at', { ascending: false });

      if (auditsError) throw auditsError;
      const { count: logsCount, error: logsError } = await supabase
        .from('user_logs')
        .select('*', { count: 'exact', head: true });

      if (logsError) throw logsError;
      const { count: usersCount, error: usersCountError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      if (usersCountError) throw usersCountError;

      const { data: leaderboardData, error: leaderboardError } = await supabase
        .from('users')
        .select('id, display_name, lifetime_points, role')
        .order('lifetime_points', { ascending: false })
        .limit(5);

      if (leaderboardError) throw leaderboardError;
      const audits = auditsData || [];
      let sumLiquid = 0;
      let sumCo2 = 0;
      let sumPet = 0;
      let sumPp = 0;
      let sumAlu = 0;
      let sumScore = 0;
      let scoreCount = 0;

      const stMap = {
        1: { liquid: 0, co2: 0, scoreSum: 0, count: 0 },
        2: { liquid: 0, co2: 0, scoreSum: 0, count: 0 },
      };

      audits.forEach((item) => {
        const liq = parseFloat(item.liquid_volume_liters) || 0;
        const co2 = parseFloat(item.calculated_co2_saved) || 0;
        const pet = parseFloat(item.clean_pet_kg) || 0;
        const pp = parseFloat(item.clean_pp_kg) || 0;
        const alu = parseFloat(item.clean_aluminum_kg) || 0;
        const score = parseInt(item.cleanliness_score, 10) || 0;

        sumLiquid += liq;
        sumCo2 += co2;
        sumPet += pet;
        sumPp += pp;
        sumAlu += alu;

        if (score > 0) {
          sumScore += score;
          scoreCount += 1;
        }

        if (stMap[item.station_id]) {
          stMap[item.station_id].liquid += liq;
          stMap[item.station_id].co2 += co2;
          if (score > 0) {
            stMap[item.station_id].scoreSum += score;
            stMap[item.station_id].count += 1;
          }
        }
      });

      const sumWasteKg = sumPet + sumPp + sumAlu;

      setStats({
        totalLiquidLiters: Number(sumLiquid.toFixed(2)),
        totalCo2Saved: Number(sumCo2.toFixed(2)),
        totalCleanWasteKg: Number(sumWasteKg.toFixed(2)),
        totalLogsCount: logsCount || 0,
        totalUsersCount: usersCount || 0,
        avgCleanliness: scoreCount > 0 ? Number((sumScore / scoreCount).toFixed(1)) : 0,
        petKg: Number(sumPet.toFixed(2)),
        ppKg: Number(sumPp.toFixed(2)),
        aluminumKg: Number(sumAlu.toFixed(2)),
      });

      setStationStats([
        {
          id: 1,
          name: 'จุดที่ 1: โรงอาหารกลาง (ฝั่งประตู 1)',
          liquid: Number(stMap[1].liquid.toFixed(2)),
          co2: Number(stMap[1].co2.toFixed(2)),
          avgScore: stMap[1].count > 0 ? Number((stMap[1].scoreSum / stMap[1].count).toFixed(1)) : 0,
          auditCount: stMap[1].count,
        },
        {
          id: 2,
          name: 'จุดที่ 2: อาคารเรียนรวม (ชั้น 1)',
          liquid: Number(stMap[2].liquid.toFixed(2)),
          co2: Number(stMap[2].co2.toFixed(2)),
          avgScore: stMap[2].count > 0 ? Number((stMap[2].scoreSum / stMap[2].count).toFixed(1)) : 0,
          auditCount: stMap[2].count,
        },
      ]);

      setTopUsers(leaderboardData || []);
      setRecentActivities(audits.slice(0, 5));
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error loading dashboard stats:', err?.message);
      setErrorMsg(`โหลดข้อมูลสถิติไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummaryStats();

    const channel = supabase
      .channel('dashboard-live-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'watcher_audits' },
        () => fetchSummaryStats(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_logs' },
        () => fetchSummaryStats(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => fetchSummaryStats(true)
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSummaryStats]);

  const getPercent = (val) => {
    if (stats.totalCleanWasteKg <= 0) return 0;
    return Math.round((val / stats.totalCleanWasteKg) * 100);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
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

          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2.5 bg-slate-800/90 border border-slate-700 px-3.5 py-2 rounded-full">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-xs font-bold text-slate-200 tracking-wide">
                {isLive ? 'LIVE REALTIME' : 'กำลังเชื่อมต่อ...'}
              </span>
            </div>
            {lastUpdated && (
              <span className="text-[11px] text-slate-500">
                อัปเดตล่าสุด:{' '}
                {lastUpdated.toLocaleTimeString('th-TH', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
          </div>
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
          <div className="space-y-6">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    สัดส่วนบรรจุภัณฑ์สะอาดตามประเภท
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    จำแนกตามน้ำหนักที่คัดแยกได้จริง (กิโลกรัม)
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">ขวดพลาสติกใส (PET)</span>
                      <span className="text-sky-400 font-bold">
                        {stats.petKg} kg ({getPercent(stats.petKg)}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full transition-all duration-500"
                        style={{ width: `${getPercent(stats.petKg)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">แก้วพลาสติก (PP)</span>
                      <span className="text-amber-400 font-bold">
                        {stats.ppKg} kg ({getPercent(stats.ppKg)}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all duration-500"
                        style={{ width: `${getPercent(stats.ppKg)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">กระป๋องอะลูมิเนียม (Alu)</span>
                      <span className="text-emerald-400 font-bold">
                        {stats.aluminumKg} kg ({getPercent(stats.aluminumKg)}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${getPercent(stats.aluminumKg)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    เปรียบเทียบผลลัพธ์รายจุดคัดแยก (Stations)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    ข้อมูลจากการเข้าตรวจวัดของทีม Watcher
                  </p>
                </div>

                <div className="space-y-3">
                  {stationStats.map((st) => (
                    <div
                      key={st.id}
                      className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200">{st.name}</span>
                        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded-full text-[11px] font-bold">
                          {st.avgScore} ★
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">น้ำที่แยกได้</span>
                          <span className="text-sky-400 font-bold">{st.liquid} ลิตร</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">ลดคาร์บอน</span>
                          <span className="text-emerald-400 font-bold">{st.co2} kg</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block">ตรวจแล้ว</span>
                          <span className="text-slate-300 font-bold">{st.auditCount} ครั้ง</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-100">
                      อันดับผู้รักษ์โลกสูงสุด (Eco-Hero)
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      จัดอันดับจากแต้มสะสมตลอดโครงการ
                    </p>
                  </div>
                  <span className="text-lg">🏆</span>
                </div>

                {topUsers.length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-500">
                    ยังไม่มีข้อมูลผู้ใช้งาน
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {topUsers.map((u, idx) => {
                      const badgeColors = [
                        'bg-amber-400 text-slate-900',
                        'bg-slate-300 text-slate-900',
                        'bg-amber-700 text-white',
                        'bg-slate-700 text-slate-300',
                        'bg-slate-700 text-slate-300',
                      ];
                      return (
                        <div
                          key={u.id}
                          className="flex items-center justify-between bg-slate-900/80 border border-slate-800 px-3.5 py-2.5 rounded-xl text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-extrabold text-[11px] flex-shrink-0 ${badgeColors[idx]}`}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-slate-200 font-semibold truncate">
                              {u.display_name || 'ผู้ใช้งานทั่วไป'}
                            </span>
                          </div>
                          <span className="font-extrabold text-emerald-400 flex-shrink-0 ml-2">
                            {(u.lifetime_points || 0).toLocaleString()} แต้ม
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-100">
                      ความเคลื่อนไหวล่าสุด (Live Feed)
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      บันทึกการเข้าตรวจวัด 5 รายการล่าสุด
                    </p>
                  </div>
                  <span className="text-xs text-emerald-400 font-semibold">● สด</span>
                </div>

                {recentActivities.length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-500">
                    ยังไม่มีรายการบันทึกผลตรวจ
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentActivities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 px-3.5 py-2.5 rounded-xl text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-sky-500/20 text-sky-400 font-bold rounded text-[11px]">
                              จุดที่ {act.station_id}
                            </span>
                            <span className="text-slate-200 font-medium truncate">
                              แยกน้ำ {act.liquid_volume_liters} ลิตร • ลด {act.calculated_co2_saved} kg
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {new Date(act.created_at).toLocaleString('th-TH', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>

                        <span className="text-amber-400 font-bold flex-shrink-0">
                          {act.cleanliness_score} ★
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
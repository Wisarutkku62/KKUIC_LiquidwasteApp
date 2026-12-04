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

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';

export default function RewardsPage(){
    const router = useRouter();
    const { user, refreshUser } = useUser();
    const [rewards, setRewards] = useState([]);
    const [redemptions, setRedemptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [redeemingId, setRedeemingId] = useState(null);
    const [activeTab, setActiveTab] = useState('catalog');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        fetchRewardsAndHistory();
    }, [user]);
    
    const fetchRewardsAndHistory = async () => {
        setLoading(true);
        setErrorMsg('');
        try {
      const { data: rewardsData, error: rewardsError } = await supabase
        .from('rewards')
        .select('*')
        .order('points_required', { ascending: true });

      if (rewardsError) throw rewardsError;
      setRewards(rewardsData || []);
      if (user?.id) {
        const { data: historyData, error: historyError } = await supabase
          .from('redemptions')
          .select(`
            id,
            points_spent,
            status,
            created_at,
            rewards ( title, image_url )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (historyError) throw historyError;
        setRedemptions(historyData || []);
      }
    } catch (err) {
      console.error('Error fetching rewards:', err);
      setErrorMsg('ไม่สามารถโหลดข้อมูลของรางวัลได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (reward) => {
    if (!user) {
      setErrorMsg('กรุณาล็อกอินก่อนทำการแลกของรางวัล');
      return;
    }

    const currentPoints = user.points || 0;
    if (currentPoints < reward.points_required) {
      alert('คะแนนสะสมของคุณไม่เพียงพอสำหรับการแลกของรางวัลนี้');
      return;
    }

    if (reward.stock !== null && reward.stock <= 0) {
      alert('ขออภัย ของรางวัลนี้หมดชั่วคราว');
      return;
    }

    const confirmRedeem = window.confirm(
      `ยืนยันการแลก "${reward.title}" ด้วยคะแนน ${reward.points_required} แต้ม ใช่หรือไม่?`
    );
    if (!confirmRedeem) return;

    setRedeemingId(reward.id);
    setErrorMsg('');

    try {
      const remainingPoints = currentPoints - reward.points_required;
      const { error: redeemError } = await supabase.from('redemptions').insert([
        {
          user_id: user.id,
          reward_id: reward.id,
          points_spent: reward.points_required,
          status: 'pending',
        },
      ]);

      if (redeemError) throw redeemError;

      const { error: updateUserError } = await supabase
        .from('users')
        .update({ points: remainingPoints })
        .eq('id', user.id);

      if (updateUserError) throw updateUserError;
      if (reward.stock !== null && reward.stock !== undefined) {
        const { error: updateStockError } = await supabase
          .from('rewards')
          .update({ stock: Math.max(0, reward.stock - 1) })
          .eq('id', reward.id);

        if (updateStockError) throw updateStockError;
      }

      if (refreshUser) await refreshUser();
      await fetchRewardsAndHistory();

      alert(`แลกของรางวัล "${reward.title}" สำเร็จ! กรุณาแสดงหน้าประวัติการแลกแก่เจ้าหน้าที่เพื่อรับของรางวัล`);
      setActiveTab('history');
    } catch (err) {
      console.error('Error redeeming reward:', err);
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการแลกของรางวัล กรุณาลองใหม่');
    } finally {
      setRedeemingId(null);
    }
  };
}
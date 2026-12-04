'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { getRankInfo } from '@/lib/gamification';

export default function RewardsPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [rewards, setRewards] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState(null);
  const [activeTab, setActiveTab] = useState('catalog');
  const [errorMsg, setErrorMsg] = useState('');
  const currentUserId = user?.line_user_id || user?.id;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchRewardsAndHistory();
    }
  }, [authLoading, user?.id]);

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

      if (currentUserId) {
        const { data: historyData, error: historyError } = await supabase
          .from('redemptions')
          .select(`
            id,
            points_spent,
            redeem_code,
            is_claimed,
            created_at,
            rewards ( title, image_url )
          `)
          .eq('line_user_id', currentUserId)
          .order('created_at', { ascending: false });

        if (historyError) throw historyError;
        setRedemptions(historyData || []);
      }
    } catch (err) {
      console.error('Supabase Error Detail:', err?.message);
      setErrorMsg(`โหลดข้อมูลไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`);
    } finally {
      setLoading(false);
    }
  };

  const generateRedeemCode = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `ECO-${randomNum}`;
  };

  const handleRedeem = async (reward) => {
    if (!user || !currentUserId) {
      setErrorMsg('กรุณาล็อกอินก่อนทำการแลกของรางวัล');
      return;
    }

    const currentPoints = user.total_points || 0;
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
      const newRedeemCode = generateRedeemCode();

      const { error: redeemError } = await supabase.from('redemptions').insert([
        {
          line_user_id: currentUserId,
          reward_id: reward.id,
          points_spent: reward.points_required,
          redeem_code: newRedeemCode,
          is_claimed: false,
        },
      ]);

      if (redeemError) throw redeemError;

      const { error: updateUserError } = await supabase
        .from('users')
        .update({ total_points: remainingPoints })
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

      alert(`แลกสำเร็จ! รหัสรับของรางวัลของคุณคือ ${newRedeemCode}`);
      setActiveTab('history');
    } catch (err) {
      console.error('Error redeeming reward:', err?.message);
      setErrorMsg(err?.message || 'เกิดข้อผิดพลาดในการแลกของรางวัล กรุณาลองใหม่');
    } finally {
      setRedeemingId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-slate-500 text-sm">
        กำลังตรวจสอบข้อมูลผู้ใช้งาน...
      </div>
    );
  }

  const { currentRank } = getRankInfo(user.lifetime_points || 0);

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-20">
      <div className="max-w-md mx-auto">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white shadow-md mb-5">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-emerald-100 hover:text-white text-sm font-medium"
            >
              &larr; กลับหน้าหลัก
            </button>
            <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full font-medium">
              Eco Rewards
            </span>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <p className="text-emerald-100 text-xs mb-1">คะแนนสะสมของคุณ ({user.display_name})</p>
              <h1 className="text-3xl font-extrabold">
                {(user.total_points || 0).toLocaleString()}{' '}
                <span className="text-sm font-normal">แต้ม</span>
              </h1>
            </div>
            <div className="text-right text-xs text-emerald-100">
              ระดับ: <span className="font-bold text-white">{currentRank.name}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-200/70 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'catalog'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            รายการของรางวัล ({rewards.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'history'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            ประวัติการแลก ({redemptions.length})
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            กำลังโหลดรายการของรางวัล...
          </div>
        ) : activeTab === 'catalog' ? (
          <div className="space-y-4">
            {rewards.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-400 text-sm border border-slate-100">
                ยังไม่มีรายการของรางวัลในขณะนี้
              </div>
            ) : (
              rewards.map((reward) => {
                const canAfford = (user.total_points || 0) >= reward.points_required;
                const isOutOfStock = reward.stock !== null && reward.stock <= 0;

                return (
                  <div
                    key={reward.id}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex gap-4 items-center"
                  >
                    <div className="w-20 h-20 rounded-xl bg-emerald-50 flex-shrink-0 overflow-hidden flex items-center justify-center border border-emerald-100">
                      {reward.image_url ? (
                        <img
                          src={reward.image_url}
                          alt={reward.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl">🎁</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-slate-800 text-sm truncate">
                          {reward.title}
                        </h3>
                        {reward.stock !== null && (
                          <span className="text-[11px] text-slate-400 flex-shrink-0">
                            เหลือ {reward.stock} ชิ้น
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 mb-3">
                        {reward.description || 'ของรางวัลรักษ์โลกจากโครงการ Waste Liquid'}
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-emerald-600">
                          {reward.points_required.toLocaleString()} แต้ม
                        </span>

                        <button
                          type="button"
                          disabled={!canAfford || isOutOfStock || redeemingId === reward.id}
                          onClick={() => handleRedeem(reward)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                            isOutOfStock
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : canAfford
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {redeemingId === reward.id
                            ? 'กำลังดำเนินการ...'
                            : isOutOfStock
                            ? 'ของหมด'
                            : canAfford
                            ? 'แลกรางวัล'
                            : 'แต้มไม่พอ'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {redemptions.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-400 text-sm border border-slate-100">
                คุณยังไม่เคยแลกของรางวัล
              </div>
            ) : (
              redemptions.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">
                      {item.rewards?.title || 'ของรางวัล'}
                    </h4>
                    {item.redeem_code && (
                      <p className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded mt-1">
                        รหัสรับของ: {item.redeem_code}
                      </p>
                    )}
                    <p className="text-xs text-slate-400 mt-1">
                      ใช้ไป {item.points_spent} แต้ม •{' '}
                      {new Date(item.created_at).toLocaleDateString('th-TH', {
                        day: 'numeric',
                        month: 'short',
                        year: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      item.is_claimed
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.is_claimed ? 'รับของแล้ว' : 'รอรับรางวัล'}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
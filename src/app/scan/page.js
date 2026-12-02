'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';
import { calculateEcoRank } from '@/lib/gamification';

export default function ScanPage() {
    const router = useRouter();
    const { user, refreshUser } = useUser();

    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [locationId, setLocationId] = useState('point-1');
    const [estimatedVolume, setEstimatedVolume] = useState('250');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    constdropPoints = [
        { id: 'point-1', name: 'Point 1' },
        { id: 'point-2', name: 'Point 2' },
        { id: 'point-3', name: 'Point 3' },
    ];
    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;
        if (selectedFile.size > 5 * 1024 * 1024) {
            setErrorMsg('File size exceeds 5MB limit.');
            return;
        }
        setErrorMsg('');
        setFile(selectedFile);
        setPreviewUrl(URL.createObjectURL(selectedFile));
    };

    const calculateNewStreak = (lastLogDate, currentStreak) => {
        if (!lastLogDate) return 1;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const lastDate = new Date(lastLogDate);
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
            const newStreak = calculateNewStreak(user.last_log_at, user.streak_count);
            const streakBonus = newStreak >= 3 ? 5 : 0;
            const earnedPoints = basePoints + streakBonus;

            const updatedTotalPoints = (user.points || 0) + earnedPoints;
            const newRank = calculateEcoRank ? calculateEcoRank(updatedTotalPoints) : user.eco_rank;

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
                    points: updatedTotalPoints,
                    streak_count: newStreak,
                    eco_rank: newRank,
                    last_log_at: new Date().toISOString(),
                })
                .eq('id', user.id);

            if (updateUserError) throw updateUserError;
            if (refreshUser) await refreshUser();
            alert(`บันทึกสำเร็จ! คุณได้รับ +${earnedPoints} แต้ม (Streak ปัจจุบัน: ${newStreak} วัน)`);
            router.push('/');
        } catch (err) {
            console.error('Error submitting waste log:', err);
            setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่');
        } finally {
            setLoading(false);
        }
    };

}
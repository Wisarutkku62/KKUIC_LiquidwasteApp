'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';
import { calculateEcoRank } from '@/lib/gamification';

export default function ScanPage() {
    const router = useRouter();
    const { user, refreshUser} = useUser();

    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [locationId, setLocationId] = useState('point-1');
    const [estimatedVolume, setEstimatedVolume] = useState('250');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    constdropPoints = [
        {id: 'point-1', name: 'Point 1'},
        {id: 'point-2', name: 'Point 2'},
        {id: 'point-3', name: 'Point 3'},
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
    
}
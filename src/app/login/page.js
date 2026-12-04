'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); 
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('user'); 
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim()) {
      setErrorMsg('กรุณากรอกรหัสนักศึกษา หรือ ชื่อผู้ใช้งาน');
      return;
    }

    setSubmitting(true);
    try {
      let loggedInUser;

      if (mode === 'login') {
        loggedInUser = await login(username);
      } else {
        if (!displayName.trim()) {
          throw new Error('กรุณากรอกชื่อ-นามสกุล หรือชื่อที่ต้องการแสดง');
        }
        loggedInUser = await register({
          username,
          displayName,
          role,
          passcode,
        });
      }
      
      if (loggedInUser.role === 'watcher') {
        router.push('/watcher');
      } else if (loggedInUser.role === 'admin') {
        router.push('/dashboard');
      } else {
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };
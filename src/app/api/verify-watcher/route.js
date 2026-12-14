import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

function generateNextInviteCode() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const suffix = Array.from({ length: 2 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length))
  ).join('');
  return `WCH-2026-${randomDigits}-${suffix}`;
}

export async function POST(request) {
  try {
    const { inviteCode, username } = await request.json();

    if (!inviteCode || !inviteCode.trim()) {
      return NextResponse.json(
        { valid: false, message: 'กรุณากรอกรหัสเชิญสำหรับผู้ตรวจจุด' },
        { status: 400 }
      );
    }

    const normalizedCode = inviteCode.trim();

    const { data: invite, error } = await supabase
      .from('watcher_invites')
      .select('*')
      .ilike('code', normalizedCode)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { valid: false, message: `ไม่สามารถตรวจสอบฐานข้อมูลได้: ${error.message}` },
        { status: 500 }
      );
    }

    if (!invite) {
      return NextResponse.json(
        { valid: false, message: 'รหัสเชิญไม่ถูกต้อง กรุณาติดต่อผู้ดูแลโครงการ' },
        { status: 403 }
      );
    }

    if (invite.is_used) {
      return NextResponse.json(
        { valid: false, message: 'รหัสเชิญนี้ถูกใช้งานไปแล้ว' },
        { status: 403 }
      );
    }

    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return NextResponse.json(
        { valid: false, message: 'รหัสเชิญนี้หมดอายุแล้ว กรุณาขอรหัสใหม่' },
        { status: 403 }
      );
    }

    // 1. ตัดสิทธิ์รหัสเดิม
    const { error: updateError } = await supabase
      .from('watcher_invites')
      .update({
        is_used: true,
        used_by: username || 'unknown',
        used_at: new Date().toISOString(),
      })
      .eq('id', invite.id);

    if (updateError) {
      return NextResponse.json(
        { valid: false, message: `อัปเดตสถานะรหัสเชิญไม่สำเร็จ: ${updateError.message}` },
        { status: 500 }
      );
    }

    const nextCode = generateNextInviteCode();
    await supabase.from('watcher_invites').insert([
      {
        code: nextCode,
        note: `สร้างอัตโนมัติแทนรหัส ${invite.code}`,
        is_used: false,
      },
    ]);

    return NextResponse.json({ valid: true });
  } catch (err) {
    return NextResponse.json(
      { valid: false, message: 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์' },
      { status: 500 }
    );
  }
}
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request) {
  try {
    const { inviteCode, username } = await request.json();

    if (!inviteCode || !inviteCode.trim()) {
      return NextResponse.json(
        { valid: false, message: 'กรุณากรอกรหัสเชิญสำหรับผู้ตรวจจุด' },
        { status: 400 }
      );
    }

    const normalizedCode = inviteCode.trim().toUpperCase();

    const { data: invite, error } = await supabase
      .from('watcher_invites')
      .select('*')
      .eq('code', normalizedCode)
      .single();

    if (error || !invite) {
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

    await supabase
      .from('watcher_invites')
      .update({
        is_used: true,
        used_by: username || 'unknown',
        used_at: new Date().toISOString(),
      })
      .eq('id', invite.id);

    return NextResponse.json({ valid: true });
  } catch (err) {
    return NextResponse.json(
      { valid: false, message: 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์' },
      { status: 500 }
    );
  }
}
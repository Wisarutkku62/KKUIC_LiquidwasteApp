import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabase } from '@/lib/supabase';

const resend = new Resend(process.env.RESEND_API_KEY);

const ALLOWED_DOMAINS = [];

export async function POST(request) {
  try {
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { success: false, message: 'ยังไม่ได้ตั้งค่า RESEND_API_KEY ในระบบ' },
        { status: 500 }
      );
    }

    const { email } = await request.json();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกอีเมลให้ถูกต้อง' },
        { status: 400 }
      );
    }

    if (ALLOWED_DOMAINS.length > 0) {
      const domain = cleanEmail.split('@')[1];
      if (!ALLOWED_DOMAINS.includes(domain)) {
        return NextResponse.json(
          {
            success: false,
            message: `อนุญาตเฉพาะอีเมลสถาบัน (${ALLOWED_DOMAINS.join(', ')}) เท่านั้น`,
          },
          { status: 403 }
        );
      }
    }

    await supabase
      .from('watcher_invites')
      .update({ is_used: true })
      .eq('email', cleanEmail)
      .eq('is_used', false);

    const otpDigits = Math.floor(100000 + Math.random() * 900000);
    const otpCode = `WCH-${otpDigits}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { data: insertedInvite, error: insertError } = await supabase
      .from('watcher_invites')
      .insert([
        {
          code: otpCode,
          email: cleanEmail,
          note: `OTP สำหรับ ${cleanEmail}`,
          is_used: false,
          expires_at: expiresAt,
        },
      ])
      .select('id')
      .single();

    if (insertError) {
      return NextResponse.json(
        { success: false, message: `สร้างรหัสไม่สำเร็จ: ${insertError.message}` },
        { status: 500 }
      );
    }

    const { error: mailError } = await resend.emails.send({
      from: 'Waste Liquid App <onboarding@resend.dev>',
      to: [cleanEmail],
      subject: `[${otpCode}] รหัสยืนยันสมัครผู้ตรวจจุด (Watcher) - Waste Liquid App`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
          <h2 style="color: #065f46; margin-top: 0;">ยืนยันสิทธิ์ผู้ตรวจจุด (Watcher)</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">
            คุณได้ทำการขอรหัสยืนยันสำหรับลงทะเบียนตำแหน่งผู้ตรวจจุดในระบบ <strong>Zero Liquid Waste</strong> กรุณานำรหัสด้านล่างไปกรอกในหน้าสมัครสมาชิก:
          </p>
          <div style="background: #ecfdf5; border: 1px dashed #10b981; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
            <span style="font-size: 26px; font-weight: 800; letter-spacing: 3px; color: #047857;">${otpCode}</span>
          </div>
          <p style="color: #64748b; font-size: 12px;">
            &bull; รหัสนี้ใช้ได้เพียง 1 ครั้ง และจะหมดอายุภายใน <strong>10 นาที</strong>
          </p>
        </div>
      `,
    });

    if (mailError) {
      if (insertedInvite?.id) {
        await supabase
          .from('watcher_invites')
          .update({ is_used: true })
          .eq('id', insertedInvite.id);
      }

      return NextResponse.json(
        { success: false, message: `ส่งอีเมลไม่สำเร็จ: ${mailError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `ส่งรหัส OTP ไปที่ ${cleanEmail} เรียบร้อยแล้ว`,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: 'เกิดข้อผิดพลาดในการส่งรหัส OTP' },
      { status: 500 }
    );
  }
}
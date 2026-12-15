import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { supabase } from '@/lib/supabase';

const ALLOWED_DOMAINS = ['kkumail.com', 'kku.ac.th'];

export async function POST(request) {
  try {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
      return NextResponse.json(
        { success: false, message: 'ยังไม่ได้ตั้งค่า GMAIL_USER หรือ GMAIL_APP_PASSWORD ในระบบ' },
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

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    try {
      await transporter.sendMail({
        from: `"Zero Liquid Waste System" <${process.env.GMAIL_USER}>`,
        replyTo: process.env.GMAIL_USER,
        to: cleanEmail,
        subject: `รหัสยืนยันการลงทะเบียนผู้ตรวจจุด (Watcher) - Zero Liquid Waste`,
        text: `รหัสยืนยัน (OTP) สำหรับลงทะเบียนผู้ตรวจจุดในระบบ Zero Liquid Waste ของคุณคือ: ${otpCode}\n\nรหัสนี้ใช้ได้ 1 ครั้ง และจะหมดอายุภายใน 10 นาที\nหากคุณไม่ได้เป็นผู้ทำรายการ กรุณาเพิกเฉยต่ออีเมลฉบับนี้`,
        html: `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
      <p>สวัสดีครับ,</p>
      <p>คุณได้ทำการขอรหัสยืนยันสำหรับลงทะเบียนตำแหน่ง <strong>ผู้ตรวจจุด (Watcher)</strong> ในระบบ Zero Liquid Waste กรุณานำรหัสด้านล่างไปกรอกในหน้าสมัครสมาชิก:</p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 20px; margin: 18px 0; text-align: center;">
        <span style="font-size: 22px; font-weight: bold; letter-spacing: 2px; color: #0f172a;">${otpCode}</span>
      </div>
      <p style="font-size: 13px; color: #475569;">หมายเหตุ: รหัสนี้สามารถใช้งานได้เพียง 1 ครั้ง และจะหมดอายุภายใน 10 นาที</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 12px; color: #64748b;">ข้อความอัตโนมัติจากโครงการ Zero Liquid Waste</p>
    </div>
  `,
      });
    } catch (mailError) {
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
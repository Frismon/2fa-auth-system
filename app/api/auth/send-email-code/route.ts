import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';
import { User } from '@/models/User';

function createCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: Request) {
  try {
    await connectDb();
    const { email } = await request.json();
    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return NextResponse.json({ message: 'Код відправлено, якщо користувач існує' });

    const code = createCode();
    user.emailCodeHash = await bcrypt.hash(code, 10);
    user.emailCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: 'Код підтвердження входу',
        text: `Ваш код підтвердження: ${code}. Він дійсний 10 хвилин.`
      });
    }

    return NextResponse.json({
      message: 'Email-код сформовано',
      demoCode: process.env.SMTP_HOST ? undefined : code
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Помилка email-верифікації' }, { status: 400 });
  }
}

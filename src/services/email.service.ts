import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { IEmailService } from '../interfaces/services/IEmailService.js';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const extractEmailAddress = (fromValue: string): string => {
  const match = fromValue.match(/<([^>]+)>/);
  return (match ? match[1] : fromValue).trim();
};

export class EmailService implements IEmailService {
  private getSmtpTransporter() {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  public async sendOtpEmail(email: string, otp: string): Promise<void> {
    if (env.NODE_ENV === 'development') {
      console.log(`📧 [DEV EMAIL] To: ${email} | OTP: ${otp}`);
    }

    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    const isSmtpConfigured = Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    );
    const fromHeader = process.env.FROM_EMAIL?.trim() || 'ShortLink <noreply@shortlink.app>';
    const fromAddress = extractEmailAddress(fromHeader);
    const fromName = 'ShortLink';

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Verify Your Email</h2>
        <p>Thank you for signing up for <strong>ShortLink</strong>. Enter the 6-digit verification code below to activate your account:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1e1b4b; background: #eef2ff; padding: 12px 24px; border-radius: 8px; border: 1px dashed #4f46e5; display: inline-block;">
            ${otp}
          </span>
        </div>
        <p style="color: #64748b; font-size: 13px; text-align: center;">
          This code expires in <strong>10 minutes</strong>.<br/>
          If you did not create this account, please ignore this email.
        </p>
      </div>
    `;

    if (brevoApiKey) {
      try {
        const response = await fetch(BREVO_API_URL, {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'api-key': brevoApiKey,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            sender: { name: fromName, email: fromAddress },
            to: [{ email }],
            subject: 'Your Verification Code - ShortLink',
            htmlContent,
          }),
        });

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(`Brevo API error ${response.status}: ${errorBody}`);
        }

        return;
      } catch (error) {
        console.error('❌ [EMAIL] Failed to send email via Brevo:', error);
      }
    }

    if (isSmtpConfigured) {
      try {
        const transporter = this.getSmtpTransporter();
        await transporter.sendMail({
          from: fromHeader,
          to: email,
          subject: 'Your Verification Code - ShortLink',
          html: htmlContent,
        });
        return;
      } catch (error) {
        console.error('❌ [EMAIL] Failed to send SMTP email via Nodemailer:', error);
      }
    }

    if (env.NODE_ENV === 'production') {
      console.error('⚠️ [EMAIL] Email transport is not configured or failed in production.');
    }
  }
}

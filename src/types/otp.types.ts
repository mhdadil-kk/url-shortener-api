export interface OtpEntity {
  id: string;
  email: string;
  otpHash: string;
  attempts: number;
  expiresAt: Date;
  lastResentAt: Date;
  createdAt: Date;
}

import { OtpEntity } from '../../types/otp.types.js';
import { IRepository } from './IRepository.js';

export interface CreateOtpRecord {
  email: string;
  otpHash: string;
  attempts: number;
  expiresAt: Date;
  lastResentAt: Date;
}

export interface UpdateOtpRecord {
  attempts?: number;
}

export interface IOtpRepository extends IRepository<OtpEntity, CreateOtpRecord, UpdateOtpRecord> {
  findByEmail(email: string): Promise<OtpEntity | null>;
  incrementAttempts(id: string): Promise<OtpEntity | null>;
  deleteByEmail(email: string): Promise<void>;
}

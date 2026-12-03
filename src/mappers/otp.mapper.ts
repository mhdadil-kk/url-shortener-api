import { IOtpDocument } from '../models/otp.model.js';
import { OtpEntity } from '../types/otp.types.js';

export class OtpMapper {
  public static toDomain(doc: IOtpDocument): OtpEntity {
    return {
      id: doc._id.toString(),
      email: doc.email,
      otpHash: doc.otpHash,
      attempts: doc.attempts,
      expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt : new Date(doc.expiresAt),
      lastResentAt: doc.lastResentAt instanceof Date ? doc.lastResentAt : new Date(doc.lastResentAt),
      createdAt: doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt),
    };
  }
}

import mongoose from 'mongoose';
import {
  CreateOtpRecord,
  IOtpRepository,
  UpdateOtpRecord,
} from '../interfaces/repositories/IOtpRepository.js';
import { OtpMapper } from '../mappers/otp.mapper.js';
import { IOtpDocument, OtpModel } from '../models/otp.model.js';
import { OtpEntity } from '../types/otp.types.js';
import { BaseRepository } from './base.repository.js';

export class OtpRepository
  extends BaseRepository<IOtpDocument, OtpEntity, CreateOtpRecord, UpdateOtpRecord>
  implements IOtpRepository
{
  constructor() {
    super(OtpModel, OtpMapper.toDomain);
  }

  public async findByEmail(email: string): Promise<OtpEntity | null> {
    const doc = await this.model.findOne({ email: email.trim().toLowerCase() }).exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async incrementAttempts(id: string): Promise<OtpEntity | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this.model
      .findByIdAndUpdate(id, { $inc: { attempts: 1 } }, { returnDocument: 'after' })
      .exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async deleteByEmail(email: string): Promise<void> {
    await this.model.deleteMany({ email: email.trim().toLowerCase() }).exec();
  }
}

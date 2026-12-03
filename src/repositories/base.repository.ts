import mongoose, { Document, Model } from 'mongoose';
import { IRepository } from '../interfaces/repositories/IRepository.js';

export abstract class BaseRepository<
  TDoc extends Document,
  TDomain,
  TCreate = Record<string, unknown>,
  TUpdate = Record<string, unknown>,
> implements IRepository<TDomain, TCreate, TUpdate>
{
  protected readonly model: Model<TDoc>;
  protected readonly toDomain: (doc: TDoc) => TDomain;

  constructor(model: Model<TDoc>, toDomain: (doc: TDoc) => TDomain) {
    this.model = model;
    this.toDomain = toDomain;
  }

  public async create(data: TCreate): Promise<TDomain> {
    const entity = new this.model(data as Record<string, unknown>);
    const saved = await entity.save();
    return this.toDomain(saved);
  }

  public async findById(id: string): Promise<TDomain | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this.model.findById(id).exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async updateById(id: string, data: TUpdate): Promise<TDomain | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this.model
      .findByIdAndUpdate(id, data as mongoose.UpdateQuery<TDoc>, { returnDocument: 'after' })
      .exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async deleteById(id: string): Promise<boolean> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return false;
    }
    const deleted = await this.model.findByIdAndDelete(id).exec();
    return Boolean(deleted);
  }
}

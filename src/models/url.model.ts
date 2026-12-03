import { Schema, model, Document, Types } from 'mongoose';

export interface IUrl {
  originalUrl: string;
  normalizedOriginalUrl?: string;
  shortCode: string;
  clicks: number;
  userId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUrlDocument extends IUrl, Document {
  _id: Types.ObjectId;
}

const urlSchema = new Schema<IUrlDocument>(
  {
    originalUrl: {
      type: String,
      required: [true, 'Original URL is required'],
      trim: true,
    },
    normalizedOriginalUrl: {
      type: String,
      trim: true,
    },
    shortCode: {
      type: String,
      required: [true, 'Short code is required'],
      unique: true,
      trim: true,
      index: true,
    },
    clicks: {
      type: Number,
      default: 0,
      min: 0,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'URL must belong to a user'],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as Record<string, unknown>).__v;
        return ret;
      },
    },
  }
);

// Partial unique index enforces per-user URL uniqueness for normalized records
// while keeping pre-existing legacy duplicates readable and intact until resolved.
urlSchema.index(
  { userId: 1, normalizedOriginalUrl: 1 },
  {
    unique: true,
    name: 'unique_user_normalized_url',
    partialFilterExpression: { normalizedOriginalUrl: { $type: 'string' } },
  }
);

export const UrlModel = model<IUrlDocument>('Url', urlSchema);

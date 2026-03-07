import mongoose, { Schema, models, model } from 'mongoose';

export interface IUser {
  _id: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string | null;
  pendingTwoFactorSecret?: string | null;
  emailCodeHash?: string | null;
  emailCodeExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: null },
    pendingTwoFactorSecret: { type: String, default: null },
    emailCodeHash: { type: String, default: null },
    emailCodeExpiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const User = models.User || model<IUser>('User', UserSchema);

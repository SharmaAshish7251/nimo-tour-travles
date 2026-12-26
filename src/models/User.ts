import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ISavedTraveller {
  fullName: string;
  type: "adult" | "child" | "infant" | "senior";
  dob?: string;
  gender?: string;
  nationality?: string;
  passportNumber?: string;
  passportExpiry?: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  avatar?: string;
  role: "admin" | "agent" | "customer";
  preferredCurrency: "INR" | "USD" | "AED" | "EUR" | "GBP";
  savedTravellers: ISavedTraveller[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SavedTravellerSchema = new Schema<ISavedTraveller>(
  {
    fullName: { type: String, required: true },
    type: {
      type: String,
      enum: ["adult", "child", "infant", "senior"],
      default: "adult",
    },
    dob: String,
    gender: String,
    nationality: String,
    passportNumber: String,
    passportExpiry: String,
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: String,
    avatar: String,
    role: { type: String, enum: ["admin", "agent", "customer"], default: "customer" },
    preferredCurrency: {
      type: String,
      enum: ["INR", "USD", "AED", "EUR", "GBP"],
      default: "INR",
    },
    savedTravellers: { type: [SavedTravellerSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

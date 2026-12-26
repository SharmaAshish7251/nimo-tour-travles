import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IActivity extends Document {
  name: string;
  city: string;
  country: string;
  category: string;
  durationHours: number;
  image: string;
  description: string;
  pricePerPersonBase: number;
  rating: number;
  isPopular: boolean;
  isActive: boolean;
}

const ActivitySchema = new Schema<IActivity>(
  {
    name: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, required: true },
    category: { type: String, default: "Sightseeing" },
    durationHours: { type: Number, default: 3 },
    image: { type: String, required: true },
    description: { type: String, default: "" },
    pricePerPersonBase: { type: Number, required: true },
    rating: { type: Number, default: 4.6 },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Activity: Model<IActivity> =
  mongoose.models.Activity ||
  mongoose.model<IActivity>("Activity", ActivitySchema);

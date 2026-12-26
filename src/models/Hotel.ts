import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IHotel extends Document {
  name: string;
  city: string;
  country: string;
  starRating: number;
  address: string;
  image: string;
  images: string[];
  amenities: string[];
  pricePerNightBase: number;
  rating: number;
  isActive: boolean;
}

const HotelSchema = new Schema<IHotel>(
  {
    name: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, required: true },
    starRating: { type: Number, min: 1, max: 5, default: 4 },
    address: { type: String, default: "" },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    pricePerNightBase: { type: Number, required: true },
    rating: { type: Number, default: 4.5 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Hotel: Model<IHotel> =
  mongoose.models.Hotel || mongoose.model<IHotel>("Hotel", HotelSchema);

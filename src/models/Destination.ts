import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IDestination extends Document {
  name: string;
  slug: string;
  country: string;
  region: "europe" | "middle-east" | "asia" | "americas" | "africa" | "oceania";
  heroImage: string;
  thumbnail: string;
  description: string;
  tourCount: number;
  coordinates: { lat: number; lng: number };
  isTrending: boolean;
  isFeatured: boolean;
  displayOrder: number;
}

const DestinationSchema = new Schema<IDestination>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    country: { type: String, required: true },
    region: {
      type: String,
      enum: ["europe", "middle-east", "asia", "americas", "africa", "oceania"],
      default: "asia",
    },
    heroImage: { type: String, required: true },
    thumbnail: { type: String, required: true },
    description: { type: String, default: "" },
    tourCount: { type: Number, default: 0 },
    coordinates: {
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 },
    },
    isTrending: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Destination: Model<IDestination> =
  mongoose.models.Destination ||
  mongoose.model<IDestination>("Destination", DestinationSchema);

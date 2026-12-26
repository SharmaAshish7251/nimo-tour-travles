import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ITripStop {
  order: number;
  cityName: string;
  country?: string;
  nights: number;
  lat: number;
  lng: number;
}

export interface ITripDay {
  dayNumber: number;
  dateLabel: string;
  cityName: string;
  estimatedCostBase: number;
  hotels: { id?: string; name: string; priceBase: number; image?: string }[];
  activities: { id?: string; name: string; priceBase: number; image?: string }[];
  transfers: { id?: string; title: string; priceBase: number }[];
  notes?: string;
}

export interface ICustomTrip extends Document {
  userId?: string;
  shareSlug: string;
  isPublic: boolean;
  status: "draft" | "submitted" | "quoted";
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  pax: {
    adults: number;
    children: number;
    infants: number;
    seniorCitizens: number;
  };
  stops: ITripStop[];
  days: ITripDay[];
  estimatedTotalBase: number;
  sourcePackageId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CustomTripSchema = new Schema<ICustomTrip>(
  {
    userId: { type: String, index: true },
    shareSlug: { type: String, required: true, unique: true },
    isPublic: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["draft", "submitted", "quoted"],
      default: "draft",
    },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    totalDays: { type: Number, default: 5 },
    pax: {
      adults: { type: Number, default: 2 },
      children: { type: Number, default: 0 },
      infants: { type: Number, default: 0 },
      seniorCitizens: { type: Number, default: 0 },
    },
    stops: { type: Schema.Types.Mixed, default: [] },
    days: { type: Schema.Types.Mixed, default: [] },
    estimatedTotalBase: { type: Number, default: 0 },
    sourcePackageId: String,
  },
  { timestamps: true }
);

export const CustomTrip: Model<ICustomTrip> =
  mongoose.models.CustomTrip ||
  mongoose.model<ICustomTrip>("CustomTrip", CustomTripSchema);

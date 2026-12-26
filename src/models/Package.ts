import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IItineraryItem {
  type: "hotel" | "activity" | "transfer" | "meal" | "note";
  title: string;
  subtitle?: string;
  description?: string;
  duration?: string;
  image?: string;
  priceBase?: number;
}

export interface IItineraryDay {
  dayNumber: number;
  dateLabel?: string;
  city: string;
  title: string;
  summary?: string;
  items: IItineraryItem[];
}

export interface IPackage extends Document {
  title: string;
  slug: string;
  summary: string;
  destinationSlug: string;
  destinationName: string;
  cityBreakdown: string[];
  routeSummary: string;
  themes: string[];
  packageType: "customizable" | "group";
  hotelStarCategory: number;
  isPremium: boolean;
  isBestseller: boolean;
  isOffer: boolean;
  isPopular: boolean;
  isSpecial: boolean;
  freeCancellation: boolean;
  discountPercent: number;
  nights: number;
  days: number;
  basePricePerPerson: number;
  originalPricePerPerson: number;
  taxPercent: number;
  coverImage: string;
  gallery: string[];
  ratingAvg: number;
  reviewCount: number;
  counts: {
    hotels: number;
    transfers: number;
    meals: number;
    activities: number;
  };
  highlights: string[];
  includes: string[];
  excludes: string[];
  termsAndConditions: string[];
  itineraryDays: IItineraryDay[];
  status: "draft" | "published" | "archived";
  createdAt: Date;
  updatedAt: Date;
}

const ItineraryItemSchema = new Schema<IItineraryItem>(
  {
    type: {
      type: String,
      enum: ["hotel", "activity", "transfer", "meal", "note"],
      required: true,
    },
    title: { type: String, required: true },
    subtitle: String,
    description: String,
    duration: String,
    image: String,
    priceBase: { type: Number, default: 0 },
  },
  { _id: false }
);

const ItineraryDaySchema = new Schema<IItineraryDay>(
  {
    dayNumber: { type: Number, required: true },
    dateLabel: String,
    city: { type: String, required: true },
    title: { type: String, required: true },
    summary: String,
    items: { type: [ItineraryItemSchema], default: [] },
  },
  { _id: false }
);

const PackageSchema = new Schema<IPackage>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    summary: { type: String, default: "" },
    destinationSlug: { type: String, required: true, index: true },
    destinationName: { type: String, required: true },
    cityBreakdown: { type: [String], default: [] },
    routeSummary: { type: String, default: "" },
    themes: { type: [String], default: [] },
    packageType: {
      type: String,
      enum: ["customizable", "group"],
      default: "customizable",
    },
    hotelStarCategory: { type: Number, min: 2, max: 5, default: 4 },
    isPremium: { type: Boolean, default: false },
    isBestseller: { type: Boolean, default: false },
    isOffer: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    isSpecial: { type: Boolean, default: false },
    freeCancellation: { type: Boolean, default: true },
    discountPercent: { type: Number, default: 0 },
    nights: { type: Number, required: true },
    days: { type: Number, required: true },
    basePricePerPerson: { type: Number, required: true },
    originalPricePerPerson: { type: Number, required: true },
    taxPercent: { type: Number, default: 5 },
    coverImage: { type: String, required: true },
    gallery: { type: [String], default: [] },
    ratingAvg: { type: Number, default: 4.5 },
    reviewCount: { type: Number, default: 0 },
    counts: {
      hotels: { type: Number, default: 2 },
      transfers: { type: Number, default: 2 },
      meals: { type: Number, default: 5 },
      activities: { type: Number, default: 2 },
    },
    highlights: { type: [String], default: [] },
    includes: { type: [String], default: [] },
    excludes: { type: [String], default: [] },
    termsAndConditions: { type: [String], default: [] },
    itineraryDays: { type: [ItineraryDaySchema], default: [] },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "published",
    },
  },
  { timestamps: true }
);

PackageSchema.index({ title: "text", summary: "text", destinationName: "text" });

export const Package: Model<IPackage> =
  mongoose.models.Package || mongoose.model<IPackage>("Package", PackageSchema);

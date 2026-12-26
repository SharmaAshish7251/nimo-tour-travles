import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IBooking extends Document {
  referenceCode: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  assignedAgentName?: string;
  enquiryId?: string;
  packageId?: string;
  packageSlug?: string;
  customTripId?: string;
  title: string;
  subtitle: string;
  routeSummary: string;
  coverImage: string;
  nights: number;
  days: number;
  startDate: string;
  endDate: string;
  status: "upcoming" | "completed" | "cancelled";
  paymentStatus: "unpaid" | "partial" | "paid" | "refunded";
  totalPriceBase: number;
  paidAmountBase: number;
  pax: { adults: number; children: number; infants: number; seniorCitizens: number };
  itineraryDays: any[];
  travellers: any[];
  flights: any[];
  transfers: any[];
  visaItems: any[];
  insuranceItems: any[];
  communication: {
    id: string;
    senderName: string;
    senderRole: "customer" | "agent" | "admin";
    message: string;
    createdAt: string;
  }[];
  notes: {
    id: string;
    authorName: string;
    authorRole: "customer" | "agent" | "admin";
    visibility: "shared" | "internal";
    content: string;
    createdAt: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    referenceCode: { type: String, required: true, unique: true },
    userId: { type: String, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: String,
    assignedAgentName: { type: String, default: "Priya Mehta" },
    enquiryId: String,
    packageId: String,
    packageSlug: String,
    customTripId: String,
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    routeSummary: { type: String, default: "" },
    coverImage: { type: String, default: "/images/figma/raw_1.jpeg" },
    nights: { type: Number, default: 4 },
    days: { type: Number, default: 5 },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled"],
      default: "upcoming",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "partial", "paid", "refunded"],
      default: "partial",
    },
    totalPriceBase: { type: Number, required: true },
    paidAmountBase: { type: Number, default: 0 },
    pax: {
      adults: { type: Number, default: 2 },
      children: { type: Number, default: 0 },
      infants: { type: Number, default: 0 },
      seniorCitizens: { type: Number, default: 0 },
    },
    itineraryDays: { type: Schema.Types.Mixed, default: [] },
    travellers: { type: Schema.Types.Mixed, default: [] },
    flights: { type: Schema.Types.Mixed, default: [] },
    transfers: { type: Schema.Types.Mixed, default: [] },
    visaItems: { type: Schema.Types.Mixed, default: [] },
    insuranceItems: { type: Schema.Types.Mixed, default: [] },
    communication: { type: Schema.Types.Mixed, default: [] },
    notes: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true }
);

export const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IEnquiry extends Document {
  referenceCode: string;
  userId?: string;
  source: "quick_enquiry" | "package" | "custom_trip" | "contact";
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  destination?: string;
  packageId?: string;
  customTripId?: string;
  title: string;
  subtitle: string;
  routeSummary: string;
  coverImage: string;
  startDate: string;
  endDate: string;
  nights: number;
  days: number;
  pax: { adults: number; children: number; infants: number; seniorCitizens: number };
  message?: string;
  quotedPriceBase: number;
  status: "pending" | "quoted" | "approved" | "converted" | "closed";
  convertedBookingId?: string;
  assignedAgentName?: string;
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

const EnquirySchema = new Schema<IEnquiry>(
  {
    referenceCode: { type: String, required: true, unique: true },
    userId: { type: String, index: true },
    source: {
      type: String,
      enum: ["quick_enquiry", "package", "custom_trip", "contact"],
      default: "quick_enquiry",
    },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: String,
    destination: String,
    packageId: String,
    customTripId: String,
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    routeSummary: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    nights: { type: Number, default: 4 },
    days: { type: Number, default: 5 },
    pax: {
      adults: { type: Number, default: 2 },
      children: { type: Number, default: 0 },
      infants: { type: Number, default: 0 },
      seniorCitizens: { type: Number, default: 0 },
    },
    message: String,
    quotedPriceBase: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "quoted", "approved", "converted", "closed"],
      default: "pending",
    },
    convertedBookingId: String,
    assignedAgentName: { type: String, default: "Priya Mehta" },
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

export const Enquiry: Model<IEnquiry> =
  mongoose.models.Enquiry || mongoose.model<IEnquiry>("Enquiry", EnquirySchema);

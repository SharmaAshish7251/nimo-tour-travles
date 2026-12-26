import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ITransfer extends Document {
  title: string;
  city: string;
  vehicleType: string;
  transferMode: "private" | "shared" | "ferry" | "flight";
  capacity: number;
  description: string;
  image: string;
  priceBase: number;
}

const TransferSchema = new Schema<ITransfer>(
  {
    title: { type: String, required: true },
    city: { type: String, required: true },
    vehicleType: { type: String, default: "Sedan" },
    transferMode: {
      type: String,
      enum: ["private", "shared", "ferry", "flight"],
      default: "private",
    },
    capacity: { type: Number, default: 4 },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    priceBase: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Transfer: Model<ITransfer> =
  mongoose.models.Transfer ||
  mongoose.model<ITransfer>("Transfer", TransferSchema);

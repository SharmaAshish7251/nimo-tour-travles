import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface ITheme extends Document {
  name: string;
  slug: string;
  image: string;
  description: string;
  tourCount: number;
  displayOrder: number;
}

const ThemeSchema = new Schema<ITheme>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    image: { type: String, required: true },
    description: { type: String, default: "" },
    tourCount: { type: Number, default: 0 },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Theme: Model<ITheme> =
  mongoose.models.Theme || mongoose.model<ITheme>("Theme", ThemeSchema);

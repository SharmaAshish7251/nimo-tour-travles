import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IPageSection {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
  order: number;
  title?: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
  limit?: number;
  filterTag?: string;
  extra?: Record<string, any>;
}

export interface IPageSeo {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  structuredDataType: "TravelAgency" | "WebPage" | "CollectionPage" | "FAQPage" | "Blog" | "ContactPage" | "AboutPage";
}

export interface IPageConfig extends Document {
  slug: string;
  path: string;
  label: string;
  isPublished: boolean;
  seo: IPageSeo;
  sections: IPageSection[];
  updatedAt: Date;
}

const PageSectionSchema = new Schema<IPageSection>(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    label: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    badge: { type: String, default: "" },
    ctaText: { type: String, default: "" },
    ctaLink: { type: String, default: "" },
    image: { type: String, default: "" },
    limit: { type: Number, default: 4 },
    filterTag: { type: String, default: "" },
    extra: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const PageConfigSchema = new Schema<IPageConfig>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    path: { type: String, required: true },
    label: { type: String, required: true },
    isPublished: { type: Boolean, default: true },
    seo: {
      metaTitle: { type: String, default: "" },
      metaDescription: { type: String, default: "" },
      keywords: { type: String, default: "" },
      canonicalUrl: { type: String, default: "" },
      ogTitle: { type: String, default: "" },
      ogDescription: { type: String, default: "" },
      ogImage: { type: String, default: "" },
      robotsIndex: { type: Boolean, default: true },
      robotsFollow: { type: Boolean, default: true },
      structuredDataType: {
        type: String,
        enum: ["TravelAgency", "WebPage", "CollectionPage", "FAQPage", "Blog", "ContactPage", "AboutPage"],
        default: "WebPage",
      },
    },
    sections: { type: [PageSectionSchema], default: [] },
  },
  { timestamps: true }
);

export const PageConfig: Model<IPageConfig> =
  mongoose.models.PageConfig || mongoose.model<IPageConfig>("PageConfig", PageConfigSchema);

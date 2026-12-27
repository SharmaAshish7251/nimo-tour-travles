import mongoose, { Schema, type Model, type Document } from "mongoose";

export interface IBlog extends Document {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  authorName: string;
  readingTimeMin: number;
  publishedAt: string;
  status: "draft" | "published";
}

const BlogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String, default: "" },
    content: { type: String, default: "" },
    coverImage: { type: String, required: true },
    category: { type: String, default: "Travel Tips" },
    authorName: { type: String, default: "NIMO-Travels Editorial" },
    readingTimeMin: { type: Number, default: 5 },
    publishedAt: { type: String, default: "June 15, 2025" },
    status: { type: String, enum: ["draft", "published"], default: "published" },
  },
  { timestamps: true }
);

export const Blog: Model<IBlog> =
  mongoose.models.Blog || mongoose.model<IBlog>("Blog", BlogSchema);

export interface IFaq extends Document {
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
}

const FaqSchema = new Schema<IFaq>(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    category: { type: String, default: "General" },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Faq: Model<IFaq> =
  mongoose.models.Faq || mongoose.model<IFaq>("Faq", FaqSchema);

export interface ITestimonial extends Document {
  authorName: string;
  authorRole: string;
  avatar: string;
  rating: number;
  quote: string;
  isFeatured: boolean;
  displayOrder: number;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    authorName: { type: String, required: true },
    authorRole: { type: String, default: "Traveler" },
    avatar: { type: String, default: "" },
    rating: { type: Number, default: 5 },
    quote: { type: String, required: true },
    isFeatured: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Testimonial: Model<ITestimonial> =
  mongoose.models.Testimonial ||
  mongoose.model<ITestimonial>("Testimonial", TestimonialSchema);

export interface IReview extends Document {
  packageSlug: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    packageSlug: { type: String, required: true, index: true },
    authorName: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    title: { type: String, default: "Amazing trip!" },
    comment: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
  },
  { timestamps: true }
);

export const Review: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>("Review", ReviewSchema);

export interface ISetting extends Document {
  key: string;
  brandName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  siteUrl?: string;
  gstNumber?: string;
  invoiceFooter?: string;
  address: string;
  baseCurrency: string;
  googleRating: string;
  googleReviewsCount: string;
  trustpilotText: string;
  heroTitle: string;
  heroSubtitle: string;
  featuredBannerTitle: string;
  featuredBannerSubtitle: string;
  featuredBannerPrice: number;
  soloTitle: string;
  soloSubtitle: string;
  headerConfig?: Record<string, any>;
  footerConfig?: Record<string, any>;
  pricingConfig?: {
    defaultBasePerNight: number;
    adultMultiplier: number;
    childMultiplier: number;
    seniorMultiplier: number;
    infantMultiplier: number;
    hotelMarkupPercent: number;
    activityMarkupPercent: number;
    transferMarkupPercent: number;
    taxPercent: number;
    minPriceFloor?: number;
    maxPriceCeiling?: number;
    rules?: any[];
  };
}

const SettingSchema = new Schema<ISetting>(
  {
    key: { type: String, unique: true, default: "global" },
    brandName: { type: String, default: "NIMO-Travels" },
    tagline: { type: String, default: "Discover the World, Effortlessly!" },
    contactEmail: { type: String, default: "info@nimotravels.com" },
    contactPhone: { type: String, default: "+91 12345 78901" },
    whatsappNumber: { type: String, default: "" },
    siteUrl: { type: String, default: "" },
    gstNumber: { type: String, default: "" },
    invoiceFooter: { type: String, default: "" },
    address: { type: String, default: "New Delhi, India" },
    baseCurrency: { type: String, default: "INR" },
    googleRating: { type: String, default: "4.7/5.0" },
    googleReviewsCount: { type: String, default: "2300+" },
    trustpilotText: { type: String, default: "20k+ Happy Customers" },
    heroTitle: { type: String, default: "Discover the World, Effortlessly!" },
    heroSubtitle: { type: String, default: "Tailor-made international holidays crafted around your vibe and budget." },
    featuredBannerTitle: { type: String, default: "SINGAPORE" },
    featuredBannerSubtitle: { type: String, default: "THE HEART OF UNEXPLORED HIDDEN GEMS" },
    featuredBannerPrice: { type: Number, default: 62983 },
    soloTitle: { type: String, default: "Discover the World, specially curated for you!" },
    soloSubtitle: { type: String, default: "Make the best of your solo journey with NIMO-Travels curated packages." },
    headerConfig: { type: Schema.Types.Mixed, default: {} },
    footerConfig: { type: Schema.Types.Mixed, default: {} },
    pricingConfig: {
      defaultBasePerNight: { type: Number, default: 0 },
      adultMultiplier: { type: Number, default: 1 },
      childMultiplier: { type: Number, default: 0.5 },
      seniorMultiplier: { type: Number, default: 0.85 },
      infantMultiplier: { type: Number, default: 0 },
      hotelMarkupPercent: { type: Number, default: 10 },
      activityMarkupPercent: { type: Number, default: 10 },
      transferMarkupPercent: { type: Number, default: 10 },
      taxPercent: { type: Number, default: 5 },
      minPriceFloor: { type: Number, default: 0 },
      maxPriceCeiling: { type: Number, default: 0 },
      rules: { type: Schema.Types.Mixed, default: [] },
    },
  },
  { timestamps: true }
);

export const Setting: Model<ISetting> =
  mongoose.models.Setting || mongoose.model<ISetting>("Setting", SettingSchema);

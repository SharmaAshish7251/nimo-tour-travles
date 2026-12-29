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
  instagramHandle?: string;
  instagramAppId?: string;
  instagramAppSecret?: string;
  instagramAccessToken?: string;
  instagramUserId?: string;
  instagramTokenExpiresAt?: Date;
  instagramConnectedAt?: Date;
  emailProvider?: "resend" | "smtp" | "none";
  emailFrom?: string;
  resendApiKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpSecure?: boolean;
  aiEnabled?: boolean;
  aiModel?: string;
  geminiApiKey?: string;
  aiGreeting?: string;
  aiDailyLimit?: number;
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
    instagramHandle: { type: String, default: "@ashish_sharma_lara" },
    instagramAppId: { type: String, default: "", select: false },
    instagramAppSecret: { type: String, default: "", select: false },
    instagramAccessToken: { type: String, default: "", select: false },
    instagramUserId: { type: String, default: "" },
    instagramTokenExpiresAt: { type: Date },
    instagramConnectedAt: { type: Date },
    emailProvider: {
      type: String,
      enum: ["resend", "smtp", "none"],
      default: "none",
    },
    emailFrom: { type: String, default: "NIMO-Travels <info@nimotravels.com>" },
    resendApiKey: { type: String, default: "", select: false },
    smtpHost: { type: String, default: "" },
    smtpPort: { type: Number, default: 587 },
    smtpUser: { type: String, default: "" },
    smtpPass: { type: String, default: "", select: false },
    smtpSecure: { type: Boolean, default: false },
    aiEnabled: { type: Boolean, default: true },
    aiModel: { type: String, default: "gemini-3.8-flash" },
    geminiApiKey: { type: String, default: "", select: false },
    aiGreeting: {
      type: String,
      default:
        "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, prices, FAQs, or custom trip quotes!",
    },
    aiDailyLimit: { type: Number, default: 250 },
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

const REQUIRED_SETTING_PATHS = [
  "whatsappNumber",
  "siteUrl",
  "gstNumber",
  "invoiceFooter",
  "instagramHandle",
  "instagramAppId",
  "instagramAppSecret",
  "instagramAccessToken",
  "instagramUserId",
  "instagramTokenExpiresAt",
  "instagramConnectedAt",
  "emailProvider",
  "emailFrom",
  "resendApiKey",
  "smtpHost",
  "smtpPort",
  "smtpUser",
  "smtpPass",
  "smtpSecure",
  "aiEnabled",
  "aiModel",
  "geminiApiKey",
  "aiGreeting",
  "aiDailyLimit",
  "headerConfig",
  "footerConfig",
];

function getOrCompileSettingModel(): Model<ISetting> {
  const existing = mongoose.models.Setting as Model<ISetting> | undefined;
  if (existing) {
    const isStale = REQUIRED_SETTING_PATHS.some((p) => !existing.schema.path(p));
    if (!isStale) return existing;
    mongoose.deleteModel("Setting");
  }
  return mongoose.model<ISetting>("Setting", SettingSchema);
}

export const Setting: Model<ISetting> = getOrCompileSettingModel();

export interface IInstagramPost extends Document {
  caption: string;
  image: string;
  permalink: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  likes: number;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
}

const InstagramPostSchema = new Schema<IInstagramPost>(
  {
    caption: { type: String, default: "" },
    image: { type: String, required: true },
    permalink: { type: String, required: true },
    mediaType: {
      type: String,
      enum: ["IMAGE", "VIDEO", "CAROUSEL_ALBUM"],
      default: "IMAGE",
    },
    likes: { type: Number, default: 0 },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const InstagramPost: Model<IInstagramPost> =
  mongoose.models.InstagramPost ||
  mongoose.model<IInstagramPost>("InstagramPost", InstagramPostSchema);

export interface INewsletterSubscriber extends Document {
  email: string;
  source: string;
  status: "subscribed" | "unsubscribed";
  createdAt: Date;
}

const NewsletterSubscriberSchema = new Schema<INewsletterSubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: "footer" },
    status: { type: String, enum: ["subscribed", "unsubscribed"], default: "subscribed" },
  },
  { timestamps: true }
);

export const NewsletterSubscriber: Model<INewsletterSubscriber> =
  mongoose.models.NewsletterSubscriber ||
  mongoose.model<INewsletterSubscriber>("NewsletterSubscriber", NewsletterSubscriberSchema);

export interface IAiChatMessage {
  role: "user" | "assistant";
  content: string;
  inScope?: boolean;
  notFoundInCatalog?: boolean;
  requestedDestination?: string;
  packageTitles?: string[];
  mode?: string;
  modelUsed?: string;
  latencyMs?: number;
  createdAt: Date;
}

export interface IAiConversation extends Document {
  sessionId: string;
  userId?: string;
  userName: string;
  userEmail: string;
  source: "drawer" | "advisor-page";
  pagePath: string;
  lastMessage: string;
  lastStatus: "in-scope" | "not-found" | "denied";
  requestedDestination?: string;
  lastModel: string;
  messageCount: number;
  messages: IAiChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const AiChatMessageSchema = new Schema<IAiChatMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    inScope: { type: Boolean, default: true },
    notFoundInCatalog: { type: Boolean, default: false },
    requestedDestination: { type: String, default: "" },
    packageTitles: { type: [String], default: [] },
    mode: { type: String, default: "" },
    modelUsed: { type: String, default: "" },
    latencyMs: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const AiConversationSchema = new Schema<IAiConversation>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: "" },
    userName: { type: String, default: "Guest Visitor" },
    userEmail: { type: String, default: "" },
    source: { type: String, enum: ["drawer", "advisor-page"], default: "drawer" },
    pagePath: { type: String, default: "/" },
    lastMessage: { type: String, default: "" },
    lastStatus: {
      type: String,
      enum: ["in-scope", "not-found", "denied"],
      default: "in-scope",
    },
    requestedDestination: { type: String, default: "" },
    lastModel: { type: String, default: "cached-db" },
    messageCount: { type: Number, default: 0 },
    messages: { type: [AiChatMessageSchema], default: [] },
  },
  { timestamps: true }
);

export const AiConversation: Model<IAiConversation> =
  mongoose.models.AiConversation ||
  mongoose.model<IAiConversation>("AiConversation", AiConversationSchema);

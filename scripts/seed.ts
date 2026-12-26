import fs from "node:fs";
import path from "node:path";

// Load .env / .env.local so tsx sees MONGODB_URI without extra deps
for (const envFile of [".env.local", ".env"]) {
  const fullPath = path.join(process.cwd(), envFile);
  if (fs.existsSync(fullPath)) {
    const raw = fs.readFileSync(fullPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db";
import {
  User,
  Destination,
  Theme,
  Hotel,
  Activity,
  Transfer,
  Package,
  Booking,
  Enquiry,
  Blog,
  Faq,
  Testimonial,
  Review,
  Setting,
} from "../src/models";
import {
  SEED_DESTINATIONS,
  SEED_THEMES,
  SEED_HOTELS,
  SEED_ACTIVITIES,
  SEED_TRANSFERS,
  SEED_PACKAGES,
  SEED_BLOGS,
  SEED_TESTIMONIALS,
  SEED_FAQS,
} from "../src/data/seedData";

async function seed() {
  await connectDB();
  console.log("Connected to MongoDB. Seeding Vacay Thrills...");

  // 1. Users (admin, agent, customer)
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const agentHash = await bcrypt.hash("Agent@123", 10);
  const userHash = await bcrypt.hash("User@123", 10);

  await User.findOneAndUpdate(
    { email: "admin@vacaythrills.com" },
    { name: "Vacay Admin", email: "admin@vacaythrills.com", passwordHash: adminHash, role: "admin", phone: "+91 98765 00001" },
    { upsert: true, new: true }
  );
  await User.findOneAndUpdate(
    { email: "agent@vacaythrills.com" },
    { name: "Priya Mehta", email: "agent@vacaythrills.com", passwordHash: agentHash, role: "agent", phone: "+91 98765 00002" },
    { upsert: true, new: true }
  );
  const customer = await User.findOneAndUpdate(
    { email: "ajay@example.com" },
    {
      name: "Ajay Khanna",
      email: "ajay@example.com",
      passwordHash: userHash,
      role: "customer",
      phone: "+91 98765 43210",
      avatar: "/images/figma/raw_13.jpeg",
      savedTravellers: [
        { fullName: "Ajay Khanna", type: "adult", gender: "Male", nationality: "Indian", passportNumber: "N8472910", passportExpiry: "2030-05-12" },
        { fullName: "Meera Khanna", type: "adult", gender: "Female", nationality: "Indian", passportNumber: "N8472911", passportExpiry: "2030-05-12" },
      ],
    },
    { upsert: true, new: true }
  );

  // 2. Catalog
  await Promise.all([
    Destination.deleteMany({}),
    Theme.deleteMany({}),
    Hotel.deleteMany({}),
    Activity.deleteMany({}),
    Transfer.deleteMany({}),
    Package.deleteMany({}),
    Blog.deleteMany({}),
    Testimonial.deleteMany({}),
    Faq.deleteMany({}),
    Review.deleteMany({}),
  ]);

  await Destination.insertMany(SEED_DESTINATIONS);
  await Theme.insertMany(SEED_THEMES);
  await Hotel.insertMany(SEED_HOTELS);
  await Activity.insertMany(SEED_ACTIVITIES);
  await Transfer.insertMany(SEED_TRANSFERS);
  await Package.insertMany(SEED_PACKAGES);
  await Blog.insertMany(SEED_BLOGS);
  await Testimonial.insertMany(SEED_TESTIMONIALS);
  await Faq.insertMany(SEED_FAQS);

  await Review.insertMany([
    { packageSlug: "most-wanted-thailand-holiday", authorName: "Ajay Khanna", rating: 5, title: "Best island trip ever!", comment: "Everything from Krabi ferry to Phi Phi speedboat was punctual and seamless." },
    { packageSlug: "most-wanted-thailand-holiday", authorName: "Rebecca Smith", rating: 5, title: "Amazing beachfront resorts", comment: "Loved the resort picks and responsive 24/7 concierge support." },
    { packageSlug: "dubai-highlights-desert-safari", authorName: "Arjun Verma", rating: 5, title: "Desert ATV was unforgettable", comment: "Super well organized Dubai holiday with great hotel location." },
  ]);

  // 3. Global Settings
  await Setting.findOneAndUpdate({ key: "global" }, { key: "global" }, { upsert: true });

  // 4. Sample Booking & Enquiry for Ajay Khanna
  await Booking.findOneAndUpdate(
    { referenceCode: "VT-BK-202501" },
    {
      referenceCode: "VT-BK-202501",
      userId: String(customer._id),
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      packageSlug: "most-wanted-thailand-holiday",
      title: "Most Wanted Thailand Holiday",
      subtitle: "2 Nights Krabi, 3 Nights Phuket",
      routeSummary: "Krabi to Phuket",
      coverImage: "/images/figma/raw_20.png",
      nights: 5,
      days: 6,
      startDate: "2025-07-12",
      endDate: "2025-07-17",
      status: "upcoming",
      paymentStatus: "paid",
      totalPriceBase: 125966,
      paidAmountBase: 125966,
      pax: { adults: 2, children: 0, infants: 0, seniorCitizens: 0 },
      itineraryDays: SEED_PACKAGES[0].itineraryDays,
      travellers: customer.savedTravellers,
      flights: [
        { airline: "Thai Airways", flightNumber: "TG-316", pnr: "VT89TH", from: "DEL", to: "HKT", departureAt: "2025-07-12 03:45", arrivalAt: "2025-07-12 09:20", status: "Confirmed" },
      ],
      transfers: [
        { title: "Krabi Airport to Hotel", vehicleType: "Private Sedan", pickupLocation: "Krabi Airport (KBV)", dropLocation: "Krabi Cliffside Villas", pickupAt: "2025-07-12 10:30", driverName: "Somchai K.", driverPhone: "+66 81 234 5678" },
      ],
      visaItems: [
        { country: "Thailand", applicantName: "Ajay Khanna", status: "Approved", note: "Visa-free entry confirmed" },
        { country: "Thailand", applicantName: "Meera Khanna", status: "Approved", note: "Visa-free entry confirmed" },
      ],
      insuranceItems: [
        { provider: "VacayShield Global", policyNumber: "VS-991042", coverageAmount: "$100,000", validFrom: "2025-07-12", validTo: "2025-07-18", status: "Active" },
      ],
      communication: [
        { id: "m1", senderName: "Priya Mehta", senderRole: "agent", message: "Welcome aboard! Your Krabi & Phuket vouchers are confirmed and ready.", createdAt: "2025-06-20 11:00" },
        { id: "m2", senderName: "Ajay Khanna", senderRole: "customer", message: "Thanks Priya! Can we request an early check-in at Andaman Resort?", createdAt: "2025-06-20 14:22" },
      ],
      notes: [
        { id: "n1", authorName: "Priya Mehta", authorRole: "agent", visibility: "shared", content: "Vegetarian breakfast preferences noted with both resorts.", createdAt: "2025-06-20 11:15" },
      ],
    },
    { upsert: true }
  );

  await Enquiry.findOneAndUpdate(
    { referenceCode: "VT-ENQ-202501" },
    {
      referenceCode: "VT-ENQ-202501",
      userId: String(customer._id),
      source: "custom_trip",
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      destination: "Dubai",
      title: "Custom Dubai & Abu Dhabi Escape",
      subtitle: "4 Nights Dubai, 1 Night Abu Dhabi",
      routeSummary: "Dubai → Abu Dhabi",
      coverImage: "/images/figma/raw_5.jpeg",
      startDate: "2025-09-10",
      endDate: "2025-09-15",
      nights: 5,
      days: 6,
      pax: { adults: 2, children: 1, infants: 0, seniorCitizens: 0 },
      message: "Looking for 5-star hotel near Marina and ATV desert safari.",
      quotedPriceBase: 148000,
      status: "quoted",
      assignedAgentName: "Priya Mehta",
      itineraryDays: SEED_PACKAGES[1].itineraryDays,
      travellers: customer.savedTravellers,
      communication: [
        { id: "em1", senderName: "Priya Mehta", senderRole: "agent", message: "We have prepared a custom quote including Burj Vista Grand and Yas Island passes.", createdAt: "2025-06-22 10:15" },
      ],
      notes: [],
    },
    { upsert: true }
  );

  console.log("✅ Seed completed successfully!");
  console.log("Demo accounts:");
  console.log("  Admin:    admin@vacaythrills.com / Admin@123");
  console.log("  Agent:    agent@vacaythrills.com / Agent@123");
  console.log("  Customer: ajay@example.com / User@123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

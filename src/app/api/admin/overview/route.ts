import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Package, Booking, Enquiry, User, Destination, Blog, Faq } from "@/models";

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const [packages, bookings, enquiries, users, destinations, blogs, faqs] =
      await Promise.all([
        Package.find().sort({ createdAt: -1 }).lean(),
        Booking.find().sort({ createdAt: -1 }).lean(),
        Enquiry.find().sort({ createdAt: -1 }).lean(),
        User.find().select("-passwordHash").sort({ createdAt: -1 }).lean(),
        Destination.find().sort({ displayOrder: 1 }).lean(),
        Blog.find().sort({ createdAt: -1 }).lean(),
        Faq.find().sort({ displayOrder: 1 }).lean(),
      ]);

    const totalRevenue = bookings.reduce((s, b: any) => s + (Number(b?.totalPriceBase) || 0), 0);
    const totalCollected = bookings.reduce((s, b: any) => s + (Number(b?.paidAmountBase) || 0), 0);
    const outstandingBalance = Math.max(0, totalRevenue - totalCollected);
    const avgBookingValue = bookings.length > 0 ? Math.round(totalRevenue / bookings.length) : 0;

    const statusCounts = {
      pending: enquiries.filter((e: any) => e?.status === "pending").length,
      quoted: enquiries.filter((e: any) => e?.status === "quoted").length,
      approved: enquiries.filter((e: any) => e?.status === "approved").length,
      converted: enquiries.filter((e: any) => e?.status === "converted").length,
      closed: enquiries.filter((e: any) => e?.status === "closed").length,
    };

    const conversionRate =
      enquiries.length > 0
        ? Math.round((statusCounts.converted / enquiries.length) * 100)
        : 0;

    // Revenue / Package breakdown by destination
    const destMap = new Map<string, { name: string; packages: number; revenue: number }>();
    for (const p of packages as any[]) {
      const name = p?.destinationName || "Other";
      const cur = destMap.get(name) || { name, packages: 0, revenue: 0 };
      cur.packages += 1;
      destMap.set(name, cur);
    }
    for (const b of bookings as any[]) {
      const title = String(b?.title ?? "").toLowerCase();
      for (const [k, v] of destMap.entries()) {
        if (title.includes(k.toLowerCase())) {
          v.revenue += Number(b?.totalPriceBase) || 0;
          break;
        }
      }
    }

    return NextResponse.json({
      connected: true,
      stats: {
        packages: packages.length,
        bookings: bookings.length,
        enquiries: enquiries.length,
        users: users.length,
        destinations: destinations.length,
        blogs: blogs.length,
        faqs: faqs.length,
        revenue: totalRevenue,
        collected: totalCollected,
        outstandingBalance,
        avgBookingValue,
        conversionRate,
        pendingEnquiries: statusCounts.pending,
        unpaidBookings: bookings.filter((b: any) => b?.paymentStatus !== "paid").length,
      },
      pipeline: statusCounts,
      destinationBreakdown: Array.from(destMap.values()).slice(0, 6),
      packages,
      bookings,
      enquiries,
      users,
      destinations,
      blogs,
      faqs,
    });
  } catch {
    return NextResponse.json({
      connected: false,
      stats: {
        packages: 0,
        bookings: 0,
        enquiries: 0,
        users: 0,
        destinations: 0,
        blogs: 0,
        faqs: 0,
        revenue: 0,
        collected: 0,
        outstandingBalance: 0,
        avgBookingValue: 0,
        conversionRate: 0,
        pendingEnquiries: 0,
        unpaidBookings: 0,
      },
      pipeline: { pending: 0, quoted: 0, approved: 0, converted: 0, closed: 0 },
      destinationBreakdown: [],
      packages: [],
      bookings: [],
      enquiries: [],
      users: [],
      destinations: [],
      blogs: [],
      faqs: [],
    });
  }
}

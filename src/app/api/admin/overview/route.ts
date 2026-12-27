import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Package, Booking, Enquiry, User, Destination, Blog, Faq } from "@/models";

const LIST_LIMIT = 500;

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();

    const [
      packagesCount,
      bookingsCount,
      enquiriesCount,
      usersCount,
      destinationsCount,
      blogsCount,
      faqsCount,
      bookingAgg,
      enquiryPipelineAgg,
      destPkgAgg,
      packages,
      bookings,
      enquiries,
      users,
      destinations,
      blogs,
      faqs,
    ] = await Promise.all([
      Package.countDocuments(),
      Booking.countDocuments(),
      Enquiry.countDocuments(),
      User.countDocuments(),
      Destination.countDocuments(),
      Blog.countDocuments(),
      Faq.countDocuments(),
      Booking.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: { $ifNull: ["$totalPriceBase", 0] } },
            totalCollected: { $sum: { $ifNull: ["$paidAmountBase", 0] } },
            unpaidBookings: {
              $sum: { $cond: [{ $ne: ["$paymentStatus", "paid"] }, 1, 0] },
            },
          },
        },
      ]),
      Enquiry.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Package.aggregate([
        {
          $group: {
            _id: { $ifNull: ["$destinationName", "Other"] },
            packages: { $sum: 1 },
          },
        },
        { $sort: { packages: -1 } },
        { $limit: 6 },
      ]),
      Package.find().sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      Booking.find().sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      Enquiry.find().sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      Destination.find().sort({ displayOrder: 1 }).limit(LIST_LIMIT).lean(),
      Blog.find().sort({ createdAt: -1 }).limit(LIST_LIMIT).lean(),
      Faq.find().sort({ displayOrder: 1 }).limit(LIST_LIMIT).lean(),
    ]);

    const totalRevenue = Number(bookingAgg?.[0]?.totalRevenue) || 0;
    const totalCollected = Number(bookingAgg?.[0]?.totalCollected) || 0;
    const unpaidBookings = Number(bookingAgg?.[0]?.unpaidBookings) || 0;
    const outstandingBalance = Math.max(0, totalRevenue - totalCollected);
    const avgBookingValue = bookingsCount > 0 ? Math.round(totalRevenue / bookingsCount) : 0;

    const statusCounts: Record<string, number> = {
      pending: 0,
      quoted: 0,
      approved: 0,
      converted: 0,
      closed: 0,
    };
    for (const row of enquiryPipelineAgg as { _id?: string; count?: number }[]) {
      if (row?._id && row._id in statusCounts) {
        statusCounts[row._id] = Number(row.count) || 0;
      }
    }

    const conversionRate =
      enquiriesCount > 0
        ? Math.round((statusCounts.converted / enquiriesCount) * 100)
        : 0;

    const destinationBreakdown = (destPkgAgg as { _id?: string; packages?: number }[]).map(
      (d) => ({
        name: d?._id || "Other",
        packages: Number(d?.packages) || 0,
        revenue: 0,
      })
    );

    return NextResponse.json({
      connected: true,
      stats: {
        packages: packagesCount,
        bookings: bookingsCount,
        enquiries: enquiriesCount,
        users: usersCount,
        destinations: destinationsCount,
        blogs: blogsCount,
        faqs: faqsCount,
        revenue: totalRevenue,
        collected: totalCollected,
        outstandingBalance,
        avgBookingValue,
        conversionRate,
        pendingEnquiries: statusCounts.pending,
        unpaidBookings,
      },
      pipeline: statusCounts,
      destinationBreakdown,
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

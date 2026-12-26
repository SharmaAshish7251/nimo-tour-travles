import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Package, Booking, Enquiry, User, Destination, Blog } from "@/models";

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const [packages, bookings, enquiries, users, destinations, blogs] = await Promise.all([
      Package.countDocuments(),
      Booking.countDocuments(),
      Enquiry.countDocuments(),
      User.countDocuments(),
      Destination.countDocuments(),
      Blog.countDocuments(),
    ]);
    const recentEnquiries = await Enquiry.find().sort({ createdAt: -1 }).limit(5).lean();
    const recentBookings = await Booking.find().sort({ createdAt: -1 }).limit(5).lean();
    const revenueAgg = await Booking.aggregate([
      { $group: { _id: null, total: { $sum: "$totalPriceBase" } } },
    ]);
    return NextResponse.json({
      stats: {
        packages,
        bookings,
        enquiries,
        users,
        destinations,
        blogs,
        revenue: revenueAgg[0]?.total || 0,
      },
      recentEnquiries,
      recentBookings,
      connected: true,
    });
  } catch {
    return NextResponse.json({
      stats: {
        packages: 8,
        bookings: 2,
        enquiries: 3,
        users: 3,
        destinations: 8,
        blogs: 3,
        revenue: 273966,
      },
      recentEnquiries: [],
      recentBookings: [],
      connected: false,
    });
  }
}

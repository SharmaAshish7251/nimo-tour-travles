import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models";
import { getSession } from "@/lib/auth";
import { AccountPortal } from "@/components/AccountPortal";

export const dynamic = "force-dynamic";

export default async function MyEnquiriesPage() {
  let items: any[] = [];
  try {
    await connectDB();
    const session = await getSession();
    const query = session ? { $or: [{ userId: session.id }, { customerEmail: session.email }] } : {};
    const docs = await Enquiry.find(query).sort({ createdAt: -1 }).lean();
    items = JSON.parse(JSON.stringify(docs));
  } catch {}
  return <AccountPortal mode="enquiries" initialItems={items} />;
}

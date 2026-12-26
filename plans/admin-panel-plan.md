# Vacay Thrills — Professional Admin Panel Plan

> Inspired by leading tour operator platforms (**Tourwriter**, **Sembark**, **TourSoft**, **Seatsy**, **mTrip**).  
> Follows [AGENTS.md](../AGENTS.md): null safety & fallbacks, desktop/tablet/mobile responsive, **Font Awesome icons only**, plans stored in `/plans/`.

## Core Modules

1. **Command Center Dashboard (`/admin`)**
   - KPI Row: *Total Revenue (TTV)*, *Avg Booking Value*, *Conversion Rate %*, *Pending Enquiries / Action Items*
   - Sales Pipeline Funnel (*Pending → Quoted → Approved → Converted*)
   - Revenue & Package Breakdown by Destination (visual horizontal bars)
   - Exception / Urgent Operations Panel (unpaid balances, pending quotes, upcoming departures)
   - Recent Enquiries & Recent Bookings quick-open feed

2. **Enquiries & Lead CRM**
   - **Table View** + **Kanban Pipeline View** toggle (`Pending` / `Quoted` / `Approved` / `Converted` / `Closed`)
   - Search & filter by status/source
   - **Slide-Over Detail Drawer**: update status, edit quote price, assign agent, add reply/notes, **1-click Convert → Booking**

3. **Bookings & Operations Console**
   - Filter tabs: *All*, *Upcoming*, *Completed*, *Cancelled* + Payment status badges (`Paid`, `Partial`, `Unpaid`, `Refunded`)
   - Balance Due calculator (`totalPriceBase - paidAmountBase`)
   - **Slide-Over Operations Drawer**: update booking/payment status, log payment received, inspect travellers/flights/transfers/visa/insurance, add agent note

4. **Packages & Catalog Manager**
   - Searchable Packages table with image thumbnail, status, star rating, price, duration, Edit/View/Delete
   - Labeled **Create / Edit Package** drawer/form with null-safe guards, automatic cache invalidation (`revalidateCacheTags`)
   - **Destinations** directory & **Blogs / FAQs** CMS overview

5. **Users & Agents + Settings & Cache**
   - Customer / Agent / Admin directory with role badges
   - Global brand & currency settings + 1-click **Refresh Site Cache** button

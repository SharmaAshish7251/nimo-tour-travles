# NIMO-Travels — Professional Dynamic Pricing Rules Engine Plan

> Inspired by **Bōkun**, **FareHarbor**, **Tourwriter**, and **Booking.com**.  
> Follows [AGENTS.md](../AGENTS.md): null safety & fallbacks, mobile/tablet/desktop responsive, **Font Awesome icons only**, plans stored in `/plans/`.

## Priority Cascade Evaluation
1. **Base Component Sum** — Hotels + Activities × Weighted Pax + Transfers (or optional base/day fallback)
2. **Service Markups** — Hotel %, Activity %, Transfer %
3. **Conditional Pricing Rules** (evaluated by `priority`, ascending):
   - *Seasonal* (date range)
   - *Early Bird* (`minLeadDays` before departure)
   - *Last Minute* (`maxLeadDays` before departure)
   - *Group Size Tier* (`minPax` / `maxPax`)
   - *Weekend Departure* (Fri / Sat / Sun start)
   - *Destination Specific* (matching stops)
   - *Promo Code* (matching customer coupon code)
4. **Guardrails** — absolute `minPriceFloor` & `maxPriceCeiling` protection
5. **Tax (GST %)** — applied on post-guardrail subtotal

## Admin Experience (`/admin` → Pricing Engine)
- **Filter & search rules** by *Rule Type*, *Active/Paused*, and keyword
- **Add / Edit / Duplicate / Toggle / Delete** conditional pricing rules with full `<label htmlFor>` forms
- **Interactive Live Simulator** to test any combination of *Destination, Start Date, Nights, Pax, Sample Base Cost, and Promo Code* and inspect each matched rule in real time

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface HeaderNavItem {
  id: string;
  label: string;
  href: string;
  children: NavLinkItem[];
}

export interface HeaderConfig {
  brandPrefix: string;
  brandAccent: string;
  logoUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  showCurrency: boolean;
  showCta: boolean;
  ctaLabel: string;
  ctaLink: string;
  showAuthButtons: boolean;
  navItems: HeaderNavItem[];
}

export interface FooterConfig {
  showReviewStripOnHome: boolean;
  showCurrency: boolean;
  showNewsletter: boolean;
  newsletterTitle: string;
  newsletterSubtitle: string;
  showTrustStrip: boolean;
  reviewTitle: string;
  reviewSubtitle: string;
  googleRating: string;
  googleReviewsCount: string;
  reviewPhotos: string[];
  logoUrl: string;
  brandName: string;
  bio: string;
  col1Title: string;
  col1Links: NavLinkItem[];
  destinationsTitle: string;
  destinationsLinks: NavLinkItem[];
  col2Title: string;
  col2Links: NavLinkItem[];
  socialTitle: string;
  socialLinks: {
    linkedin: string;
    facebook: string;
    instagram: string;
    twitter: string;
    youtube: string;
  };
  contactTitle: string;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  copyrightText: string;
  legalLinks: NavLinkItem[];
}

export interface SiteLayoutDTO {
  header: HeaderConfig;
  footer: FooterConfig;
}

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  brandPrefix: "NIMO-",
  brandAccent: "Travels",
  logoUrl: "/svg/figma/logo_mark.svg",
  announcementEnabled: false,
  announcementText: "Use code NIMO10 for 10% off your first custom holiday!",
  announcementLink: "/plan-trip",
  showCurrency: true,
  showCta: true,
  ctaLabel: "Plan Your Trip",
  ctaLink: "/plan-trip",
  showAuthButtons: true,
  navItems: [
    {
      id: "explore",
      label: "Explore Destinations",
      href: "/packages",
      children: [
        { label: "Dubai", href: "/packages?destination=dubai" },
        { label: "Phuket", href: "/packages?destination=phuket" },
        { label: "Paris", href: "/packages?destination=paris" },
        { label: "Singapore", href: "/packages?destination=singapore" },
        { label: "Turkey", href: "/packages?destination=turkey" },
        { label: "Norway", href: "/packages?destination=norway" },
        { label: "London", href: "/packages?destination=london" },
      ],
    },
    {
      id: "tours",
      label: "Tour Packages",
      href: "/packages",
      children: [
        { label: "Customizable Packages", href: "/packages?packageType=customizable" },
        { label: "Group Departures", href: "/packages?packageType=group" },
        { label: "Luxury & Premium", href: "/packages?premium=true" },
      ],
    },
    {
      id: "themes",
      label: "Theme Packages",
      href: "/packages",
      children: [
        { label: "Honeymoon Special", href: "/packages?theme=honeymoon" },
        { label: "Family Tours", href: "/packages?theme=family" },
        { label: "Beach Tours", href: "/packages?theme=beach" },
        { label: "Next-Gen Adventures", href: "/packages?theme=adventure" },
        { label: "Culture & Heritage", href: "/packages?theme=culture" },
      ],
    },
    {
      id: "contact",
      label: "Contact Us",
      href: "/contact",
      children: [],
    },
  ],
};

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  showReviewStripOnHome: true,
  showCurrency: true,
  showNewsletter: true,
  newsletterTitle: "Get Exclusive Holiday Deals",
  newsletterSubtitle: "Handpicked offers & new itineraries — no spam.",
  showTrustStrip: true,
  reviewTitle: "Our Customers Love",
  reviewSubtitle: "Loved by travelers & industry partners across the world",
  googleRating: "4.7/5.0",
  googleReviewsCount: "2300+ Reviews",
  reviewPhotos: [
    "/images/figma/raw_12.jpeg",
    "/images/figma/raw_1.jpeg",
    "/images/figma/raw_13.jpeg",
    "/images/figma/raw_19.png",
    "/images/figma/raw_20.png",
  ],
  logoUrl: "/svg/figma/logo_mark.svg",
  brandName: "NIMO-Travels",
  bio: "Tailor-made international holidays crafted around your vibe and budget. Trusted by 20,000+ happy travelers with 24×7 concierge support and verified global partners.",
  col1Title: "Company",
  col1Links: [
    { label: "About Us", href: "/about" },
    { label: "Our Team", href: "/about" },
    { label: "Careers", href: "/contact" },
    { label: "Travelogs", href: "/blogs" },
    { label: "Reviews", href: "/testimonials" },
    { label: "Testimonials", href: "/testimonials" },
  ],
  destinationsTitle: "Destinations",
  destinationsLinks: [
    { label: "Bali Tours", href: "/packages?destination=bali" },
    { label: "Dubai Holidays", href: "/packages?destination=dubai" },
    { label: "Maldives Escape", href: "/packages?destination=maldives" },
    { label: "Europe Packages", href: "/packages?destination=europe" },
    { label: "Thailand Trips", href: "/packages?destination=thailand" },
  ],
  col2Title: "Support",
  col2Links: [
    { label: "FAQs", href: "/faqs" },
    { label: "Contact Us", href: "/contact" },
    { label: "Plan Custom Trip", href: "/plan-trip" },
    { label: "Terms of Use", href: "/faqs" },
    { label: "Privacy Policy", href: "/faqs" },
  ],
  socialTitle: "Connect With Us",
  socialLinks: {
    linkedin: "#",
    facebook: "#",
    instagram: "https://www.instagram.com/ashish_sharma_lara/",
    twitter: "",
    youtube: "#",
  },
  contactTitle: "Contact & Social",
  address: "Connaught Place, New Delhi, India",
  phone: "+91 12345 78901",
  email: "info@nimotravels.com",
  whatsappNumber: "",
  copyrightText: "© {year} NIMO-Travels. All rights reserved.",
  legalLinks: [
    { label: "Terms of Use", href: "/faqs" },
    { label: "Privacy Policy", href: "/faqs" },
  ],
};

export function getDefaultSiteLayout(): SiteLayoutDTO {
  return JSON.parse(
    JSON.stringify({
      header: DEFAULT_HEADER_CONFIG,
      footer: DEFAULT_FOOTER_CONFIG,
    })
  );
}

function normLinks(arr: any, fallback: NavLinkItem[]): NavLinkItem[] {
  if (!Array.isArray(arr)) return fallback;
  return arr
    .map((l: any) => ({
      label: String(l?.label ?? "").trim(),
      href: String(l?.href ?? "#").trim() || "#",
    }))
    .filter((l: NavLinkItem) => Boolean(l.label));
}

export function normalizeSiteLayout(rawHeader?: any, rawFooter?: any): SiteLayoutDTO {
  const def = getDefaultSiteLayout();
  const h = rawHeader && typeof rawHeader === "object" ? rawHeader : {};
  const f = rawFooter && typeof rawFooter === "object" ? rawFooter : {};

  const navItems: HeaderNavItem[] = Array.isArray(h.navItems)
    ? h.navItems
        .map((it: any, idx: number) => ({
          id: String(it?.id || `nav-${idx}`),
          label: String(it?.label ?? "").trim(),
          href: String(it?.href ?? "/").trim() || "/",
          children: normLinks(it?.children, []),
        }))
        .filter((it: HeaderNavItem) => Boolean(it.label))
    : def.header.navItems;

  return {
    header: {
      brandPrefix: h.brandPrefix !== undefined ? String(h.brandPrefix) : def.header.brandPrefix,
      brandAccent: h.brandAccent !== undefined ? String(h.brandAccent) : def.header.brandAccent,
      logoUrl: String(h.logoUrl || def.header.logoUrl),
      announcementEnabled: Boolean(h.announcementEnabled),
      announcementText: h.announcementText !== undefined ? String(h.announcementText) : def.header.announcementText,
      announcementLink: h.announcementLink !== undefined ? String(h.announcementLink) : def.header.announcementLink,
      showCurrency: h.showCurrency !== false,
      showCta: h.showCta !== false,
      ctaLabel: String(h.ctaLabel ?? def.header.ctaLabel),
      ctaLink: String(h.ctaLink ?? def.header.ctaLink),
      showAuthButtons: h.showAuthButtons !== false,
      navItems: navItems.length > 0 ? navItems : def.header.navItems,
    },
    footer: {
      showReviewStripOnHome: f.showReviewStripOnHome !== false,
      showCurrency: f.showCurrency !== false,
      showNewsletter: f.showNewsletter !== false,
      newsletterTitle: String(f.newsletterTitle ?? def.footer.newsletterTitle),
      newsletterSubtitle: String(f.newsletterSubtitle ?? def.footer.newsletterSubtitle),
      showTrustStrip: f.showTrustStrip !== false,
      reviewTitle: String(f.reviewTitle ?? def.footer.reviewTitle),
      reviewSubtitle: String(f.reviewSubtitle ?? def.footer.reviewSubtitle),
      googleRating: String(f.googleRating ?? def.footer.googleRating),
      googleReviewsCount: String(f.googleReviewsCount ?? def.footer.googleReviewsCount),
      reviewPhotos: Array.isArray(f.reviewPhotos) && f.reviewPhotos.length > 0
        ? f.reviewPhotos.map((u: any) => String(u ?? "").trim()).filter(Boolean)
        : def.footer.reviewPhotos,
      logoUrl: String(f.logoUrl || def.footer.logoUrl),
      brandName: String(f.brandName ?? def.footer.brandName),
      bio: String(f.bio ?? def.footer.bio),
      col1Title: String(f.col1Title ?? def.footer.col1Title),
      col1Links: normLinks(f.col1Links, def.footer.col1Links),
      destinationsTitle: String(f.destinationsTitle ?? def.footer.destinationsTitle),
      destinationsLinks: normLinks(f.destinationsLinks, def.footer.destinationsLinks),
      col2Title: String(f.col2Title ?? def.footer.col2Title),
      col2Links: normLinks(f.col2Links, def.footer.col2Links),
      socialTitle: String(f.socialTitle ?? def.footer.socialTitle),
      socialLinks: {
        linkedin: String(f.socialLinks?.linkedin ?? def.footer.socialLinks.linkedin),
        facebook: String(f.socialLinks?.facebook ?? def.footer.socialLinks.facebook),
        instagram: String(f.socialLinks?.instagram ?? def.footer.socialLinks.instagram),
        twitter: String(f.socialLinks?.twitter ?? def.footer.socialLinks.twitter),
        youtube: String(f.socialLinks?.youtube ?? def.footer.socialLinks.youtube),
      },
      contactTitle: String(f.contactTitle ?? def.footer.contactTitle),
      address: String(f.address ?? def.footer.address),
      phone: String(f.phone ?? def.footer.phone),
      email: String(f.email ?? def.footer.email),
      whatsappNumber: String(f.whatsappNumber ?? def.footer.whatsappNumber),
      copyrightText: String(f.copyrightText ?? def.footer.copyrightText),
      legalLinks: normLinks(f.legalLinks, def.footer.legalLinks),
    },
  };
}

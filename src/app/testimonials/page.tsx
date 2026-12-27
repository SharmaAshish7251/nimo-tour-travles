import type { Metadata } from "next";
import { getPageConfig, getTestimonials } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { TestimonialsClient } from "@/components/TestimonialsClient";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("testimonials");
}

const EXTRA_QUOTES = [
  { authorName: "Ananya Mehta", authorRole: "Traveler", quote: "From planning to return, everything was seamless. The local guides were knowledgeable and the accommodations exceeded expectations!" },
  { authorName: "Rahul Sinha", authorRole: "Traveler", quote: "This was the best decision we made for our honeymoon! Beautiful destinations, personalized service, and zero stress." },
  { authorName: "Nina D'Souza", authorRole: "Traveler", quote: "As a solo traveler, I was nervous at first—but this team made me feel safe and truly taken care of. The trip was unforgettable." },
  { authorName: "Vikram Shah", authorRole: "Traveler", quote: "Every detail was perfect. We saw hidden gems and enjoyed experiences we'd never have found on our own." },
  { authorName: "Shruti Kapoor", authorRole: "Traveler", quote: "Booking with them made our family vacation smooth and memorable. My kids still talk about the desert safari!" },
  { authorName: "Karan Thakkar", authorRole: "Traveler", quote: "I've traveled with many agencies before, but this one stood out for their attention to detail and genuine hospitality." },
];

export default async function TestimonialsPage() {
  const [dbItems, pageConfig] = await Promise.all([getTestimonials(), getPageConfig("testimonials")]);
  const items = [...(Array.isArray(dbItems) ? dbItems : []), ...EXTRA_QUOTES];
  return <TestimonialsClient items={items} pageConfig={pageConfig} />;
}

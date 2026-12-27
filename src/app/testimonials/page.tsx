import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faQuoteLeft } from "@fortawesome/free-solid-svg-icons";
import { getPageConfig, getTestimonials } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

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
  const intro = pageConfig?.sections?.[0];
  const items = [...(Array.isArray(dbItems) ? dbItems : []), ...EXTRA_QUOTES];

  return (
    <div className="bg-white pb-16">
      {/* Peach Hero Wash matching Figma testimonials.png */}
      <section className="hero-wash border-b border-[#eceef4] py-12">
        <div className="container-vt grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="text-xs text-muted">
              <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
              <strong className="text-navy">Testimonials</strong>
            </p>
            <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">
              {intro?.title || "Testimonials"}
            </h1>
            <p className="mt-3 text-sm font-bold text-navy">Hear It from the Happy Travelers</p>
            <p className="mt-1 text-sm text-gray-600">
              {intro?.subtitle || "Wondering what it's like to travel with us? Hear directly from the people who've been there, done that, & loved it!"}
            </p>
          </div>
          <div className="md:col-span-5 md:flex md:justify-end">
            <img
              src={intro?.image || "/images/figma/raw_12.jpeg"}
              alt="Happy NIMO-Travels travelers"
              className="h-52 w-full max-w-sm rounded-3xl object-cover shadow-card"
            />
          </div>
        </div>
      </section>

      <section className="container-vt py-14">
        <h2 className="text-2xl font-extrabold text-navy">Our Travellers, Their Words</h2>
        <p className="mt-1 text-xs text-muted">
          Every trip we plan is personal, and every review is a reflection of the memories made.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t: any, i: number) => (
            <div
              key={i}
              className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#f2dfd4] bg-white p-6 shadow-sm"
            >
              <FontAwesomeIcon
                icon={faQuoteLeft}
                className="pointer-events-none absolute left-4 top-4 h-10 w-10 text-peach"
                aria-hidden="true"
              />
              <p className="relative z-10 text-sm italic leading-relaxed text-gray-700">
                {t?.quote ?? ""}
              </p>
              <div className="relative z-10 mt-6">
                <p className="text-sm font-bold text-navy">{t?.authorName ?? "Traveler"}</p>
                <p className="text-[11px] text-muted">{t?.authorRole ?? "Traveler"}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

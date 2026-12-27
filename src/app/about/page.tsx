import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("about");
}
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMapPin,
  faUserCheck,
  faRoute,
  faUsers,
  faGlobe,
  faHeart,
} from "@fortawesome/free-solid-svg-icons";
import {
  faFacebookF,
  faInstagram,
  faLinkedinIn,
} from "@fortawesome/free-brands-svg-icons";

const STATS = [
  { icon: faMapPin, value: "240+", label: "Tours Completed" },
  { icon: faUserCheck, value: "3672+", label: "Happy Customers" },
  { icon: faRoute, value: "2500+", label: "Total Destinations" },
  { icon: faUsers, value: "325+", label: "Tour Experts" },
  { icon: faHeart, value: "202K", label: "Instagram Followers" },
  { icon: faGlobe, value: "68 Mn.+", label: "Monthly Active Views" },
];

const LEADERS = [
  { name: "Zane Smith", role: "CEO", img: "/images/figma/raw_13.jpeg" },
  { name: "Maya Mathy", role: "Founder", img: "/images/figma/raw_1.jpeg" },
  { name: "Elena Betiye", role: "Product Designer", img: "/images/figma/raw_12.jpeg" },
  { name: "Dominic Dara", role: "Head of Operations", img: "/images/figma/extra_1.jpeg" },
];

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* Hero Wash matching Figma about_us.png */}
      <section className="hero-wash border-b border-[#eceef4] py-12">
        <div className="container-vt grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="text-xs text-muted">
              <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
              <strong className="text-navy">About Us</strong>
            </p>
            <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">
              About Us
            </h1>
            <p className="mt-3 text-sm font-bold text-navy">
              Every Journey Starts with a Story — Here&apos;s Ours.
            </p>
            <p className="mt-1 max-w-xl text-sm text-gray-600">
              What began as a shared love for travel quickly turned into a mission to help others explore the world effortlessly with tailor-made itineraries.
            </p>
          </div>
          <div className="md:col-span-5 md:flex md:justify-end">
            <img
              src="/images/figma/raw_19.png"
              alt="About NIMO-Travels"
              className="h-52 w-full max-w-sm rounded-3xl object-cover shadow-card"
            />
          </div>
        </div>
      </section>

      {/* Why Choose NIMO-Travels (exact Figma SVGs) */}
      <section className="container-vt py-16">
        <h2 className="text-2xl font-extrabold text-navy">Why choose NIMO-Travels</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "/svg/figma/ticket.svg", stat: "3580+", desc: "You're in control, with free cancellation and payment options to satisfy any plan or budget." },
            { icon: "/svg/figma/balloon.svg", stat: "2530+", desc: "Browse and book tours and activities so incredible, you'll want to tell your friends." },
            { icon: "/svg/figma/diamond.svg", stat: "2530+", desc: "High-quality standards. Verified stays and thousands of authentic traveler reviews." },
            { icon: "/svg/figma/medal.svg", stat: "2500+", desc: "New price? New plan? No problem. We're here to help you 24/7." },
          ].map((item, i) => (
            <div key={i} className="space-y-3">
              <img src={item.icon} alt="" aria-hidden="true" className="h-12 w-12" />
              <p className="text-sm font-extrabold text-navy">{item.stat}</p>
              <p className="text-xs leading-relaxed text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Orange Metrics Band — "Numbers That Tell Our Story" */}
      <section className="bg-primary py-16 text-white">
        <div className="container-vt">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Numbers That Tell Our Story</h2>
          <p className="mt-1 max-w-2xl text-xs text-white/85">
            Traveling together and building unforgettable memories across every corner of the globe.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="flex flex-col items-center rounded-2xl bg-white p-5 text-center shadow-card"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-peach text-primary">
                  <FontAwesomeIcon icon={s.icon} className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-3 text-xl font-extrabold text-primary">{s.value}</p>
                <p className="mt-0.5 text-[11px] font-medium text-gray-600">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Leaders Grid */}
      <section className="container-vt py-16">
        <h2 className="text-2xl font-extrabold text-navy">Our Leaders</h2>
        <p className="mt-1 text-sm text-muted">
          Meet the people steering our mission to make every journey seamless, meaningful, and unforgettable.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LEADERS.map((l) => (
            <div key={l.name} className="group relative h-80 overflow-hidden rounded-2xl shadow-card">
              <img
                src={l.img}
                alt={l.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-center text-white">
                <p className="text-sm font-bold">{l.name}</p>
                <p className="text-[11px] text-white/75">{l.role}</p>
                <div className="mt-2.5 flex justify-center gap-3 text-xs text-white/80">
                  <FontAwesomeIcon icon={faFacebookF} className="h-3.5 w-3.5" aria-hidden="true" />
                  <FontAwesomeIcon icon={faInstagram} className="h-3.5 w-3.5" aria-hidden="true" />
                  <FontAwesomeIcon icon={faLinkedinIn} className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Life @ NIMO-Travels Bento Grid */}
      <section className="section-lavender py-16">
        <div className="container-vt">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-navy">Life @ NIMO-Travels</h2>
            <p className="mt-1 text-xs text-muted">Where Passion Meets Purpose.</p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { img: "/images/figma/raw_10.png", label: "Our Superheroes" },
              { img: "/images/figma/raw_11.png", label: "Parties & Fun Events" },
              { img: "/images/figma/raw_20.png", label: "Workspace" },
              { img: "/images/figma/raw_6.png", label: "Adventure Day" },
              { img: "/images/figma/raw_2.jpeg", label: "Global Offsites" },
              { img: "/images/figma/extra_6.jpeg", label: "Festival Nights" },
            ].map((item) => (
              <div key={item.label} className="relative h-56 overflow-hidden rounded-2xl shadow-card">
                <img src={item.img} alt={item.label} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <p className="absolute bottom-4 left-4 text-sm font-bold text-white">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

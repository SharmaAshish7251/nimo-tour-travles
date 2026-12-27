import { TravelLoader } from "@/components/TravelLoader";

export default function Loading() {
  return (
    <TravelLoader
      fullPage
      label="Taking off with NIMO-Travels..."
      sublabel="Loading curated holidays & live availability"
    />
  );
}

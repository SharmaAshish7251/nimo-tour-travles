import { getFaqs } from "@/lib/queries";
import { FaqsClient } from "@/components/FaqsClient";

export const revalidate = 3600;

export default async function FaqsPage() {
  const faqs = await getFaqs();
  return <FaqsClient faqs={faqs} />;
}

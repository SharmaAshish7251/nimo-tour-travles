import { getPageConfig } from "@/lib/queries";
import { ContactClient } from "@/components/ContactClient";

export const revalidate = 60;

export default async function ContactPage() {
  const pageConfig = await getPageConfig("contact");
  return <ContactClient pageConfig={pageConfig} />;
}

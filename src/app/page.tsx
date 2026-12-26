import { getHomeData } from "@/lib/queries";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 300;

export default async function HomePage() {
  const data = await getHomeData();
  return <HomeClient data={data} />;
}

import { ContactDemo } from "@/components/clean/contact-demo";
import { hasKey } from "@/lib/lab/gemini";
export const dynamic = "force-dynamic";

export default function Home() {
  return <ContactDemo liveEnabled={hasKey()} />;
}

import { StorefrontShell } from "@/components/StorefrontShell";
import { Exchange } from "@/components/Exchange";
export const metadata = {
  title: "Safe local exchanges & terms",
  alternates: { canonical: "/safety" },
};
export default function Page() {
  return (
    <StorefrontShell>
      <Exchange full />
    </StorefrontShell>
  );
}

import { StorefrontShell } from "@/components/StorefrontShell";
import { ListingFallback } from "@/components/ListingFallback";

export default function ListingNotFound() {
  return <StorefrontShell><ListingFallback /></StorefrontShell>;
}

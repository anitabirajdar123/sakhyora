import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "My Rentals" };

export default function Page() {
  return <ComingSoon title="My Rentals" phase="Phase 7 · Rental booking" text="Your rental bookings, return dates and deposit refunds." />;
}

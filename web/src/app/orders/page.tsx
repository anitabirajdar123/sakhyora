import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "My Orders" };

export default function Page() {
  return <ComingSoon title="My Orders" phase="Phase 6 · Orders and payments" text="Track every order from confirmed to delivered." />;
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Seller Login" };

export default async function SellerLoginPage() {
  if (await getMe()) redirect("/seller");
  return (
    <AuthShell title="Seller login" subtitle="Manage your shop, products and orders.">
      <LoginForm next="/seller" />
      <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
        Not selling yet? <Link href="/seller/register" className="font-semibold text-plum hover:text-pink">Open your shop</Link>
      </p>
    </AuthShell>
  );
}

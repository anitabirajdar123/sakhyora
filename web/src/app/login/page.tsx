import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import { safeNext } from "@/lib/validation";

export const metadata: Metadata = { title: "Customer Login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle={sp.error === "link" ? "That link has expired or was already used. Log in, or ask for a new link." : "Log in to shop, rent and track your orders."}>
      <LoginForm next={safeNext(sp.next)} />
    </AuthShell>
  );
}

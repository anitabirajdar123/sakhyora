import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";
import { safeNext } from "@/lib/validation";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthShell title="Create your account" subtitle="Join SAKHYORA to shop, rent and book from women entrepreneurs.">
      <RegisterForm next={safeNext(next)} />
    </AuthShell>
  );
}

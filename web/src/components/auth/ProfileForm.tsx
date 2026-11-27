"use client";
import { useActionState } from "react";
import { updateProfileAction } from "@/app/actions";
import { Field, FormAlert, SubmitButton } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

export function ProfileForm({ initial }: { initial: { full_name: string; phone: string; city: string; pincode: string } }) {
  const [s, act] = useActionState(updateProfileAction, {} as FormState);
  const v = s.values ?? initial;
  return (
    <form action={act} className="space-y-5" noValidate>
      <FormAlert ok={s.ok} message={s.message} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="full_name" autoComplete="name" defaultValue={v.full_name} error={s.errors?.full_name} />
        <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} defaultValue={v.phone} error={s.errors?.phone} />
        <Field label="City" name="city" autoComplete="address-level2" defaultValue={v.city} error={s.errors?.city} />
        <Field label="PIN code" name="pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" defaultValue={v.pincode} error={s.errors?.pincode} hint="Helps show sellers who deliver to you." />
      </div>
      <div className="sm:w-56"><SubmitButton pending="Saving…">Save details</SubmitButton></div>
    </form>
  );
}

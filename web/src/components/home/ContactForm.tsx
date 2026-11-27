"use client";
import { useActionState } from "react";
import { contactAction } from "@/app/actions";
import { Field, FormAlert, SelectField, SubmitButton, TextArea } from "@/components/ui/form";
import { CONTACT_TOPICS, type FormState } from "@/lib/validation";

export function ContactForm() {
  const [s, act] = useActionState(contactAction, {} as FormState);
  if (s.ok) return <FormAlert ok message={s.message} />;
  return (
    <form action={act} className="space-y-5" noValidate>
      <FormAlert ok={s.ok} message={s.message} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" autoComplete="name" required defaultValue={s.values?.name} error={s.errors?.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={s.values?.email} error={s.errors?.email} />
        <Field label="Mobile (optional)" name="phone" type="tel" inputMode="numeric" maxLength={10} defaultValue={s.values?.phone} error={s.errors?.phone} />
        <SelectField label="Topic" name="topic" options={CONTACT_TOPICS} defaultValue={s.values?.topic ?? ""} error={s.errors?.topic} />
      </div>
      <TextArea label="Message" name="message" maxLength={2000} required defaultValue={s.values?.message} error={s.errors?.message} />
      {/* Hidden from people; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:w-56"><SubmitButton pending="Sending…">Send message</SubmitButton></div>
    </form>
  );
}

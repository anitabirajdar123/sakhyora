"use client";
import { useFormStatus } from "react-dom";
import { useState, type ComponentProps, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";

const inputCls = (err?: string) =>
  `h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:ring-2 ${
    err ? "border-pink focus:ring-pink/15" : "border-line focus:border-plum focus:ring-plum/15"}`;

export function Field({ label, name, error, hint, className = "", ...rest }:
  ComponentProps<"input"> & { label: string; name: string; error?: string; hint?: ReactNode }) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <input id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} className={inputCls(error)} {...rest} />
      {error ? <p id={`${id}-err`} className="mt-1.5 text-sm text-pink">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label, name, error, hint, ...rest }: ComponentProps<"input"> & { label: string; name: string; error?: string; hint?: ReactNode }) {
  const [show, setShow] = useState(false);
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <div className="relative">
        <input id={id} name={name} type={show ? "text" : "password"} aria-invalid={!!error} className={`${inputCls(error)} pr-12`} {...rest} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-plum">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error ? <p className="mt-1.5 text-sm text-pink">{error}</p> : hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, name, error, options, ...rest }:
  ComponentProps<"select"> & { label: string; name: string; error?: string; options: readonly { value: string; label: string }[] }) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <select id={id} name={name} aria-invalid={!!error} className={inputCls(error)} {...rest}>
        <option value="">Choose…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p className="mt-1.5 text-sm text-pink">{error}</p>}
    </div>
  );
}

export function TextArea({ label, name, error, ...rest }: ComponentProps<"textarea"> & { label: string; name: string; error?: string }) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <textarea id={id} name={name} aria-invalid={!!error} rows={5}
        className={`w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-ink outline-none transition focus:ring-2 ${error ? "border-pink focus:ring-pink/15" : "border-line focus:border-plum focus:ring-plum/15"}`} {...rest} />
      {error && <p className="mt-1.5 text-sm text-pink">{error}</p>}
    </div>
  );
}

export function SubmitButton({ children, pending: pendingText = "Please wait…", className = "" }: { children: ReactNode; pending?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "lg", `w-full ${className}`)}>
      {pending ? <><Loader2 size={18} className="animate-spin" aria-hidden /> {pendingText}</> : children}
    </button>
  );
}

export function FormAlert({ ok, message }: { ok?: boolean; message?: string }) {
  if (!message) return null;
  return (
    <div role={ok ? "status" : "alert"} className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${ok ? "bg-[#ecf7ef] text-[#1e6b3a]" : "bg-pink-soft text-[#a3123f]"}`}>
      {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden /> : <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />}
      <span>{message}</span>
    </div>
  );
}

/**
 * Public business details shown on Contact, footer and policies.
 * Fill these in before launch (or set them as environment variables). Empty values are simply not shown.
 */
export const SITE = {
  name: "SAKHYORA",
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "",
  whatsapp: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? "",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? "",
  hours: "Monday to Saturday, 10 am – 6 pm IST",
  city: "Solapur, Maharashtra",
};

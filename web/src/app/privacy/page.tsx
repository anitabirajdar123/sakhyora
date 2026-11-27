import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="27 November 2026"
      intro="This policy explains what personal data SAKHYORA collects, why, who can see it, and the choices you have. It is written to follow India's Digital Personal Data Protection Act, 2023."
      sections={[
        { heading: "What we collect", body: <ul>
          <li><b>Account:</b> your name, email, mobile number and password (stored only in encrypted, one-way form).</li>
          <li><b>Delivery:</b> city, PIN code and address when you place an order.</li>
          <li><b>Orders and bookings:</b> what you bought, rented or booked, and when.</li>
          <li><b>Sellers additionally:</b> business details, identity and bank documents for verification and payouts, and FSSAI or GST numbers where the law requires them.</li>
          <li><b>Payments:</b> handled by our payment partner. We never see or store your card number or UPI PIN.</li>
        </ul> },
        { heading: "Why we use it", body: <ul>
          <li>To run your account, process orders, rentals and bookings, and deliver them.</li>
          <li>To send order, delivery, return-date and deposit updates by email, SMS or WhatsApp.</li>
          <li>To verify sellers and pay them, prevent fraud, and meet legal and tax duties.</li>
          <li>We do not sell your data and do not use it for third-party advertising.</li>
        </ul> },
        { heading: "Who can see it", body: <ul>
          <li>The seller you order from sees only what she needs to fulfil it: your name, delivery address and mobile number.</li>
          <li>Our payment, delivery and messaging partners receive only what their service needs.</li>
          <li>SAKHYORA staff see data only to provide support or meet legal duties.</li>
        </ul> },
        { heading: "How long we keep it", body: <p>Account data is kept while your account is open. Order and payment records are kept for the period tax law requires (generally 8 years). Seller verification documents are kept while the shop is active and for the legally required period after.</p> },
        { heading: "Your choices and rights", body: <ul>
          <li>See and correct your details any time in <b>My Account</b>.</li>
          <li>Ask for a copy of your data, or for your account to be deleted, through <b>Contact Us</b>.</li>
          <li>Withdraw consent for optional messages at any time.</li>
        </ul> },
        { heading: "Security", body: <p>Data is stored with access controls so each person can reach only their own records, connections are encrypted, and passwords are never stored in readable form.</p> },
        { heading: "Children", body: <p>Accounts are for people aged 18 or over.</p> },
        { heading: "Contact and grievances", body: <p>Questions or complaints about your data: use <b>Contact Us</b> and choose <i>Something else</i>. A Grievance Officer will be named here before launch.</p> },
      ]}
    />
  );
}

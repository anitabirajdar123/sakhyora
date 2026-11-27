import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="27 November 2026"
      intro="These terms apply to everyone who uses SAKHYORA — customers and sellers. By creating an account or placing an order you agree to them."
      sections={[
        { heading: "What SAKHYORA is", body: <p>SAKHYORA is an online marketplace. Products, food, services and rentals are sold or offered by independent sellers. The contract for each order is between the customer and the seller; SAKHYORA provides the platform, collects payment and handles support.</p> },
        { heading: "Accounts", body: <ul>
          <li>You must be 18 or over and give true details.</li>
          <li>Keep your password private. You are responsible for activity on your account.</li>
          <li>We may suspend accounts that break these terms or the law.</li>
        </ul> },
        { heading: "Orders and prices", body: <ul>
          <li>Prices are in Indian rupees and include the taxes shown at checkout.</li>
          <li>An order is confirmed only after payment succeeds and the seller accepts it.</li>
          <li>Homemade food is prepared to order; delivery dates and areas are shown before you pay.</li>
        </ul> },
        { heading: "Rentals", body: <ul>
          <li>Rental charges cover the dates you book. A refundable security deposit is paid with the booking.</li>
          <li>Return the item on time and in the condition received. Late returns are charged per day as shown on the item.</li>
          <li>Damage beyond normal wear may be deducted from the deposit, with photos shared before any deduction.</li>
        </ul> },
        { heading: "Digital services", body: <p>The package page states what is delivered, by when, and how many revisions are included. Work starts once you share the brief and files.</p> },
        { heading: "Sellers", body: <ul>
          <li>Sellers must list only items they are allowed to sell, describe them honestly and hold the licences they need (for example FSSAI for food).</li>
          <li>SAKHYORA charges the commission or subscription shown in the seller dashboard, deducted before payout.</li>
          <li>Listings may be removed if they break these terms or the law.</li>
        </ul> },
        { heading: "Reviews", body: <p>Reviews must be honest and about a real order. We may remove reviews that are abusive, fake or unrelated.</p> },
        { heading: "Liability", body: <p>SAKHYORA is not the maker of the items sold. We help resolve problems between customers and sellers and apply the Refund and Cancellation Policy. Nothing in these terms limits rights you have under consumer protection law.</p> },
        { heading: "Changes and law", body: <p>We may update these terms and will show the new date at the top. These terms are governed by the laws of India.</p> },
      ]}
    />
  );
}

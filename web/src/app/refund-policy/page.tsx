import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Refund and Cancellation Policy" };

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund and Cancellation Policy"
      updated="27 November 2026"
      intro="Different things are sold differently on SAKHYORA, so the rules depend on what you ordered. Refunds go back to the original payment method."
      sections={[
        { heading: "Products — jewellery and home décor", body: <ul>
          <li>Cancel free of charge until the seller marks the order as shipped.</li>
          <li>Wrong, damaged or not-as-described items: report within 48 hours of delivery with photos for a replacement or full refund.</li>
          <li>Custom-made or personalised pieces cannot be returned unless faulty.</li>
        </ul> },
        { heading: "Homemade food", body: <ul>
          <li>Cancel free of charge until the seller starts preparing your order (shown in your order status).</li>
          <li>Food cannot be returned. If it arrives spoiled, damaged or wrong, report it within 6 hours of delivery with photos for a refund.</li>
        </ul> },
        { heading: "Digital services", body: <ul>
          <li>Cancel for a full refund before the seller starts work.</li>
          <li>After work starts, the included revisions apply. If the delivered work does not match the package, contact us for a partial or full refund.</li>
        </ul> },
        { heading: "Rentals — dresses and jewellery", body: <ul>
          <li>Cancel 7 or more days before the start date: full refund of rent and deposit.</li>
          <li>Cancel 2–6 days before: deposit refunded in full, rent refunded at 50%.</li>
          <li>Cancel less than 2 days before: deposit refunded in full, rent not refunded.</li>
          <li>The deposit is refunded within 3 working days of the seller confirming the return, less any late fee or agreed damage charge.</li>
        </ul> },
        { heading: "How long refunds take", body: <p>Once approved, refunds are started within 2 working days. Your bank may take 5–7 working days more to show the money.</p> },
        { heading: "Need help?", body: <p>Open <b>My Orders</b> or <b>My Rentals</b>, or use <b>Contact Us</b> with your order number.</p> },
      ]}
    />
  );
}

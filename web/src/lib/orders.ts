/** Shared order wording and colours (customer, seller and admin screens). */
export type OrderStatus = "pending_payment" | "placed" | "accepted" | "packed" | "shipped" | "delivered" | "cancelled";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment", placed: "Placed", accepted: "Accepted", packed: "Packed",
  shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};

export const ORDER_TONE: Record<OrderStatus, string> = {
  pending_payment: "bg-gold-soft text-[#7a5d0f]", placed: "bg-[#e8f0fe] text-[#1a4fb0]", accepted: "bg-[#e8f0fe] text-[#1a4fb0]",
  packed: "bg-[#f3e8f7] text-plum", shipped: "bg-[#f3e8f7] text-plum", delivered: "bg-[#ecf7ef] text-[#1e6b3a]",
  cancelled: "bg-pink-soft text-[#a3123f]",
};

/** The steps shown on a progress bar, in order. */
export const ORDER_STEPS: OrderStatus[] = ["placed", "accepted", "packed", "shipped", "delivered"];

/** What a seller can press next for each status. */
export const SELLER_NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string; tracking?: boolean }[]>> = {
  placed: [{ status: "accepted", label: "Accept order" }],
  accepted: [{ status: "packed", label: "Mark packed" }, { status: "shipped", label: "Mark shipped", tracking: true }],
  packed: [{ status: "shipped", label: "Mark shipped", tracking: true }],
  shipped: [{ status: "delivered", label: "Mark delivered" }],
};

export const PAYMENT_LABEL: Record<string, string> = {
  pending: "Payment pending", paid: "Paid online", failed: "Payment failed", cod_pending: "Cash on delivery", cod_collected: "Cash collected",
};

export interface OrderRow {
  id: string; order_no: string; checkout_id: string; customer_id: string; seller_id: string; status: OrderStatus;
  items_total: number; delivery_fee: number; discount: number; total: number; commission_paise: number; seller_payout_paise: number;
  ship_name: string; ship_phone: string; ship_address: string; tracking: string | null; cancel_reason: string | null;
  refund_status: "none" | "due" | "refunded"; created_at: string; updated_at: string; delivered_at: string | null;
}

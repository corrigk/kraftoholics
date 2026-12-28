// The steps for cancelling an order, kept apart from the setup in
// index.ts so they can be tested without Stripe or Supabase.

// Something the admin can act on. The message is shown to them.
export class CancelError extends Error {}

export type Deps = {
  liveMode: boolean;
  isAdmin: (token: string) => Promise<boolean>;
  getOrder: (id: string) => Promise<{ id: string; status: string; stripe_session_id: string | null } | null>;
  // Sends back whatever hasn't been refunded yet. Safe to call twice.
  refund: (sessionId: string) => Promise<void>;
  markCancelled: (id: string, refunded: boolean) => Promise<boolean>;
};

export async function cancelOrder(token: string, orderId: unknown, deps: Deps) {
  if (!token || !(await deps.isAdmin(token))) throw new CancelError("Please log in as an admin first.");

  if (!/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(String(orderId))) {
    throw new CancelError("That order couldn't be found.");
  }
  const order = await deps.getOrder(String(orderId));
  if (!order) throw new CancelError("That order couldn't be found.");
  if (order.status === "cancelled") throw new CancelError("This order is already cancelled.");
  if (order.status !== "placed") throw new CancelError("This order has already shipped, so it can't be cancelled here.");

  // Orders from Stripe test mode can't be looked up once the shop is live,
  // and there's no real money to send back.
  const session = order.stripe_session_id;
  const leftoverTest = deps.liveMode && !!session?.startsWith("cs_test_");
  const refunded = !!session && !leftoverTest;

  // Refund first: if it fails, the order stays as it was. If saving fails
  // afterwards, trying again skips the refund and finishes the job.
  if (refunded) await deps.refund(session!);

  if (!(await deps.markCancelled(order.id, refunded))) {
    throw new CancelError("This order was just changed by someone else. Please refresh and check it.");
  }
  return { cancelled: true, refunded };
}

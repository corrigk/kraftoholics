// supabase/functions/stripe-webhook/index.ts
//
// Stripe calls this the moment a payment actually succeeds. This is
// the ONLY place a real order gets written to the database — never
// trust the browser's redirect back to the site alone, since that
// can be skipped, retried, or spoofed.
//
// Requires two secrets, set via:
//   supabase secrets set STRIPE_SECRET_KEY=sk_test_...
//   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
// (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically by Supabase — no need to set those yourself.)

import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildOrder } from "./order.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2024-11-20.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

// The service role key bypasses Row Level Security — needed here
// because this function isn't an authenticated admin user, it's
// Stripe's server calling in. It never leaves this function.
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

Deno.serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const body = await req.text();

  // Without a secret, signatures prove nothing, so refuse everything.
  if (!webhookSecret || !signature) {
    console.error("Missing webhook secret or signature");
    return new Response("Webhook Error", { status: 400 });
  }

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, signature, webhookSecret, undefined, cryptoProvider,
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return new Response("Webhook Error", { status: 400 });
  }

  // The second event covers slower methods like bank payments, which
  // finish checkout first and are paid later.
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    try {
      const { id } = event.data.object as { id: string };
      const session = await stripe.checkout.sessions.retrieve(id);

      if (session.payment_status !== "unpaid") {
        const lineItems = await stripe.checkout.sessions.listLineItems(id, {
          limit: 100,
          expand: ["data.price.product"],
        });
        const { order, items } = buildOrder(session, lineItems.data);

        // Saves the order, items and stock change together, and skips
        // payments that were already recorded (Stripe can repeat events).
        const { error } = await supabaseAdmin.rpc("record_paid_order", {
          p_order: order,
          p_items: items,
        });
        if (error) throw error;
      }
    } catch (err) {
      // A 500 makes Stripe try again later, so the order isn't lost.
      console.error("Recording order failed:", err);
      return new Response("Recording order failed", { status: 500 });
    }
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});

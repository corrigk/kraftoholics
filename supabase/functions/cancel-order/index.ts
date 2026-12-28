// supabase/functions/cancel-order/index.ts
//
// Called from the admin dashboard's Cancel button. Checks that the
// caller really is an admin, refunds the shopper through Stripe, then
// marks the order cancelled and puts its items back in stock.
//
// Uses the same STRIPE_SECRET_KEY secret as the other functions.

import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";
import { CancelError, cancelOrder } from "./cancel.ts";

const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const stripe = new Stripe(stripeKey, {
  apiVersion: "2024-11-20.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const deps = {
  liveMode: stripeKey.includes("_live_"),

  async isAdmin(token: string) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) return false;
    const profile = await supabaseAdmin
      .from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle();
    if (profile.error) throw profile.error;
    return profile.data?.is_admin === true;
  },

  async getOrder(id: string) {
    const { data, error } = await supabaseAdmin
      .from("orders").select("id, status, stripe_session_id").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },

  async refund(sessionId: string) {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const payment = session.payment_intent;
    if (!payment) return; // nothing was charged
    try {
      // No amount given, so this refunds everything not yet refunded.
      await stripe.refunds.create({
        payment_intent: typeof payment === "string" ? payment : payment.id,
        reason: "requested_by_customer",
      });
    } catch (err) {
      if ((err as { code?: string }).code === "charge_already_refunded") return;
      console.error("Refund failed:", err);
      throw new CancelError("Stripe couldn't refund this order, so nothing was changed. Check the payment in Stripe.");
    }
  },

  async markCancelled(id: string, refunded: boolean) {
    const { data, error } = await supabaseAdmin
      .rpc("cancel_order", { p_order_id: id, p_refunded: refunded });
    if (error) throw error;
    return data === true;
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { orderId } = await req.json();
    return json(await cancelOrder(token, orderId, deps));
  } catch (err) {
    if (err instanceof CancelError) return json({ error: err.message }, 400);
    console.error("cancel-order error:", err);
    return json({ error: "Something went wrong while cancelling. Please refresh and try again." }, 500);
  }
});

// supabase/functions/create-checkout-session/index.ts
//
// Called from the site (js/main.js) when someone clicks "Continue to
// Payment." Looks up the real prices, checks stock, and returns the URL
// of a Stripe-hosted payment page. Card numbers never touch this
// function or the site.
//
// Requires one secret, set via:
//   supabase secrets set STRIPE_SECRET_KEY=sk_test_...
// (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically by Supabase.)

import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CartError, cartProductIds, displayName, priceCart, safeReturnBase, shippingCents,
} from "./pricing.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2024-11-20.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

// Places Stripe may send a shopper back to. The first is the default.
const ALLOWED_ORIGINS = [
  "https://www.kraftoholics.com",
  "https://kraftoholics.com",
  "https://corrigk.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:5500", // VS Code Live Server
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { items, returnBase } = await req.json();
    const ids = cartProductIds(items);

    const [products, settings] = await Promise.all([
      supabaseAdmin
        .from("products")
        .select("id, name, price, stock_quantity, custom_fields")
        .in("id", ids)
        .eq("is_active", true),
      supabaseAdmin
        .from("site_settings")
        .select("payments_enabled, shipping_flat, free_shipping_over")
        .eq("id", 1)
        .single(),
    ]);
    if (products.error) throw products.error;
    if (settings.error) throw settings.error;

    // The site hides checkout when payments are off, but someone may still
    // have an old page open, so it has to be enforced here.
    if (!settings.data.payments_enabled) {
      throw new CartError("Checkout is paused for a little while. Your cart is saved, so please check back soon!");
    }

    const lines = priceCart(items, products.data);
    const shipping = shippingCents(lines, settings.data);
    const base = safeReturnBase(returnBase, ALLOWED_ORIGINS);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // Unpaid checkout pages close after about 30 minutes (Stripe's minimum)
      // instead of 24 hours, so turning payments off takes hold quickly.
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      line_items: lines.map((line) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: displayName(line),
            // Read back by stripe-webhook to fill in the order.
            metadata: {
              product_id: line.productId,
              product_name: line.name.slice(0, 500),
              // One entry per box, since Stripe caps each value at 500 characters.
              ...Object.fromEntries(
                Object.entries(line.options).slice(0, 40).map(([label, value], i) => [
                  `option_${i}`,
                  JSON.stringify([label.slice(0, 80), value]),
                ]),
              ),
            },
          },
          unit_amount: line.unitAmount,
        },
        quantity: line.qty,
      })),
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: [{
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: { amount: shipping, currency: "usd" },
          display_name: shipping > 0 ? "Standard shipping" : "Free shipping",
        },
      }],
      custom_fields: [
        {
          key: "gift_note",
          label: { type: "custom", custom: "Is this a gift? Add a note (optional)" },
          type: "text",
          optional: true,
          text: { maximum_length: 255 },
        },
      ],
      success_url: `${base}?checkout=success`,
      cancel_url: `${base}?checkout=cancelled`,
    });

    return json({ url: session.url });
  } catch (err) {
    if (err instanceof CartError) return json({ error: err.message }, 400);
    // Details go to the function logs only, not to the shopper.
    console.error("create-checkout-session error:", err);
    return json({ error: "Couldn't start checkout. Please try again in a moment." }, 500);
  }
});

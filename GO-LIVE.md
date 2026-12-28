# Going live with the security, tabs and custom boxes update

Do these in order, in one sitting (about 15 minutes). Checkout won't work
between steps 2 and 3, so pick a quiet time.

## 1. Update the database

1. In Supabase, open **SQL Editor → New query**.
2. Paste in all of `supabase/security_and_options.sql` and click **Run**.
3. You should see "Success". If you see an error, nothing was changed: stop
   here and sort that out first.

This turns each item's current colors, charms and sizes into editable boxes.

## 2. Update the two payment functions

In a terminal, from this folder:

```powershell
supabase functions deploy create-checkout-session
```

```powershell
supabase functions deploy stripe-webhook
```

Your Stripe keys are already saved in Supabase and don't need to change.

## 3. Publish the site

Commit and push to `main`. GitHub Pages updates in a minute or two. Refresh
with Ctrl+F5 so you aren't looking at the old version.

## 4. Set shipping (Keira)

In the admin page, open the **Checkout** tab. It starts at **$0 (free)**,
which is what the shop charges today. You can set one price per order, and an
amount that makes shipping free.

The switch to turn payments off is in the same tab.

## 5. Check it works

- [ ] Click each tab, then the browser's back button.
- [ ] Edit an item in admin, add a box with an extra charge, and see it on the site.
- [ ] Put an item with a stock count in the cart and check out. (With Stripe in
      test mode, use card `4242 4242 4242 4242`. In live mode this is a real
      charge, which you can refund in Stripe.)
- [ ] The order shows in admin with the right choices, shipping and address.
- [ ] The item's stock went down.
- [ ] Delete the test order, and set the stock back (deleting or cancelling
      an order doesn't restock it).
- [ ] Turn payments off in admin, refresh the shop, and check that checkout is
      paused. Turn them back on.
- [ ] Send a contact message and a chat message. Both show in admin.

## When you're ready for real payments

Stripe is in test mode, so real cards don't work yet. Until it's switched,
you can keep payments off in the admin Checkout tab.

1. In Stripe, finish activating the account and switch to **live mode**.
2. Create a webhook in live mode with the same address as the test one, for
   the event `checkout.session.completed`.
3. In Supabase, under **Edge Functions → Secrets**, replace
   `STRIPE_SECRET_KEY` with the live key and `STRIPE_WEBHOOK_SECRET` with the
   live webhook's signing secret. Change both together. Never put either one
   in the site's files or in a chat.
4. Turn payments on, place one small real order, check it shows in admin,
   then refund it in Stripe.

## Optional

If you accept bank payments in Stripe, add the event
`checkout.session.async_payment_succeeded` to your webhook in the Stripe
dashboard. Card payments don't need it.

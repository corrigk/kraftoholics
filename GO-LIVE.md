# Going live with cancelling orders and the Enchanted Bloom theme

Do these in order. It takes about 5 minutes and the shop keeps working
throughout.

## 1. Update the database

1. In Supabase, open **SQL Editor → New query**.
2. Paste in all of `supabase/cancel_and_magic.sql` and click **Run**.
3. You should see "Success". If you see an error, stop here and sort that out
   first.

## 2. Add the cancel function

```powershell
supabase functions deploy cancel-order --project-ref htzrbefwjmxhbrseznxo --workdir "C:\Projects\kraftoholics-website"
```

It uses the Stripe key already saved in Supabase.

## 3. Publish the site

Commit and push to `main`. GitHub Pages updates in a minute or two. Refresh
with Ctrl+F5 so you aren't looking at the old version.

## 4. Choose the theme

In the admin page, open the **Theme** tab. **Preview** shows a theme without
changing the shop. Pick **Enchanted Bloom** and click **Save Theme** to make it
live. Untick **Moving effects** for a still version.

## 5. Check cancelling works

- [ ] Place a test order for an item with a stock count (in Stripe test mode,
      use card `4242 4242 4242 4242`).
- [ ] In admin **Orders**, click **Cancel** and confirm.
- [ ] The order says Cancelled and Refunded, and the item's stock went back up.
- [ ] The payment shows as refunded in Stripe.

Cancel only appears on orders that haven't shipped. **Delete** just removes the
order from the list: it doesn't refund or restock.

## When you're ready for real payments

Stripe is in test mode, so real cards don't work yet. Until it's switched,
you can keep payments off in the admin Checkout tab.

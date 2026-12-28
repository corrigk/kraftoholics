// Turns a paid Stripe session into the rows saved by record_paid_order().

export function buildOrder(session: any, lineItems: any[]) {
  const details = session.customer_details;
  const address = session.shipping_details?.address || details?.address || {};
  const giftField = session.custom_fields?.find((f: any) => f.key === "gift_note");

  const order = {
    // Who the parcel goes to, which may differ from the cardholder.
    customer_name: session.shipping_details?.name || details?.name || "Customer",
    email: details?.email || "",
    address: [address.line1, address.line2].filter(Boolean).join(", ") || "—",
    city: address.city || "—",
    state: address.state || null,
    zip: address.postal_code || "—",
    subtotal: (session.amount_subtotal ?? 0) / 100,
    shipping_cost: (session.total_details?.amount_shipping ?? 0) / 100,
    stripe_session_id: session.id,
    gift_note: giftField?.text?.value || null,
  };

  const items = lineItems.map((li) => {
    const meta = li.price?.product?.metadata ?? {};
    const options: Record<string, string> = {};
    for (let i = 0; meta[`option_${i}`]; i++) {
      const [label, value] = JSON.parse(meta[`option_${i}`]);
      options[label] = value;
    }
    return {
      product_id: meta.product_id || null,
      product_name: meta.product_name || li.description || "Item",
      unit_price: (li.price?.unit_amount ?? 0) / 100,
      qty: li.quantity || 1,
      options,
    };
  });

  return { order, items };
}

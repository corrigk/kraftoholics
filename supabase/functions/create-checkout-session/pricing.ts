// Works out what a cart really costs, using only product data from the
// database. The browser sends product ids, quantities and choices.
// Any price it sends is ignored.

export type Choice = { label: string; price?: number };
export type Field = {
  id: string;
  label: string;
  type: "select" | "text" | "checkbox";
  required?: boolean;
  choices?: Choice[];
  price?: number;
  max_length?: number;
};
export type Product = {
  id: string;
  name: string;
  price: number | string;
  stock_quantity: number | null;
  custom_fields: Field[];
};
export type Line = {
  productId: string;
  name: string;
  unitAmount: number; // cents
  qty: number;
  options: Record<string, string>; // box label -> what they picked
};

// Something the shopper can fix. The message is shown to them.
export class CartError extends Error {}

const MAX_LINES = 50;
const MAX_QTY = 50;

const cents = (n: unknown) => Math.max(0, Math.round((Number(n) || 0) * 100));

// Rejects malformed input before it reaches the database.
export function cartProductIds(items: unknown): string[] {
  if (!Array.isArray(items) || items.length === 0) throw new CartError("Your cart is empty.");
  if (items.length > MAX_LINES) throw new CartError("That's a lot of items! Please split this into two orders.");
  const uuid = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  return [...new Set(items.map((i) => {
    const id = String(i?.id ?? "");
    if (!uuid.test(id)) throw new CartError("Something in your cart isn't available anymore. Please remove it and try again.");
    return id;
  }))];
}

export function priceCart(items: any[], products: Product[]): Line[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const totals = new Map<string, number>();

  return items.map((item) => {
    const product = byId.get(String(item.id));
    if (!product) {
      throw new CartError("Something in your cart isn't available anymore. Please remove it and try again.");
    }

    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw new CartError(`Please choose a quantity between 1 and ${MAX_QTY} for "${product.name}".`);
    }

    // The same product can be in the cart twice with different choices.
    const total = (totals.get(product.id) ?? 0) + qty;
    totals.set(product.id, total);
    if (product.stock_quantity !== null && total > product.stock_quantity) {
      throw new CartError(product.stock_quantity > 0
        ? `Only ${product.stock_quantity} of "${product.name}" left. Please lower the quantity.`
        : `"${product.name}" just sold out. Please remove it from your cart.`);
    }

    let unitAmount = cents(product.price);
    const options: Record<string, string> = {};
    const given = item.options && typeof item.options === "object" ? item.options : {};

    for (const field of product.custom_fields ?? []) {
      const raw = Object.hasOwn(given, field.id) ? given[field.id] : undefined;
      const missing = () => {
        if (field.required) throw new CartError(`Please fill in "${field.label}" for "${product.name}".`);
      };

      if (field.type === "checkbox") {
        if (raw !== true) { missing(); continue; }
        options[field.label] = "Yes";
        unitAmount += cents(field.price);
        continue;
      }

      const value = typeof raw === "string" ? raw.trim() : "";
      if (!value) { missing(); continue; }

      if (field.type === "select") {
        const choice = (field.choices ?? []).find((c) => c.label === value);
        if (!choice) {
          throw new CartError(`"${product.name}" has changed since you added it. Please remove it and add it again.`);
        }
        options[field.label] = choice.label;
        unitAmount += cents(choice.price);
      } else {
        const max = Math.min(Number(field.max_length) || 100, 200);
        if (value.length > max) {
          throw new CartError(`"${field.label}" can be up to ${max} characters.`);
        }
        options[field.label] = value;
        unitAmount += cents(field.price);
      }
    }

    return { productId: product.id, name: product.name, unitAmount, qty, options };
  });
}

export function shippingCents(
  lines: Line[],
  settings: { shipping_flat?: number | string; free_shipping_over?: number | string | null },
): number {
  const subtotal = lines.reduce((sum, l) => sum + l.unitAmount * l.qty, 0);
  const over = settings.free_shipping_over;
  if (over !== null && over !== undefined && subtotal >= cents(over)) return 0;
  return cents(settings.shipping_flat);
}

// What shows on the Stripe page and receipt.
export function displayName(line: Line): string {
  const picked = Object.entries(line.options)
    .filter(([, v]) => v !== "As shown")
    .map(([label, v]) => `${label}: ${v}`)
    .join(", ");
  const name = picked ? `${line.name} (${picked})` : line.name;
  return name.length > 250 ? name.slice(0, 247) + "..." : name;
}

// Only send shoppers back to the shop's own site after paying.
export function safeReturnBase(returnBase: unknown, allowedOrigins: string[]): string {
  try {
    const url = new URL(String(returnBase));
    if (allowedOrigins.includes(url.origin)) return url.origin + url.pathname;
  } catch { /* fall through to the default */ }
  return allowedOrigins[0] + "/";
}

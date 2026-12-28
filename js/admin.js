/* ============================================================
   KRAFTOHOLICS — ADMIN DASHBOARD
============================================================ */

const CATEGORY_LABEL = { catholic:"Catholic", school:"School Spirit", custom:"Fully Custom", watercolor:"Watercolor Art" };
const SOURCE_LABEL = { contact_form:"Contact form", chat_widget:"Chat widget" };

function escapeHtml(str=""){
  return String(str).replace(/[&<>"']/g, m => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
}
function fmtDate(iso){
  return new Date(iso).toLocaleDateString(undefined, { month:"short", day:"numeric", year:"numeric" });
}
function starRow(n){
  const svg = `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 1-5.2 5 1.2 7-6-3.4-6 3.4 1.2-7L2 9.5l7-1z"/></svg>`;
  return `<span class="review-stars-inline">${svg.repeat(n)}</span>`;
}

/* ---------------- CONFIG CHECK ---------------- */
if(!IS_SUPABASE_CONFIGURED){
  document.getElementById("configWarningWrap").style.display = "block";
  document.getElementById("loginForm").querySelector("button").disabled = true;
}

/* ---------------- TOAST ---------------- */
const toastEl = document.getElementById("toast");
let toastTimer;
function showToast(msg, isError=false){
  clearTimeout(toastTimer);
  toastEl.style.background = isError ? "#9A3B2A" : "var(--ink)";
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

/* ---------------- AUTH ---------------- */
const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const headerActions = document.getElementById("headerActions");
let currentUser = null;

async function checkSession(){
  if(!IS_SUPABASE_CONFIGURED) return;
  const { data: { session } } = await supabaseClient.auth.getSession();
  if(session){ await handleLogin(session.user); }
}

async function handleLogin(user){
  const { data: profile, error } = await supabaseClient
    .from("profiles").select("is_admin, email").eq("id", user.id).single();

  if(error || !profile || !profile.is_admin){
    document.getElementById("loginError").textContent = "This account isn't set up as an admin yet. Ask the site owner to grant access.";
    document.getElementById("loginError").classList.add("show");
    await supabaseClient.auth.signOut();
    return;
  }

  currentUser = user;
  loginScreen.style.display = "none";
  dashboard.style.display = "block";
  headerActions.style.display = "flex";
  document.getElementById("adminUserEmail").textContent = profile.email || user.email;
  loadEverything();
}

document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPass").value;
  const errEl = document.getElementById("loginError");
  errEl.classList.remove("show");

  const btn = document.getElementById("loginSubmitBtn");
  btn.disabled = true; btn.textContent = "Signing in…";

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

  btn.disabled = false; btn.textContent = "Log In";

  if(error){
    errEl.textContent = error.message || "Couldn't sign in — check your email and password.";
    errEl.classList.add("show");
    return;
  }
  await handleLogin(data.user);
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  currentUser = null;
  dashboard.style.display = "none";
  headerActions.style.display = "none";
  loginScreen.style.display = "flex";
});

/* ---------------- TABS ---------------- */
document.querySelectorAll(".admin-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

function loadEverything(){
  loadProducts();
  loadOrders();
  loadMessages();
  loadReviews();
  loadNewsletter();
  loadSiteSettings();
}

/* ============================================================
   PRODUCTS
============================================================ */
let productsCache = [];

async function loadProducts(){
  const { data, error } = await supabaseClient.from("products").select("*").order("created_at", { ascending:false });
  if(error){ showToast("Couldn't load products", true); return; }
  productsCache = data || [];
  document.getElementById("statProducts").textContent = productsCache.length;
  renderProductsTable();
}

function renderProductsTable(){
  const tbody = document.getElementById("productsTbody");
  const empty = document.getElementById("productsEmpty");
  if(productsCache.length === 0){ tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  tbody.innerHTML = productsCache.map(p => {
    const stockCell = p.stock_quantity === null || p.stock_quantity === undefined
      ? `<span style="color:var(--ink-soft);">Unlimited</span>`
      : p.stock_quantity <= 0
        ? `<span class="pill inactive">Sold out</span>`
        : `<span class="${p.stock_quantity <= 5 ? 'pill unread' : ''}">${p.stock_quantity} left</span>`;
    return `
    <tr>
      <td>
        <div class="row-name">
          ${p.image_url
            ? `<img class="thumb" src="${escapeHtml(p.image_url)}" alt="">`
            : `<div class="thumb-fallback"><svg viewBox="0 0 24 24" fill="none" stroke="var(--ink)" stroke-width="1.3"><circle cx="12" cy="12" r="9"/></svg></div>`}
          ${escapeHtml(p.name)}
        </div>
      </td>
      <td>${escapeHtml(CATEGORY_LABEL[p.category] || p.category)}</td>
      <td>$${Number(p.price).toFixed(2)}</td>
      <td>${stockCell}</td>
      <td><span class="pill ${p.is_active ? "active" : "inactive"}">${p.is_active ? "Active" : "Hidden"}</span></td>
      <td>
        <div class="row-actions">
          <button data-action="edit" data-id="${p.id}">Edit</button>
          <button data-action="toggle" data-id="${p.id}">${p.is_active ? "Hide" : "Show"}</button>
          <button data-action="delete" data-id="${p.id}" class="danger">Delete</button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

document.getElementById("productsTbody").addEventListener("click", async e => {
  const btn = e.target.closest("button[data-action]");
  if(!btn) return;
  const id = btn.dataset.id;
  const product = productsCache.find(p => p.id === id);
  if(!product) return;

  if(btn.dataset.action === "edit"){
    openProductForm(product);
  } else if(btn.dataset.action === "toggle"){
    const { error } = await supabaseClient.from("products").update({ is_active: !product.is_active }).eq("id", id);
    if(error){ showToast("Couldn't update product", true); return; }
    showToast(product.is_active ? "Product hidden from shop" : "Product is now visible");
    loadProducts();
  } else if(btn.dataset.action === "delete"){
    if(!confirm(`Delete "${product.name}"? This can't be undone.`)) return;
    const { error } = await supabaseClient.from("products").delete().eq("id", id);
    if(error){ showToast("Couldn't delete product", true); return; }
    showToast("Product deleted");
    loadProducts();
  }
});

const productForm = document.getElementById("productForm");

function openProductForm(product=null){
  productForm.classList.add("show");
  document.getElementById("productFormTitle").textContent = product ? "Edit product" : "Add a new product";
  document.getElementById("pfId").value = product ? product.id : "";
  document.getElementById("pfName").value = product ? product.name : "";
  document.getElementById("pfDesc").value = product ? product.description || "" : "";
  document.getElementById("pfPrice").value = product ? product.price : "";
  document.getElementById("pfCategory").value = product ? product.category : "catholic";
  document.getElementById("pfTag").value = product ? (product.tag || "") : "";
  document.getElementById("pfActive").value = product ? String(product.is_active) : "true";
  document.getElementById("pfStock").value = (product && product.stock_quantity !== null && product.stock_quantity !== undefined) ? product.stock_quantity : "";
  boxes = product ? structuredClone(product.custom_fields || []) : standardBoxes("catholic");
  renderBoxes();
  khPhotos.load(product);
  productForm.scrollIntoView({ behavior:"smooth", block:"start" });
}
function closeProductForm(){
  productForm.classList.remove("show");
  productForm.reset();
  khPhotos.load(null);
}
document.getElementById("addProductBtn").addEventListener("click", () => openProductForm(null));
document.getElementById("pfCancelBtn").addEventListener("click", closeProductForm);

async function uploadProductImage(file){
  const path = `${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const { error } = await supabaseClient.storage.from(PRODUCT_IMAGE_BUCKET).upload(path, file, { upsert:false, contentType:"image/jpeg" });
  if(error) throw error;
  const { data } = supabaseClient.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ---------------- CUSTOM BOXES ----------------
   What shoppers fill in on this item: dropdowns, text boxes and
   checkboxes. `boxes` is the list being edited; it's saved to the
   product's custom_fields. */
let boxes = [];
const boxList = document.getElementById("boxList");
const BOX_TYPES = { select:"Dropdown (pick one)", text:"Text box (they type)", checkbox:"Checkbox (yes / no)" };
const newBoxId = () => "b" + Math.random().toString(36).slice(2,10);

function standardBoxes(category){
  const pick = (label, ...choices) => ({ id:newBoxId(), label, type:"select", required:true, choices:choices.map(c => ({ label:c, price:0 })) });
  const text = (label, max_length) => ({ id:newBoxId(), label, type:"text", required:false, max_length, price:0 });
  if(category === "watercolor") return [ pick("Size","5×7 Print","8×10 Print","Notecard"), text("Add a name or verse", 40) ];
  return [
    pick("Rope color","Natural","Black","Navy","Blush Pink","Multi-color"),
    pick("Charm","As shown","Cross","Initial Charm","No Charm"),
    pick("Wrist size","Child","Youth","Adult","Adult XL"),
    text("Personalize with a name", 20)
  ];
}

function renderBoxes(){
  const price = (v, attrs) => `<input class="field" type="number" min="0" step="0.01" placeholder="+ $0.00" aria-label="Extra charge" value="${Number(v) || ""}" ${attrs}>`;
  boxList.innerHTML = boxes.length ? boxes.map((b, i) => `
    <div class="box-card" data-box="${i}">
      <div class="box-row">
        <div><label class="field-label" for="boxLabel${i}">Box title</label>
          <input class="field" id="boxLabel${i}" data-set="label" maxlength="60" value="${escapeHtml(b.label)}" placeholder="e.g. School name"></div>
        <div><label class="field-label" for="boxType${i}">Kind</label>
          <select class="field" id="boxType${i}" data-set="type">
            ${Object.entries(BOX_TYPES).map(([k,v]) => `<option value="${k}" ${k===b.type?"selected":""}>${v}</option>`).join("")}
          </select></div>
      </div>
      <div class="box-extra">
      ${b.type === "select" ? `
        <span class="field-label">Choices, and any extra charge</span>
        ${(b.choices || []).map((c, n) => `
          <div class="box-choice" data-choice="${n}">
            <input class="field" data-set-choice="label" maxlength="80" value="${escapeHtml(c.label)}" placeholder="Choice" aria-label="Choice">
            ${price(c.price, 'data-set-choice="price"')}
            <button type="button" class="link-btn" data-act="remove-choice">Remove</button>
          </div>`).join("")}
        <button type="button" class="link-btn" data-act="add-choice">+ Add a choice</button>` : `
        <div class="box-row">
          <div><span class="field-label">Extra charge if used</span>${price(b.price, 'data-set="price"')}</div>
          ${b.type === "text" ? `<div><label class="field-label" for="boxMax${i}">Letter limit</label>
            <input class="field" id="boxMax${i}" type="number" min="1" max="200" data-set="max_length" value="${Number(b.max_length) || 40}"></div>` : ""}
        </div>`}
      </div>
      <div class="box-foot">
        <label><input type="checkbox" data-set="required" ${b.required ? "checked" : ""}> Shoppers must fill this in</label>
        <span class="row-actions">
          <button type="button" data-act="up" ${i === 0 ? "disabled" : ""}>Move up</button>
          <button type="button" data-act="remove" class="danger">Remove box</button>
        </span>
      </div>
    </div>`).join("")
    : `<p class="field-hint">No boxes. Shoppers can add this item straight to their cart.</p>`;
}

boxList.addEventListener("input", e => {
  const card = e.target.closest("[data-box]");
  if(!card) return;
  const box = boxes[card.dataset.box];
  const el = e.target;
  const value = el.type === "checkbox" ? el.checked : el.type === "number" ? Number(el.value) || 0 : el.value;
  if(el.dataset.setChoice){
    box.choices[el.closest("[data-choice]").dataset.choice][el.dataset.setChoice] = value;
  } else if(el.dataset.set){
    box[el.dataset.set] = value;
    if(el.dataset.set === "type"){
      if(value === "select" && !(box.choices || []).length) box.choices = [{ label:"", price:0 }];
      renderBoxes();
    }
  }
});
boxList.addEventListener("click", e => {
  const btn = e.target.closest("[data-act]");
  if(!btn) return;
  const i = Number(btn.closest("[data-box]").dataset.box);
  const act = btn.dataset.act;
  if(act === "remove") boxes.splice(i, 1);
  else if(act === "up") boxes.splice(i - 1, 0, boxes.splice(i, 1)[0]);
  else if(act === "add-choice") boxes[i].choices.push({ label:"", price:0 });
  else if(act === "remove-choice") boxes[i].choices.splice(btn.closest("[data-choice]").dataset.choice, 1);
  renderBoxes();
  if(act === "add-choice") boxList.querySelector(`[data-box="${i}"] [data-choice]:last-of-type input`)?.focus();
});
document.getElementById("addBoxBtn").addEventListener("click", () => {
  boxes.push({ id:newBoxId(), label:"", type:"text", required:false, max_length:40, price:0 });
  renderBoxes();
  document.getElementById(`boxLabel${boxes.length - 1}`).focus();
});
document.getElementById("standardBoxesBtn").addEventListener("click", () => {
  if(boxes.length && !confirm("Replace the boxes on this item with the standard set?")) return;
  boxes = standardBoxes(document.getElementById("pfCategory").value);
  renderBoxes();
});

// Tidies the boxes for saving, or throws with a message she can act on.
function cleanBoxes(){
  const seen = new Set();
  return boxes.map(b => {
    const label = b.label.trim();
    if(!label) throw new Error("every box needs a title");
    if(seen.has(label.toLowerCase())) throw new Error(`two boxes are both called "${label}"`);
    seen.add(label.toLowerCase());
    const out = { id:b.id, label, type:b.type, required:!!b.required };
    if(b.type === "select"){
      out.choices = b.choices.map(c => ({ label:c.label.trim(), price:Math.max(0, Number(c.price) || 0) })).filter(c => c.label);
      if(!out.choices.length) throw new Error(`"${label}" needs at least one choice`);
      if(new Set(out.choices.map(c => c.label)).size !== out.choices.length) throw new Error(`"${label}" has the same choice twice`);
    } else {
      out.price = Math.max(0, Number(b.price) || 0);
      if(b.type === "text") out.max_length = Math.min(200, Math.max(1, Math.round(Number(b.max_length)) || 40));
    }
    return out;
  });
}

productForm.addEventListener("submit", async e => {
  e.preventDefault();
  const saveBtn = document.getElementById("pfSaveBtn");
  saveBtn.disabled = true; saveBtn.textContent = "Saving…";

  try{
    const custom_fields = cleanBoxes();
    document.getElementById("pfUploadProgress").classList.add("show");
    const photos = await khPhotos.save(uploadProductImage);

    const stockRaw = document.getElementById("pfStock").value.trim();
    const payload = {
      name: document.getElementById("pfName").value.trim(),
      description: document.getElementById("pfDesc").value.trim(),
      price: parseFloat(document.getElementById("pfPrice").value) || 0,
      category: document.getElementById("pfCategory").value,
      tag: document.getElementById("pfTag").value.trim() || null,
      is_active: document.getElementById("pfActive").value === "true",
      stock_quantity: stockRaw === "" ? null : Math.max(0, parseInt(stockRaw, 10) || 0),
      custom_fields,
      image_url: photos[0] || null
    };
    // The column comes from supabase/more_photos.sql. One photo still
    // saves without it.
    if(photos.length > 1 || productsCache.some(p => "image_urls" in p)) payload.image_urls = photos;

    const id = document.getElementById("pfId").value;
    const { error } = id
      ? await supabaseClient.from("products").update(payload).eq("id", id)
      : await supabaseClient.from("products").insert(payload);

    if(error && /image_urls/.test(error.message)) throw new Error("run more_photos.sql in Supabase first to use more than one photo");
    if(error) throw error;

    showToast(id ? "Product updated" : "Product added");
    closeProductForm();
    loadProducts();
  } catch(err){
    console.error(err);
    showToast("Couldn't save product — " + (err.message || "try again"), true);
  } finally {
    document.getElementById("pfUploadProgress").classList.remove("show");
    saveBtn.disabled = false; saveBtn.textContent = "Save Product";
  }
});

/* ============================================================
   ORDERS
============================================================ */
let ordersCache = [];

async function loadOrders(){
  const { data, error } = await supabaseClient
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending:false });
  if(error){ showToast("Couldn't load orders", true); return; }
  ordersCache = data || [];

  document.getElementById("statOrders").textContent = data.length;
  const tbody = document.getElementById("ordersTbody");
  const empty = document.getElementById("ordersEmpty");
  loadStats();
  if(data.length === 0){ tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  tbody.innerHTML = data.map(o => {
    const items = (o.order_items || []).map(i => {
      const opts = Object.entries(i.options || {}).map(([k,v]) => `${escapeHtml(k)}: ${escapeHtml(v)}`).join("<br>");
      return `<div style="margin-bottom:6px;">${escapeHtml(i.product_name)} × ${Number(i.qty)}${opts ? `<div class="order-opts">${opts}</div>` : ""}</div>`;
    }).join("");
    const shipTo = [o.address, [o.city, o.state, o.zip].filter(Boolean).join(" ")].filter(Boolean).map(escapeHtml).join("<br>");
    const giftNote = o.gift_note
      ? `<div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--line); font-size:12px; color:var(--ink-soft);"><strong style="color:var(--ink);">🎁 Gift note:</strong> ${escapeHtml(o.gift_note)}</div>`
      : "";
    return `
      <tr>
        <td>${fmtDate(o.created_at)}</td>
        <td>${escapeHtml(o.customer_name)}<br><span style="color:var(--ink-soft); font-size:12px;">${escapeHtml(o.email)}<br>${shipTo}</span></td>
        <td style="white-space:normal; max-width:240px;">${items || "—"}${giftNote}</td>
        <td>$${Number(o.subtotal).toFixed(2)}${Number(o.shipping_cost) > 0 ? `<div class="order-opts">+ $${Number(o.shipping_cost).toFixed(2)} shipping</div>` : ""}</td>
        <td>
          ${o.status === "cancelled"
            ? `<span class="pill inactive">Cancelled</span>${o.refunded_at ? `<div class="order-opts" style="margin-top:6px;">Refunded ${fmtDate(o.refunded_at)}</div>` : ""}`
            : `<select class="status-select" data-id="${o.id}">
            ${["placed","shipped","completed"].map(s => `<option value="${s}" ${o.status===s?"selected":""}>${s[0].toUpperCase()+s.slice(1)}</option>`).join("")}
          </select>`}
        </td>
        <td><div class="row-actions">${o.status === "placed" ? `<button data-cancel-order="${o.id}">Cancel</button>` : ""}<button data-delete-order="${o.id}" class="danger">Delete</button></div></td>
      </tr>`;
  }).join("");
}

document.getElementById("ordersTbody").addEventListener("change", async e => {
  if(!e.target.classList.contains("status-select")) return;
  const { error } = await supabaseClient.from("orders").update({ status: e.target.value }).eq("id", e.target.dataset.id);
  showToast(error ? "Couldn't update order" : "Order status updated", !!error);
  loadOrders();
});

document.getElementById("ordersTbody").addEventListener("click", async e => {
  const btn = e.target.closest("[data-delete-order]");
  if(!btn) return;
  const order = ordersCache.find(o => o.id === btn.dataset.deleteOrder);
  if(!confirm("Delete this order for good? This can't be undone."
    + (order?.status === "placed" ? "\n\nDeleting does NOT refund the shopper or put items back in stock. To do that, press Cancel first." : ""))) return;
  // .select() returns what was really deleted. A blocked delete isn't an
  // error, it just deletes nothing.
  const { data, error } = await supabaseClient.from("orders").delete().eq("id", btn.dataset.deleteOrder).select("id");
  const failed = !!error || !data.length;
  showToast(failed ? "Couldn't delete order" : "Order deleted", failed);
  loadOrders();
});

// Refunds, restocks and marks the order cancelled, all through the
// cancel-order function (the browser isn't allowed to do refunds).
document.getElementById("ordersTbody").addEventListener("click", async e => {
  const btn = e.target.closest("[data-cancel-order]");
  if(!btn) return;
  const o = ordersCache.find(x => x.id === btn.dataset.cancelOrder);
  const total = Number(o.subtotal) + Number(o.shipping_cost || 0);
  if(!confirm(`Cancel ${o.customer_name}'s order?\n\n`
    + (o.stripe_session_id ? `• $${total.toFixed(2)} will be refunded to them\n` : "")
    + "• The items will go back in stock\n\nThis can't be undone.")) return;

  btn.disabled = true; btn.textContent = "Cancelling…";
  const { data, error } = await supabaseClient.functions.invoke("cancel-order", { body: { orderId: o.id } });
  let message = data?.refunded ? "Order cancelled, refunded and restocked" : "Order cancelled and restocked";
  if(error || !data?.cancelled){
    console.error("Cancel failed:", error);
    message = "Couldn't cancel the order. Please refresh and try again";
    try{ message = (await error.context.json()).error || message; } catch(err){ /* no details available */ }
  }
  showToast(message, !data?.cancelled);
  loadOrders();
  loadProducts();
});

/* ============================================================
   STATS — computed from ordersCache, no extra fetch needed
============================================================ */
function loadStats(){
  const active = ordersCache.filter(o => o.status !== "cancelled");
  const totalRevenue = active.reduce((s,o) => s + Number(o.subtotal), 0);
  const totalOrders = active.length;
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0;

  const now = new Date();
  const thisMonthRevenue = active
    .filter(o => {
      const d = new Date(o.created_at);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((s,o) => s + Number(o.subtotal), 0);

  document.getElementById("statsCards").innerHTML = `
    <div class="stat-card"><div class="stat-num">$${totalRevenue.toFixed(2)}</div><div class="stat-label">Total Revenue</div></div>
    <div class="stat-card"><div class="stat-num">${totalOrders}</div><div class="stat-label">Orders Placed</div></div>
    <div class="stat-card"><div class="stat-num">$${avgOrder.toFixed(2)}</div><div class="stat-label">Avg Order Value</div></div>
    <div class="stat-card"><div class="stat-num">$${thisMonthRevenue.toFixed(2)}</div><div class="stat-label">This Month</div></div>
  `;

  const productMap = {};
  active.forEach(o => {
    (o.order_items || []).forEach(i => {
      const key = i.product_name;
      if(!productMap[key]) productMap[key] = { qty:0, revenue:0 };
      productMap[key].qty += i.qty;
      productMap[key].revenue += Number(i.unit_price) * i.qty;
    });
  });
  const topProducts = Object.entries(productMap)
    .map(([name, v]) => ({ name, ...v }))
    .sort((a,b) => b.revenue - a.revenue)
    .slice(0, 6);

  const listEl = document.getElementById("topProductsList");
  if(topProducts.length === 0){
    listEl.innerHTML = `<p style="color:var(--ink-soft); font-size:14px;">No sales yet — this fills in once orders start coming in.</p>`;
  } else {
    const maxRevenue = topProducts[0].revenue || 1;
    listEl.innerHTML = topProducts.map(p => `
      <div class="top-product-row">
        <div class="tp-name">${escapeHtml(p.name)}</div>
        <div class="tp-bar-wrap"><div class="tp-bar" style="width:${Math.max(4, (p.revenue/maxRevenue)*100)}%"></div></div>
        <div class="tp-value">${p.qty} sold · $${p.revenue.toFixed(2)}</div>
      </div>`).join("");
  }
}

/* ============================================================
   MESSAGES
============================================================ */
async function loadMessages(){
  const { data, error } = await supabaseClient.from("messages").select("*").order("created_at", { ascending:false });
  if(error){ showToast("Couldn't load messages", true); return; }

  const unread = data.filter(m => !m.is_read).length;
  document.getElementById("statUnread").textContent = unread;
  document.getElementById("msgTabCount").textContent = unread;

  const tbody = document.getElementById("messagesTbody");
  const empty = document.getElementById("messagesEmpty");
  if(data.length === 0){ tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  tbody.innerHTML = data.map(m => `
    <tr>
      <td>${fmtDate(m.created_at)}</td>
      <td>${escapeHtml(m.name || "Chat visitor")}${m.email ? `<br><span style="color:var(--ink-soft); font-size:12px;">${escapeHtml(m.email)}</span>` : ""}</td>
      <td>${escapeHtml(SOURCE_LABEL[m.source] || m.source)}</td>
      <td style="white-space:normal; max-width:260px;">
        ${escapeHtml(m.message)}
        ${m.reply ? `<div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--line); color:var(--ink-soft); font-size:12px;"><strong>Your note:</strong> ${escapeHtml(m.reply)}</div>` : `
        ${m.email ? `<div style="margin-top:10px;"><a class="link-btn" href="mailto:${encodeURIComponent(m.email).replace("%40", "@")}?subject=${encodeURIComponent("Your message to Kraftoholics")}">Reply by email</a></div>` : ""}
        <div class="reply-box">
          <input class="field" placeholder="Note what you replied (not emailed)" data-reply-for="${m.id}">
          <button class="btn ghost small" data-save-reply="${m.id}">Save</button>
        </div>`}
      </td>
      <td><span class="pill ${m.is_read ? "read" : "unread"}">${m.is_read ? "Read" : "Unread"}</span></td>
      <td>${!m.is_read ? `<div class="row-actions"><button data-mark-read="${m.id}">Mark Read</button></div>` : ""}</td>
    </tr>`).join("");
}

document.getElementById("messagesTbody").addEventListener("click", async e => {
  const readBtn = e.target.closest("[data-mark-read]");
  if(readBtn){
    const { error } = await supabaseClient.from("messages").update({ is_read:true }).eq("id", readBtn.dataset.markRead);
    if(error) showToast("Couldn't update message", true);
    loadMessages();
    return;
  }
  const replyBtn = e.target.closest("[data-save-reply]");
  if(replyBtn){
    const id = replyBtn.dataset.saveReply;
    const input = document.querySelector(`[data-reply-for="${id}"]`);
    const reply = input.value.trim();
    if(!reply) return;
    const { error } = await supabaseClient.from("messages").update({ reply, replied_at:new Date().toISOString(), is_read:true }).eq("id", id);
    showToast(error ? "Couldn't save note" : "Note saved", !!error);
    loadMessages();
  }
});

/* ============================================================
   REVIEWS
============================================================ */
async function loadReviews(){
  const { data, error } = await supabaseClient.from("reviews").select("*").order("created_at", { ascending:false });
  if(error){ showToast("Couldn't load reviews", true); return; }

  document.getElementById("statReviews").textContent = data.length;
  const tbody = document.getElementById("reviewsTbody");
  const empty = document.getElementById("reviewsEmpty");
  if(data.length === 0){ tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  tbody.innerHTML = data.map(r => `
    <tr>
      <td>${fmtDate(r.created_at)}</td>
      <td>${escapeHtml(r.name)}</td>
      <td>${starRow(r.rating)}</td>
      <td style="white-space:normal; max-width:280px;">${escapeHtml(r.message)}</td>
      <td><span class="pill ${r.approved ? "active" : "inactive"}">${r.approved ? "Shown" : "Hidden"}</span></td>
      <td>
        <div class="row-actions">
          <button data-toggle-review="${r.id}" data-approved="${r.approved}">${r.approved ? "Hide" : "Show"}</button>
          <button data-delete-review="${r.id}" class="danger">Delete</button>
        </div>
      </td>
    </tr>`).join("");
}

document.getElementById("reviewsTbody").addEventListener("click", async e => {
  const toggleBtn = e.target.closest("[data-toggle-review]");
  if(toggleBtn){
    const approved = toggleBtn.dataset.approved === "true";
    const { error } = await supabaseClient.from("reviews").update({ approved: !approved }).eq("id", toggleBtn.dataset.toggleReview);
    if(error) showToast("Couldn't update review", true);
    loadReviews();
    return;
  }
  const delBtn = e.target.closest("[data-delete-review]");
  if(delBtn){
    if(!confirm("Delete this review?")) return;
    const { error } = await supabaseClient.from("reviews").delete().eq("id", delBtn.dataset.deleteReview);
    showToast(error ? "Couldn't delete review" : "Review deleted", !!error);
    loadReviews();
  }
});

/* ============================================================
   NEWSLETTER
============================================================ */
let newsletterCache = [];
async function loadNewsletter(){
  const { data, error } = await supabaseClient.from("newsletter_signups").select("*").order("created_at", { ascending:false });
  if(error){ showToast("Couldn't load subscribers", true); return; }
  newsletterCache = data || [];

  const tbody = document.getElementById("newsletterTbody");
  const empty = document.getElementById("newsletterEmpty");
  if(newsletterCache.length === 0){ tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";
  tbody.innerHTML = newsletterCache.map(n => `<tr><td>${fmtDate(n.created_at)}</td><td>${escapeHtml(n.email)}</td></tr>`).join("");
}

document.getElementById("copyEmailsBtn").addEventListener("click", async () => {
  if(newsletterCache.length === 0){ showToast("No subscribers yet", true); return; }
  const emails = newsletterCache.map(n => n.email).join("\n");
  try{
    await navigator.clipboard.writeText(emails);
    showToast(`Copied ${newsletterCache.length} email${newsletterCache.length===1?"":"s"}`);
  } catch(e){
    showToast("Couldn't copy — select and copy manually", true);
  }
});

/* ============================================================
   THEME
============================================================ */
// Themes with several colors save as "bloom-rose". The first color is the
// original and saves as just "bloom". The colors are in css/palettes.css.
const THEMES = [
  { id:"bloom", name:"Enchanted Bloom", desc:"The logo's flower grows into vines across the site, with drifting pollen and petals.", colors:[
    { name:"Violet", swatches:["#F4F1F8","#6B4E9B","#6F8F72","#D8A23A"] },
    { id:"rose", name:"Rose Garden", swatches:["#FBF1F3","#A83E64","#F2A9BF","#36142A"] },
    { id:"buttercup", name:"Buttercup", swatches:["#FBF7E6","#F7D25C","#5B7030","#232B17"] } ] },
  { id:"teal", name:"Ocean", desc:"The logo floats in rolling waves, bubbles drift up, and the tide washes over a sandy shore.", colors:[
    { name:"Teal", swatches:["#EAF5F4","#17747C","#F5E6C8","#143C44"] },
    { id:"sunset", name:"Sunset Coral", swatches:["#F3BDC4","#FF9E6B","#AF4A40","#3B1D3F"] },
    { id:"midnight", name:"Midnight", swatches:["#0E1D38","#254F7E","#7FC4DE","#F0CE8A"] } ] },
  { id:"winter", name:"Winter", desc:"Snow falls over evergreen hills, the logo hangs like an ornament, and frost creeps over the photos.", colors:[
    { name:"Icy Blue", swatches:["#EEF3F8","#2F6185","#B4414A","#1B2A3D"] },
    { id:"christmas", name:"Christmas", swatches:["#F7F3EB","#2C6145","#B3262E","#F6CF65"] },
    { id:"twilight", name:"Lavender Twilight", swatches:["#BFB3E2","#F8DDE5","#5F5299","#A34A7C"] } ] },
  { id:"glass", name:"Stained Glass", desc:"The logo sits in a glowing rose window, with sweeping colored light and flickering candles.", colors:[{ swatches:["#F4EEE3","#B3263F","#2F56B0","#E8B23C"] }] },
  { id:"amalfi", name:"Amalfi Coast", desc:"A lemon wreath around the logo, a pastel village above the sea, sailboats, bougainvillea and painted tiles.", colors:[{ swatches:["#FDF8EA","#1666A0","#F4C531","#D81E78"] }] },
  { id:"autumn", name:"Autumn Harvest", desc:"A leaf wreath around the logo, falling leaves, pumpkins, swaying wheat and lanterns.", colors:[{ swatches:["#FAF1E1","#A6431F","#E09A33","#2D1622"] }] },
  { id:"starry", name:"Starry Night", desc:"After Van Gogh: a moving painted sky with the logo as the moon, a cypress and a sleeping village.", colors:[{ swatches:["#132A57","#3B74B4","#A8C9D6","#F7CB4D"] }] },
  { id:"watercolor", name:"Watercolor Studio", desc:"Fresh paint blooms around the logo and down the page, ending at a paint box.", colors:[{ swatches:["#5B9BD0","#E98CA5","#F6C755","#9684CF"] }] },
  { id:"classic", name:"Classic Ink", desc:"Warm paper, ink & moss — the original look. No moving effects.", colors:[{ swatches:["#F2EEE4","#4B5842","#BB9457","#262420"] }] },
  { id:"flowers", name:"Flowers", desc:"Blush pinks, sage green, soft petal tones. No moving effects.", colors:[{ swatches:["#FBF1F4","#5F7A56","#E48AA0","#3B2A33"] }] }
];
const themeValue = (t, color) => color.id ? `${t.id}-${color.id}` : t.id;
let currentTheme = "classic";
let savedTheme = "classic";

function renderThemeGrid(){
  document.getElementById("themeGrid").innerHTML = THEMES.map(t => {
    const picked = t.colors.find(k => themeValue(t, k) === currentTheme);
    const live = t.colors.find(k => themeValue(t, k) === savedTheme);
    const color = picked || live || t.colors[0];
    return `
    <div class="theme-card ${picked ? "selected" : ""}" data-theme-id="${themeValue(t, color)}">
      <div class="theme-swatches">${color.swatches.map(c => `<span class="theme-swatch" style="background:${c}"></span>`).join("")}</div>
      <h4>${t.name} ${live ? `<span class="theme-current-pill">Live${live.name ? `: ${live.name}` : ""}</span>` : ""}</h4>
      <p>${t.desc}</p>
      ${t.colors.length > 1 ? `<div class="theme-colors" role="group" aria-label="${t.name} colors">${t.colors.map(k =>
        `<button type="button" data-theme-id="${themeValue(t, k)}" aria-pressed="${k === picked}">${k.name}</button>`).join("")}</div>` : ""}
      <a class="link-btn" href="index.html?theme=${themeValue(t, color)}" target="_blank" rel="noopener">Preview${color.name ? ` ${color.name}` : ""}</a>
    </div>`;
  }).join("");
}

document.getElementById("themeGrid").addEventListener("click", e => {
  const choice = e.target.closest("[data-theme-id]");
  if(!choice || e.target.closest("a")) return;
  currentTheme = choice.dataset.themeId;
  renderThemeGrid();
});

async function loadSiteSettings(){
  const { data, error } = await supabaseClient.from("site_settings").select("*").eq("id", 1).single();
  if(error || !data){ showToast("Couldn't load site settings", true); renderThemeGrid(); return; }
  if(data.theme){ currentTheme = data.theme; savedTheme = data.theme; }
  renderThemeGrid();
  document.getElementById("themeMotion").checked = data.theme_motion !== false;
  paymentsOn = data.payments_enabled !== false;
  renderPaymentsSwitch();
  document.getElementById("shipFlat").value = Number(data.shipping_flat || 0).toFixed(2);
  document.getElementById("shipFreeOver").value = data.free_shipping_over ? Number(data.free_shipping_over).toFixed(2) : "";
}

document.getElementById("saveThemeBtn").addEventListener("click", async () => {
  const btn = document.getElementById("saveThemeBtn");
  btn.disabled = true; btn.textContent = "Saving…";
  const { error } = await supabaseClient
    .from("site_settings")
    .update({ theme: currentTheme, theme_motion: document.getElementById("themeMotion").checked, updated_at: new Date().toISOString() })
    .eq("id", 1);
  btn.disabled = false; btn.textContent = "Save Theme";
  if(error){ showToast("Couldn't save theme", true); return; }
  savedTheme = currentTheme;
  renderThemeGrid();
  showToast("Theme saved — live on the site now");
});

/* ============================================================
   CHECKOUT: PAYMENTS SWITCH + SHIPPING
============================================================ */
let paymentsOn = true;
function renderPaymentsSwitch(){
  const pill = document.getElementById("payStatus");
  pill.textContent = paymentsOn ? "On — taking orders" : "Off — checkout paused";
  pill.className = `pill ${paymentsOn ? "active" : "unread"}`;
  const btn = document.getElementById("payToggleBtn");
  btn.textContent = paymentsOn ? "Turn Payments Off" : "Turn Payments On";
  btn.disabled = false;
  document.getElementById("pausedNotice").hidden = paymentsOn;
}
document.getElementById("payToggleBtn").addEventListener("click", async () => {
  const btn = document.getElementById("payToggleBtn");
  const next = !paymentsOn;
  btn.disabled = true;
  // .select() confirms the row really changed.
  const { data, error } = await supabaseClient
    .from("site_settings")
    .update({ payments_enabled: next, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select("payments_enabled");
  const failed = !!error || !data.length;
  if(!failed) paymentsOn = next;
  renderPaymentsSwitch();
  showToast(failed ? "Couldn't change payments, so nothing changed" : next ? "Payments are on" : "Payments are off", failed);
});

document.getElementById("shippingForm").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = document.getElementById("saveShippingBtn");
  btn.disabled = true;
  const { error } = await supabaseClient
    .from("site_settings")
    .update({
      shipping_flat: Number(document.getElementById("shipFlat").value) || 0,
      free_shipping_over: Number(document.getElementById("shipFreeOver").value) || null,
      updated_at: new Date().toISOString()
    })
    .eq("id", 1);
  btn.disabled = false;
  showToast(error ? "Couldn't save shipping" : "Shipping saved — live on the site now", !!error);
});

/* ---------------- INIT ---------------- */
checkSession();

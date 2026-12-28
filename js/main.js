/* ============================================================
   KRAFTOHOLICS — PUBLIC SITE LOGIC
   Loads products/reviews from Supabase. If Supabase isn't
   configured yet (see js/supabaseClient.js), the site runs in
   "demo mode" with sample data so it still looks & works great.
============================================================ */

/* ---------------- ICONS (fallback art when a product has no photo yet) ---------------- */
const ICONS = {
  catholic: `<svg viewBox="0 0 64 64" fill="none" stroke="var(--ink)" stroke-width="1.4"><ellipse cx="32" cy="25" rx="20" ry="15"/><path d="M28 39c2 4 6 4 8 0" stroke-width="1.2"/><path d="M32 40v6" stroke-width="1.2"/><circle cx="32" cy="54" r="9" stroke-width="1.3"/><path d="M32 48v12M27 54h10" stroke-width="1"/></svg>`,
  school: `<svg viewBox="0 0 64 64" fill="none" stroke="var(--ink)" stroke-width="1.4"><ellipse cx="32" cy="25" rx="20" ry="15"/><path d="M28 39c2 4 6 4 8 0" stroke-width="1.2"/><path d="M32 40v6" stroke-width="1.2"/><rect x="23" y="46" width="18" height="13" rx="2" stroke-width="1.3"/><path d="M27 52.5h10" stroke-width="1"/></svg>`,
  custom: `<svg viewBox="0 0 64 64" fill="none" stroke="var(--ink)" stroke-width="1.4"><ellipse cx="32" cy="25" rx="20" ry="15"/><path d="M28 39c2 4 6 4 8 0" stroke-width="1.2"/><path d="M32 40v5" stroke-width="1.2"/><path d="M32 59c-8-6-10-13-4-15 3-1 4 1 4 3 0-2 1-4 4-3 6 2 4 9-4 15z" stroke-width="1.2"/></svg>`,
  watercolor: `<svg viewBox="0 0 64 64" fill="none" stroke="var(--ink)" stroke-width="1.4"><rect x="10" y="9" width="44" height="46" rx="1"/><path d="M19 34c4-6 10-8 14-4 2-4 8-6 12-2-4 0-6 2-7 5 5 0 8 3 9 6-6-2-10-1-13 2-2-3-5-4-8-3 1-3 0-5-3-6-2 1-3 2-4 2z" stroke-width="1"/></svg>`
};
const CATEGORY_LABEL = { catholic:"Catholic", school:"School Spirit", custom:"Fully Custom", watercolor:"Watercolor Art" };
function photosOf(p){
  const all = Array.isArray(p.image_urls) ? p.image_urls.filter(Boolean) : [];
  return all.length ? all : p.image_url ? [p.image_url] : [];
}
function photoHTML(url, alt, className = ""){
  return `<img class="${className}" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;">`;
}
function productMediaHTML(p){
  const [main] = photosOf(p);
  return main ? photoHTML(main, p.name) : ICONS[p.category] || ICONS.custom;
}
function escapeHtml(str=""){
  return String(str).replace(/[&<>"']/g, m => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
}

/* ---------------- DEMO DATA (used only when Supabase isn't configured yet) ---------------- */
const DEMO_PRODUCTS = [
  { id:"d1", name:"Miraculous Medal Bracelet", category:"catholic", price:16, image_url:null, tag:"Bestseller",
    description:"Waterproof wax rope with a Miraculous Medal charm — a First Communion favorite that holds up to everyday wear.", is_active:true },
  { id:"d2", name:"Saint Benedict Bracelet", category:"catholic", price:16, image_url:null, tag:null,
    description:"A Saint Benedict medal on waterproof wax cord, in your choice of rope color.", is_active:true },
  { id:"d3", name:"First Communion Bracelet", category:"catholic", price:18, image_url:null, tag:"New",
    description:"White and gold wax rope with a cross charm — a keepsake gift for the big day.", is_active:true },
  { id:"d4", name:"Confirmation Bracelet", category:"catholic", price:18, image_url:null, tag:null,
    description:"A dove charm on waterproof cord, made to mark a Confirmation gift that lasts.", is_active:true },
  { id:"d5", name:"School Spirit Bracelet", category:"school", price:14, image_url:null, tag:null,
    description:"Waterproof wax rope in your school colors, finished with an initial charm.", is_active:true },
  { id:"d6", name:"Team Spirit Bracelet Set", category:"school", price:40, image_url:null, tag:"Set of 5",
    description:"A set of five matching bracelets for a team, club or classroom.", is_active:true },
  { id:"d7", name:"Fully Custom Rope Bracelet", category:"custom", price:20, image_url:null, tag:null,
    description:"Choose your rope color, charm and add a name — made just for you.", is_active:true },
  { id:"d8", name:"Watercolor Saint Print", category:"watercolor", price:28, image_url:null, tag:null,
    description:"A hand-painted watercolor portrait, ready to frame as a keepsake gift.", is_active:true },
  { id:"d9", name:"Hand-Lettered Scripture Print", category:"watercolor", price:24, image_url:null, tag:null,
    description:"A favorite verse, hand-painted and hand-lettered to order.", is_active:true }
];
DEMO_PRODUCTS.forEach(p => {
  p.custom_fields = [
    { id:"size", label:"Size", type:"select", required:true, choices:(p.category === "watercolor" ? ["5×7 Print","8×10 Print"] : ["Child","Youth","Adult"]).map(label => ({ label, price:0 })) },
    { id:"name", label:"Add a name", type:"text", required:false, max_length:20, price:2 }
  ];
});
const DEMO_REVIEWS = [
  { id:"r1", name:"Marianne O.", rating:5, message:"The Miraculous Medal bracelet is beautiful, and it really doesn't come off in the shower!", created_at:new Date(Date.now()-12*86400000).toISOString() },
  { id:"r2", name:"Devon R.", rating:5, message:"Ordered five bracelets for my daughter's confirmation class and everyone loved the dove charm.", created_at:new Date(Date.now()-30*86400000).toISOString() },
  { id:"r3", name:"Priya S.", rating:4, message:"The watercolor saint print came out even softer and prettier in person than in the photo.", created_at:new Date(Date.now()-33*86400000).toISOString() }
];

let PRODUCTS = [];
let REVIEWS = [];
let SHIPPING = null;            // { flat, freeOver } once loaded
let paymentsPaused = false;      // turned on and off in the admin dashboard
let productsState = "loading";  // loading | ready | error

const money = n => `$${Number(n).toFixed(2)}`;
const MAX_QTY = 50;             // same limit as the checkout function

/* ---------------- LOAD DATA ---------------- */
async function loadProducts(){
  if(!IS_SUPABASE_CONFIGURED){
    PRODUCTS = DEMO_PRODUCTS;
    productsState = "ready";
  } else {
    const { data, error } = await supabaseClient
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending:false });
    if(error) console.error("Couldn't load products:", error);
    PRODUCTS = data || [];
    productsState = error ? "error" : "ready";
  }

  if(productsState === "ready"){
    // Drop anything that has since been removed from the shop.
    const kept = cart.filter(i => findProduct(i.id));
    if(kept.length !== cart.length){ cart = kept; saveCart(); }
  }
  renderCart();
  renderFeatured();
  showRoute();
}

async function loadReviews(){
  if(!IS_SUPABASE_CONFIGURED){
    REVIEWS = DEMO_REVIEWS;
    renderReviews();
    return;
  }
  const { data, error } = await supabaseClient
    .from("reviews")
    .select("*")
    .eq("approved", true)
    .order("created_at", { ascending:false })
    .limit(12);
  if(error) console.error("Couldn't load reviews:", error);
  REVIEWS = data || [];
  renderReviews();
}

function timeAgo(iso){
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if(days < 1) return "Today";
  if(days === 1) return "1 day ago";
  if(days < 30) return `${days} days ago`;
  const months = Math.floor(days/30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

/* ---------------- PRODUCT HELPERS ---------------- */
function findProduct(id){ return PRODUCTS.find(p => String(p.id) === String(id)); }
function fieldsOf(p){ return Array.isArray(p.custom_fields) ? p.custom_fields : []; }
function tracksStock(p){ return p.stock_quantity !== null && p.stock_quantity !== undefined; }
function isSoldOut(p){ return tracksStock(p) && p.stock_quantity <= 0; }

// How many more of this product can go in the cart.
function roomFor(p){
  const inCart = cart.filter(i => String(i.id) === String(p.id)).reduce((s,i) => s + i.qty, 0);
  return tracksStock(p) ? Math.max(0, p.stock_quantity - inCart) : MAX_QTY;
}

// Price of one, with extras. For display only: the checkout function
// works out the real charge from the database.
function unitPrice(p, options={}){
  return fieldsOf(p).reduce((sum, f) => {
    const v = options[f.id];
    if(!v) return sum;
    if(f.type === "select"){
      const choice = (f.choices || []).find(c => c.label === v);
      return sum + (choice ? Number(choice.price) || 0 : 0);
    }
    return sum + (Number(f.price) || 0);
  }, Number(p.price));
}

function formatOptions(p, options={}){
  return fieldsOf(p)
    .filter(f => options[f.id] && options[f.id] !== "As shown")
    .map(f => f.type === "checkbox" ? f.label : options[f.id])
    .join(" · ");
}

function stockBadgeHTML(p){
  if(!tracksStock(p)) return "";
  if(p.stock_quantity <= 0) return `<div class="stock-note sold-out">Sold out</div>`;
  if(p.stock_quantity <= 5) return `<div class="stock-note low">Only ${Number(p.stock_quantity)} left</div>`;
  return "";
}

/* ---------------- RENDER PRODUCTS ---------------- */
const productGrid = document.getElementById("productGrid");
const featuredGrid = document.getElementById("featuredGrid");

function productCardHTML(p){
  const soldOut = isSoldOut(p);
  const hasBoxes = fieldsOf(p).length > 0;
  const plus = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 5v14M5 12h14"/></svg>`;
  const label = soldOut ? "Sold Out" : hasBoxes ? "Choose" : `${plus} Add`;
  return `
    <div class="product-card" data-id="${escapeHtml(String(p.id))}">
      <div class="product-media">
        ${p.tag ? `<span class="product-tag">${escapeHtml(p.tag)}</span>` : ""}
        ${productMediaHTML(p)}
        ${photosOf(p)[1] ? photoHTML(photosOf(p)[1], "", "second") : ""}
      </div>
      <div class="product-body">
        <h4><a href="#product/${escapeHtml(String(p.id))}">${escapeHtml(p.name)}</a></h4>
        <p>${escapeHtml(p.description || "")}</p>
        ${stockBadgeHTML(p)}
        <div class="product-foot">
          <span class="price">${money(p.price)}</span>
          <button class="add-btn" ${soldOut ? "disabled" : ""}>${label}</button>
        </div>
      </div>
    </div>`;
}
function gridMessage(text){ return `<p style="color:var(--ink-soft); grid-column:1/-1;">${text}</p>`; }

function renderGrid(el, list, emptyText){
  if(productsState === "loading") el.innerHTML = gridMessage("Loading the shop…");
  else if(productsState === "error") el.innerHTML = gridMessage("We couldn't load the shop just now. Please refresh to try again.");
  else el.innerHTML = list.length ? list.map(productCardHTML).join("") : gridMessage(emptyText);
}
function renderProducts(filter="all"){
  renderGrid(productGrid,
    PRODUCTS.filter(p => filter === "all" || p.category === filter),
    "Nothing here just now. Check back soon!");
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b.dataset.filter === filter));
}
function renderFeatured(){
  renderGrid(featuredGrid, PRODUCTS.filter(p => !isSoldOut(p)).slice(0,3), "New pieces are on the way. Check back soon!");
}

[productGrid, featuredGrid].forEach(grid => grid.addEventListener("click", e => {
  const card = e.target.closest(".product-card");
  if(!card || e.target.closest("a")) return;
  const p = findProduct(card.dataset.id);
  const btn = e.target.closest(".add-btn");
  if(btn && btn.disabled) return;
  if(btn && !fieldsOf(p).length){ addToCart(p.id); return; }
  go(`product/${p.id}`);
}));

/* ---------------- CART (persisted to this browser via localStorage) ---------------- */
// v2: choices are stored by box id, so carts from before that are not reused.
const CART_KEY = "kh_cart_v2";
function makeLineId(){ return "l" + Date.now() + Math.random().toString(36).slice(2,7); }

let cart = [];
try{
  const raw = JSON.parse(localStorage.getItem(CART_KEY)) || [];
  cart = raw.map(i => ({ lineId: i.lineId || makeLineId(), id: i.id, qty: i.qty, options: i.options || {} }));
} catch(e){ cart = []; }

function saveCart(){
  try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch(e){ /* storage unavailable — cart just won't persist */ }
}

const cartCountEl = document.getElementById("cartCount");
const drawer = document.getElementById("cartDrawer");
const backdrop = document.getElementById("backdrop");
const drawerBody = document.getElementById("drawerBody");
const drawerFoot = document.getElementById("drawerFoot");
const subtotalEl = document.getElementById("subtotal");

function cartLines(){
  return cart.map(item => ({ item, p: findProduct(item.id) })).filter(l => l.p);
}
function cartSubtotal(){
  return cartLines().reduce((s, { item, p }) => s + unitPrice(p, item.options) * item.qty, 0);
}

// Returns false if there isn't enough stock.
function addToCart(id, qty=1, options={}){
  const p = findProduct(id);
  if(!p) return false;
  const room = roomFor(p);
  if(qty > room){
    showToast(room > 0 ? `Only ${room} more available` : "That's all we have in stock", "info");
    return false;
  }
  const optKey = JSON.stringify(options);
  const existing = cart.find(i => String(i.id) === String(id) && JSON.stringify(i.options) === optKey);
  if(existing){ existing.qty = Math.min(MAX_QTY, existing.qty + qty); }
  else { cart.push({ lineId: makeLineId(), id, qty, options }); }
  saveCart();
  renderCart();
  showToast(`Added "${p.name}" to cart`, "cart");
  document.dispatchEvent(new CustomEvent("kh:added-to-cart")); // petals, in js/garden.js
  openDrawer();
  return true;
}

function renderCart(){
  cartCountEl.textContent = cart.reduce((s,i)=>s+i.qty,0);

  if(cart.length === 0){
    drawerBody.innerHTML = `
      <div class="empty-cart">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 2H2"/></svg>
        <p>Your cart is empty.<br>Add a little something from the shop.</p>
      </div>`;
    drawerFoot.style.display = "none";
    return;
  }

  drawerFoot.style.display = "block";
  drawerBody.innerHTML = cartLines().map(({ item, p }) => {
    const optText = formatOptions(p, item.options);
    return `
      <div class="cart-item">
        <div class="cart-item-media">${productMediaHTML(p)}</div>
        <div class="cart-item-info">
          <h5>${escapeHtml(p.name)}</h5>
          ${optText ? `<div style="font-size:12px; color:var(--ink-soft); margin:-2px 0 4px;">${escapeHtml(optText)}</div>` : ""}
          <div class="price">${money(unitPrice(p, item.options))}</div>
          <div class="qty-row">
            <button class="qty-minus" data-line-id="${escapeHtml(item.lineId)}" aria-label="Fewer">−</button>
            <span>${Number(item.qty)}</span>
            <button class="qty-plus" data-line-id="${escapeHtml(item.lineId)}" aria-label="More">+</button>
            <button class="remove-btn" data-line-id="${escapeHtml(item.lineId)}">Remove</button>
          </div>
        </div>
      </div>`;
  }).join("");
  subtotalEl.textContent = money(cartSubtotal());
}

drawerBody.addEventListener("click", e => {
  const item = cart.find(i => i.lineId === e.target.dataset.lineId);
  if(!item) return;
  if(e.target.classList.contains("qty-plus")){
    if(roomFor(findProduct(item.id)) < 1 || item.qty >= MAX_QTY){ showToast("That's the most we can add", "info"); return; }
    item.qty++;
  } else if(e.target.classList.contains("qty-minus")){
    item.qty--;
    if(item.qty <= 0) cart = cart.filter(i => i !== item);
  } else if(e.target.classList.contains("remove-btn")){
    cart = cart.filter(i => i !== item);
  }
  saveCart();
  renderCart();
});

function openDrawer(){ drawer.classList.add("show"); backdrop.classList.add("show"); }
function closeDrawer(){ drawer.classList.remove("show"); backdrop.classList.remove("show"); }
document.getElementById("cartBtn").addEventListener("click", openDrawer);
document.getElementById("drawerClose").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", () => { closeDrawer(); closeModal(); });
document.addEventListener("keydown", e => { if(e.key === "Escape"){ closeDrawer(); closeModal(); } });

/* ---------------- PRODUCT PAGE ---------------- */
const pdForm = document.getElementById("pdForm");
let pdProduct = null;
let pdQty = 1;

function priceTag(n){ return Number(n) > 0 ? ` (+${money(n)})` : ""; }

// One box on the product page, as set up in the admin dashboard.
function fieldHTML(f, i){
  const id = `pdField${i}`;
  const label = escapeHtml(f.label);
  const req = f.required ? "required" : "";
  const optional = f.required ? "" : " (optional)";

  if(f.type === "checkbox"){
    return `<div class="pd-option"><label class="pd-check"><input type="checkbox" id="${id}" data-field="${i}" ${req}> ${label}${priceTag(f.price)}</label></div>`;
  }
  if(f.type === "select"){
    const choices = f.choices || [];
    // Make shoppers pick, unless there's an obvious default.
    const hasDefault = f.required && (choices.length === 1 || choices[0]?.label === "As shown");
    return `<div class="pd-option"><label class="field-label" for="${id}">${label}${optional}</label>
      <select class="field" id="${id}" data-field="${i}" ${req}>
        ${hasDefault ? "" : `<option value="">${f.required ? "Choose one…" : "No thanks"}</option>`}
        ${choices.map(c => `<option value="${escapeHtml(c.label)}">${escapeHtml(c.label)}${priceTag(c.price)}</option>`).join("")}
      </select></div>`;
  }
  return `<div class="pd-option"><label class="field-label" for="${id}">${label}${priceTag(f.price)}${optional}</label>
    <input class="field" id="${id}" data-field="${i}" maxlength="${Number(f.max_length) || 100}" ${req}></div>`;
}

function readOptions(){
  const options = {};
  pdForm.querySelectorAll("[data-field]").forEach(el => {
    const f = fieldsOf(pdProduct)[el.dataset.field];
    const value = f.type === "checkbox" ? el.checked : el.value.trim();
    if(value) options[f.id] = value;
  });
  return options;
}

function updatePdPrice(){
  document.getElementById("pdQty").textContent = pdQty;
  document.getElementById("pdPrice").textContent = money(unitPrice(pdProduct, readOptions()));
}

// All of a product's photos: swipe, arrows, or the small pictures below.
const pdMedia = document.getElementById("pdMedia");
const pdThumbs = document.getElementById("pdThumbs");
function renderGallery(p){
  const photos = photosOf(p);
  pdMedia.classList.toggle("gallery", photos.length > 1);
  if(photos.length < 2){ pdMedia.innerHTML = productMediaHTML(p); pdThumbs.innerHTML = ""; return; }

  const arrow = (dir, label, d) => `<button type="button" class="pd-arrow ${dir}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${d}"/></svg></button>`;
  pdMedia.innerHTML = `<div class="pd-track">${photos.map((url, i) => photoHTML(url, `${p.name}, photo ${i + 1} of ${photos.length}`)).join("")}</div>`
    + arrow("prev", "Previous photo", "M15 5l-7 7 7 7") + arrow("next", "Next photo", "M9 5l7 7-7 7");
  pdThumbs.innerHTML = photos.map((url, i) => `<button type="button" aria-label="Show photo ${i + 1}">${photoHTML(url, "")}</button>`).join("");

  const track = pdMedia.firstElementChild, prev = pdMedia.querySelector(".prev"), next = pdMedia.querySelector(".next");
  let current = 0;
  const mark = () => {
    current = track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
    [...pdThumbs.children].forEach((b, i) => b.setAttribute("aria-current", i === current));
    prev.disabled = current === 0;
    next.disabled = current === photos.length - 1;
  };
  const show = i => track.scrollTo({ left:i * track.clientWidth, behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  [...pdThumbs.children].forEach((b, i) => b.onclick = () => show(i));
  track.addEventListener("scroll", mark, { passive:true });
  mark();
}

function renderProductPage(id){
  const p = findProduct(id);
  const missing = document.getElementById("pdMissing");
  document.getElementById("pdContent").hidden = !p;
  missing.hidden = !!p;
  if(!p){
    missing.textContent = productsState === "loading" ? "Loading…"
      : productsState === "error" ? "We couldn't load this just now. Please refresh to try again."
      : "This piece isn't in the shop anymore.";
    return;
  }
  pdProduct = p;
  pdQty = 1;

  renderGallery(p);
  document.getElementById("pdCat").textContent = CATEGORY_LABEL[p.category] || p.category;
  document.getElementById("pdTitle").textContent = p.name;
  document.getElementById("pdStock").innerHTML = stockBadgeHTML(p);
  document.getElementById("pdDesc").textContent = p.description || "";
  document.getElementById("pdOptions").innerHTML = fieldsOf(p).map(fieldHTML).join("");

  const addBtn = document.getElementById("pdAddBtn");
  addBtn.disabled = isSoldOut(p);
  addBtn.textContent = isSoldOut(p) ? "Sold Out" : "Add to Cart";
  updatePdPrice();

  const others = PRODUCTS.filter(x => x !== p);
  const same = others.filter(x => x.category === p.category);
  const related = (same.length ? same : others).slice(0,3);
  document.getElementById("pdRelatedWrap").hidden = related.length === 0;
  document.getElementById("pdRelated").innerHTML = related.map(r => `
    <a class="mini-card" href="#product/${escapeHtml(String(r.id))}">
      <div class="mini-media">${productMediaHTML(r)}</div>
      <div class="mini-body"><h5>${escapeHtml(r.name)}</h5><span class="price">${money(r.price)}</span></div>
    </a>`).join("");
}

pdForm.addEventListener("input", updatePdPrice);
document.getElementById("pdQtyPlus").addEventListener("click", () => {
  if(pdQty < Math.min(MAX_QTY, roomFor(pdProduct))) pdQty++;
  else showToast("That's the most we can add", "info");
  updatePdPrice();
});
document.getElementById("pdQtyMinus").addEventListener("click", () => { if(pdQty>1) pdQty--; updatePdPrice(); });
pdForm.addEventListener("submit", e => {
  e.preventDefault();
  if(isSoldOut(pdProduct)) return;
  addToCart(pdProduct.id, pdQty, readOptions());
});

/* ---------------- TABS ----------------
   The part of the address after # picks what to show:
   #shop, #shop/catholic, #product/<id>, #story, #faq, #reviews, #contact.
   That keeps the back button, bookmarks and shared links working. */
const TITLES = { home:"Craft Boutique", shop:"Shop", product:"Shop", story:"Our Story", faq:"FAQ & Shipping", reviews:"Reviews", contact:"Contact" };
const navLinks = document.getElementById("navLinks");
const scrollMemory = {};
let currentHash = null;
let followedLink = false;   // true = clicked a link, false = back/forward
if("scrollRestoration" in history) history.scrollRestoration = "manual";

function go(route){ followedLink = true; location.hash = route; }

function showRoute(){
  const [name, arg] = location.hash.slice(1).split("/");
  const view = Object.hasOwn(TITLES, name) ? name : "home";

  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.dataset.view === view));
  const tab = view === "product" ? "shop" : view;
  navLinks.querySelectorAll("a").forEach(a => {
    if(a.dataset.tab === tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  navLinks.classList.remove("open");

  let title = TITLES[view];
  if(view === "shop"){
    const filter = Object.hasOwn(CATEGORY_LABEL, arg || "") ? arg : "all";
    renderProducts(filter);
    // "Back to Shop" returns to the category they were browsing.
    document.getElementById("pdBack").href = filter === "all" ? "#shop" : `#shop/${filter}`;
  }
  if(view === "product"){
    renderProductPage(arg);
    title = findProduct(arg)?.name || title;
  }
  document.title = `${title} — Kraftoholics`;
}

window.addEventListener("scroll", () => { if(currentHash === location.hash) scrollMemory[currentHash] = window.scrollY; }, { passive:true });
window.addEventListener("hashchange", () => {
  closeDrawer(); closeModal();
  currentHash = location.hash;
  showRoute();
  window.scrollTo({ top: followedLink ? 0 : (scrollMemory[currentHash] || 0), behavior:"instant" });
  followedLink = false;
});
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if(!a) return;
  // Clicking the tab you're already on just returns to the top.
  if(a.hash === location.hash){ e.preventDefault(); navLinks.classList.remove("open"); window.scrollTo({ top:0 }); }
  else followedLink = true;
});
document.getElementById("hamburgerBtn").addEventListener("click", () => navLinks.classList.toggle("open"));

/* ---------------- CHECKOUT — hands off to Stripe Checkout ---------------- */
const modal = document.getElementById("checkoutModal");

function shippingFor(subtotal){
  if(!SHIPPING) return null;
  return SHIPPING.freeOver && subtotal >= SHIPPING.freeOver ? 0 : SHIPPING.flat;
}
function renderShippingNote(){
  if(!SHIPPING) return;
  document.getElementById("shippingNote").textContent =
    SHIPPING.flat <= 0 ? "Free shipping"
    : `Shipping ${money(SHIPPING.flat)}` + (SHIPPING.freeOver ? `, free over ${money(SHIPPING.freeOver)}` : "");
}

function renderModalCart(){
  document.getElementById("modalCartList").innerHTML = cartLines().map(({ item, p }) => {
    const optText = formatOptions(p, item.options);
    return `<div style="display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:8px 0;color:var(--ink-soft);">
      <span>${escapeHtml(p.name)}${optText ? ` <span style="opacity:.75;">(${escapeHtml(optText)})</span>` : ""} × ${Number(item.qty)}</span>
      <span style="white-space:nowrap;">${money(unitPrice(p, item.options) * item.qty)}</span></div>`;
  }).join("");
  const subtotal = cartSubtotal();
  const shipping = shippingFor(subtotal);
  document.getElementById("modalSubtotal").textContent = money(subtotal);
  document.getElementById("modalShipping").textContent = shipping === null ? "Shown at payment" : shipping === 0 ? "Free" : money(shipping);
  document.getElementById("modalTotal").textContent = money(subtotal + (shipping || 0));
}

function openModal(){
  if(paymentsPaused) return;
  if(cartLines().length === 0){ showToast("Your cart is empty — add something first", "info"); return; }
  renderModalCart();
  modal.classList.add("show");
  backdrop.classList.add("show");
}
function closeModal(){ modal.classList.remove("show"); backdrop.classList.remove("show"); }

document.getElementById("checkoutBtn").addEventListener("click", () => { closeDrawer(); openModal(); });
document.getElementById("modalClose").addEventListener("click", closeModal);

document.getElementById("payBtn").addEventListener("click", async () => {
  if(!IS_SUPABASE_CONFIGURED){
    showToast("Demo mode — connect Supabase & Stripe to enable checkout", "info");
    return;
  }
  const btn = document.getElementById("payBtn");
  btn.disabled = true; btn.textContent = "Redirecting to payment…";

  // No prices here on purpose: the checkout function looks them up.
  const items = cartLines().map(({ item }) => ({ id: item.id, qty: item.qty, options: item.options }));
  const returnBase = window.location.href.split(/[?#]/)[0].replace(/index\.html$/, "");

  const { data, error } = await supabaseClient.functions.invoke("create-checkout-session", {
    body: { items, returnBase }
  });

  if(data && data.url){ window.location.href = data.url; return; }

  btn.disabled = false; btn.textContent = "Continue to Payment";
  console.error("Checkout failed:", error);
  let message = "Couldn't start checkout — try again in a moment";
  try{ message = (await error.context.json()).error || message; } catch(e){ /* no details available */ }
  showToast(message, "info", 7000);
});

/* ---------------- REVIEWS ---------------- */
const reviewsGrid = document.getElementById("reviewsGrid");
function starSVG(){ return `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 1-5.2 5 1.2 7-6-3.4-6 3.4 1.2-7L2 9.5l7-1z"/></svg>`; }
function renderReviews(){
  reviewsGrid.innerHTML = REVIEWS.length ? REVIEWS.map(r => `
    <div class="review-card">
      <div class="stars" role="img" aria-label="${Number(r.rating)} out of 5 stars">${starSVG().repeat(r.rating)}</div>
      <p class="quote">"${escapeHtml(r.message)}"</p>
      <div class="review-meta"><span class="who">${escapeHtml(r.name)}</span><span>${timeAgo(r.created_at)}</span></div>
    </div>`).join("")
    : gridMessage("No reviews yet. Yours could be the first!");
}

let selectedRating = 0;
const starPicker = document.getElementById("starPicker");
starPicker.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if(!btn) return;
  selectedRating = Number(btn.dataset.val);
  [...starPicker.children].forEach(b => b.classList.toggle("active", Number(b.dataset.val) <= selectedRating));
});

/* ---------------- FORMS ----------------
   Saves a row and reports honestly whether it worked. The form is only
   cleared on success, so nobody loses what they typed. */
async function saveForm(form, table, row, failText){
  if(!IS_SUPABASE_CONFIGURED) return true;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  const { error } = await supabaseClient.from(table).insert(row);
  btn.disabled = false;
  // 23505 = already there, which for a newsletter signup is fine.
  if(!error || (table === "newsletter_signups" && error.code === "23505")) return true;
  console.error(`Couldn't save to ${table}:`, error);
  showToast(failText, "info", 6000);
  return false;
}
const val = id => document.getElementById(id).value.trim();

document.getElementById("reviewForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  if(!selectedRating){ showToast("Pick a star rating first", "info"); return; }
  const row = { name: val("revName"), rating: selectedRating, message: val("revMsg") };
  if(!row.name || !row.message){ showToast("Please add your name and a few words", "info"); return; }
  if(!await saveForm(form, "reviews", row, "Couldn't post your review — please try again")) return;
  REVIEWS.unshift({ ...row, created_at: new Date().toISOString() });
  renderReviews();
  form.reset();
  selectedRating = 0;
  [...starPicker.children].forEach(b => b.classList.remove("active"));
  showToast("Thanks for the review!", "check");
});

document.getElementById("contactForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const row = { name: val("cName"), email: val("cEmail"), message: val("cMsg"), source:"contact_form" };
  if(!row.message){ showToast("Please write a message first", "info"); return; }
  if(!await saveForm(form, "messages", row, "Couldn't send that — please try again, or email us")) return;
  form.reset();
  showToast("Message sent — we usually reply within a day", "check");
});

document.getElementById("newsForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const row = { email: val("newsEmail").toLowerCase() };
  if(!await saveForm(form, "newsletter_signups", row, "Couldn't sign you up — please try again")) return;
  form.reset();
  showToast("You're on the list!", "check");
});

/* ---------------- CHAT WIDGET ---------------- */
const chatPanel = document.getElementById("chatPanel");
const chatBody = document.getElementById("chatBody");
const chatForm = document.getElementById("chatForm");
let chatSeeded = false;
function addMsg(who, text){
  const el = document.createElement("div");
  el.className = `msg ${who}`;
  el.textContent = text;
  chatBody.appendChild(el);
  chatBody.scrollTop = chatBody.scrollHeight;
}
function toggleChat(force){
  const show = force !== undefined ? force : !chatPanel.classList.contains("show");
  chatPanel.classList.toggle("show", show);
  if(show && !chatSeeded){
    chatSeeded = true;
    addMsg("owner", "Hi there! \uD83D\uDC4B Leave us a note and your email, and we'll write back, usually within a day.");
  }
}
document.getElementById("chatBubble").addEventListener("click", () => toggleChat());
document.getElementById("chatNavBtn").addEventListener("click", () => toggleChat(true));

chatForm.addEventListener("submit", async e => {
  e.preventDefault();
  const email = val("chatEmail");
  const message = val("chatInput");
  if(!message) return;
  if(!await saveForm(chatForm, "messages", { email, message, source:"chat_widget" }, "Couldn't send that — please try again, or email us")) return;
  addMsg("customer", message);
  document.getElementById("chatInput").value = "";
  addMsg("owner", `Got it, thank you! We'll reply to ${email}.`);
});

/* ---------------- TOAST ---------------- */
const toastEl = document.getElementById("toast");
const TOAST_ICONS = {
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 2H2"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M12 8v.01M12 11v5"/></svg>`
};
let toastTimer;
function showToast(msg, icon="check", duration=2800){
  clearTimeout(toastTimer);
  toastEl.innerHTML = `${TOAST_ICONS[icon] || ""}<span>${escapeHtml(msg)}</span>`;
  toastEl.classList.add("show");
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), duration);
}

/* ---------------- SITE SETTINGS (theme + shipping) ---------------- */
const THEME_CACHE_KEY = "kh_theme_cache";
async function loadSettings(){
  if(!IS_SUPABASE_CONFIGURED) return;
  const { data, error } = await supabaseClient.from("site_settings").select("*").eq("id", 1).single();
  if(error || !data){ console.error("Couldn't load site settings:", error); return; }
  // Only touch these when they change, so the vines don't restart.
  if(data.theme_motion === false){ if(document.documentElement.dataset.motion !== "off") document.documentElement.dataset.motion = "off"; }
  else delete document.documentElement.dataset.motion;
  try{ localStorage.setItem("kh_motion_cache", data.theme_motion === false ? "off" : "on"); } catch(e){}
  // A ?theme= preview from the dashboard wins, for this visit only.
  const preview = new URLSearchParams(location.search).get("theme");
  if(data.theme && !preview){
    // "bloom-rose" means the bloom theme in its rose colors.
    const [theme, palette] = data.theme.split("-"), root = document.documentElement;
    if(palette) root.dataset.palette = palette; else delete root.dataset.palette;
    if(root.dataset.theme !== theme) root.dataset.theme = theme;
    try{ localStorage.setItem(THEME_CACHE_KEY, data.theme); } catch(e){}
  }
  if(data.shipping_flat !== undefined){
    SHIPPING = { flat: Number(data.shipping_flat), freeOver: data.free_shipping_over === null ? null : Number(data.free_shipping_over) };
    renderShippingNote();
  }
  setPaymentsPaused(data.payments_enabled === false);
}

// Only changes what shoppers see. The checkout function does the enforcing.
function setPaymentsPaused(paused){
  paymentsPaused = paused;
  document.getElementById("pausedBanner").hidden = !paused;
  const btn = document.getElementById("checkoutBtn");
  btn.disabled = paused;
  btn.textContent = paused ? "Checkout Paused" : "Checkout";
  if(paused) closeModal();
}

/* ---------------- INIT ---------------- */
document.getElementById("year").textContent = new Date().getFullYear();
if(!IS_SUPABASE_CONFIGURED) document.getElementById("demoBanner").style.display = "block";

currentHash = location.hash;
renderFeatured();
showRoute();
loadSettings();
loadProducts();
loadReviews();

// Handle a redirect back from Stripe Checkout. The order itself is
// created by the stripe-webhook Edge Function once Stripe confirms
// payment — not by this redirect.
(function handleCheckoutReturn(){
  const params = new URLSearchParams(window.location.search);
  const status = params.get("checkout");
  if(status === "success"){
    cart = [];
    saveCart();
    renderCart();
    showToast("Order placed — thank you!", "check", 7000);
  } else if(status === "cancelled"){
    showToast("Checkout cancelled — your cart is still here", "info", 5000);
  }
  if(status){
    params.delete("checkout");
    const qs = params.toString();
    window.history.replaceState({}, "", window.location.pathname + (qs ? "?"+qs : "") + window.location.hash);
  }
})();

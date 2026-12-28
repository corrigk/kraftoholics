/* ============================================================
   KRAFTOHOLICS — PRODUCT PHOTOS (admin)
   The photo tiles on the product form, and the crop window.
   Every photo is saved as a web-sized square JPG. admin.js calls
   khPhotos.load(product) and khPhotos.save(upload).
============================================================ */
const khPhotos = (function(){
  const MAX_PHOTOS = 8;
  const WORK_SIDE = 2400;  // phone photos are shrunk to this before cropping
  const SAVE_SIDE = 1200;  // the saved square
  const VIEW = 600;        // crop canvas size

  // Saved photos are { url }. New or re-cropped ones are { blob, url, source, crop }.
  let photos = [];
  const tiles = document.getElementById("pfPhotos");
  const input = document.getElementById("pfImageFile");
  const note = document.getElementById("pfPhotoNote");

  /* ---------------- READING AND CUTTING ---------------- */
  // Any image, as a canvas no bigger than WORK_SIDE.
  async function toCanvas(blob){
    let bitmap;
    try{ bitmap = await createImageBitmap(blob); }
    catch(e){ throw new Error("That photo can't be read. Please use a JPG or PNG."); }
    const scale = Math.min(1, WORK_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // JPGs have no see-through areas
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
  }
  // The crop is the square's centre and width, measured on the photo.
  const centred = s => ({ x:s.width / 2, y:s.height / 2, side:Math.min(s.width, s.height) });

  function paint(canvas, source, crop){
    const ctx = canvas.getContext("2d"), k = canvas.width / crop.side;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, (crop.side / 2 - crop.x) * k, (crop.side / 2 - crop.y) * k, source.width * k, source.height * k);
  }
  async function cut(source, crop){
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.round(Math.min(SAVE_SIDE, Math.max(400, crop.side)));
    paint(canvas, source, crop);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if(!blob) throw new Error("That photo couldn't be saved. Please try another.");
    return { blob, url:URL.createObjectURL(blob), source, crop };
  }
  function forget(photo){ if(photo?.blob) URL.revokeObjectURL(photo.url); }

  /* ---------------- TILES ---------------- */
  function render(){
    tiles.innerHTML = photos.map((p, i) => `
      <li class="photo-tile" data-i="${i}">
        <img src="${escapeHtml(p.url)}" alt="Photo ${i + 1}">
        ${i === 0 ? `<span class="photo-main">Main photo</span>` : ""}
        <span class="photo-move">
          <button type="button" data-photo="left" aria-label="Move photo ${i + 1} earlier" ${i === 0 ? "disabled" : ""}>←</button>
          <button type="button" data-photo="right" aria-label="Move photo ${i + 1} later" ${i === photos.length - 1 ? "disabled" : ""}>→</button>
        </span>
        <span class="photo-acts">
          <button type="button" class="link-btn" data-photo="crop">Crop</button>
          <button type="button" class="link-btn" data-photo="remove">Remove</button>
        </span>
      </li>`).join("");
    const full = photos.length >= MAX_PHOTOS;
    input.disabled = full;
    document.getElementById("pfAddPhotos").disabled = full;
    note.textContent = full ? `That's the most a product can have (${MAX_PHOTOS}).`
      : photos.length > 1 ? "The first photo is the main one. Use the arrows to change the order."
      : "JPG or PNG. You can pick several at once, and big photos are shrunk automatically.";
  }

  tiles.addEventListener("click", async e => {
    const act = e.target.closest("[data-photo]")?.dataset.photo;
    if(!act) return;
    const i = Number(e.target.closest("[data-i]").dataset.i);
    if(act === "remove") forget(photos.splice(i, 1)[0]);
    else if(act === "left" || act === "right") photos.splice(i + (act === "left" ? -1 : 1), 0, photos.splice(i, 1)[0]);
    else return crop(photos[i]);
    render();
  });

  input.addEventListener("change", async () => {
    const files = [...input.files];
    input.value = "";
    if(!files.length) return;
    const room = MAX_PHOTOS - photos.length, list = photos, added = [];
    for(const file of files.slice(0, room)){
      note.textContent = `Reading photo ${added.length + 1} of ${Math.min(files.length, room)}…`;
      try{
        const source = await toCanvas(file), photo = await cut(source, centred(source));
        if(list !== photos) return forget(photo); // the form was closed or changed meanwhile
        photos.push(photo); added.push(photo);
      } catch(err){ showToast(err.message, true); }
    }
    render();
    if(files.length > room) showToast(`Only the first ${room} fit. A product can have ${MAX_PHOTOS} photos.`, true);
    if(added.length === 1) crop(added[0]);
  });

  /* ---------------- CROP WINDOW ---------------- */
  const dialog = document.getElementById("cropDialog");
  const view = document.getElementById("cropView");
  const zoom = document.getElementById("cropZoom");
  let editing = null, source = null, at = null;
  view.width = view.height = VIEW;

  // Slider: 0 shows the whole photo, 100 is 5x closer than filling the square.
  const widest = () => Math.max(source.width, source.height);
  const closest = () => Math.min(source.width, source.height) / 5;
  const sideFor = v => widest() * Math.pow(closest() / widest(), v / 100);
  const valueFor = side => 100 * Math.log(side / widest()) / Math.log(closest() / widest());

  function settle(){
    at.side = Math.min(widest(), Math.max(closest(), at.side));
    // Keep the photo covering the square, or centred where it's too small to.
    for(const [axis, size] of [["x", source.width], ["y", source.height]]){
      const half = at.side / 2;
      at[axis] = at.side >= size ? size / 2 : Math.min(size - half, Math.max(half, at[axis]));
    }
    zoom.value = valueFor(at.side);
    paint(view, source, at);
  }

  async function crop(photo){
    try{
      if(!photo.source){
        const res = await fetch(photo.url, { cache:"reload" });
        if(!res.ok) throw new Error();
        photo.source = await toCanvas(await res.blob());
      }
    } catch(e){ showToast("Couldn't open that photo for cropping. Please try again.", true); return; }
    if(dialog.open || !photos.includes(photo)) return;
    editing = photo;
    source = photo.source;
    at = { ...(photo.crop || centred(source)) };
    dialog.showModal();
    settle();
  }

  zoom.addEventListener("input", () => { at.side = sideFor(Number(zoom.value)); settle(); });
  view.addEventListener("wheel", e => { e.preventDefault(); at.side *= Math.exp(e.deltaY * .0012); settle(); }, { passive:false });

  // Drag with a mouse or finger; pinch with two fingers.
  const fingers = new Map();
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x:e.clientX, y:e.clientY }); });
  view.addEventListener("pointermove", e => {
    const last = fingers.get(e.pointerId);
    if(!last) return;
    const before = fingers.size === 2 ? spread() : 0;
    fingers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if(before) at.side *= before / spread();
    const k = at.side / view.clientWidth / fingers.size;
    at.x -= (e.clientX - last.x) * k;
    at.y -= (e.clientY - last.y) * k;
    settle();
  });
  ["pointerup", "pointercancel"].forEach(t => view.addEventListener(t, e => fingers.delete(e.pointerId)));
  view.addEventListener("keydown", e => {
    const step = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
    if(!step) return;
    e.preventDefault();
    at.x += step[0] * at.side * .03; at.y += step[1] * at.side * .03;
    settle();
  });

  document.getElementById("cropFill").addEventListener("click", () => { at = centred(source); settle(); });
  document.getElementById("cropWhole").addEventListener("click", () => { at = { ...centred(source), side:widest() }; settle(); });
  document.getElementById("cropTurn").addEventListener("click", () => {
    const turned = document.createElement("canvas");
    turned.width = source.height; turned.height = source.width;
    const ctx = turned.getContext("2d");
    ctx.translate(turned.width, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(source, 0, 0);
    at = { x:source.height - at.y, y:at.x, side:at.side };
    source = turned;
    settle();
  });
  document.getElementById("cropCancel").addEventListener("click", () => dialog.close());
  document.getElementById("cropSave").addEventListener("click", async () => {
    try{
      const done = await cut(source, { ...at }), i = photos.indexOf(editing);
      if(i < 0) forget(done);
      else { forget(photos[i]); photos[i] = done; }
      dialog.close();
      render();
    } catch(err){ showToast(err.message, true); }
  });
  dialog.addEventListener("close", () => { editing = source = at = null; fingers.clear(); });

  /* ---------------- FOR admin.js ---------------- */
  return {
    load(product){
      photos.forEach(forget);
      const saved = product && Array.isArray(product.image_urls) && product.image_urls.length ? product.image_urls : [product?.image_url];
      photos = saved.filter(Boolean).map(url => ({ url }));
      render();
    },
    // Uploads whatever is new and returns every photo's address, main one first.
    async save(upload){
      for(const p of photos){
        if(!p.blob) continue;
        const url = await upload(p.blob);
        forget(p);
        p.url = url;
        p.blob = null; // so trying again after an error doesn't upload it twice
      }
      return photos.map(p => p.url);
    }
  };
})();

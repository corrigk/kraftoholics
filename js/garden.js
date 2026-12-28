/* ============================================================
   KRAFTOHOLICS — ENCHANTED BLOOM
   Grows the logo's flower into vines across the site. Purely
   decorative: hidden from screen readers, never blocks clicks, and
   does nothing unless the "bloom" theme is on. Styles: css/bloom.css
============================================================ */
(function(){
  const root = document.documentElement;
  const ART_URL = new URL("../assets/botanical.svg", document.currentScript.src);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduced.matches || root.dataset.motion === "off";
  const isOn = () => root.dataset.theme === "bloom";

  const CONTENT_WIDTH = 1160, CONTENT_PAD = 32;  // match .wrap in styles.css
  const STEP = 170;                              // distance between bends
  let garden, wreath, pollen, art, sides = [], grownTo = 0, lastView = null, lastSize = "";

  // Same "random" numbers every time, so vines don't jump when redrawn.
  function seeded(seed){
    return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  function smoothPath(pts){
    let d = `M${pts[0]}`;
    for(let i = 1; i < pts.length - 1; i++){
      d += `Q${pts[i]} ${(pts[i][0] + pts[i+1][0]) / 2},${(pts[i][1] + pts[i+1][1]) / 2}`;
    }
    return d + `L${pts.at(-1)}`;
  }
  const sprig = (id, x, y, angle, size, extra="") =>
    `<g class="sprig ${id === "bloom" ? "flower" : ""}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})" ${extra}><g><use href="#${id}"/></g></g>`;

  /* ---------------- VINES DOWN BOTH SIDES ---------------- */
  // offset shifts the pattern so the two sides don't mirror each other.
  function drawSide(cls, width, height, seed, offset){
    const rnd = seeded(seed);
    const tiny = width < 80; // phones and small windows
    const pts = [[width * .3, -20]];
    for(let y = STEP * (offset ? .95 : .6), i = 0; y < height + STEP; y += STEP, i++){
      pts.push([width * (i % 2 ? .1 + rnd() * .12 : .42 + rnd() * .14), y]);
    }
    let sprigs = "";
    for(let i = 1; i < pts.length - 1; i++){
      // The curve passes exactly through the midpoints.
      const x = (pts[i][0] + pts[i+1][0]) / 2, y = (pts[i][1] + pts[i+1][1]) / 2;
      const at = `data-y="${Math.round(y)}"`;
      const inward = tiny ? .34 : Math.min(1.05, (width - x + 6) / 100);
      const n = i + offset;
      if(n % 4 === 2) sprigs += sprig("leaf-a", x, y, rnd() * 30 - 10, inward, at) + sprig("bloom", x + width * .08, y + 14 * inward, rnd() * 50 - 25, tiny ? .2 : Math.min(.62, width / 200), at);
      else if(n % 2) sprigs += sprig("leaf-b", x, y, rnd() * 30 - 20, inward, at);
      else sprigs += sprig("leaf-a", x, y, rnd() * 40 - 10, inward, at) + sprig("leaf-b", x, y + 26 * inward, rnd() * 24, inward * .75, at);
    }
    return `<svg class="${cls}${tiny ? " tiny" : ""}" width="${width}" height="${height}"><path class="vine" pathLength="1000" stroke-dasharray="1000 1000" d="${smoothPath(pts)}"/>${sprigs}</svg>`;
  }

  function drawGarden(){
    const vw = root.clientWidth, height = garden.clientHeight;
    const view = location.hash.split("/")[0] + (location.hash.startsWith("#product") ? location.hash : "");
    const size = `${vw}x${height}`;
    if(view === lastView && size === lastSize) return;
    if(view !== lastView) grownTo = 0; // a new tab grows afresh
    lastView = view; lastSize = size;

    // Stay inside the empty margins so nothing covers the content.
    const width = Math.round(Math.min(230, Math.max(CONTENT_PAD, (vw - CONTENT_WIDTH) / 2 + CONTENT_PAD) - 6));
    garden.innerHTML = drawSide("left", width, height, 11, 0) + drawSide("right", width, height, 47, 2);
    sides = [...garden.children].map(svg => ({
      vine: svg.querySelector(".vine"), height, sprigs: [...svg.querySelectorAll(".sprig")]
    }));
    if(still()) grownTo = Infinity;
    // Show what had already grown, then carry on from there.
    paint(grownTo);
    requestAnimationFrame(() => requestAnimationFrame(grow));
  }
  function paint(y){
    sides.forEach(s => {
      s.vine.style.strokeDashoffset = Math.max(0, 1000 * (1 - y / s.height));
      s.sprigs.forEach(g => g.classList.toggle("grown", Number(g.dataset.y) <= y));
    });
  }
  function grow(){
    if(!garden) return;
    const reach = still() ? Infinity : window.scrollY + window.innerHeight * .9;
    // Reaching the end of the page finishes the vine.
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
    grownTo = Math.max(grownTo, atEnd ? Infinity : reach);
    paint(grownTo);
  }

  /* ---------------- THE LOGO, GROWING OUT OF ITS CIRCLE ---------------- */
  // Works in the logo's own space: 360 wide, centered on 0,0.
  function drawWreath(){
    const holder = document.querySelector(".hero-art");
    if(!holder) return;
    const rnd = seeded(5);
    const ring = (deg, r) => [r * Math.cos(deg * Math.PI/180), r * Math.sin(deg * Math.PI/180)];
    // From the end of the logo's stem, between "CRAFT" and "BOUTIQUE", to the rim.
    const paths = ["M-4,79C-7,96 -25,98 -25,116S-14,152 0,177"];
    const sprigs = [];
    [[90, -62, -1], [90, 246, 1]].forEach(([from, to, dir]) => {
      const pts = [];
      for(let a = from, i = 0; dir * (to - a) >= 0; a += dir * 13, i++) pts.push(ring(a, 178 + (i ? (i % 2 ? 9 : -4) : 0)));
      paths.push(smoothPath(pts));
      for(let i = 1; i < pts.length - 1; i++){
        const a = from + dir * 13 * (i + .5), [x, y] = ring(a, 180), delay = .5 + i * .13;
        // Each leaf points along the vine and a little outward.
        const aim = a + dir * (i % 2 ? 25 : 55);
        if(i % 3 !== 0) sprigs.push([dir < 0 ? "leaf-b" : "leaf-a", x, y, aim + (dir < 0 ? 15 : 135), .38 + rnd() * .22, delay]);
      }
      sprigs.push(["bloom", ...ring(to - dir * 4, 184), dir * 24, dir < 0 ? .44 : .58, 2.3]);
      sprigs.push(["bloom", ...ring(from + dir * 58, 190), dir * -30, dir < 0 ? .34 : .26, 1.5]);
    });
    wreath = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wreath.id = "wreath";
    wreath.setAttribute("viewBox", "-180 -180 360 360");
    wreath.setAttribute("aria-hidden", "true");
    wreath.innerHTML = paths.map((d, i) => `<path class="vine" d="${d}" style="animation-delay:${i ? .5 : 0}s"/>`).join("")
      + sprigs.map(([id, x, y, a, s]) => sprig(id, x, y, a, s)).join("");
    holder.appendChild(wreath);
    wreath.querySelectorAll(".vine").forEach(p => {
      const len = Math.ceil(p.getTotalLength());
      p.style.setProperty("--len", len);
      p.style.strokeDasharray = `${len} ${len}`;
    });
    wreath.querySelectorAll(".sprig").forEach((g, i) => {
      g.firstElementChild.style.transitionDelay = still() ? "0s" : `${sprigs[i][5]}s`;
    });
    fitWreath();
    requestAnimationFrame(() => requestAnimationFrame(() => wreath?.querySelectorAll(".sprig").forEach(g => g.classList.add("grown"))));
  }
  // Match the logo, which is smaller on phones.
  function fitWreath(){
    const w = document.querySelector(".hero-art img")?.offsetWidth;
    if(wreath && w) wreath.style.transform = `translate(-50%,-50%) scale(${w / 360})`;
  }

  /* ---------------- POLLEN + PETALS ---------------- */
  function drawPollen(){
    if(still()) return;
    const rnd = Math.random;
    pollen = document.createElement("div");
    pollen.id = "pollen";
    pollen.setAttribute("aria-hidden", "true");
    const count = innerWidth < 720 ? 8 : 16;
    pollen.innerHTML = Array.from({ length:count }, () =>
      `<i class="mote" style="left:${rnd()*100}%;top:${rnd()*100}%;scale:${.5 + rnd()*.7};--x:${rnd()*180-90}px;--y:${-40 - rnd()*160}px;--t:${9 + rnd()*9}s;--d:-${rnd()*12}s"></i>`).join("");
    document.body.appendChild(pollen);
  }
  // Petals flutter from the button to the cart when something is added.
  let lastPointer = null;
  function petals(){
    const cart = document.getElementById("cartBtn")?.getBoundingClientRect();
    if(!isOn() || still() || !cart) return;
    const from = lastPointer || { x: innerWidth / 2, y: innerHeight / 2 };
    const to = { x: cart.left + cart.width / 2, y: cart.top + cart.height / 2 };
    for(let i = 0; i < 9; i++){
      const p = document.createElement("i");
      p.className = "petal";
      p.style.left = from.x + "px"; p.style.top = from.y + "px";
      document.body.appendChild(p);
      const side = Math.random() * 180 - 90, up = -40 - Math.random() * 110, turn = Math.random() * 540 - 270;
      p.animate([
        { transform:"scale(.3)", opacity:0 },
        { transform:`translate(${side}px,${up}px) rotate(${turn/2}deg)`, opacity:1, offset:.35 },
        { transform:`translate(${to.x - from.x}px,${to.y - from.y}px) rotate(${turn}deg) scale(.4)`, opacity:0 }
      ], { duration:1100 + i * 90, easing:"cubic-bezier(.4,0,.3,1)" }).finished.finally(() => p.remove());
    }
  }

  /* ---------------- TURNING IT ON AND OFF ---------------- */
  async function loadArt(){
    const res = await fetch(ART_URL);
    if(!res.ok) throw new Error(res.status);
    const holder = document.createElement("div");
    holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    holder.setAttribute("aria-hidden", "true");
    holder.innerHTML = await res.text();
    document.body.appendChild(holder);
  }
  async function plant(){
    if(garden) return;
    garden = document.createElement("div");
    garden.id = "garden";
    garden.setAttribute("aria-hidden", "true");
    document.body.appendChild(garden);
    const mine = garden;
    try{ await (art ||= loadArt()); }
    catch(e){ console.warn("Couldn't load the vines:", e); art = null; if(garden === mine) uproot(); return; }
    if(garden !== mine) return; // the theme changed while the art was loading
    lastView = null;
    drawGarden(); drawWreath(); drawPollen();
  }
  function uproot(){
    [garden, wreath, pollen].forEach(el => el?.remove());
    garden = wreath = pollen = null;
    sides = [];
  }

  let timer;
  const redraw = () => { clearTimeout(timer); timer = setTimeout(() => { if(garden && sides.length){ drawGarden(); fitWreath(); } }, 120); };
  new ResizeObserver(redraw).observe(document.body);
  addEventListener("resize", redraw);
  addEventListener("hashchange", redraw);
  let ticking = false;
  addEventListener("scroll", () => {
    if(ticking || !sides.length) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; grow(); });
  }, { passive:true });
  addEventListener("pointerdown", e => { lastPointer = { x:e.clientX, y:e.clientY }; }, { passive:true });
  document.addEventListener("kh:added-to-cart", petals);

  const refresh = () => { uproot(); if(isOn()) plant(); };
  new MutationObserver(refresh).observe(root, { attributes:true, attributeFilter:["data-theme","data-motion"] });
  reduced.addEventListener("change", refresh);
  if(isOn()) plant();
})();

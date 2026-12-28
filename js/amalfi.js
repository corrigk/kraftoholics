/* ============================================================
   KRAFTOHOLICS — AMALFI COAST
   Draws the lemon wreath, the village on the cliffs, the sea,
   sailboats, bougainvillea and pergola. Does nothing unless the
   "amalfi" theme is on. Styles: css/amalfi.css. Needs scene.js first.
============================================================ */
(function(){
  function seeded(seed){ return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  const f = n => n.toFixed(1);
  const PINKS = ["#D81E78", "#E8408F", "#C2186B", "#F06BA8"], GREENS = ["#3F7D3A", "#5B9A45", "#2F6535", "#77AE52"];

  /* ---------------- LEMONS, LEAVES AND FLOWERS ---------------- */
  const leaf = c => `<path fill="${c}" d="M0 0C15 -10 17 -34 0 -54C-17 -34 -15 -10 0 0Z"/><path fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.500" d="M0 -3V-46"/>`;
  const lemon = `<path fill="#F7CF2E" stroke="#C9930F" stroke-width="1.500" d="M0 -27C16 -27 25 -13 25 2C25 18 12 28 6 32C4 39 -4 39 -6 32C-12 28 -25 18 -25 2C-25 -13 -16 -27 0 -27Z"/><path fill="#E5AE1B" opacity=".55" d="M23 -6C28 14 12 28 5 32C-2 34 -12 28 -17 21C4 28 20 16 23 -6Z"/><path fill="none" stroke="#FFF6B8" stroke-width="4.500" stroke-linecap="round" d="M-16 4C-17 -6 -13 -14 -7 -18"/>`;
  const slice = `<circle r="46" fill="#F4C531"/><circle r="40" fill="#FFF9DC"/><g fill="#FBDD55">${Array.from({ length:8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0 -5L-12 -31Q0 -40 12 -31Z"/>`).join("")}</g>`;
  const blossom = `<g fill="#fff" stroke="#DCD9C4" stroke-width="1">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M0 0C-9 -6 -8 -19 0 -22C8 -19 9 -6 0 0Z"/>`).join("")}</g><circle r="5" fill="#F4C531"/>`;
  const bract = (c, a) => `<path transform="rotate(${a})" fill="${c}" d="M0 0C-15 -7 -14 -25 0 -33C14 -25 15 -7 0 0Z"/>`;
  const flower = c => `<g stroke="#8F0F4E" stroke-opacity=".35" stroke-width="1">${bract(c, 0)}${bract(c, 120)}${bract(c, 240)}</g><circle r="3.500" fill="#FFF6D8"/>`;
  const at = (x, y, r, s, art) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${s.toFixed(2)})">${art}</g>`;
  const svg = (box, art, style = "") => `<svg viewBox="${box}" style="${style}">${art}</svg>`;

  function wreath(){
    const rnd = seeded(21);
    let g = `<circle r="180" fill="none" stroke="#7A5A34" stroke-width="6"/>`;
    for(let i = 0; i < 66; i++){
      const a = i * 360 / 66, side = i % 2 ? 1 : -1;
      g += `<g transform="rotate(${f(a)}) translate(0 ${f(-180 - side * 5)}) rotate(${f(90 - side * (30 + rnd() * 34))}) scale(${(.72 + rnd() * .3).toFixed(2)})"><g class="am-rustle" style="--t:${f(2.6 + rnd() * 2.4)}s;--d:-${f(rnd() * 4)}s">${leaf(GREENS[Math.floor(rnd() * 4)])}</g></g>`;
    }
    for(let i = 0; i < 11; i++){
      const a = (i * 360 / 11 + 8) * Math.PI / 180, r = 184 + (i % 2) * 12;
      g += at(Math.sin(a) * r, -Math.cos(a) * r, (rnd() - .5) * 60, .78 + rnd() * .2, lemon);
      const b = a + .27;
      g += at(Math.sin(b) * 176, -Math.cos(b) * 176, rnd() * 70, .82, i % 3 ? blossom : flower(PINKS[i % 4]));
    }
    return svg("-240 -240 480 480", g);
  }

  /* ---------------- THE COAST (1600 x 420, sea level at 318) ---------------- */
  const SEA = 318;
  const slope = x => SEA + 6 - 225 * Math.pow(Math.max(0, (x - 960) / 640), .72);
  function range(y, tall, seed, color, extra = ""){
    const rnd = seeded(seed);
    let d = `M-400 ${SEA + 8}V${y}`;
    for(let x = -400; x < 2000; x += 100){ const top = y - rnd() * tall; d += `L${x + 50} ${f(top)}L${x + 72} ${f(top + 8 + rnd() * 12)}L${x + 100} ${f(y - rnd() * tall * .35)}`; }
    return `<path fill="${color}" stroke="${color}" stroke-width="14" stroke-linejoin="round" ${extra} d="${d}V${SEA + 8}Z"/>`;
  }
  const WALLS = ["#F9D9A8", "#F4B49A", "#FFF3DC", "#F2A07C", "#F7C8C4", "#FBE3A1", "#E98B6D", "#FFFAF0", "#F3C374"], SHUT = ["#2F7F86", "#3C7D4A", "#2A6496", "#8A4A32"];
  function house(x, y, w, h, i){
    const wall = WALLS[i % 9], shut = SHUT[i % 4], roof = i % 3;
    let g = `<path fill="${wall}" d="M${f(x)} ${f(y)}V${f(y - h)}H${f(x + w)}V${f(y)}Z"/><path fill="#7A3E2E" opacity=".13" d="M${f(x + w * .74)} ${f(y)}V${f(y - h)}H${f(x + w)}V${f(y)}Z"/>`;
    g += roof === 0 ? `<path fill="#C8633E" d="M${f(x - 3)} ${f(y - h)}L${f(x + w * .5)} ${f(y - h - 10)}L${f(x + w + 3)} ${f(y - h)}Z"/>` : roof === 1 ? `<path fill="${wall}" d="M${f(x)} ${f(y - h)}Q${f(x + w / 2)} ${f(y - h - 13)} ${f(x + w)} ${f(y - h)}Z"/>` : `<path fill="#fff" opacity=".85" d="M${f(x - 2)} ${f(y - h)}h${f(w + 4)}v-3h-${f(w + 4)}Z"/>`;
    const cols = w > 32 ? 3 : 2, gap = w / cols;
    for(let r = 0; r * 17 + 14 < h; r++) for(let c = 0; c < cols; c++){
      const a = x + gap * (c + .5), b = y - h + 6 + r * 17;
      g += `<path fill="${shut}" d="M${f(a - 4.500)} ${f(b)}h9v9h-9Z"/><path fill="#37505E" d="M${f(a - 2)} ${f(b)}h4v9h-4Z"/>`;
    }
    return g + (i % 4 === 1 ? `<path stroke="#4A5A60" stroke-width="1" fill="none" d="M${f(x + 3)} ${f(y - h + 20)}h${f(w - 6)}M${f(x + 3)} ${f(y - h + 16)}h${f(w - 6)}"/>` + at(x + w * .3, y - h + 19, 20, .16, flower(PINKS[0])) + at(x + w * .55, y - h + 20, 60, .16, flower(PINKS[1])) : "");
  }
  const cypress = (x, y, h) => `<path fill="#2F5E3C" d="M${f(x)} ${f(y)}C${f(x - h * .2)} ${f(y - h * .3)} ${f(x - h * .1)} ${f(y - h * .8)} ${f(x)} ${f(y - h)}C${f(x + h * .1)} ${f(y - h * .8)} ${f(x + h * .2)} ${f(y - h * .3)} ${f(x)} ${f(y)}Z"/>`;
  const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#6B4A30" stroke-width="5" fill="none" d="M0 0C-3 -20 4 -34 0 -52M1 -34L14 -50M1 -38L-13 -52"/><path fill="#3D7443" d="M-44 -50C-46 -68 -22 -78 0 -78C24 -78 46 -68 44 -50C24 -44 -24 -44 -44 -50Z"/><path fill="#5F9A55" d="M-32 -62C-24 -73 14 -76 26 -68C10 -66 -12 -66 -32 -62Z"/></g>`;
  const boat = (sail, hull) => `<path fill="${sail}" d="M2 -8V-64C24 -46 32 -24 34 -8Z"/><path fill="#fff" d="M-3 -10V-54C-16 -38 -24 -22 -26 -10Z"/><path stroke="#6B4A30" stroke-width="2" d="M0 0V-66"/><path fill="${hull}" d="M-34 -4H40C36 6 30 11 22 11H-20C-28 11 -32 4 -34 -4Z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8" d="M-40 13C-24 9 -10 17 6 13S34 11 46 14"/>`;
  const ripples = (seed, n, top, deep, color = "#fff") => {
    const rnd = seeded(seed); let d = "";
    for(let i = 0; i < n; i++){ const y = top + Math.pow(rnd(), 1.3) * deep, w = 14 + (y - top) / deep * 40; d += `M${f(rnd() * 2400 - 400)} ${f(y)}q${f(w / 4)} -4 ${f(w / 2)} 0t${f(w / 2)} 0`; }
    return `<path fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" d="${d}"/>`;
  };

  function coast(small){
    const rnd = seeded(58);
    let town = "", n = 0;
    // Back rows first, so the houses below overlap the ones above
    for(let row = 6; row >= 0; row--) for(let x = 1015 + row * 34; x < 1980; x += 33 + rnd() * 17){
      const y = slope(x) + 34 + (6 - row) * 27 - rnd() * 8;
      if(y > SEA + 2 || (Math.abs(x - 1296) < 58 && row < 4)) continue;
      if(rnd() > .87) town += cypress(x + 14, y + 4, 40 + rnd() * 16);
      else town += house(x, y + 10, 26 + rnd() * 15, 32 + rnd() * 17, n++ * 4 + Math.floor(rnd() * 5));
    }
    const dome = `<g transform="translate(1300 ${SEA - 6})"><path fill="#FFF3DC" d="M-46 0V-60H46V0Z"/><path fill="#EBCB98" d="M-50 -58H50V-65H-50Z"/><path fill="#FFFAF0" d="M-30 -65H30V-82H-30Z"/><path fill="#2F8F83" d="M-34 -82C-34 -122 -12 -134 0 -138C12 -134 34 -122 34 -82Z"/><g fill="none" stroke="#F4C531" stroke-width="3"><path d="M-33 -93L-20 -82M-32 -107L-4 -82M-24 -119L12 -84M-12 -130L28 -90M4 -135L33 -104M33 -93L20 -82M32 -107L4 -82M24 -119L-12 -84M12 -130L-28 -90M-4 -135L-33 -104"/></g><path fill="#FFFAF0" d="M-6 -136H6V-150H-6Z"/><path fill="none" stroke="#B98A1E" stroke-width="2.500" d="M0 -150V-168M-6 -162H6"/><path fill="#7A4A32" d="M-10 0V-24A10 10 0 0 1 10 -24V0Z"/><circle cy="-47" r="7" fill="#2A6496"/><path fill="#FFF3DC" d="M52 0V-108H78V0Z"/><path fill="#37505E" d="M59 -84V-96A6 6 0 0 1 71 -96V-84Z"/><path fill="#EBCB98" d="M49 -76H81V-81H49ZM49 -106H81V-111H49Z"/><path fill="#F4C531" d="M54 -111C54 -130 76 -130 76 -111Z"/></g>`;
    let cliff = `M930 ${SEA + 12}`;
    for(let x = 960; x <= 2000; x += 40) cliff += `L${x} ${f(slope(x) - rnd() * 12)}`;
    const beach = `<path fill="#F6E2B5" d="M985 ${SEA + 2}C1090 ${SEA - 10} 1500 ${SEA - 8} 2000 ${SEA - 4}V${SEA + 20}C1500 ${SEA + 24} 1160 ${SEA + 22} 985 ${SEA + 2}Z"/>` + Array.from({ length:15 }, (_, i) => `<g transform="translate(${1090 + i * 44} ${SEA + 10 + i % 2 * 5})"><path stroke="#8A6A44" stroke-width="1.500" d="M0 0V-15"/><path fill="${["#E5533D", "#F4C531", "#2A7FB0"][i % 3]}" d="M-13 -13C-11 -24 11 -24 13 -13Z"/><path fill="#fff" d="M-5 -13C-4 -20 4 -20 5 -13Z"/></g>`).join("");
    const head = `<path fill="#5C8F5B" d="M-400 ${SEA + 14}V190C-300 176 -120 196 -20 226C60 244 110 280 190 ${SEA + 14}Z"/><path fill="#E8D3A8" d="M-400 ${SEA + 14}V294C-200 284 40 296 190 ${SEA + 14}Z"/><g fill="none" stroke="#83B06C" stroke-width="5" stroke-linecap="round"><path d="M-300 226C-160 216 -60 234 34 262M-300 254C-140 246 0 262 90 286"/></g>`
      + [[-60, 244, .35], [-20, 254, .3], [22, 264, .3], [60, 280, .25], [-96, 238, .3]].map(([x, y, s]) => at(x, y - 10, 0, s, `<circle r="40" fill="#3F7D3A"/><g fill="#F7CF2E"><circle cx="-14" cy="-10" r="8"/><circle cx="14" cy="4" r="8"/><circle cx="-6" cy="18" r="8"/></g>`)).join("") + pine(-26, 230, 1) + pine(66, 258, .8);
    return `<svg viewBox="0 0 1600 420" preserveAspectRatio="${small ? "xMaxYMax" : "xMidYMax"} slice"><defs><linearGradient id="amSea" x2="0" y2="1"><stop stop-color="#7FD0DC"/><stop offset=".35" stop-color="#2FA5C4"/><stop offset="1" stop-color="#13699B"/></linearGradient></defs>
      ${range(236, 150, 8, "#B9CFE6")}${range(272, 110, 33, "#93B7CE")}${range(300, 66, 70, "#7DA98F", 'opacity=".9"')}
      <path fill="url(#amSea)" d="M-400 ${SEA}H2000V430H-400Z"/>
      <path fill="#6E9A62" d="${cliff}V${SEA + 12}Z"/>${town}${dome}${beach}${head}
      <g class="am-drift" opacity=".65">${ripples(5, 60, SEA + 8, 92)}</g><g class="am-drift back" opacity=".5">${ripples(17, 44, SEA + 6, 92, "#D7F5F4")}</g>
      <g transform="translate(560 346)"><g class="am-boat">${boat("#F4C531", "#1666A0")}</g></g><g transform="translate(800 330) scale(.55)"><g class="am-boat" style="--d:-3s">${boat("#E5533D", "#fff")}</g></g><g transform="translate(1400 384) scale(.95)"><g class="am-boat" style="--d:-5s">${boat("#fff", "#C2186B")}</g></g></svg>`;
  }

  /* ---------------- PERGOLA ---------------- */
  let ids = 0;
  function vine(seed){
    const rnd = seeded(seed), id = `amVine${ids++}`;
    let back = "", front = "";
    for(let i = 0; i < 74; i++){ const x = rnd() * 640, y = rnd() * 34 * (1 + .5 * Math.sin(x / 640 * Math.PI * 4)); const l = at(x, y, 120 + rnd() * 120, .5 + rnd() * .35, leaf(GREENS[Math.floor(rnd() * 4)])); back += l + (x < 60 ? at(x + 640, y, 180, .6, leaf(GREENS[1])) : ""); }
    for(const c of [90, 330, 540]) for(let i = 0; i < 22; i++){ const y = Math.pow(rnd(), .8) * 74; front += at(c + (rnd() - .5) * (110 - y), y + 4, rnd() * 120, .42 + rnd() * .22, flower(PINKS[Math.floor(rnd() * 4)])); }
    return `<svg class="am-leaves"><defs><pattern id="${id}" width="640" height="120" patternUnits="userSpaceOnUse">${back}${front}</pattern></defs><rect width="100%" height="120" fill="url(#${id})"/></svg>`;
  }
  const hanging = list => list.map(([x, drop, s = 1], i) => `<span style="left:${x}%;--t:${f(3.2 + i * .7 % 2)}s;--d:-${f(i * 1.1)}s">${svg(`-40 0 80 ${drop + 74}`, `<path stroke="#5B7A3A" stroke-width="2.500" d="M0 0V${drop}"/>${at(0, drop + 4, 118, .62, leaf(GREENS[1]))}${at(0, drop + 4, -112, .55, leaf(GREENS[0]))}${at(0, drop + 30, 0, .95, lemon)}`, `width:${80 * s}px;height:${(drop + 74) * s}px`)}</span>`).join("");
  const pergola = (seed, lemons) => hanging(lemons) + vine(seed);

  // Capri's rocks, for the evening sea by the newsletter
  const rocks = `<svg viewBox="0 0 520 190"><g fill="#3B6A80"><path d="M20 180C40 120 52 60 84 22C104 8 118 40 128 70C146 104 150 150 166 180Z"/><path d="M190 180C200 130 214 84 244 58C268 50 284 92 296 120C304 146 312 164 322 180ZM246 180C246 156 268 156 270 180Z"/><path d="M350 180C360 146 372 116 394 104C418 104 430 146 444 180Z"/></g><g fill="#5F9188" opacity=".7"><path d="M84 22C104 8 118 40 128 70C112 56 100 50 78 60Z"/><path d="M244 58C268 50 278 82 286 98C270 86 254 82 232 88Z"/></g><path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" d="M10 182C60 174 120 188 180 181S300 176 340 182 430 178 470 182"/></svg>`;

  /* ---------------- BUILDING THE SCENE ---------------- */
  const SPRIG = svg("0 0 130 130", at(112, 14, -96, 1.1, leaf(GREENS[0])) + at(116, 12, -150, 1.05, leaf(GREENS[1])) + at(108, 20, -122, 1, leaf(GREENS[3])) + at(84, 44, 24, .86, lemon) + at(112, 66, -8, .7, lemon) + at(58, 22, 10, .74, blossom) + at(112, 26, 0, .66, flower(PINKS[1])));
  function build(add, still){
    const small = innerWidth <= 900;
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "fx am-wreath", wreath());
    const hero = document.querySelector(".hero");
    if(hero) add(hero, "div", "fx am-pergola", pergola(44, [[8, 26, .7], [47, 40, .75], [72, 18, .7], [94, 70, .85]]), true);
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "fx am-coast", coast(innerWidth < 1500) + `<b class="am-tiles"></b>`, true);
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "fx am-pergola", pergola(71, [[4, 60], [30, 34, .8], [58, 80], [76, 40, .85], [93, 96]]), true);

    const { band, footer } = khBand(add, "fx am-band");
    add(band, "div", "fx am-sea", `<svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMax slice"><g class="am-drift" opacity=".5">${ripples(9, 80, 20, 126)}</g><g class="am-drift back" opacity=".35">${ripples(26, 60, 10, 136, "#BFEFF0")}</g></svg><u class="am-rocks">${rocks}</u><u class="am-sail">${svg("-50 -70 100 90", `<g class="am-boat">${boat("#F4C531", "#fff")}</g>`)}</u>`, true);
    if(footer) add(band, "div", "fx am-pergola", pergola(15, [[6, 20, .8], [44, 46, .8], [67, 24, .75], [96, 60, .85]]), true);
    if(footer) add(footer, "b", "fx am-tiles", "", true);

    if(!still){
      add(document.body, "div", "fx", Array.from({ length:innerWidth < 720 ? 8 : 15 }, (_, i) => {
        const size = 9 + Math.random() * 9, t = 13 + Math.random() * 11;
        return `<i style="left:${i % 3 ? (i % 2 ? Math.random() * 12 : 86 + Math.random() * 12) : Math.random() * 100}%;width:${size}px;height:${size}px;--x:${30 + Math.random() * 70}px;--t:${t}s;--s:${2.4 + Math.random() * 2.5}s;--d:-${Math.random() * t}s">${svg("-17 -36 34 38", bract(PINKS[i % 4], 0))}</i>`;
      }).join("")).id = "am-petals";
    }
    dress = () => document.querySelectorAll(".product-card").forEach(card => { if(!card.querySelector(".am-sprig")) add(card, "div", "fx am-sprig", SPRIG); });
    dress();
  }
  // The shop redraws its cards, so new ones need their lemons too.
  let dress = () => {};
  const isOn = () => document.documentElement.dataset.theme === "amalfi";
  document.querySelectorAll("#productGrid, #featuredGrid").forEach(grid => new MutationObserver(() => { if(isOn()) dress(); }).observe(grid, { childList:true }));

  khScene({ theme:"amalfi", build, burst:{ className:"am-burst", html:i => i % 3 ? svg("-48 -48 96 96", slice) : svg("-36 -36 72 72", flower(PINKS[i % 4])) } });
})();

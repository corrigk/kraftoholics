/* ============================================================
   KRAFTOHOLICS — WATERCOLOR STUDIO
   Adds the paint washes, brush strokes, drips and paint box.
   Does nothing unless the "watercolor" theme is on.
   Styles: css/watercolor.css. Needs scene.js first.
============================================================ */
(function(){
  const COLORS = ["blue", "rose", "sun", "sage", "violet"].map(c => `var(--${c})`);
  // One daub: which shape, color, place (CSS lengths), size in px, seconds per breath
  const wash = (shape, color, x, y, size, t, extra = "") => `<i class="wc-wash" style="--shape:var(--wash-${shape});--c:${color};--x:${x};--y:${y};--s:${size}px;--t:${t}s;${extra}"></i>`;
  const [BLUE, ROSE, SUN, SAGE, VIOLET] = COLORS;

  const POOL = [[1, BLUE, -90, -70, 480, 13], [3, ROSE, 110, 60, 460, 16], [2, SUN, 120, -130, 330, 11], [2, VIOLET, -120, 120, 360, 15], [3, SAGE, -10, 190, 250, 12]];

  /* ---------------- PAINT BOX, JAR AND BRUSHES ---------------- */
  const pen = `stroke="#2B2E4C" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"`;
  function pans(){
    const paints = ["#E05A6B", "#EE9A4D", "#F6C755", "#7DB891", "#3F9C93", "#5B9BD0", "#2F4A86", "#9684CF", "#C76BA0", "#8A5A3C"];
    return `<svg class="pans" viewBox="0 0 400 74" width="400" height="74" style="left:5%;bottom:6px"><g ${pen}><path fill="#FBF9F4" d="M6 26L22 6H378L394 26V66C394 70 391 72 388 72H12C9 72 6 70 6 66Z"/><path fill="#EFEBE2" d="M6 26H394"/>`
      + paints.map((c, i) => `<g transform="translate(${20 + i * 36.500} 32)"><rect width="31" height="32" rx="4" fill="#fff"/><rect x="3" y="3" width="25" height="26" rx="3" fill="${c}"/><path stroke="none" fill="#fff" opacity=".45" d="M6 8C10 5 18 5 21 8C16 9 10 10 7 14Z"/></g>`).join("") + `</g></svg>`;
  }
  function jar(){
    const brush = (x, tilt, len, handle, tip) => `<g transform="translate(${x} 104) rotate(${tilt})"><g class="wc-brush"><path fill="${handle}" d="M-3 ${-len + 34}C-6 ${-len + 60} -4 -20 -2 0H2C4 -20 6 ${-len + 60} 3 ${-len + 34}Z"/><path fill="#C9CCD6" d="M-4.500 ${-len + 20}H4.500L3.500 ${-len + 36}H-3.500Z"/><path fill="${tip}" d="M-4.500 ${-len + 20}C-8 ${-len + 6} -2 ${-len - 2} 0 ${-len - 12}C2 ${-len - 2} 8 ${-len + 6} 4.500 ${-len + 20}Z"/></g></g>`;
    return `<svg viewBox="0 0 110 160" width="110" height="160" style="right:8%;bottom:0"><g ${pen} transform="translate(0 40)">${brush(42, -16, 128, "#C5534F", "#5B9BD0")}${brush(56, 3, 142, "#2F4A86", "#E98CA5")}${brush(68, 18, 122, "#E0A83C", "#7DB891")}<path class="wc-water" fill="#A9CFEA" fill-opacity=".85" d="M21 66C38 61 70 71 89 66L86 112C85 116 82 118 78 118H32C28 118 25 116 24 112Z"/><path fill="#fff" fill-opacity=".25" d="M18 42H92L86 112C85 116 82 118 78 118H32C28 118 25 116 24 112Z"/><path fill="none" stroke="#fff" stroke-width="3" d="M29 52L33 104"/></g></svg>`;
  }

  /* ---------------- BUILDING THE SCENE ---------------- */
  function build(add, still){
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "fx wc-pool", POOL.map(([sh, c, x, y, s, t], i) => wash(sh, c, `${x}px`, `${y}px`, s, t, `--w:${i * .28}s;`)).join(""), true);
    // Soft washes down the margins; the number that shows depends on the page's length.
    add(document.body, "div", "fx wc-page", Array.from({ length:12 }, (_, i) =>
      wash(i % 3 + 1, COLORS[(i * 2) % 5], i % 2 ? "97%" : "2%", `${620 + i * 430}px`, 420 + i * 97 % 170, 14 + i % 5 * 2)).join(""), true);
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "fx wc-band-stroke", "", true);
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "fx wc-deep", [[1, VIOLET, "86%", "-90px", 560, 14], [2, BLUE, "58%", "40%", 520, 17], [3, ROSE, "100%", "46%", 460, 12], [2, SAGE, "4%", "56%", 440, 16]].map(w => wash(...w)).join(""), true);

    const { band, footer } = khBand(add, "fx wc-band");
    const tint = ["#4F8CC6", "#467DBA", "#3D6BA6", "#5B67AF", "#7563B8", "#9A64A3", "#C0648C"];
    add(band, "div", "fx wc-sea", footer ? [[6, 7, 44], [11, 4, 26], [29, 6, 34], [47, 5, 52], [52, 4, 24], [71, 7, 40], [88, 5, 30], [93, 4, 48]].map(([x, w, h], i) =>
      `<b style="left:${x}%;--w:${w}px;--h:${h}px;--c:${tint[Math.min(6, Math.floor(x / 14.300))]};--t:${5 + i % 4 * 1.500}s;--d:-${i}s"></b>`).join("") : "", true);
    if(footer) add(footer, "div", "fx wc-box", pans() + jar(), true);

    if(!still) add(document.body, "div", "fx", Array.from({ length:innerWidth < 720 ? 5 : 9 }, (_, i) => {
      const x = i % 2 ? 1 + Math.random() * 10 : 84 + Math.random() * 11;
      return wash(i % 3 + 1, COLORS[i % 5], `${x}%`, `${Math.random() * 88}%`, 40 + Math.random() * 60, 9 + Math.random() * 7, `--d:${(Math.random() * -14).toFixed(1)}s;`);
    }).join("")).id = "wc-drops";
  }
  khScene({ theme:"watercolor", build, burst:{ className:"wc-burst", html:i => `<i class="wc-wash" style="inset:-30%;--shape:var(--wash-${i % 3 + 1});--c:${COLORS[i % 5]}"></i>` } });
})();

/* ============================================================
   KRAFTOHOLICS — AUTUMN HARVEST
   Draws the leaves, wreath, trees, pumpkins, wheat and lanterns.
   Does nothing unless the "autumn" theme is on.
   Styles: css/autumn.css. Needs scene.js first.
============================================================ */
(function(){
  function seeded(seed){ return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  const COLORS = ["#C8452B", "#E08A2B", "#E8B53A", "#A93A22", "#D96A2A", "#8E3A24", "#B98A2E"];
  const PEN = "#4A2314";

  /* ---------------- LEAVES (tip up, about 100 tall) ---------------- */
  const LEAVES = [
    // maple
    c => `<path fill="${c}" d="M0-50 9-32 21-38 16-12 30-26 34-18 49-20 43-6 50 0 24 20 27 29 3 25V50H-3V25L-27 29-24 20-50 0-43-6-49-20-34-18-30-26-16-12-21-38-9-32Z"/><path fill="none" stroke-width="1.800" d="M0 26V-36M0 24L-34 -12M0 24L34 -12M0 24L-18 22M0 24L18 22M0 0L-8 -14M0 0L8 -14"/>`,
    // oak
    c => `<path fill="${c}" d="M0-50C9-50 12-40 9-34C18-38 25-28 16-22C28-24 33-11 20-6C33-5 34 9 20 11C28 16 21 27 10 24C8 28 4 30 3 32V50H-3V32C-4 30-8 28-10 24C-21 27-28 16-20 11C-34 9-33-5-20-6C-33-11-28-24-16-22C-25-28-18-38-9-34C-12-40-9-50 0-50Z"/><path fill="none" stroke-width="1.800" d="M0 32V-40M0 18L-15 8M0 18L15 8M0 2L-17 -8M0 2L17 -8M0 -14L-13 -24M0 -14L13 -24"/>`,
    // beech
    c => `<path fill="${c}" d="M0-50C22-30 28 2 3 32V50H-3V32C-28 2-22-30 0-50Z"/><path fill="none" stroke-width="1.700" d="M0 32V-42M0 22L-13 8M0 22L13 8M0 8L-16 -7M0 8L16 -7M0 -7L-15 -21M0 -7L15 -21M0 -21L-10 -32M0 -21L10 -32"/>`
  ];
  const leaf = (kind, color) => `<g stroke="${PEN}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">${LEAVES[kind % 3](color)}</g>`;
  const leafSvg = (kind, color, style = "") => `<svg viewBox="-54 -54 108 108" style="${style}">${leaf(kind, color)}</svg>`;

  /* ---------------- WREATH ---------------- */
  function wreath(){
    const rnd = seeded(12);
    let g = `<circle r="186" fill="none" stroke="#6B4226" stroke-width="9"/><circle r="180" fill="none" stroke="#8A5A34" stroke-width="3"/>`;
    for(let i = 0; i < 72; i++){
      const a = i * 360 / 72 + rnd() * 2, r = 172 + (i % 3) * 17, tilt = 62 + (rnd() - .5) * 60, s = .42 + rnd() * .2;
      g += `<g transform="rotate(${a.toFixed(1)}) translate(0 ${-r}) rotate(${tilt.toFixed(0)}) scale(${s.toFixed(2)}) translate(0 -30)"><g class="au-rustle" style="--t:${(2.4 + rnd() * 2.4).toFixed(1)}s;--d:-${(rnd() * 4).toFixed(1)}s">${leaf(i, COLORS[Math.floor(rnd() * 7)])}</g></g>`;
      if(i % 6 === 5) g += `<g transform="rotate(${(a + 4).toFixed(1)}) translate(0 -186)" stroke="${PEN}" stroke-width="1.200" fill="#A3202B"><circle r="6"/><circle cx="10" cy="5" r="5"/><circle cx="3" cy="11" r="5"/></g>`;
    }
    return `<svg viewBox="-235 -235 470 470">${g}</svg>`;
  }

  /* ---------------- PUMPKINS, ACORNS, TREES ---------------- */
  function pumpkin(color = "#DD7A26", dark = "#B4561A"){
    return `<g stroke="${PEN}" stroke-width="2" stroke-linejoin="round"><path fill="#6E7F3A" d="M-5 -30C-7 -40 -2 -46 6 -48L10 -42C5 -40 4 -36 5 -30Z"/><ellipse cx="-24" cy="0" rx="22" ry="27" fill="${dark}"/><ellipse cx="24" cy="0" rx="22" ry="27" fill="${dark}"/><ellipse cx="-13" cy="0" rx="20" ry="30" fill="${color}"/><ellipse cx="13" cy="0" rx="20" ry="30" fill="${color}"/><ellipse rx="13" ry="31" fill="${color}"/><path fill="none" stroke="#FFE1AE" stroke-width="2.500" stroke-linecap="round" d="M-22 -14C-26 -6 -26 4 -23 11"/><path fill="none" stroke="#6E7F3A" stroke-width="2" stroke-linecap="round" d="M7 -34C20 -44 26 -32 34 -38C40 -42 37 -48 33 -46"/></g>`;
  }
  const acorn = `<g stroke="${PEN}" stroke-width="2" stroke-linejoin="round"><path fill="#C08238" d="M-13 -4C-14 14 -5 22 0 27C5 22 14 14 13 -4Z"/><path fill="#7A4A26" d="M-17 -4C-17 -17 17 -17 17 -4Z"/><path d="M0 -14V-22"/></g>`;
  const put = (art, w, h, style, box) => `<svg viewBox="${box}" style="width:${w}px !important;height:${h}px !important;${style}">${art}</svg>`;

  function tree(x, bottom, h, color, shade){
    const puffs = [[0,-78,24],[-19,-62,21],[19,-62,21],[-10,-46,19],[11,-46,20]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join("");
    return put(`<path stroke="#5B3520" stroke-width="5" stroke-linecap="round" fill="none" d="M0 0V-52M0 -22L-11 -38M0 -28L11 -42"/><g fill="${color}">${puffs}</g><g fill="${shade}" opacity=".55"><circle cx="9" cy="-46" r="15"/><circle cx="21" cy="-58" r="13"/></g><g fill="#FFE3A0" opacity=".45"><circle cx="-10" cy="-82" r="9"/><circle cx="-24" cy="-66" r="7"/></g>`, h * .84, h, `left:${x}%;bottom:${bottom}px`, "-42 -102 84 102");
  }
  function hills(){
    const rnd = seeded(31), rows = [[], []];
    for(let x = 1; x < 100; x += 3.6 + rnd() * 5){
      const edge = Math.abs(x - 50) / 50, near = rnd() > .5, k = Math.floor(rnd() * 5);
      const [c, s] = [["#C8452B","#8E2A1C"],["#E08A2B","#B5601A"],["#E8B53A","#C58A20"],["#D96A2A","#A4451A"],["#9C7A2C","#6F551C"]][k];
      rows[+near].push(tree(x.toFixed(1), (near ? 66 : 98) - rnd() * 12, 44 + edge * 62 + rnd() * 26, c, s));
    }
    const front = [[7, 62, 26], [12.5, 42, 20], [88, 70, 24], [94, 46, 18], [58, 40, 16]].map(([x, w, b]) => put(pumpkin(), w, w * .92, `left:${x}%;bottom:${b}px`, "-50 -52 100 92")).join("");
    return `<i></i>${rows[0].join("")}<i></i>${rows[1].join("")}<i></i>${front}`;
  }

  /* ---------------- WHEAT AND LANTERNS ---------------- */
  let ids = 0;
  function wheat(color, dark, seed){
    const rnd = seeded(seed), id = `auWheat${ids++}`;
    let g = "";
    for(let i = 0; i < 13; i++){
      const x = i * 20 + 8 + rnd() * 6, top = 14 + rnd() * 40;
      g += `<path fill="none" stroke="${dark}" stroke-width="2" d="M${x.toFixed(1)} 130V${top.toFixed(1)}"/>`;
      for(let k = 0; k < 6; k++) for(const side of [-1, 1]) g += `<ellipse fill="${color}" stroke="${dark}" stroke-width=".8" rx="2.700" ry="6" transform="translate(${(x + side * 4).toFixed(1)} ${(top + k * 7).toFixed(1)}) rotate(${side * 28})"/>`;
      g += `<path fill="none" stroke="${color}" stroke-width="1" d="M${x.toFixed(1)} ${(top - 3).toFixed(1)}V${(top - 14).toFixed(1)}M${(x - 3).toFixed(1)} ${top.toFixed(1)}L${(x - 8).toFixed(1)} ${(top - 12).toFixed(1)}M${(x + 3).toFixed(1)} ${top.toFixed(1)}L${(x + 8).toFixed(1)} ${(top - 12).toFixed(1)}"/>`;
    }
    return `<svg><defs><pattern id="${id}" width="264" height="130" patternUnits="userSpaceOnUse">${g}</pattern></defs><rect width="100%" height="130" fill="url(#${id})"/></svg>`;
  }
  function lantern(x, drop, i){
    return `<span style="left:${x}%;--t:${3.6 + i * .7 % 2}s;--d:-${i * 1.3}s"><svg width="46" height="${drop + 74}" viewBox="0 0 46 ${drop + 74}"><path stroke="#1D0D12" stroke-width="2" d="M23 0V${drop}"/><g transform="translate(23 ${drop})" stroke="#1D0D12" stroke-width="2" stroke-linejoin="round"><circle cy="5" r="5" fill="none"/><path fill="#3A1E1A" d="M-9 10H9L17 22H-17Z"/><path fill="#FFC862" d="M-14 22H14V56H-14Z"/><path stroke="none" fill="#FFF3CC" d="M0 30C6 39 7 44 4 50H-4C-7 44 -6 39 0 30Z"/><path fill="none" d="M-14 22V56M14 22V56M-14 39H14" opacity=".7"/><path fill="#3A1E1A" d="M-17 56H17V63H-17Z"/></g></svg></span>`;
  }
  const lanterns = list => list.map(([x, d], i) => lantern(x, d, i)).join("");

  /* ---------------- BUILDING THE SCENE ---------------- */
  const DROP = [[46, 58, 8, 30, 0], [30, 10, 0, -40, 1], [28, 70, 48, 70, 2]].map(([w, x, y, r, k]) => leafSvg(k, COLORS[k * 2], `width:${w}px;height:${w}px;left:${x}px;top:${y}px;rotate:${r}deg`)).join("");

  function build(add, still){
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "fx au-wreath", wreath());
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "fx au-hills", hills(), true);
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "fx au-lanterns", lanterns([[3, 60], [54, 90], [66, 46], [80, 120], [92, 64]]), true);

    const { band, footer } = khBand(add, "fx au-band");
    if(footer) add(band, "div", "fx au-lanterns", lanterns([[4, 20], [40, 44], [52, 14], [95, 30]]), true);
    add(band, "div", "fx au-wheat back", wheat("#B98235", "#7A4B22", 9), true);
    add(band, "div", "fx au-wheat", wheat("#E7B34C", "#9A6427", 4));
    if(footer){
      const at = (art, w, h, right, box, b = 0) => `<svg viewBox="${box}" width="${w}" height="${h}" style="right:${right};bottom:${b}px">${art}</svg>`;
      const P = "-50 -52 100 92";
      add(footer, "div", "fx au-patch", at(pumpkin("#E9D3A6", "#CDB07C"), 84, 77, "calc(7% + 92px)", P, 6) + at(pumpkin(), 118, 108, "7%", P) + at(pumpkin("#C65A22", "#97401A"), 60, 55, "calc(7% + 74px)", P, -6)
        + at(acorn, 22, 30, "calc(7% + 190px)", "-19 -24 38 53") + at(acorn, 18, 25, "calc(7% + 216px)", "-19 -24 38 53", 2) + at(leaf(0, "#C8452B"), 34, 34, "calc(7% + 246px)", "-54 -54 108 108", -4) + at(leaf(1, "#E08A2B"), 30, 30, "calc(7% - 34px)", "-54 -54 108 108", 2), true);
    }

    if(!still){
      add(document.body, "div", "fx", Array.from({ length:innerWidth < 720 ? 9 : 17 }, (_, i) => {
        const size = 15 + Math.random() * 17, t = 12 + Math.random() * 11;
        const x = i % 3 ? (i % 2 ? Math.random() * 12 : 86 + Math.random() * 12) : Math.random() * 100;
        return `<i style="left:${x}%;width:${size}px;height:${size}px;--x:${30 + Math.random() * 70}px;--t:${t}s;--s:${2.4 + Math.random() * 2.5}s;--d:-${Math.random() * t}s">${leafSvg(i, COLORS[i % 7])}</i>`;
      }).join("")).id = "au-leaves";
    }
    dress = () => document.querySelectorAll(".product-card").forEach(card => { if(!card.querySelector(".au-drop")) add(card, "div", "fx au-drop", DROP); });
    dress();
  }
  // The shop redraws its cards, so new ones need their leaves too.
  let dress = () => {};
  const isOn = () => document.documentElement.dataset.theme === "autumn";
  document.querySelectorAll("#productGrid, #featuredGrid").forEach(grid => new MutationObserver(() => { if(isOn()) dress(); }).observe(grid, { childList:true }));

  khScene({ theme:"autumn", build, burst:{ className:"au-burst", html:i => leafSvg(i, COLORS[i % 7]) } });
})();

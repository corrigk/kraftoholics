/* ============================================================
   KRAFTOHOLICS — WINTER
   Adds the snow, evergreen hills, ornament ribbon, northern lights
   and a cardinal. Does nothing unless the "winter" theme is on.
   Styles: css/winter.css. Needs scene.js first.
============================================================ */
(function(){
  // Same "random" numbers every time, so the trees stay put.
  function seeded(seed){
    return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  const pen = `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"`;
  const FLAKE = `<svg viewBox="-12 -12 24 24"><g ${pen} stroke-width="1.600">${[0,60,120,180,240,300].map(a =>
    `<path transform="rotate(${a})" d="M0 0V-11M-3.500 -10L0 -6.500L3.500 -10M-2.500 -5.500L0 -3L2.500 -5.500"/>`).join("")}</g></svg>`;

  /* ---------------- EVERGREENS ---------------- */
  function pine(x, bottom, h, color, snow){
    const tiers = 5, right = [], caps = [];
    let lights = `<path class="bauble star-top" fill="#F6CF65" d="M0 -9L2.200 -3L8 -3L3.500 1L5 7L0 3.500L-5 7L-3.500 1L-8 -3L-2.200 -3Z"/>`;
    for(let i = 1; i <= tiers; i++){
      const y = 100 * i / (tiers + .5), out = 5 + 23 * i / tiers;
      for(const side of [-.55, .1, .7]) lights += `<circle class="bauble" cx="${(out * side * (i % 2 ? 1 : -1)).toFixed(1)}" cy="${(y - 3 - Math.abs(side) * 3).toFixed(1)}" r="2.200" fill="${["#F6CF65","#E5484F","#8FD0F0"][(i + Math.round(side * 3) + 6) % 3]}" style="--d:-${(i * 1.7 + side * 4 + 4).toFixed(1)}s"/>`;
      right.push([out, y + 3], [out * .52, y - 1]);
      caps.push(`M${out * .3} ${y - 13}Q${out * .6} ${y - 5} ${out - 1} ${y + 1}M${-out * .3} ${y - 13}Q${-out * .6} ${y - 5} ${-out + 1} ${y + 1}`);
    }
    const side = right.map(p => p.join(" ")), left = right.map(([a, b]) => `${-a} ${b}`).reverse();
    return `<svg class="pine" viewBox="-30 0 60 100" style="width:${(h * .6).toFixed(1)}px;height:${h.toFixed(1)}px;left:${x}%;bottom:${bottom}px"><path fill="#5A4636" d="M-3 88H3V100H-3Z"/><path fill="${color}" d="M0 0L${side.join("L")}L${left.join("L")}Z"/><path fill="none" stroke="${snow}" stroke-width="2.400" stroke-linecap="round" d="${caps.join("")}"/>${lights}</svg>`;
  }
  function hills(colors, snow, scale = 1){
    const rnd = seeded(23), rows = [[], []];
    for(let x = 1.5; x < 100; x += 3.4 + rnd() * 4.6){
      // Taller at the edges, low behind the words in the middle.
      const edge = Math.abs(x - 50) / 50, near = rnd() > .5;
      rows[+near].push(pine(x.toFixed(1), (near ? 60 : 96) - rnd() * 12, (34 + edge * 62 + rnd() * 26) * scale, colors[+near], snow));
    }
    return `<i></i>${rows[0].join("")}<i></i>${rows[1].join("")}<i></i>`;
  }

  /* ---------------- ORNAMENT RIBBON, BOW AND PINE SPRIGS ---------------- */
  function sprig(angle, length){
    let needles = "";
    for(let i = 1; i < 15; i++){
      const y = -length * i / 15, n = 15 - i * .55;
      needles += `M0 ${y.toFixed(1)}L${n.toFixed(1)} ${(y - n * .8).toFixed(1)}M0 ${y.toFixed(1)}L${-n.toFixed(1)} ${(y - n * .8).toFixed(1)}`;
    }
    return `<g transform="translate(110 402) rotate(${angle})" fill="none" stroke-linecap="round"><path stroke="#24463F" stroke-width="2.200" d="M0 0V${-length}${needles}"/><path stroke="#5E8F7C" stroke-width="1" d="${needles}"/></g>`;
  }
  const berry = (x, y) => `<circle cx="${x}" cy="${y}" r="5.500" fill="var(--ribbon)" stroke="var(--ribbon-dark)" stroke-width="1.300"/><circle cx="${x - 1.700}" cy="${y - 1.800}" r="1.300" fill="#fff"/>`;
  const HANG = `<svg viewBox="0 0 220 460"><path d="M110 0V400" stroke="var(--ribbon)" stroke-width="5"/><path d="M108.500 0V400" stroke="var(--ribbon-light)" stroke-width="1.200"/>`
    + sprig(-98, 84) + sprig(98, 84) + sprig(-124, 60) + sprig(124, 60) + sprig(-72, 52) + sprig(72, 52)
    + `<g fill="var(--ribbon)" stroke="var(--ribbon-dark)" stroke-width="1.600" stroke-linejoin="round"><path d="M106 404C96 420 88 434 78 446L90 445L96 455C104 440 110 422 113 406Z"/><path d="M114 404C124 420 132 434 142 446L130 445L124 455C116 440 110 422 107 406Z"/><path d="M110 402C92 378 66 376 64 392S88 420 110 402Z"/><path d="M110 402C128 378 154 376 156 392S132 420 110 402Z"/><path d="M103 394H117V411H103Z"/><path fill="none" stroke-width="1.100" d="M103 400C92 392 82 390 74 393M117 400C128 392 138 390 146 393"/></g>`
    + berry(88, 418) + berry(99, 424) + berry(134, 417) + `</svg>`;

  /* ---------------- A CARDINAL AND ITS TRACKS ---------------- */
  const CARDINAL = `<svg class="cardinal" viewBox="0 0 80 66" width="58" height="48" style="right:9%;top:22px"><g stroke="#3D1218" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M36 54V63M31 64H38M44 54V63M39 64H46"/><path fill="#9C3039" d="M52 38L78 50L74 56L48 50Z"/><path fill="#C4434D" d="M18 20C20 12 26 9 29 1C33 7 40 11 41 20C54 26 61 38 56 48C50 57 32 57 25 47C20 40 19 30 18 20Z"/><path fill="#9C3039" d="M35 30C48 30 58 38 60 48C48 50 36 44 35 30Z"/><path fill="none" stroke-width="1" d="M41 36C47 38 52 42 55 46M39 40C44 43 48 46 51 48"/><path fill="#2A1A20" d="M17 20C20 16 26 18 27 23C26 28 21 29 19 27Z"/><path fill="#E8A13C" d="M18 19L8 24L19 27Z"/></g><circle cx="29" cy="17" r="1.900" fill="#1B2A3D"/></svg>`;
  const TRACKS = Array.from({ length:15 }, (_, i) =>
    `<svg viewBox="-6 -6 12 12" width="13" height="13" style="right:${16 + i * 3.200}%;top:${62 + Math.sin(i * .55) * 9 + (i % 2 ? 8 : 0)}px;opacity:${1 - i * .05}"><path fill="none" stroke="#9FB8CD" stroke-width="1.500" stroke-linecap="round" d="M5 0H-5M4 0L-3 -4M4 0L-3 4"/></svg>`).join("");

  function stars(count, seed){
    const rnd = seeded(seed);
    return Array.from({ length:count }, () => { const s = 1 + rnd() * 2;
      return `<i class="star" style="left:${(rnd()*100).toFixed(1)}%;top:${(rnd()*85).toFixed(1)}%;width:${s}px;height:${s}px;--t:${(2 + rnd()*4).toFixed(1)}s;--d:-${(rnd()*5).toFixed(1)}s"></i>`; }).join("");
  }

  /* ---------------- BUILDING THE SCENE ---------------- */
  function build(add, still){
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "hills", hills(["var(--pine-1)", "var(--pine-2)"], "#F6FAFD"), true);
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "hang", HANG);

    const AURORA = "<b></b><b></b>";
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "aurora", stars(60, 7) + AURORA, true);

    const footer = document.querySelector("footer");
    let night = document.querySelector(".newsletter");
    if(!night){
      night = add(document.body, "div", footer ? "night-band" : "night-band at-bottom");
      footer?.before(night);
    }
    const nightTrees = footer ? hills(["var(--night-pine-1)", "var(--night-pine-2)"], "rgba(214,230,243,.75)", .8) : hills(["var(--pine-1)", "var(--pine-2)"], "#F6FAFD");
    add(night, "div", "hills", nightTrees, true);
    if(footer){
      add(night, "div", "aurora", stars(45, 31) + AURORA, true);
      add(night, "div", "icicles");
      add(footer, "div", "tracks", TRACKS + CARDINAL, true);
    }

    if(!still){
      const count = innerWidth < 720 ? 22 : 46;
      add(document.body, "div", "", Array.from({ length:count }, (_, i) => {
        const crystal = i % 5 === 0, size = crystal ? 11 + Math.random() * 10 : 3 + Math.random() * 5, t = (crystal ? 15 : 10) + Math.random() * 12;
        return `<i class="flake${crystal ? "" : " dot"}" style="left:${Math.random()*100}%;width:${size}px;height:${size}px;--x:${Math.random()*70-35}px;--t:${t}s;--d:-${Math.random()*t}s">${crystal ? FLAKE : ""}</i>`;
      }).join("")).id = "snow";
    }
  }

  khScene({ theme:"winter", build, burst:{ className:"flake-burst", html:FLAKE } });
})();

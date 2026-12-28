/* ============================================================
   KRAFTOHOLICS — STARRY NIGHT
   Draws the swirling sky, constellations, hills with a chapel, and
   fireflies. Does nothing unless the "starry" theme is on.
   Styles: css/starry.css. Needs scene.js first.
============================================================ */
(function(){
  function seeded(seed){ return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function stars(count, seed, depth = 100){
    const rnd = seeded(seed);
    return Array.from({ length:count }, () => { const s = (1 + rnd() * rnd() * 3).toFixed(1);
      return `<i class="st-star" style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * depth).toFixed(1)}%;width:${s}px;height:${s}px;--t:${(1.6 + rnd() * 4).toFixed(1)}s;--d:-${(rnd() * 5).toFixed(1)}s"></i>`; }).join("");
  }

  /* ---------------- SWIRLS, in long brush dashes ---------------- */
  function swirl(w, turns, colors, style, seed){
    const rnd = seeded(seed);
    let g = "";
    for(let k = 0; k < 7; k++){
      let d = "";
      const from = k * Math.PI * 2 / 7;
      for(let i = 0; i <= 60; i++){
        const t = i / 60, a = from + t * turns * Math.PI * 2, r = 100 * Math.pow(1 - t, .8) + 4;
        d += `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(r * .8 * Math.sin(a)).toFixed(1)}`;
      }
      g += `<path class="curl" style="--t:${(18 + rnd() * 16).toFixed(0)}s" stroke="${colors[k % colors.length]}" stroke-width="${(1.3 + rnd() * 1.6).toFixed(1)}" d="${d}"/>`;
    }
    return `<svg viewBox="-104 -84 208 168" width="${w}" height="${w * .81}" style="${style}">${g}</svg>`;
  }
  // Wind blowing through the whole sky
  function wind(){
    const rnd = seeded(8), cols = ["#6C7BE0", "#4C56B8", "#8FA6F2", "#D9BE74"];
    let g = "";
    for(let k = 0; k < 9; k++){
      const y = 40 + k * 21;
      g += `<path class="curl" style="--t:${(26 + rnd() * 18).toFixed(0)}s" stroke="${cols[k % 4]}" stroke-width="${(1.6 + rnd() * 1.8).toFixed(1)}" d="M-40 ${y + 60}C180 ${y - 60} 330 ${y + 110} 540 ${y + 30}S880 ${y - 70} 1080 ${y + 40} 1400 ${y + 10} 1500 ${y - 30}"/>`;
    }
    return `<svg viewBox="0 0 1440 340" preserveAspectRatio="none" style="left:0;top:26%;width:100%;height:58%;opacity:.2">${g}</svg>`;
  }

  /* ---------------- CONSTELLATIONS ---------------- */
  // Points, then the order to join them (M starts a new line).
  const FIGURES = {
    flower: [[[0,-60],[24,-44],[30,-16],[10,4],[-10,4],[-30,-16],[-24,-44],[0,-24],[0,40],[2,84],[30,46],[-28,58]], "M0 1 2 3 4 5 6 0 7M7 2M7 5M7 8 9M8 10M8 11"],
    cross: [[[0,-70],[0,-30],[-38,-30],[38,-30],[0,16],[0,70]], "M0 1 4 5M2 1 3"],
    heart: [[[0,-22],[20,-46],[46,-36],[48,-6],[24,26],[0,50],[-24,26],[-48,-6],[-46,-36],[-20,-46]], "M0 1 2 3 4 5 6 7 8 9 0"],
    dove: [[[-60,-8],[-34,-22],[-12,-10],[8,-52],[36,-62],[26,-18],[58,4],[70,20],[22,18],[-14,14]], "M0 1 2 3 4 5 6 7 8 9 2"]
  };
  function constellation(name, size, style, delay){
    const [pts, order] = FIGURES[name];
    const d = order.split("M").filter(Boolean).map(run => "M" + run.trim().split(" ").map(i => pts[i].join(" ")).join("L")).join("");
    return `<svg viewBox="-80 -90 160 180" width="${size}" height="${size * 1.125}" style="${style}"><path class="line" pathLength="1" style="--d:${delay}s" d="${d}"/>${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7" fill="#F2CB69" opacity=".16"/><circle cx="${x}" cy="${y}" r="${i % 3 ? 2.2 : 3.2}" fill="#FFF6D8"/>`).join("")}</svg>`;
  }

  /* ---------------- HILLS ---------------- */
  const at = (x, b, w, h, box, art) => `<svg viewBox="${box}" style="width:${w}px !important;height:${h}px !important;left:${x}%;bottom:${b}px">${art}</svg>`;
  const cypress = (x, b, h, c) => at(x, b, h * .3, h, "-15 0 30 100", `<path fill="${c}" d="M0 0C4 14 7 20 6 30C12 40 9 50 13 62C15 80 10 92 3 100H-3C-10 92 -15 80 -13 62C-9 50 -12 40 -6 30C-7 20 -4 14 0 0Z"/>`);
  const house = (x, b, w, c, k) => at(x, b, w, w * .8, "0 0 50 40", `<path fill="${c}" d="M2 18L25 2L48 18V40H2Z"/><path fill="${c}" d="M35 2H41V12H35Z"/><path class="st-win" style="--d:-${k}s" d="M11 22H19V31H11ZM30 22H38V31H30Z"/>`);
  const chapel = (x, b, w, c) => at(x, b, w, w * 1.15, "0 0 100 115", `<path fill="${c}" d="M30 115V46L42 14L42 8H39V5H42V0H45V5H48V8H45V14L57 46V62L78 74L96 88V115Z"/><path class="st-win" d="M39 60C39 52 48 52 48 60V74H39ZM39 115V96C39 88 48 88 48 96V115ZM64 104V92C64 87 70 87 70 92V104ZM79 104V94C79 90 84 90 84 94V104Z"/><circle class="st-win" cx="43.500" cy="42" r="3.500"/>`);
  function hills(){
    const mid = "#17163C", near = "var(--hill-near)";
    return `<i></i>${house(15, 128, 26, mid, 1)}${house(19, 126, 20, mid, 3)}${cypress(22, 118, 44, mid)}${cypress(60, 118, 52, mid)}${house(64, 116, 24, mid, 2)}${cypress(88, 128, 48, mid)}`
      + `<i></i>${chapel(33, 62, 92, near)}${house(40, 58, 36, near, 4)}${house(28, 66, 32, near, 2.500)}${house(72, 62, 38, near, 1.500)}${cypress(5, 50, 170, near)}${cypress(8, 50, 116, near)}${cypress(44, 48, 84, near)}${cypress(80, 58, 96, near)}${cypress(96, 50, 150, near)}<i></i>`;
  }

  /* ---------------- BUILDING THE SCENE ---------------- */
  const BLUES = ["#7F8EF0", "#5663C8", "#A9BAF8", "#F2CB69"], GOLDS = ["#F2CB69", "#FBE3A0", "#8FA0F0"];
  function build(add, still){
    add(document.body, "div", "fx", stars(innerWidth < 720 ? 50 : 110, 17), true).id = "st-stars";
    const hero = document.querySelector(".hero");
    if(hero) add(hero, "div", "fx st-swirls", wind()
      + swirl(330, 1.7, BLUES, "left:39%;top:3%;opacity:.3", 5) + swirl(210, 1.5, GOLDS, "right:1%;top:44%;opacity:.4", 6) + swirl(230, 1.6, BLUES, "left:-3%;top:50%;opacity:.2", 9)
      + stars(46, 3, 70) + `<b class="st-shoot" style="left:52%;top:9%;--d:2s"></b><b class="st-shoot" style="left:92%;top:4%;--d:9.500s"></b>`);
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "fx st-halo", [[118, .5, 50], [90, .38, 70], [58, .28, 90], [22, .18, 120]].map(([inset, o, t]) => `<i style="--in:${inset / 6.2}%;--o:${o};--t:${t}s"></i>`).join(""), true);
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "fx st-hills", hills(), true);
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "fx st-map", stars(70, 7) + constellation("flower", 230, "right:3%;top:5%", 0) + constellation("dove", 170, "left:46%;top:8%", -5) + constellation("heart", 130, "right:7%;bottom:6%", -10), true);

    const { band, footer } = khBand(add, "fx st-band");
    add(band, "div", "fx st-hills", hills(), true);
    if(footer) add(band, "div", "fx st-map", constellation("cross", 110, "left:43%;top:20px", -3), true);

    if(!still) add(document.body, "div", "fx", Array.from({ length:innerWidth < 720 ? 10 : 20 }, () =>
      `<i style="left:${Math.random() * 100}%;top:${25 + Math.random() * 75}%;--x:${Math.random() * 160 - 80}px;--y:${Math.random() * 120 - 60}px;--t:${12 + Math.random() * 12}s;--d:-${Math.random() * 20}s"></i>`).join("")).id = "st-flies";
  }
  khScene({ theme:"starry", build, burst:{ className:"st-burst", html:"<i></i>" } });
})();

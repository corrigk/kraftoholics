/* ============================================================
   KRAFTOHOLICS — TEAL OCEAN
   Adds the waves, jumping fish, shells and bubbles. Purely
   decorative: hidden from screen readers, never blocks clicks, and
   does nothing unless the "teal" theme is on. Styles: css/ocean.css
============================================================ */
(function(){
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduced.matches || root.dataset.motion === "off";
  const isOn = () => root.dataset.theme === "teal";
  let added = [];

  function add(parent, tag, className, html = "", first = false){
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = html;
    first ? parent.prepend(el) : parent.append(el);
    added.push(el);
    return el;
  }

  /* ---------------- LINE ART, in the logo's pen style ---------------- */
  const pen = `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"`;
  const FISH = `<g ${pen} stroke-width="1.5"><path fill="#DDF3F0" d="M4 15C14 3 32 2 45 9l11-7c-2 8-2 16 0 25l-11-7C32 28 14 27 4 15Z" transform="matrix(-1 0 0 1 60 0)"/><path d="M44 8c-4 4-4 10 0 14M36 9c2 4 2 8 0 12M30 8c2 5 2 9 0 14M24 9c2 4 2 8 0 12M8 7l8 5M8 23l8-5"/></g><circle cx="49" cy="13" r="1.500" fill="currentColor"/>`;

  const GULLS = [[40, 46, 1], [104, 20, .75], [152, 54, .6]].map(([x, y, s]) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M-34 -6C-24 -18 -10 -14 0 0C8 -16 24 -20 36 -10C24 -13 10 -8 1 5C-10 -8 -22 -12 -34 -6Z"/>`).join("");

  function starfish(){
    const at = (deg, r) => [r * Math.sin(deg * Math.PI/180), -r * Math.cos(deg * Math.PI/180)].map(n => n.toFixed(1));
    let d = "", dots = "";
    for(let i = 0; i < 5; i++){
      const a = i * 72;
      d += `${i ? "L" : "M"}${at(a - 9, 38)}Q${at(a, 46)} ${at(a + 9, 38)}Q${at(a + 26, 17)} ${at(a + 36, 15)}Q${at(a + 46, 17)} ${at(a + 63, 38)}`;
      for(let r = 6; r < 38; r += 6) dots += `<circle cx="${at(a, r)[0]}" cy="${at(a, r)[1]}" r="1.200"/>`;
    }
    return `<path ${pen} stroke-width="1.600" style="fill:var(--coral)" d="${d}Z"/><g fill="currentColor">${dots}</g>`;
  }
  function scallop(){
    let edge = "M-7 30L-36 -4", ribs = "";
    for(let i = 0; i < 7; i++){
      const p = k => { const a = (-160 + k * 20) * Math.PI/180; return [36 * Math.cos(a), 6 + 36 * Math.sin(a)]; };
      const [x1, y1] = p(i), [x2, y2] = p(i + 1);
      edge += `${i ? "" : `L${x1.toFixed(1)} ${y1.toFixed(1)}`}Q${((x1 + x2) * .59).toFixed(1)} ${((y1 + y2) * .59 - 1).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      if(i) ribs += `M${(x1 * .12).toFixed(1)} 28L${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return `<g ${pen} stroke-width="1.600"><path fill="#FFF6EA" d="${edge}L7 30Z"/><path fill="#FFF6EA" d="M-7 30L-15 37H15L7 30Z"/><path stroke-width="1.100" d="${ribs}"/></g>`;
  }
  function sandDollar(){
    const petals = [0,72,144,216,288].map(a => `<path transform="rotate(${a})" d="M0 -4C-7 -12 -5 -22 0 -24C5 -22 7 -12 0 -4Z"/><path transform="rotate(${a + 36})" d="M0 -23V-28"/>`).join("");
    return `<g ${pen} stroke-width="1.400"><circle r="33" fill="#FFFAF0"/>${petals}<circle r="1.800" fill="currentColor"/></g>`;
  }

  /* ---------------- BUILDING THE SCENE ---------------- */
  const WAVES = "<i></i><i></i><i></i>";
  // [art, distance across, distance down the sand, width, tilt]
  const SHELLS = [[starfish, 9, 166, 62, -14], [sandDollar, 36, 196, 38, 10], [scallop, 63, 172, 50, 16], [starfish, 90, 196, 36, 22]];

  function fill(){
    if(added.length || !isOn()) return;

    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "sea", WAVES + `<svg class="leap" viewBox="0 0 60 30">${FISH}</svg>`, true);

    const hero = document.querySelector(".hero");
    if(hero) add(hero, "div", "sky", `<svg viewBox="0 0 190 80"><g ${pen} stroke-width="1.700">${GULLS}</g></svg>`);

    const contact = document.querySelector(".contact");
    if(contact){
      add(contact, "div", "rays", "", true);
      const school = [[4, 16, 58], [11, 25, 44], [0, 34, 50], [15, 13, 36], [8, 42, 38], [20, 31, 32]];
      add(contact, "div", "school", school.map(([x, y, w]) => `<svg viewBox="0 0 60 30" width="${w}" style="left:${x}%;top:${y}%">${FISH.replace("#DDF3F0", "none")}</svg>`).join(""), true);
    }

    const footer = document.querySelector("footer");
    let sea = document.querySelector(".newsletter");
    if(!sea){
      sea = add(document.body, "div", footer ? "sea-band" : "sea-band at-bottom");
      footer?.before(sea);
    }
    add(sea, "div", "sea", WAVES, true);
    if(footer){
      add(footer, "div", "shore", `<i class="wet"></i><i class="foam"></i><i class="water"></i>` + SHELLS.map(([art, x, y, w, tilt]) =>
        `<svg class="shell" viewBox="-46 -46 92 92" width="${w}" height="${w}" style="left:${x}%;top:${y}px;transform:translate(-50%,-50%) rotate(${tilt}deg)">${art()}</svg>`).join(""), true);
    }

    if(!still()){
      const count = innerWidth < 720 ? 8 : 16;
      add(document.body, "div", "", Array.from({ length:count }, (_, i) => {
        // Mostly up the sides, clear of the words.
        const x = i % 4 ? (i % 2 ? Math.random() * 9 : 91 + Math.random() * 8) : Math.random() * 100;
        const size = 7 + Math.random() * 17, t = 13 + Math.random() * 12;
        return `<i class="bubble" style="left:${x}%;width:${size}px;height:${size}px;--x:${Math.random()*36-18}px;--t:${t}s;--d:-${Math.random()*t}s"></i>`;
      }).join("")).id = "bubbles";
    }
  }
  function drain(){ added.forEach(el => el.remove()); added = []; }

  // Bubbles race from the button to the cart when something is added.
  let lastPointer = null;
  function splash(){
    const cart = document.getElementById("cartBtn")?.getBoundingClientRect();
    if(!isOn() || still() || !cart) return;
    const from = lastPointer || { x:innerWidth / 2, y:innerHeight / 2 };
    const dx = cart.left + cart.width / 2 - from.x, dy = cart.top + cart.height / 2 - from.y;
    for(let i = 0; i < 12; i++){
      const b = document.createElement("i"), size = 8 + Math.random() * 18, side = Math.random() * 160 - 80;
      b.className = "bubble pop";
      b.style.cssText = `left:${from.x - size/2}px;top:${from.y - size/2}px;width:${size}px;height:${size}px`;
      document.body.appendChild(b);
      b.animate([
        { transform:"scale(.2)", opacity:0 },
        { transform:`translate(${side}px,${-30 - Math.random() * 90}px)`, opacity:1, offset:.35 },
        { transform:`translate(${dx}px,${dy}px) scale(.4)`, opacity:0 }
      ], { duration:1000 + i * 80, easing:"cubic-bezier(.4,0,.3,1)" }).finished.finally(() => b.remove());
    }
  }

  addEventListener("pointerdown", e => { lastPointer = { x:e.clientX, y:e.clientY }; }, { passive:true });
  document.addEventListener("kh:added-to-cart", splash);
  const refresh = () => { drain(); fill(); };
  new MutationObserver(refresh).observe(root, { attributes:true, attributeFilter:["data-theme", "data-motion"] });
  reduced.addEventListener("change", refresh);
  fill();
})();

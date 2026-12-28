/* ============================================================
   KRAFTOHOLICS — SCENE HELPER
   Shared by the moving themes (not Enchanted Bloom). Puts a theme's decorations on
   the page while that theme is on, and takes them away when it isn't.
   They're hidden from screen readers and never block clicks.
============================================================ */
// The strip above the footer: the newsletter, or a plain band on pages
// without one (privacy, 404). 404 has no footer, so it sits at the bottom.
window.khBand = function(add, className){
  const footer = document.querySelector("footer");
  let band = document.querySelector(".newsletter");
  if(!band){
    band = add(document.body, "div", footer ? className : `${className} at-bottom`);
    footer?.before(band);
  }
  return { band, footer };
};

window.khScene = function({ theme, build, burst }){
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduced.matches || root.dataset.motion === "off";
  const isOn = () => root.dataset.theme === theme;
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
  function refresh(){
    added.forEach(el => el.remove());
    added = [];
    if(isOn()) build(add, still());
  }

  // Little pieces fly from the button to the cart when something is added.
  let lastPointer = null;
  function fly(){
    const cart = document.getElementById("cartBtn")?.getBoundingClientRect();
    if(!isOn() || still() || !cart) return;
    const from = lastPointer || { x:innerWidth / 2, y:innerHeight / 2 };
    const dx = cart.left + cart.width / 2 - from.x, dy = cart.top + cart.height / 2 - from.y;
    for(let i = 0; i < 12; i++){
      const b = document.createElement("i"), size = 8 + Math.random() * 18, side = Math.random() * 160 - 80, turn = Math.random() * 360;
      b.className = burst.className;
      b.innerHTML = typeof burst.html === "function" ? burst.html(i) : burst.html || "";
      b.style.cssText = `position:fixed;z-index:130;pointer-events:none;left:${from.x - size/2}px;top:${from.y - size/2}px;width:${size}px;height:${size}px`;
      document.body.appendChild(b);
      b.animate([
        { transform:"scale(.2)", opacity:0 },
        { transform:`translate(${side}px,${-30 - Math.random() * 90}px) rotate(${turn / 2}deg)`, opacity:1, offset:.35 },
        { transform:`translate(${dx}px,${dy}px) rotate(${turn}deg) scale(.4)`, opacity:0 }
      ], { duration:1000 + i * 80, easing:"cubic-bezier(.4,0,.3,1)" }).finished.finally(() => b.remove());
    }
  }

  addEventListener("pointerdown", e => { lastPointer = { x:e.clientX, y:e.clientY }; }, { passive:true });
  document.addEventListener("kh:added-to-cart", fly);
  new MutationObserver(refresh).observe(root, { attributes:true, attributeFilter:["data-theme", "data-motion"] });
  reduced.addEventListener("change", refresh);
  refresh();
};

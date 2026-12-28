/* ============================================================
   KRAFTOHOLICS — STARRY NIGHT
   Paints the sky, cypress, hills and village stroke by stroke,
   after Van Gogh's painting. New strokes keep landing along the
   swirls, so the paint slowly moves. Does nothing unless the
   "starry" theme is on. Styles: css/starry.css. Needs scene.js first.
============================================================ */
(function(){
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const paints = (...list) => list.map(rgb);
  // Dark to light, as they'd sit on the palette
  const SKY = paints("#152F66", "#1C4080", "#28569C", "#3B74B4", "#6A9FC8", "#A8C9D6");
  const SWIRL = paints("#1C4080", "#3B74B4", "#7FB0CC", "#C5DCD8", "#E9EFD6");
  const GLOW = paints("#FFF6C9", "#FBDD62", "#F5C437", "#EFE08E", "#BFD8B0", "#7FB3C6");
  const TREE = paints("#0B1A1C", "#142A24", "#24402C", "#41502C", "#5B4A2A");
  const HILLS = [paints("#2B5792", "#3F73AC", "#5F95C2", "#234A82"), paints("#1A3C70", "#25528A", "#163260", "#356A9E"), paints("#0F2138", "#16302F", "#234434", "#0E1C33")];

  function painting(box, o){
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    box.append(canvas);
    let w = 0, h = 0, whirls = [], moon = null, words = [], seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const pick = (list, v) => list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length)))];

    /* ---- where things are ---- */
    const hillY = (k, x) => h - [168, 118, 56][k] - [30, 22, 14][k] * Math.sin(x / [210, 170, 240][k] + k * 2 + 1) - [22, 12, 5][k] * Math.sin(x / 90 + k) - (k < 2 ? 44 * Math.pow(x / w, 2) : 0);
    const trees = () => (o.trees || []).map(([x, tall, wide]) => ({ x:x < 0 ? w + x : x, top:h - tall, half:wide / 2 }));
    function inTree(x, y, extra = 0){
      return trees().some(t => {
        const v = (y - t.top + extra) / (h - t.top + extra);
        if(v < 0) return false;
        const width = t.half * Math.pow(Math.sin(Math.min(1, v * .8 + .02) * Math.PI * .62), 1.3) * (1 + .16 * Math.sin(y / 17) + .1 * Math.sin(y / 7));
        return Math.abs(x - t.x - 7 * Math.sin(y / 46)) < width + extra;
      });
    }
    // 1 behind words, fading to 0: the paint stays dark and quiet there
    function quiet(x, y){
      let q = 0;
      for(const r of words){
        const d = Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
        q = Math.max(q, 1 - d / 90);
      }
      return q;
    }

    /* ---- which way the brush goes ---- */
    function angle(x, y){
      const a = .4 * Math.sin(x / 190 + y / 260) + .22 * Math.sin(x / 71 - y / 120);
      let vx = Math.cos(a), vy = Math.sin(a);
      for(const s of whirls){
        const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy) || 1;
        const pull = s.inner ? 6 * Math.exp(-Math.pow(Math.max(0, d - s.inner) / (s.r - s.inner), 2) * 1.6) : 5 * Math.exp(-Math.pow(d / s.r, 2) * 1.5);
        vx += pull * (-dy * s.turn - dx * (s.curl || 0)) / d;
        vy += pull * (dx * s.turn - dy * (s.curl || 0)) / d;
      }
      return Math.atan2(vy, vx);
    }
    /* ---- which paint it carries ---- */
    function color(x, y, t){
      const q = quiet(x, y);
      let c = null;
      for(const s of whirls){
        const d = Math.hypot(x - s.x, y - s.y);
        if(s.curl){
          if(d < s.r * (1.02 + rnd() * .14)){
            const arm = .5 + .5 * Math.sin(Math.atan2(y - s.y, x - s.x) * 2 * s.turn - d / s.r * 9 + t * 1.2);
            c = pick(SWIRL, arm * .8 + rnd() * .22);
          }
        } else {
          const v = (d - (s.inner || 0)) / (s.r - (s.inner || 0));
          if(v < 1 && rnd() > v * v * .9) c = pick(GLOW, s.inner ? v * .8 + .12 + .1 * Math.sin(v * 17 - t * 2) + rnd() * .12 : v * .95 + .1 * Math.sin(v * 13 - t * 2) + rnd() * .1);
        }
      }
      if(!c){
        const band = .5 + .5 * Math.sin((y + 34 * Math.sin(x / 165) + 15 * Math.sin(x / 63)) / 21 - t * .5);
        c = pick(SKY, (.1 + band * .62 + rnd() * .3) * (1 - .55 * q));
      }
      if(q > 0) c = c.map((n, i) => n + (SKY[0][i] - n) * Math.min(.8, q * .8));
      const light = (rnd() - .5) * 16;
      return c.map(n => Math.round(n + light));
    }

    function dab(x, y, len, wide, c, turn){
      const step = len / 4;
      ctx.lineCap = "round";
      ctx.lineWidth = wide;
      ctx.strokeStyle = `rgb(${c})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for(let i = 0; i < 4; i++){ const a = turn(x, y); x += Math.cos(a) * step; y += Math.sin(a) * step; ctx.lineTo(x, y); }
      ctx.stroke();
      // A thin ridge of thicker paint along some strokes
      if(rnd() > .62){ ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${c.map(n => Math.min(255, n + 46))},.55)`; ctx.stroke(); }
    }
    const inSky = (x, y) => (!o.town || y < hillY(0, x) - 8) && !inTree(x, y, 9);
    const skyDab = t => {
      const x = rnd() * (w + 30) - 15, y = rnd() * h;
      if(inSky(x, y)) dab(x, y, 13 + rnd() * 13, 4 + rnd() * 2.6, color(x, y, t), angle);
    };

    /* ---- the village ---- */
    function village(){
      const line = "#081428", y0 = x => hillY(1, x) + 26, k = w < 720 ? .8 : 1;
      const shape = (fill, pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineJoin = "round"; ctx.lineWidth = 2; ctx.strokeStyle = line; ctx.stroke(); };
      const lit = (a, b, c, d) => { ctx.fillStyle = "#FFD658"; ctx.fillRect(a, b, c, d); ctx.fillStyle = "#FFF1A8"; ctx.fillRect(a + 1, b + 1, c / 2, d / 2); };
      const at = o.town * w;
      const walls = ["#2E5A8A", "#3C6C98", "#274C78", "#4B7A9E"], roofs = ["#17305A", "#5A4A42", "#1E3D68", "#6B5340"];
      [-190, -150, -104, -60, 62, 104, 150, 196, 240, -128, -80, 84, 128, 176].forEach((dx, i) => {
        const x = at + dx * k, front = i > 8, y = y0(x) + (front ? 22 : 0), W = (26 + (i * 7) % 12) * k, H = (13 + (i * 5) % 7) * k;
        shape(walls[i % 4], [[x, y], [x, y - H], [x + W, y - H], [x + W, y]]);
        shape(roofs[i % 4], [[x - 3, y - H], [x + W * .3, y - H - 11 * k], [x + W * .78, y - H - 11 * k], [x + W + 3, y - H]]);
        if(i % 3 !== 1) lit(x + W * .22, y - H * .7, 5 * k, 6 * k);
        if(i % 2) lit(x + W * .62, y - H * .7, 5 * k, 6 * k);
      });
      const cy = y0(at) + 16;
      shape("#3C6C98", [[at - 6 * k, cy], [at - 6 * k, cy - 34 * k], [at + 34 * k, cy - 34 * k], [at + 34 * k, cy]]);
      shape("#17305A", [[at - 9 * k, cy - 32 * k], [at + 2 * k, cy - 50 * k], [at + 28 * k, cy - 50 * k], [at + 38 * k, cy - 32 * k]]);
      shape("#4B7A9E", [[at - 18 * k, cy], [at - 18 * k, cy - 58 * k], [at - 2 * k, cy - 58 * k], [at - 2 * k, cy]]);
      shape("#17305A", [[at - 21 * k, cy - 57 * k], [at - 10 * k, cy - 132 * k], [at + 1 * k, cy - 57 * k]]);
      lit(at - 13 * k, cy - 48 * k, 6 * k, 10 * k); lit(at + 7 * k, cy - 24 * k, 6 * k, 11 * k); lit(at + 20 * k, cy - 24 * k, 6 * k, 11 * k);
    }

    /* ---- the whole picture ---- */
    function paint(){
      w = box.clientWidth; h = box.clientHeight;
      if(!w || !h) return;
      const sharp = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = w * sharp; canvas.height = h * sharp;
      ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
      seed = 77;
      const home = box.getBoundingClientRect(), place = el => { const r = el.getBoundingClientRect(); return { x:r.left - home.left, y:r.top - home.top, w:r.width, h:r.height }; };
      words = (o.words || []).map(s => document.querySelector(s)).filter(Boolean).map(place).filter(r => r.w);
      whirls = o.stars(w, h).map(([x, y, r]) => ({ x, y, r, turn:1 })).filter(s => quiet(s.x, s.y) < .35);
      for(const [x, y, r, turn] of o.swirls(w, h)) whirls.push({ x, y, r, turn, curl:.22 });
      moon = o.moon && document.querySelector(o.moon);
      if(moon){ const m = place(moon); whirls.push({ x:m.x + m.w / 2, y:m.y + m.h / 2, inner:m.w / 2 - 6, r:m.w * (w < 720 ? .76 : .9), turn:1 }); }

      ctx.fillStyle = "#1A3A76";
      ctx.fillRect(0, 0, w, h);
      for(let i = w * h / 62; i > 0; i--) skyDab(0);
      if(o.town){
        HILLS.forEach((mix, k) => {
          ctx.beginPath(); ctx.moveTo(0, h);
          for(let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, hillY(k, x));
          ctx.lineTo(w, h); ctx.fillStyle = `rgb(${mix[0]})`; ctx.fill();
          const slope = (x, y) => Math.atan2(hillY(k, x + 6) - hillY(k, x - 6), 12) + .12 * Math.sin(y / 9);
          for(let i = w * 80 / 45; i > 0; i--){
            const x = rnd() * w, top = hillY(k, x), y = top + 3 + rnd() * (k === 2 ? h - top : 92);
            dab(x, y, 14 + rnd() * 16, 4 + rnd() * 3, pick(mix, rnd()), slope);
          }
          ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(8,20,40,.75)"; ctx.beginPath();
          for(let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, hillY(k, x));
          ctx.stroke();
          if(k === 1) village();
        });
      }
      for(const t of trees()){
        for(let pass = 0; pass < 2; pass++) for(let i = (h - t.top) * t.half / 9; i > 0; i--){
          const x = t.x + (rnd() - .5) * t.half * 2.6, y = t.top + rnd() * (h - t.top + 20);
          if(inTree(x, y)) dab(x, y, -(16 + rnd() * 20), 3.5 + rnd() * 3, pick(TREE, Math.pow(rnd(), pass ? 1 : 2.4)), (a, b) => Math.PI / 2 + .38 * Math.sin(b / 23 + a / 11));
        }
      }
    }

    paint();
    let redo;
    const size = new ResizeObserver(() => {
      if(!canvas.isConnected) return size.disconnect();
      if(box.clientWidth === w && box.clientHeight === h) return;
      clearTimeout(redo);
      redo = setTimeout(paint, w ? 150 : 0);
    });
    size.observe(box);
    if(o.still) return;

    // Keep painting: a few strokes at a time, only while it's on screen.
    let seen = false, last = 0, clock = 0;
    const eye = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if(seen && !was) requestAnimationFrame(tick); });
    eye.observe(box);
    function tick(now){
      if(!canvas.isConnected) return eye.disconnect();
      if(!seen) return;
      if(now - last > 45){
        clock += Math.min(.1, (now - last) / 1000);
        last = now;
        if(w) for(let i = Math.min(150, w * h / 11000); i > 0; i--) skyDab(clock);
      }
      requestAnimationFrame(tick);
    }
  }

  /* ---------------- THE THREE PICTURES ---------------- */
  function build(add, still){
    const wide = innerWidth > 900;
    const hero = document.querySelector(".hero");
    if(hero) painting(add(hero, "div", "fx st-paint", "", true), {
      still, moon:".hero-art img", words:[".hero h1", ".hero .sub", ".hero-badges", ".hero .eyebrow"], town:wide ? .64 : .55,
      trees:wide ? [[Math.max(46, (innerWidth - 1160) / 4), 500, 118], [Math.max(108, (innerWidth - 1160) / 4 + 62), 270, 70]] : [[26, 330, 74], [62, 190, 44]],
      stars:(w, h) => wide ? [[w * .955, 92, 58], [w * .57, 66, 46], [w * .3, 40, 34], [w * .985, h * .46, 44], [w * .19, h - 300, 40], [w * .9, h - 330, 40], [w * .74, h - 285, 32], [w * .53, h * .4, 30]]
        : [[w * .1, 46, 34], [w * .92, 60, 40], [w * .88, h - 300, 34], [w * .3, h - 290, 26]],
      swirls:(w, h) => wide ? [[w * .47, h - 282, 92, -1], [w * .47 + 134, h - 258, 58, 1]] : [[w * .56, h - 280, 62, -1]]
    });
    const contact = document.querySelector(".contact");
    if(contact) painting(add(contact, "div", "fx st-paint", "", true), {
      still, words:[".contact .section-head", ".contact-form", ".contact-info"],
      stars:(w, h) => [[w * .93, 90, 60], [w * .72, 60, 40], [w * .97, h * .52, 44], [w * .82, h - 70, 40], [w * .03, h * .3, 34], [w * .05, h - 60, 44]],
      swirls:(w, h) => wide ? [[w * .8, h * .3, 88, -1], [w * .8 - 130, h * .24, 52, 1]] : []
    });

    const { band, footer } = khBand(add, "fx st-band");
    painting(add(band, "div", "fx st-paint", "", true), {
      still, words:footer ? [".newsletter > .wrap"] : [], town:wide ? .3 : .42,
      trees:wide ? [[-90, 330, 104], [-150, 200, 62]] : [[-34, 230, 60]],
      stars:(w, h) => [[w * .06, h - 270, 40], [w * .48, h - 250, 36], [w * .7, h - 262, 44], [w * .88, 50, 34]],
      swirls:(w, h) => wide ? [[w * .58, h - 246, 58, -1]] : []
    });
  }
  khScene({ theme:"starry", build, burst:{ className:"st-burst", html:"<i></i>" } });
})();

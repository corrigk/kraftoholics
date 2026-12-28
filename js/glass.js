/* ============================================================
   KRAFTOHOLICS — STAINED GLASS
   Draws the rose window, frieze, chapel windows and candles.
   Does nothing unless the "glass" theme is on.
   Styles: css/glass.css. Needs scene.js first.
============================================================ */
(function(){
  const RUBY = "#B3263F", BLUE = "#2F56B0", GOLD = "#E8B23C", GREEN = "#1F8460", VIOLET = "#7443A0", SKY = "#5FA8DB", ROSE = "#E2799A";
  const LEAD = "#251B30";
  const polar = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map(n => n.toFixed(1)).join(" ");
  let n = 0;
  const pane = (d, color, extra = "") => `<path class="sg-pane" ${extra} fill="${color}" style="--t:${(2.5 + (n * 7 % 11) * .4).toFixed(1)}s;--d:-${(n++ * 13 % 17 * .4).toFixed(1)}s" d="${d}"/>`;
  const disc = r => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;

  /* ---------------- ROSE WINDOW ---------------- */
  function rose(){
    let g = `<circle r="294" fill="url(#sgSky)" stroke="none"/>`;
    for(let i = 0; i < 12; i++){
      const a = i * 30, at = `transform="rotate(${a})"`, odd = i % 2;
      // Petals round the logo, split down the middle
      g += pane(`M${polar(172, -14)}L${polar(212, -13)}Q${polar(246, -9)} ${polar(250, 0)}L${polar(172, 0)}Z`, odd ? BLUE : RUBY, at);
      g += pane(`M${polar(172, 14)}L${polar(212, 13)}Q${polar(246, 9)} ${polar(250, 0)}L${polar(172, 0)}Z`, odd ? SKY : ROSE, at);
      g += pane(`M${polar(186, 0)}L${polar(204, 3.500)}L${polar(224, 0)}L${polar(204, -3.500)}Z`, GOLD, at);
      // Between them: a round light and two corners
      const mid = `transform="rotate(${a + 15})"`;
      g += `<g ${mid}><g transform="translate(0 -254)">${pane(disc(25), odd ? GREEN : VIOLET)}${[0,90,180,270].map(q => pane("M0 0C-9 -7 -9 -17 0 -20C9 -17 9 -7 0 0Z", GOLD, `transform="rotate(${q})"`)).join("")}</g></g>`;
      g += pane(`M${polar(258, 3)}A258 258 0 0 0 ${polar(258, -3)}L${polar(288, -10)}A288 288 0 0 1 ${polar(288, 10)}Z`, odd ? VIOLET : GREEN, at);
      g += pane(`M${polar(216, 15)}L${polar(180, 12)}L${polar(174, 15)}L${polar(180, 18)}Z`, SKY, at);
    }
    const glare = `<g fill="#fff" stroke="none"><path opacity=".3" d="M-262 -80C-240 -170 -170 -240 -80 -266L-40 -274C-150 -230 -228 -150 -262 -40Z"/><path opacity=".18" d="M96 262C176 236 236 176 262 96L270 60C248 160 176 236 70 270Z"/></g>`;
    return `<svg viewBox="-300 -300 600 600"><defs><radialGradient id="sgSky"><stop offset=".5" stop-color="#FFFDF0" stop-opacity=".95"/><stop offset=".8" stop-color="#EAF4FB" stop-opacity=".6"/><stop offset="1" stop-color="#D5E6F5" stop-opacity=".45"/></radialGradient></defs><g stroke="${LEAD}" stroke-width="3.200" stroke-linejoin="round">${g}<circle r="292" fill="none" stroke="#8C7A5C" stroke-width="7"/><circle r="296.500" fill="none" stroke-width="3"/></g>${glare}</svg>`;
  }

  /* ---------------- FRIEZE ---------------- */
  let ids = 0;
  function frieze(){
    const id = `sgFrieze${ids++}`;
    const p = (d, c) => `<path fill="${c}" fill-opacity=".6" d="${d}"/>`;
    return `<svg><defs><pattern id="${id}" width="168" height="56" patternUnits="userSpaceOnUse"><g stroke="${LEAD}" stroke-width="3" stroke-linejoin="round">`
      + p("M0 0H42L0 28Z", BLUE) + p("M42 0H84V28Z", SKY) + p("M0 28L42 56H0Z", GREEN) + p("M42 56L84 28V56Z", BLUE)
      + p("M84 0H126L84 28Z", VIOLET) + p("M126 0H168V28Z", RUBY) + p("M84 28L126 56H84Z", RUBY) + p("M126 56L168 28V56Z", GREEN)
      + p("M42 0L84 28L42 56L0 28Z", RUBY) + p("M126 0L168 28L126 56L84 28Z", BLUE)
      + `<g transform="translate(42 28)">${p(disc(13), GOLD)}<path fill="none" stroke-width="2.500" d="M0 -9V9M-6 -3H6"/></g><g transform="translate(126 28)">${[0,90,180,270].map(a => `<path transform="rotate(${a})" fill="${GOLD}" d="M0 0C-8 -5 -8 -15 0 -18C8 -15 8 -5 0 0Z"/>`).join("")}</g>`
      + `</g></pattern></defs><rect width="100%" height="56" fill="url(#${id})"/></svg>`;
  }

  /* ---------------- CHAPEL WINDOWS AND CANDLES ---------------- */
  function lancet(a, b, c, k){
    const id = `sgArch${k}`;
    let rows = "";
    for(let y = 0; y < 8; y++) for(let x = 0; x < 2; x++){
      const X = x * 60 + 10, Y = y * 42 + 8, col = [a, b, c, GOLD];
      rows += pane(`M${X} ${Y}H${X + 60}L${X + 30} ${Y + 21}Z`, col[(x + y) % 4]) + pane(`M${X} ${Y + 42}H${X + 60}L${X + 30} ${Y + 21}Z`, col[(x + y + 1) % 4])
        + pane(`M${X} ${Y}V${Y + 42}L${X + 30} ${Y + 21}Z`, col[(x + y + 2) % 4]) + pane(`M${X + 60} ${Y}V${Y + 42}L${X + 30} ${Y + 21}Z`, col[(x + y + 3) % 4]);
    }
    const arch = "M10 344V120C10 70 40 26 70 6C100 26 130 70 130 120V344Z";
    return `<svg viewBox="0 0 140 350"><clipPath id="${id}"><path d="${arch}"/></clipPath><g clip-path="url(#${id})" stroke="${LEAD}" stroke-width="3">${rows}<circle cx="70" cy="110" r="34" fill="${GOLD}"/><path fill="${a}" d="M64 86H76V102H92V114H76V136H64V114H48V102H64Z"/></g><path d="${arch}" fill="none" stroke="#B9A98A" stroke-width="6"/></svg>`;
  }
  function candle(i){
    const cup = [RUBY, BLUE, GOLD, GREEN, VIOLET][i * 3 % 5], h = 42 + i * 17 % 26, w = 30;
    return `<svg width="${w}" height="${h + 34}" viewBox="0 0 ${w} ${h + 34}"><g class="sg-flame" style="--t:${1.3 + i * 7 % 9 * .17}s;--d:-${i * 5 % 7 * .4}s"><circle cx="15" cy="18" r="17" fill="#FFC965" opacity=".22"/><path fill="#FFB43C" d="M15 2C22 13 24 20 21 27C19 32 11 32 9 27C6 20 9 12 15 2Z"/><path fill="#FFF3C4" d="M15 14C19 20 19 25 17.500 28H12.500C11 25 11 20 15 14Z"/></g><path stroke="#3B2A1C" stroke-width="1.600" d="M15 28V36"/><path fill="#FFF6E0" d="M5 35H25V46H5Z"/><path fill="${cup}" fill-opacity=".62" stroke="#1A1230" stroke-width="1.500" d="M2 42H28L26 ${h + 33}H4Z"/><path fill="#fff" opacity=".35" d="M6 47H9L9.500 ${h + 26}H7Z"/></svg>`;
  }

  /* ---------------- BUILDING THE SCENE ---------------- */
  function build(add, still){
    n = 0;
    const art = document.querySelector(".hero-art");
    if(art) add(art, "div", "fx sg-rose", rose(), true);
    const hero = document.querySelector(".hero");
    if(hero) add(hero, "div", "fx sg-beams", [["rgba(179,38,63,.3)", -24, 13], ["rgba(232,178,60,.42)", -12, 17], ["rgba(47,86,176,.3)", 0, 15], ["rgba(31,132,96,.26)", -36, 19]].map(([c, a, t]) => `<i style="--c:${c};--a:${a}deg;--t:${t}s"></i>`).join(""));
    const banner = document.querySelector(".impact-banner");
    if(banner) add(banner, "div", "fx sg-frieze", frieze(), true);
    const contact = document.querySelector(".contact");
    if(contact) add(contact, "div", "fx sg-lancets", [[RUBY, BLUE, SKY], [BLUE, VIOLET, GREEN], [VIOLET, RUBY, ROSE], [GREEN, BLUE, SKY], [RUBY, VIOLET, BLUE]].map((c, i) => lancet(...c, i)).join(""), true);

    const { band, footer } = khBand(add, "fx sg-band");
    add(band, "div", "fx sg-frieze", frieze(), true);
    add(band, "div", "fx sg-candles", Array.from({ length:15 }, (_, i) => candle(i)).join(""));

    if(!still){
      const colors = [GOLD, GOLD, "#F4D58A", ROSE, SKY];
      add(document.body, "div", "fx", Array.from({ length:innerWidth < 720 ? 12 : 26 }, (_, i) => {
        const s = 3 + Math.random() * 5;
        return `<i style="--c:${colors[i % 5]};left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;--x:${Math.random() * 120 - 60}px;--y:${Math.random() * 160 - 80}px;--t:${7 + Math.random() * 9}s;--d:-${Math.random() * 14}s"></i>`;
      }).join("")).id = "sg-dust";
    }
  }
  const SHARDS = [RUBY, BLUE, GOLD, GREEN, VIOLET, SKY];
  khScene({ theme:"glass", build, burst:{ className:"sg-burst", html:i => `<i class="sg-shard" style="display:block;width:100%;height:100%;background:${SHARDS[i % 6]}"></i>` } });
})();

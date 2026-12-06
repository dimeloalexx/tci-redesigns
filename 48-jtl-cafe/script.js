/* Kofta TCI concept (#48, formerly JTL Cafe).
   1. The box: the first screen is a kraft takeout box. Its lid, sealed with the Kofta sticker and labelled
      in marker, lifts off to show the food. "Open the next box" lands a new lid, writes the next
      dish on it and lifts it again. Works with CSS classes alone, so it never depends on GSAP.
   2. Build your order: dish, size, side, extra, how many and pick-up time from Celia's own menu;
      shows the total and writes the WhatsApp message to her. Without script, the button still opens WhatsApp.
   3. Motion (GSAP + ScrollTrigger + SplitText), skipped when the visitor prefers reduced motion. */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* 1. The box */
  const stage = document.querySelector(".box-stage");
  if (stage) {
    const boxes = JSON.parse(stage.dataset.boxes);
    const sizes = JSON.parse(stage.dataset.sizes);
    const box = stage.querySelector(".box");
    const food = stage.querySelector(".box-food");
    const lid = stage.querySelector(".lid");
    const lname = lid.querySelector(".lid-name");
    const lprice = lid.querySelector(".lid-price");
    const cname = stage.querySelector(".box-name");
    const cprice = stage.querySelector(".box-price");
    const orderA = stage.querySelector(".box-order");
    const next = stage.querySelector(".box-next");
    let i = 0;
    let busy = false;
    const srcset = n => sizes[n].map(w => `img/${n}-${w}.webp ${w}w`).join(", ");
    const src = n => `img/${n}-${sizes[n][Math.min(1, sizes[n].length - 1)]}.webp`;
    const preload = n => { const im = new Image(); im.sizes = food.sizes; im.srcset = srcset(n); im.src = src(n); };
    const caption = b => { cname.textContent = b.name; cprice.textContent = b.price; orderA.href = b.order; };
    const swap = b => { food.srcset = srcset(b.img); food.src = src(b.img); food.alt = b.alt; };
    const lift = () => lid.classList.add("is-off");

    preload(boxes[1].img);
    if (reduce) lift(); else setTimeout(lift, 1100);

    async function open() {
      if (busy) return;
      busy = true;
      i = (i + 1) % boxes.length;
      const b = boxes[i];
      if (reduce) {
        food.classList.add("is-swap");
        await wait(60);
        swap(b);
        caption(b);
        food.classList.remove("is-swap");
        busy = false;
        preload(boxes[(i + 1) % boxes.length].img);
        return;
      }
      lname.textContent = b.name;
      lprice.textContent = b.price;
      lid.classList.remove("is-write");
      lid.classList.add("is-blank", "is-in");
      lid.classList.remove("is-off");
      void lid.offsetWidth;
      lid.classList.remove("is-in");
      await wait(720);
      swap(b);
      lid.classList.add("is-write");
      lid.classList.remove("is-blank");
      await Promise.all([food.decode ? food.decode().catch(() => {}) : null, wait(900)]);
      lift();
      caption(b);
      await wait(650);
      busy = false;
      preload(boxes[(i + 1) % boxes.length].img);
    }
    next.addEventListener("click", open);
    box.addEventListener("click", open);
  }

  /* 2. Build your order */
  const form = document.querySelector(".ticket[data-order]");
  if (form) {
    const D = JSON.parse(form.dataset.order);
    const $ = q => form.querySelector(q);
    const sel = $(".o-dish"), sizeSet = $(".o-size"), sideSet = $(".o-side"), withP = $(".o-with");
    const extra = $(".o-extra"), extraBox = extra.querySelector("input"), extraTxt = extra.querySelector("span");
    const nOut = $(".o-n"), minus = $(".o-minus"), plus = $(".o-plus"), time = $(".o-time");
    const line = $(".o-line"), total = $(".o-total"), send = $(".o-send");
    let n = 1;
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    const chips = (set, name, opts) => {
      const box = set.querySelector(".o-chips");
      box.textContent = "";
      opts.forEach((o, k) => {
        const lab = document.createElement("label");
        lab.className = "o-chip";
        const inp = document.createElement("input");
        inp.type = "radio"; inp.name = name; inp.value = k; inp.checked = k === 0;
        const sp = document.createElement("span");
        sp.textContent = o;
        lab.append(inp, sp);
        box.append(lab);
      });
      set.hidden = !opts.length;
    };
    const picked = set => { const c = set.querySelector("input:checked"); return c ? +c.value : 0; };
    const clock = v => {
      if (!v) return "";
      let [h, m] = v.split(":").map(Number);
      const ap = h >= 12 ? "p.m." : "a.m.";
      h = h % 12 || 12;
      return `${h}:${String(m).padStart(2, "0")} ${ap}`;
    };
    function update() {
      const d = D.dishes[sel.value];
      let price = d.p || 0, desc = d.n;
      if (d.size) { const z = d.size[picked(sizeSet)]; price = z[1]; desc += ` (${z[0].toLowerCase()})`; }
      if (d.side) desc += `, with ${d.side[picked(sideSet)]}`;
      else if (d.with) desc += `, with ${d.with}`;
      if (d.extra && extraBox.checked) { price += d.extra[1]; desc += `, plus ${d.extra[0].replace(/^add /i, "").toLowerCase()}`; }
      const sum = price * n;
      const when = clock(time.value);
      line.textContent = `${n} × ${desc}`;
      total.textContent = `$${sum}`;
      nOut.textContent = n;
      minus.disabled = n <= 1;
      plus.disabled = n >= 20;
      const msg = `${D.hi}I'd like to order ${n} × ${desc}. ${when ? `I'll pick it up at ${when}` : "I'll pick it up as soon as it's ready."} Total $${sum}.`;
      send.href = `https://wa.me/${D.phone}?text=${encodeURIComponent(msg)}`;
    }
    function setDish() {
      const d = D.dishes[sel.value];
      chips(sizeSet, "o-size", d.size ? d.size.map(([l, p]) => `${l} $${p}`) : []);
      chips(sideSet, "o-side", d.side ? d.side.map(cap) : []);
      withP.hidden = !d.with;
      if (d.with) withP.textContent = `Comes with ${d.with}.`;
      extra.hidden = !d.extra;
      extraBox.checked = false;
      if (d.extra) extraTxt.textContent = `${d.extra[0]} (+$${d.extra[1]})`;
      update();
    }
    sel.addEventListener("change", setDish);
    form.addEventListener("change", e => { if (e.target !== sel) update(); });
    time.addEventListener("input", update);
    minus.addEventListener("click", () => { if (n > 1) { n -= 1; update(); } });
    plus.addEventListener("click", () => { if (n < 20) { n += 1; update(); } });
    setDish();
  }

  /* 3. Motion */
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  // First screen: the headline rises out of its lines, then the rest follows
  const h = document.querySelector(".hero-h, .pg-head h1");
  if (h && window.SplitText) {
    gsap.set(h, { autoAlpha: 0 });
    const go = () => {
      const st = SplitText.create(h, { type: "lines", mask: "lines" });
      gsap.set(h, { autoAlpha: 1 });
      gsap.from(st.lines, { yPercent: 110, duration: .95, ease: "power4.out", stagger: .12 });
    };
    Promise.race([document.fonts.ready, wait(1500)]).then(go);
  }
  gsap.from(".hero .lead, .hero .btns, .facts li, .pg-head .lead, .pg-head .btns, .jump a, .addr", { y: 22, autoAlpha: 0, duration: .7, ease: "power3.out", stagger: .07, delay: .3 });
  gsap.from(".box", { y: 46, rotation: -3, autoAlpha: 0, duration: 1, ease: "power3.out", delay: .05 });
  gsap.from(".box-cap", { y: 18, autoAlpha: 0, duration: .7, ease: "power3.out", delay: .55 });
  gsap.from(".pg-badge", { y: 40, rotation: 40, scale: .8, autoAlpha: 0, duration: 1.1, ease: "back.out(1.4)", delay: .2 });

  // Every section's parts come in as it arrives: heading, text, then pictures
  const parts = gsap.utils.toArray(".sec-head > *, .spread .sp, .order-copy > *, .order-facts li, .ticket, .chef-copy > *, .rate > *, .where > *, .grp-list h2, .grp-note, .grp li, .grp-pic, .sides h3, .spot li, .map, .hr-card, .reach li, .wait-grid .sp, .more, .foot > *");
  gsap.set(parts, { autoAlpha: 0, y: 28 });
  ScrollTrigger.batch(parts, {
    start: "top 90%",
    once: true,
    onEnter: els => gsap.to(els, { autoAlpha: 1, y: 0, duration: .75, ease: "power3.out", stagger: .075, overwrite: true }),
  });

  // Marker labels write themselves on
  gsap.utils.toArray(".tag").forEach(t => gsap.fromTo(t, { clipPath: "inset(0 100% 0 0)" }, {
    clipPath: "inset(0 0% 0 0)", duration: .8, ease: "steps(12)", delay: .35,
    scrollTrigger: { trigger: t, start: "top 95%", once: true },
  }));

  // Photos settle as they come up
  gsap.utils.toArray(".sp img, .chef-pic img, .grp-pic img").forEach(im => gsap.fromTo(im, { scale: 1.12 }, {
    scale: 1, ease: "none", scrollTrigger: { trigger: im, start: "top bottom", end: "center 55%", scrub: .6 },
  }));

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

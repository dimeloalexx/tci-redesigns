/* JTL Cafe concept (#48).
   1. The box: the first screen is a JTL kraft box. Its lid, sealed with the JTL sticker and labelled
      in marker, lifts off to show the food. "Open the next box" lands a new lid, writes the next
      dish on it and lifts it again. Works with CSS classes alone, so it never depends on GSAP.
   2. Lobster season: counts the real days left (Aug 1 - Mar 31) in Turks and Caicos time.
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

  /* 2. Lobster season, in Turks and Caicos time */
  const lob = document.querySelector("[data-lobster]");
  if (lob) {
    const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Grand_Turk", year: "numeric", month: "2-digit", day: "2-digit" })
      .format(new Date()).split("-").map(Number);
    const [y, m, d] = ymd;
    const today = Date.UTC(y, m - 1, d);
    const DAY = 864e5;
    const num = lob.querySelector("[data-num]");
    const unit = lob.querySelector(".lob-unit");
    const head = lob.querySelector(".lob-h");
    const btn = lob.querySelector(".pill");
    if (m >= 8 || m <= 3) {
      const end = Date.UTC(m >= 8 ? y + 1 : y, 2, 31);
      const left = Math.round((end - today) / DAY);
      num.textContent = left;
      if (left === 0) unit.textContent = "Last day of the season for the Crack Lobster Burger";
      else if (left === 1) unit.textContent = "day left to get the Crack Lobster Burger";
    } else {
      const back = Date.UTC(y, 7, 1);
      num.textContent = Math.round((back - today) / DAY);
      head.textContent = "Lobster's back August 1";
      unit.textContent = "days until the Crack Lobster Burger is back";
      btn.href = "menu.html";
      btn.querySelector("span").textContent = "See what's on now";
    }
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
  gsap.from(".pg-board, .pg-plate", { y: 50, rotation: 8, autoAlpha: 0, duration: 1.1, ease: "power3.out", delay: .2 });

  // Every section's parts come in as it arrives: heading, text, then pictures
  const parts = gsap.utils.toArray(".sec-head > *, .spread .sp, .lob-copy > *, .days-h, .day, .chef-copy > *, .rate > *, .where > *, .grp-list h2, .grp-note, .grp li, .grp-pic, .pl, .plan-grid > *, .spot li, .map, .hr-card, .reach li, .cr li, .more, .foot > *");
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
  gsap.utils.toArray(".sp img, .chef-pic img, .grp-pic img, .pl img").forEach(im => gsap.fromTo(im, { scale: 1.12 }, {
    scale: 1, ease: "none", scrollTrigger: { trigger: im, start: "top bottom", end: "center 55%", scrub: .6 },
  }));

  // The board swings into place, and the days left roll up
  const board = document.querySelector(".lob-board");
  if (board) gsap.fromTo(board, { rotation: 9, y: 70 }, { rotation: 2.5, y: 0, ease: "none", scrollTrigger: { trigger: board, start: "top bottom", end: "center center", scrub: .7 } });
  const num = document.querySelector("[data-num]");
  if (num) {
    const target = parseInt(num.textContent, 10) || 0;
    const o = { v: 0 };
    num.textContent = "0";
    gsap.to(o, { v: target, duration: 1.8, ease: "power2.out", scrollTrigger: { trigger: num, start: "top 88%", once: true }, onUpdate: () => { num.textContent = Math.round(o.v); } });
  }
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

// Rj's concept (#49). The hero photo tile, "What's for dinner?" (pours the glass and fills the WhatsApp
// message), the clock in Grace Bay, the walk from your resort, the set-a-bottle-aside form, and the entrances.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WA = "https://wa.me/16493316721?text=";

  // ---- hero: one photo tile, four photos, the colour field follows the photo
  const fig = $("[data-slides]");
  if (fig) {
    const slides = JSON.parse(fig.dataset.slides);
    const imgs = $$(".tile img", fig);
    const dots = $$(".dots button", fig);
    const stage = fig.closest(".stage");
    const nameEl = $("[data-cap-name]", fig), factEl = $("[data-cap-fact]", fig);
    let at = 0, timer = 0, paused = false;
    const show = (i) => {
      at = (i + slides.length) % slides.length;
      imgs.forEach((im, k) => im.classList.toggle("on", k === at));
      dots.forEach((d, k) => d.setAttribute("aria-pressed", k === at ? "true" : "false"));
      stage.style.setProperty("--stage", slides[at].bg);
      nameEl.textContent = slides[at].name;
      factEl.textContent = slides[at].fact;
    };
    const run = () => { clearInterval(timer); if (!still && !paused) timer = setInterval(() => show(at + 1), 4800); };
    dots.forEach((d, k) => d.addEventListener("click", () => { show(k); run(); }));
    stage.addEventListener("pointerenter", () => { paused = true; run(); });
    stage.addEventListener("pointerleave", () => { paused = false; run(); });
    stage.addEventListener("focusin", () => { paused = true; run(); });
    stage.addEventListener("focusout", () => { paused = false; run(); });
    document.addEventListener("visibilitychange", () => { paused = document.hidden; run(); });
    run();
  }

  // ---- what's for dinner: the glass on the disc pours the matching wine
  const pair = $("[data-pairs]");
  if (pair) {
    const data = JSON.parse(pair.dataset.pairs);
    const glasses = $$(".disc .glass", pair);
    const kindOf = (g) => [...g.classList].find((c) => c.startsWith("glass-")).slice(6);
    const kind = $("[data-pick-kind]", pair), wine = $("[data-pick-wine]", pair), serve = $("[data-pick-serve]", pair), link = $("[data-pick-wa]", pair);
    let done = 0;
    const pour = (id) => {
      const d = data[id];
      if (!d) return;
      pair.style.setProperty("--wine", d.wine);
      pair.style.setProperty("--disc", d.disc);
      kind.textContent = d.label;
      wine.textContent = d.pour;
      serve.textContent = d.serve;
      link.href = d.wa;
      const g = glasses.find((x) => kindOf(x) === d.kind);
      glasses.forEach((x) => x.classList.toggle("on", x === g));
      if (still) { g.style.setProperty("--fill", d.fill); return; }
      pair.classList.remove("pouring");
      g.style.setProperty("--fill", 0);
      void g.getBoundingClientRect();
      pair.classList.add("pouring");
      g.style.setProperty("--fill", d.fill);
      clearTimeout(done);
      done = setTimeout(() => pair.classList.remove("pouring"), 1700);
    };
    $$('input[name="dinner"]', pair).forEach((r) => r.addEventListener("change", () => pour(r.value)));
    // the first pour happens when the section comes into view
    const first = $('input[name="dinner"]:checked', pair);
    if (first && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); pour(first.value); } }, { threshold: .35 });
      io.observe($(".disc", pair));
    }
  }

  // ---- the time in Grace Bay, in the footer
  const clock = $$("[data-clock]");
  if (clock.length) {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Grand_Turk", hour: "numeric", minute: "2-digit" });
    const tick = () => { const t = fmt.format(new Date()).replace("AM", "am").replace("PM", "pm"); clock.forEach((c) => (c.textContent = t)); };
    tick();
    setInterval(tick, 20000);
  }

  // ---- staying nearby: minutes on foot from the resort you pick
  const sel = $("[data-walk]");
  if (sel) {
    const min = $("[data-walk-min]"), note = $("[data-walk-note]"), btn = $("[data-walk-wa]");
    const upd = () => {
      const m = +sel.value, name = sel.options[sel.selectedIndex].text;
      min.textContent = m;
      note.textContent = m > 20 ? "A long walk in the heat. A taxi takes about five minutes." : "An estimate along the road, at an easy pace.";
      btn.href = WA + encodeURIComponent(`Hi Rj's! I'm staying at ${name}. Could you set aside a bottle for me? `);
    };
    sel.addEventListener("change", upd);
    upd();
  }

  // ---- set a bottle aside: the form writes the WhatsApp message
  const form = $("[data-coupon]");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = (n) => (form.elements[n].value || "").trim();
      let msg = "Hi Rj's! Could you set a bottle aside for me?";
      if (v("what")) msg += `\nWhat: ${v("what")}`;
      if (v("when")) msg += `\nI'll come by: ${v("when")}`;
      if (v("where")) msg += `\nI'm staying at: ${v("where")}`;
      if (v("name")) msg += `\nName: ${v("name")}`;
      window.open(WA + encodeURIComponent(msg), "_blank", "noopener");
    });
  }

  // ---- entrances: each block rises once; a jump far down shows what was passed at once
  const rise = $$("[data-rise]");
  const showAll = () => rise.forEach((el) => { el.style.opacity = 1; el.style.transform = "none"; });
  if (still || !window.gsap || !window.ScrollTrigger) { showAll(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.batch(rise, {
    // as soon as any part is on screen, so nothing on the first screen waits for a scroll
    start: "top bottom",
    once: true,
    onEnter: (els) => {
      const past = els.filter((el) => el.getBoundingClientRect().bottom <= 0);
      const seen = els.filter((el) => el.getBoundingClientRect().bottom > 0);
      if (past.length) gsap.set(past, { opacity: 1, y: 0, overwrite: true });
      if (seen.length) gsap.to(seen, { opacity: 1, y: 0, duration: .8, ease: "power2.out", stagger: Math.min(.08, .6 / seen.length), overwrite: true });
    },
  });
  // the photo in the last step and the one on the card drift slowly as they pass
  $$(".step:last-of-type .step-tile img, .card figure img").forEach((im) => {
    gsap.fromTo(im, { scale: 1.12, yPercent: -4 }, { scale: 1, yPercent: 4, ease: "none", scrollTrigger: { trigger: im, start: "top bottom", end: "bottom top", scrub: true } });
  });
})();

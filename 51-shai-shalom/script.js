// Shai Shalom concept (#51). "Read the other side" (pick a pendant, turn it over with the button, a tap or a
// sideways swipe, and read what the visible face says), the set-aside bar that writes the WhatsApp message,
// and the entrances.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WA = "https://wa.me/16494325036?text=";

  // ---- read the other side
  const turn = $("[data-turn]");
  if (turn) {
    const data = JSON.parse(turn.dataset.turn);
    const coin = $("[data-coin]", turn), inner = $("[data-coin-inner]", turn), btn = $("[data-turn-btn]", turn);
    const side = $("[data-side]", turn), says = $("[data-says]", turn), chain = $("[data-chain]", turn), wa = $("[data-turn-wa]", turn);
    let key = ($('input[name="pendant"]:checked', turn) || {}).value || Object.keys(data)[0];
    let rot = 0, showing = "front", fade = 0;
    const setRot = (deg) => { rot = deg; inner.style.setProperty("--rot", deg + "deg"); };
    const faceOf = (deg) => (Math.abs(Math.round(deg / 180)) % 2 ? "back" : "front");
    const read = (force) => {
      const now = faceOf(rot);
      if (now === showing && !force) return;
      showing = now;
      btn.setAttribute("aria-pressed", now === "back" ? "true" : "false");
      const d = data[key];
      const put = () => {
        side.textContent = now === "back" ? "On the back" : "On the front";
        says.innerHTML = d[now];
        chain.innerHTML = `<span class="nw">${d.chain}</span>, <span class="nw">gold-plated</span> steel`;
        wa.href = d.wa;
        says.classList.remove("swap");
      };
      clearTimeout(fade);
      if (still) return put();
      says.classList.add("swap");
      fade = setTimeout(put, 220);
    };
    const flip = () => { setRot(Math.round(rot / 180) * 180 + 180); read(); };
    btn.addEventListener("click", flip);

    $$('input[name="pendant"]', turn).forEach((r) => r.addEventListener("change", () => {
      key = r.value;
      $$(".coin-faces", turn).forEach((f) => (f.hidden = f.dataset.key !== key));
      setRot(0);
      read(true);
    }));

    // a sideways swipe or drag turns it; a tap without moving turns it too
    let startX = 0, startRot = 0, moved = false, down = false;
    coin.addEventListener("pointerdown", (e) => {
      down = true; moved = false; startX = e.clientX; startRot = Math.round(rot / 180) * 180;
      coin.setPointerCapture(e.pointerId);
    });
    coin.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true;
      coin.classList.add("dragging");
      setRot(startRot + dx * 0.75);
      read();
    });
    const end = () => {
      if (!down) return;
      down = false;
      coin.classList.remove("dragging");
      if (!moved) { flip(); return; }
      setRot(Math.round(rot / 180) * 180);
      read();
    };
    coin.addEventListener("pointerup", end);
    coin.addEventListener("pointercancel", end);

    // the first time it comes into view, it turns over once by itself to show there is a back
    if (!still && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((x) => x.isIntersecting)) return;
        io.disconnect();
        setTimeout(() => { if (rot === 0) flip(); }, 700);
      }, { threshold: .6 });
      io.observe(coin);
    }
  }

  // ---- set one aside: the bar writes the WhatsApp message
  $$("[data-aside]").forEach((form) => form.addEventListener("submit", (e) => {
    e.preventDefault();
    const who = (form.elements.who.value || "").trim();
    const piece = form.elements.piece.value;
    let msg = "Hi Shai!";
    if (who) msg += ` My name is ${who}.`;
    if (piece === "something") msg += " Could you help me choose a piece and set it aside for me at Sip n Surf?";
    else if (piece) msg += ` Could you set aside the ${piece} for me at Sip n Surf?`;
    else msg += " Could you set a piece aside for me at Sip n Surf?";
    window.open(WA + encodeURIComponent(msg), "_blank", "noopener");
  }));

  // ---- entrances: each block rises once; a jump far down shows what was passed at once
  const rise = $$("[data-rise]");
  const showAll = () => rise.forEach((el) => { el.style.opacity = 1; el.style.transform = "none"; });
  if (still || !window.gsap || !window.ScrollTrigger) { showAll(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.batch(rise, {
    start: "top bottom",
    once: true,
    onEnter: (els) => {
      const past = els.filter((el) => el.getBoundingClientRect().bottom <= 0);
      const seen = els.filter((el) => el.getBoundingClientRect().bottom > 0);
      if (past.length) gsap.set(past, { opacity: 1, y: 0, overwrite: true });
      if (seen.length) gsap.to(seen, { opacity: 1, y: 0, duration: .8, ease: "power2.out", stagger: Math.min(.08, .6 / seen.length), overwrite: true });
    },
  });
  // the hero piece settles as the page scrolls; the showcase pieces drift past
  const hero = $(".hero-img");
  if (hero) gsap.fromTo(hero, { scale: 1 }, { scale: 1.1, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  $$(".show-img").forEach((im) => {
    gsap.fromTo(im, { yPercent: -4 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: im.closest(".show-panel"), start: "top bottom", end: "bottom top", scrub: true } });
  });
  // safety net: anything still hidden after 2.5 s is shown
  setTimeout(() => rise.forEach((el) => { if (getComputedStyle(el).opacity === "0" && el.getBoundingClientRect().top < innerHeight) gsap.to(el, { opacity: 1, y: 0, duration: .4 }); }), 2500);
})();

// Lume Car Rental concept (#52). Everything here adds to a page that already reads and works without it.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------------------------------------------------------------- the rates: 1 or 2 days $65, 3 to 6 days $55, a week or more $50
  const tierOf = (d) => (d <= 2 ? 1 : d <= 6 ? 2 : 3);
  const RATE = { 1: 65, 2: 55, 3: 50 };
  const daysWord = (d) => `${d} ${d === 1 ? "day" : "days"}`;

  // ---------------------------------------------------------------- hero: the price stays, the cars take turns under it
  // Scrolling picks the car; the car then drives on or off by itself (nothing is tied frame by frame to the wheel).
  const hero = $("[data-hero]");
  if (hero) {
    const stage = $(".hero-stage", hero);
    const cars = $$(".car-panel", hero);
    let active = 0;
    const show = (i) => {
      if (i === active) return;
      cars.forEach((c, k) => {
        c.classList.remove("intro");
        c.classList.toggle("on", k === i);
        c.classList.toggle("gone", k < i);
      });
      stage.style.setProperty("--stage", cars[i].dataset.stage);
      stage.dataset.tone = cars[i].dataset.tone;
      active = i;
    };
    let ticking = false;
    const pick = () => {
      ticking = false;
      const run = hero.offsetHeight - stage.offsetHeight;
      if (run <= 0) return;
      const top = parseFloat(getComputedStyle(stage).top) || 0;
      const p = Math.min(1, Math.max(0, (top - hero.getBoundingClientRect().top) / run));
      show(Math.min(cars.length - 1, Math.floor(p * cars.length * 1.15)));
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });
    addEventListener("resize", pick);
    pick();
  }

  // ---------------------------------------------------------------- the floating Book button steps aside where booking is already on screen
  const fab = $(".fab");
  if (fab && "IntersectionObserver" in window) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      fab.classList.toggle("away", seen.size > 0);
    });
    $$(".cta, .foot").forEach((el) => io.observe(el));
  }

  // ---------------------------------------------------------------- home: the day stepper lights the tile that applies
  const stepper = $("[data-days]");
  if (stepper) {
    let days = 3;
    const out = $("[data-days-out]");
    const total = $("[data-days-total]");
    const tiles = $$(".tile[data-tier]");
    const show = () => {
      const t = tierOf(days);
      out.textContent = daysWord(days);
      total.innerHTML = `${daysWord(days)} at $${RATE[t]} a day: <b>$${days * RATE[t]}</b>`;
      tiles.forEach((el) => el.classList.toggle("on", Number(el.dataset.tier) === t));
      $("[data-step='-1']", stepper).disabled = days <= 1;
      $("[data-step='1']", stepper).disabled = days >= 28;
    };
    stepper.addEventListener("click", (e) => {
      const b = e.target.closest("[data-step]");
      if (!b) return;
      days = Math.min(28, Math.max(1, days + Number(b.dataset.step)));
      show();
    });
    show();
  }

  // ---------------------------------------------------------------- book: the price is worked out as you choose
  const form = $("form[data-plan]");
  if (form) {
    const plan = JSON.parse(form.dataset.plan);
    const f = form.elements;
    const DETAIL = {
      airport: ["Your flight number", "For example AA 1291"],
      ferry: ["Which ferry and what time", "For example back from North Caicos at 4 pm"],
      villa: ["The villa and the area", "For example the villa name, Chalk Sound"],
      hotel: ["Your hotel", "For example the hotel name on Grace Bay"],
    };
    const DAY = 86400000;
    const iso = (d) => d.toISOString().slice(0, 10);
    const parse = (v) => (v ? new Date(v + "T00:00:00Z") : null);
    const nice = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // a sensible start: tomorrow, for three days, so the page opens on a real price
    f.from.min = iso(today);
    if (!f.from.value) f.from.value = iso(new Date(today.getTime() + DAY));
    if (!f.to.value) f.to.value = iso(new Date(parse(f.from.value).getTime() + 3 * DAY));

    const wanted = new URLSearchParams(location.search).get("car");
    if (wanted && plan.cars[wanted]) form.querySelector(`input[name=car][value="${wanted}"]`).checked = true;

    const img = $("[data-sum-img]");
    const sumCar = $(".sum-car");
    const what = $("[data-sum-what]");
    const steps = $$(".sum-steps li");
    const totalEl = $("[data-sum-total]");
    const rateEl = $("[data-sum-rate]");
    const saveEl = $("[data-sum-save]");
    const detailLabel = $("[data-detail-label]");
    let shownCar = "fit";

    const days = () => {
      const a = parse(f.from.value), b = parse(f.to.value);
      if (!a || !b) return 0;
      return Math.round((b - a) / DAY);
    };

    const swapCar = (k) => {
      if (k === shownCar) return;
      shownCar = k;
      const pick = form.querySelector(`input[name=car][value="${k}"]`);
      const pickImg = pick.nextElementSibling;
      const field = pickImg.style.getPropertyValue("--field");
      const alt = $("img", pickImg).alt;
      const set = () => {
        img.srcset = `img/car-${k}-560.webp 560w, img/car-${k}-900.webp 900w, img/car-${k}-1400.webp 1400w`;
        img.src = `img/car-${k}-900.webp`;
        img.alt = alt;
        sumCar.style.setProperty("--field", field);
        img.classList.remove("swap");
      };
      if (still) return set();
      img.classList.add("swap");
      setTimeout(set, 220);
    };

    const update = () => {
      const car = f.car.value;
      const place = f.place.value;
      // the return day always comes after the pick-up day
      const from = parse(f.from.value);
      if (from) {
        f.to.min = iso(new Date(from.getTime() + DAY));
        if (days() < 1) f.to.value = iso(new Date(from.getTime() + DAY));
      }
      const d = Math.max(1, days());
      const t = tierOf(d);
      const rate = RATE[t];
      swapCar(car);
      what.textContent = `${plan.cars[car]}, ${daysWord(d)}`;
      steps.forEach((li) => li.classList.toggle("on", Number(li.dataset.tier) === t));
      totalEl.textContent = `$${d * rate}`;
      rateEl.textContent = `${daysWord(d)} at $${rate} a day`;
      saveEl.textContent = t === 1 ? "From 3 days it drops to $55 a day" : `$${d * (65 - rate)} less than the daily rate`;
      const [label, hint] = DETAIL[place];
      detailLabel.textContent = label;
      f.detail.placeholder = hint;
    };

    form.addEventListener("input", update);
    form.addEventListener("change", update);
    update();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = Math.max(1, days());
      const rate = RATE[tierOf(d)];
      const place = plan.places[f.place.value].replace(/^Your /, "my ").replace(/^The /, "the ");
      const detail = f.detail.value.trim();
      const who = f.who.value.trim();
      const lines = [
        `Hi Lume! I'd like to book the ${plan.cars[f.car.value]}.`,
        `Pick-up: ${nice(parse(f.from.value))}`,
        `Return: ${nice(parse(f.to.value))} (${daysWord(d)})`,
        `Bring it to: ${place}${detail ? ` (${detail})` : ""}`,
        `Price on your website: ${daysWord(d)} at $${rate} a day, $${d * rate}`,
      ];
      if (who) lines.push(`Name: ${who}`);
      location.href = `${form.action}?text=${encodeURIComponent(lines.join("\n"))}`;
    });
  }

  // ---------------------------------------------------------------- keep Lume on the phone (installable web app)
  const installBtn = $("[data-install]");
  const how = $("[data-install-how]");
  let deferred = null;
  if (installBtn) {
    addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferred = e;
      installBtn.hidden = false;
      how.textContent = "One tap and Lume sits on your home screen, like an app.";
    });
    installBtn.addEventListener("click", async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      installBtn.hidden = true;
    });
    addEventListener("appinstalled", () => {
      installBtn.hidden = true;
      how.textContent = "Lume is on your phone now. Open it from your home screen.";
    });
    if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
      how.textContent = "You are in the Lume app. Your booking still goes straight to Lume on WhatsApp.";
    }
  }
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // ---------------------------------------------------------------- big words fill their space and are never cut
  const fitAll = () => {
    $$("[data-fit]").forEach((el) => {
      el.style.fontSize = "";
      const box = el.parentElement;
      const cs = getComputedStyle(box);
      const fill = el.closest(".place-word") ? 0.84 : 1;
      const avail = (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * fill;
      const w = el.getBoundingClientRect().width;
      if (w > 0) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * avail) / w}px`;
    });
    $$("[data-fit-line], .hero-title").forEach((el) => {
      el.style.fontSize = "";
      if (getComputedStyle(el).whiteSpace !== "nowrap") return;
      if (el.scrollWidth > el.clientWidth) {
        el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * el.clientWidth * 0.98) / el.scrollWidth}px`;
      }
    });
  };
  let fitTimer;
  addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitAll, 120); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitAll);
  fitAll();

  // ---------------------------------------------------------------- entrances and the slow moving photographs
  const rise = $$("[data-rise]");
  const showAll = () => rise.forEach((el) => { el.style.opacity = "1"; el.style.transform = "none"; });
  if (still || !window.gsap || !window.ScrollTrigger) { showAll(); return; }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.batch(rise, {
    start: "top bottom-=40",
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.75, ease: "power3.out", stagger: 0.08, overwrite: true }),
  });
  // safety net: anything on screen that has not risen after 2.5 seconds simply appears
  setTimeout(() => {
    rise.forEach((el) => {
      if (getComputedStyle(el).opacity === "0" && el.getBoundingClientRect().top < innerHeight) gsap.to(el, { opacity: 1, y: 0, duration: 0.4 });
    });
  }, 2500);

  // photographs settle as they pass: a slow zoom out, tied to the scroll
  $$(".verb-img, .place-img, .rules-img, .visit-img").forEach((im) => {
    gsap.fromTo(im, { scale: 1.14 }, {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: im.parentElement, start: "top bottom", end: "bottom top", scrub: true },
    });
  });
  // the Jeep in the footer rolls in
  const footCar = $(".foot-car");
  if (footCar) {
    gsap.fromTo(footCar, { xPercent: 12 }, {
      xPercent: 0, ease: "none",
      scrollTrigger: { trigger: ".foot", start: "top bottom", end: "top 20%", scrub: true },
    });
  }
  addEventListener("load", () => ScrollTrigger.refresh());
})();

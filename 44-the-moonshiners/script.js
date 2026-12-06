/* The Moonshiners (sample #44): opening hours, tonight's real moon, the hero reel,
   the party planner, the bottle finder, fitted names and the motion layer. Everything works without it. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------------------------------------------------------- Opening hours (TCI time) */
  const TZ = "America/Grand_Turk";
  const HOURS = { 0: null, 1: [9, 21], 2: [9, 21], 3: [9, 21], 4: [9, 21], 5: [9, 22], 6: [9, 22] };
  const HOLIDAYS = { "12-25": "Christmas Day", "12-26": "Boxing Day", "1-1": "New Year's Day" };
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const nowTCI = () => {
    const parts = {};
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short" })
      .formatToParts(new Date()).forEach((p) => { parts[p.type] = p.value; });
    const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[parts.weekday];
    return { y: +parts.year, m: +parts.month, d: +parts.day, h: +parts.hour % 24, min: +parts.minute, wd };
  };
  const plusDays = (t, n) => {
    const dt = new Date(Date.UTC(t.y, t.m - 1, t.d + n));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), wd: dt.getUTCDay() };
  };
  const openOn = (t) => (HOLIDAYS[t.m + "-" + t.d] ? null : HOURS[t.wd]);
  const clock = (h) => (h === 12 ? "12 pm" : h > 12 ? h - 12 + " pm" : h + " am");
  function hours() {
    const t = nowTCI();
    const today = openOn(t);
    const mins = t.h * 60 + t.min;
    let line, tonight;
    if (today && mins >= today[0] * 60 && mins < today[1] * 60) {
      line = `Open now until ${clock(today[1])}.`;
      tonight = `We're open until ${clock(today[1])} tonight.`;
    } else if (today && mins < today[0] * 60) {
      line = `Opens today at ${clock(today[0])}.`;
      tonight = `Our doors open at ${clock(today[0])} today.`;
    } else {
      let k = 1, next = plusDays(t, 1);
      while (!openOn(next) && k < 8) { k += 1; next = plusDays(t, k); }
      const when = k === 1 ? "tomorrow" : "on " + DAYS[next.wd];
      const holiday = HOLIDAYS[t.m + "-" + t.d];
      line = (holiday ? `Closed today for ${holiday}. ` : "Closed now. ") + `Opens ${when} at ${clock(openOn(next)[0])}.`;
      tonight = `We open again ${when} at ${clock(openOn(next)[0])}.`;
    }
    $$("[data-status]").forEach((el) => { el.textContent = line; });
    $$("[data-tonight]").forEach((el) => { el.textContent = tonight; });
  }
  hours();
  setInterval(hours, 60000);

  /* ---------------------------------------------------------------- Tonight's moon */
  const SYNODIC = 29.530588853;
  const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
  const moonPhase = () => {
    const p = ((Date.now() / 864e5 - NEW_MOON) % SYNODIC) / SYNODIC;
    return p < 0 ? p + 1 : p;
  };
  const lit = (p) => Math.round(((1 - Math.cos(2 * Math.PI * p)) / 2) * 100);
  function moonSentence(p) {
    const where = "over Cockburn Harbour";
    if (p < 0.0339 || p > 0.9661) return `Tonight is a new moon ${where}, so the stars get the sky.`;
    if (p >= 0.466 && p < 0.534) return `Tonight the moon ${where} is full.`;
    const name = p < 0.216 ? "a waxing crescent" : p < 0.284 ? "at first quarter" : p < 0.466 ? "a waxing gibbous"
      : p < 0.716 ? "a waning gibbous" : p < 0.784 ? "at last quarter" : "a waning crescent";
    return `Tonight the moon ${where} is ${name}, ${lit(p)}% lit.`;
  }
  function drawMoon(canvas, img, p) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.max(60, Math.round(canvas.clientWidth * dpr));
    if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
    const c = canvas.getContext("2d");
    const r = size / 2, cx = r, cy = r;
    c.clearRect(0, 0, size, size);
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.drawImage(img, 0, 0, size, size);
    const k = Math.cos(2 * Math.PI * p);
    c.beginPath();
    if (p < 0.5) {               // waxing: lit on the right as seen from the Caribbean
      c.arc(cx, cy, r + 1, -Math.PI / 2, Math.PI / 2, true);
      c.ellipse(cx, cy, Math.abs(k) * (r + 1), r + 1, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    } else {                     // waning: lit on the left
      c.arc(cx, cy, r + 1, -Math.PI / 2, Math.PI / 2, false);
      c.ellipse(cx, cy, Math.abs(k) * (r + 1), r + 1, 0, Math.PI / 2, -Math.PI / 2, k < 0);
    }
    c.closePath();
    c.fillStyle = "rgba(4, 13, 58, 0.88)";
    c.fill();
    c.restore();
  }
  const moonCanvas = document.querySelector("[data-moon]");
  if (moonCanvas) {
    const tonight = moonPhase();
    const text = document.querySelector("[data-moon-text]");
    if (text) text.textContent = moonSentence(tonight);
    const img = new Image();
    img.decoding = "async";
    img.src = (window.devicePixelRatio || 1) > 1.4 ? "img/moon-640.webp" : "img/moon-320.webp";
    let shown = reduce ? tonight : 0.5;   // the moon starts full and settles into tonight's shape
    const paint = () => drawMoon(moonCanvas, img, shown);
    img.onload = () => {
      moonCanvas.parentElement.classList.add("ready");
      paint();
      if (reduce) return;
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const from = 0.5, to = tonight, t0 = performance.now(), dur = 2200;
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur);
          const e = 1 - Math.pow(1 - k, 3);
          shown = from + (to - from) * e;
          paint();
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      io.observe(moonCanvas);
    };
    new ResizeObserver(() => { if (img.complete && img.naturalWidth) paint(); }).observe(moonCanvas);
  }

  /* ---------------------------------------------------------------- Hero reel */
  const reel = document.querySelector("[data-reel]");
  if (reel) {
    const track = reel.querySelector(".reel-track");
    const frames = $$(".reel-frame", track);
    // Loop: put a copy of the last frame first and of the first frame last.
    track.prepend(frames[frames.length - 1].cloneNode(true));
    track.append(frames[0].cloneNode(true));
    $$(".reel-frame", track).forEach((f, n) => { if (n === 0 || n === frames.length + 1) { f.setAttribute("aria-hidden", "true"); f.querySelector("img").alt = ""; } });
    let i = 1, timer = null, paused = false;
    track.style.setProperty("--i", i);
    const go = () => {
      i += 1;
      track.classList.add("go");
      track.style.setProperty("--i", i);
    };
    track.addEventListener("transitionend", () => {
      if (i === frames.length + 1) { track.classList.remove("go"); i = 1; track.style.setProperty("--i", i); }
    });
    const start = () => { if (!reduce && !timer) timer = setInterval(() => { if (!paused && !document.hidden) go(); }, 3200); };
    reel.addEventListener("pointerenter", () => { paused = true; });
    reel.addEventListener("pointerleave", () => { paused = false; });
    start();
  }

  /* ---------------------------------------------------------------- Party planner */
  const form = document.querySelector("[data-planner]");
  if (form) {
    const MIX = { beer: [0.7, 0.15, 0.15], mixed: [0.45, 0.3, 0.25], wine: [0.25, 0.55, 0.2] };
    const out = (k) => document.querySelector(`[data-out="${k}"]`);
    const unit = (k) => document.querySelector(`[data-unit="${k}"]`);
    const send = document.querySelector("[data-send]");
    const word = (n, one, many) => (n === 1 ? one : many);
    const calc = () => {
      const guests = +form.guests.value, hrs = +form.hours.value, mix = MIX[form.mix.value] || MIX.beer;
      document.getElementById("guests-out").textContent = guests;
      document.getElementById("hours-out").textContent = hrs;
      const drinks = guests * (2 + Math.max(0, hrs - 1));
      const cases = Math.max(1, Math.ceil((drinks * mix[0]) / 24));
      const wine = Math.max(1, Math.ceil((drinks * mix[1]) / 5));
      const spirits = Math.max(1, Math.ceil((drinks * mix[2]) / 16));
      out("cases").textContent = cases; unit("cases").textContent = word(cases, "case of beer", "cases of beer");
      out("wine").textContent = wine; unit("wine").textContent = word(wine, "bottle of wine", "bottles of wine");
      out("spirits").textContent = spirits; unit("spirits").textContent = word(spirits, "bottle of spirits", "bottles of spirits");
      out("drinks").textContent = drinks;
      const msg = `Hi! I found you on your website. I'm planning for ${guests} guests over ${hrs} ${word(hrs, "hour", "hours")}. `
        + `I think I need about ${cases} ${word(cases, "case", "cases")} of beer, ${wine} ${word(wine, "bottle", "bottles")} of wine `
        + `and ${spirits} ${word(spirits, "bottle", "bottles")} of spirits. Can you give me a price?`;
      send.href = "https://wa.me/16492312755?text=" + encodeURIComponent(msg).replace(/[!'()*]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase());
    };
    form.addEventListener("input", calc);
    form.addEventListener("submit", (e) => e.preventDefault());
    calc();
  }

  /* ---------------------------------------------------------------- Find a bottle (drinks page) */
  const finder = document.querySelector("[data-finder]");
  if (finder) {
    finder.hidden = false;
    const q = finder.querySelector("input");
    const count = finder.querySelector("[data-find-count]");
    const groups = $$(".group");
    // Accents off, sizes joined ("1 L" -> "1l"), punctuation to spaces; words match from their start,
    // so "mini" finds the minis and not "Dominican".
    const fold = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/(\d)\s*(ml|l|oz)\b/g, "$1$2").replace(/[^a-z0-9]+/g, " ");
    const KEYS = { local: "local turks caicos", beer: "beer", wine: "wine", red: "wine", bubbles: "wine sparkling bubbles", liqueurs: "liqueur", minis: "mini minis flask flasks small" };
    const rows = $$(".lineup tbody tr").map((tr) => {
      const own = $$("th, td:not(.tag)", tr).map((c) => c.textContent).join(" ");
      let extra = KEYS[tr.closest(".group").id] || "";
      if (/scotch|bourbon|whiske?y/i.test(own)) extra += " whisky whiskey";
      if (/cognac/i.test(own)) extra += " brandy";
      return { tr, text: " " + fold(own + " " + extra) };
    });
    const wa = (msg) => "https://wa.me/16492312755?text=" + encodeURIComponent("Hi! I found you on your website. " + msg).replace(/[!'()*]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase());
    let opened = false;
    const run = () => {
      const typed = q.value.trim();
      const words = fold(typed).split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r) => { const hit = words.every((w) => r.text.includes(" " + w)); r.tr.hidden = !hit; if (hit) n += 1; });
      groups.forEach((g) => { g.hidden = !$$("tbody tr", g).some((tr) => !tr.hidden); });
      count.textContent = "";
      if (words.length && n) count.textContent = `${n} ${n === 1 ? "bottle matches" : "bottles match"} \u201c${typed}\u201d.`;
      else if (words.length) {
        const a = document.createElement("a");
        a.href = wa(`Do you have ${typed}?`);
        a.textContent = "Ask us if it's in";
        count.append("Nothing on our tags matches that. ", a, ".");
      }
      if (!opened && window.gsap && root.classList.contains("motion")) {
        window.gsap.set(".lineup tr, .group-title, .group-note", { opacity: 1, y: 0 });
        opened = true;
      }
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    q.addEventListener("input", run);
    finder.addEventListener("submit", (e) => { e.preventDefault(); q.blur(); });
    $$(".shelf-nav a").forEach((a) => a.addEventListener("click", () => { if (q.value) { q.value = ""; run(); } }));
  }

  /* ---------------------------------------------------------------- Fitted names (never cut) */
  const fits = $$(".fit");
  const fit = () => fits.forEach((el) => {
    const box = el.parentElement;
    el.style.fontSize = "";
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const room = box.clientWidth;
    const w = el.getBoundingClientRect().width;
    if (w > 0 && room > 0) el.style.fontSize = Math.floor(fs * (room / w) * 0.985) + "px";
  });
  if (fits.length) {
    fit();
    if (document.fonts) { document.fonts.ready.then(fit); document.fonts.addEventListener("loadingdone", fit); }
    new ResizeObserver(fit).observe(document.body);
  }

  /* ---------------------------------------------------------------- Motion layer */
  const motion = () => {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(window.SplitText);
    root.classList.add("motion");

    // Entrance: the two halves of the sentence close in on the reel, then the copy follows.
    const hero = document.querySelector(".hero");
    if (hero) {
      gsap.from(".half-a", { x: -60, opacity: 0, duration: 1, ease: "power3.out" });
      gsap.from(".half-b", { x: 60, opacity: 0, duration: 1, ease: "power3.out", delay: 0.08 });
      gsap.from(".reel", { y: 40, opacity: 0, duration: 1.1, ease: "power3.out", delay: 0.15 });
      gsap.from(".hero-copy > *", { y: 22, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, delay: 0.35 });
    }
    // Page titles rise out of a mask, line by line.
    if (window.SplitText) {
      $$("[data-split]").forEach((h) => {
        const split = new window.SplitText(h, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 105, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.1 });
      });
    }
    gsap.from(".page-head .lead, .page-head .actions", { y: 22, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, delay: 0.3 });
    // The parts of every other section get their own entrance too: rows, fields, hours, credits.
    $$(".band-list li, .flavours li, .group-title, .group-note, .lineup tr, .ledge li, .field, .total, .planner-out .small, .hours div, .call-corners p, .credit-list li, .band-note, .visit-text > p, .visit-text > h2, .photo-band figcaption, .chart figcaption, .call-say")
      .filter((el) => !el.closest(".hero, .night-pin, .restock, [data-rise]"))
      .forEach((el) => el.setAttribute("data-rise", ""));
    // Every block rises once as it comes in. A jump far down (drinks.html#minis) hands over every block
    // passed on the way: those above the screen just show. The ones on screen wait by their height on it,
    // so the higher one always starts first, whatever batch it came in (a title never slides over its note).
    ScrollTrigger.batch("[data-rise]", {
      start: "top 88%",
      once: true,
      onEnter: (els) => {
        const past = els.filter((el) => el.getBoundingClientRect().bottom <= 0);
        const seen = els.filter((el) => el.getBoundingClientRect().bottom > 0);
        if (past.length) gsap.set(past, { opacity: 1, y: 0, overwrite: true });
        if (seen.length) gsap.to(seen, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", overwrite: true,
          stagger: (i, el) => Math.max(0, el.getBoundingClientRect().top / innerHeight) * 0.45 });
      },
    });
    // The night title arrives, then the pictures drift slowly as they pass.
    $$(".night-title").forEach((t) => gsap.from(t, { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: t, start: "top 85%", once: true } }));
    $$(".credit-list img").forEach((img, n) => gsap.from(img, { scale: 0.86, opacity: 0, duration: 0.7, ease: "power2.out", delay: 0.05 * n, scrollTrigger: { trigger: img, start: "top 92%", once: true } }));
    $$(".panel-pic img, .group-pic img, .chart img, .photo-band img, .photo-pair img").forEach((img) => {
      gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    // Planner totals and footer name.
    gsap.from(".planner-out", { y: 30, opacity: 0, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: ".planner-out", start: "top 85%", once: true } });
    gsap.from(".foot-name", { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".foot", start: "top 85%", once: true } });
    gsap.from(".call-number", { y: 50, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".call", start: "top 75%", once: true } });
  };
  if (document.readyState === "complete") motion(); else window.addEventListener("load", motion);
})();

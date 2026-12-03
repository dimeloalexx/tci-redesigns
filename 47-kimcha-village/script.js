// Kimcha Village Bird Sanctuary, website concept (#47, v2).
// Menu, hero slideshow, the fingerpost of things to do, the sentence that plays real recordings
// (Web Audio with a live waveform), numbers that count, the WhatsApp planner, the phone dock and
// the motion layer (GSAP + ScrollTrigger). Everything readable without script.
(() => {
  const d = document;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // menu
  const menuBtn = d.querySelector(".menu-btn");
  if (menuBtn) {
    const set = (open) => { menuBtn.setAttribute("aria-expanded", String(open)); d.body.classList.toggle("menu-open", open); };
    menuBtn.addEventListener("click", () => set(menuBtn.getAttribute("aria-expanded") !== "true"));
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.body.classList.contains("menu-open")) { set(false); menuBtn.focus(); } });
  }

  // hero slideshow
  const hero = d.querySelector(".hero[data-slides]");
  if (hero && !reduce) {
    const slides = [...hero.querySelectorAll(".slide")];
    let i = 0;
    const next = () => {
      if (d.hidden) return;
      const n = (i + 1) % slides.length;
      const img = slides[n].querySelector("img");
      const go = () => { slides[i].removeAttribute("data-on"); slides[n].setAttribute("data-on", ""); i = n; };
      if (img && !img.complete) { img.loading = "eager"; img.decode().then(go, go); } else go();
    };
    slides.slice(1).forEach((s) => { const im = s.querySelector("img"); if (im) im.loading = "eager"; });
    setInterval(next, 6500);
  }

  // fingerpost tabs
  const post = d.querySelector("[data-post]");
  if (post) {
    const tabs = [...post.querySelectorAll('[role="tab"]')];
    const select = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        const p = d.getElementById(x.getAttribute("aria-controls"));
        if (p) p.toggleAttribute("data-hide", !on);
      });
      if (focus) t.focus();
      const p = d.getElementById(t.getAttribute("aria-controls"));
      if (p && window.gsap && !reduce) {
        window.gsap.fromTo(p.querySelector(".panel-photo img"), { scale: 1.08, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.7, ease: "power3.out" });
        window.gsap.fromTo(p.querySelector(".panel-text"), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", delay: 0.08 });
      }
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => select(t, false));
      t.addEventListener("keydown", (e) => {
        const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (dir) { e.preventDefault(); select(tabs[(k + dir + tabs.length) % tabs.length], true); }
        if (e.key === "Home") { e.preventDefault(); select(tabs[0], true); }
        if (e.key === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  }

  // listen: the sentence plays real recordings
  const L = d.querySelector("[data-listen]");
  if (L) {
    const SRC = { birds: "sound/birds.mp3", ocean: "sound/ocean.mp3", waves: "sound/waves.mp3", wind: "sound/wind.mp3" };
    const LABEL = { birds: "the birds", ocean: "the ocean", waves: "the waves", wind: "the wind" };
    const words = [...L.querySelectorAll("[data-sound]")];
    const allBtn = L.querySelector("[data-all]");
    const stopBtn = L.querySelector("[data-stop]");
    const status = L.querySelector(".ls-status");
    const layers = [...L.querySelectorAll(".lbg")];
    const canvas = L.querySelector(".wave");
    const AC = window.AudioContext || window.webkitAudioContext;
    const bufs = {}, live = {}, tags = {};
    const want = new Set();
    let order = [], ctx = null, master = null, analyser = null, raf = 0;

    const ensure = () => {
      if (!AC) return null;
      if (!ctx) {
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.9;
        analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        master.connect(analyser);
        analyser.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    };
    const getBuf = (k) => bufs[k] || (bufs[k] = fetch(SRC[k])
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then((ab) => new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko))));

    const draw = () => {
      if (!canvas || !analyser) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const g = canvas.getContext("2d");
      const data = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(data);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const bars = Math.max(24, Math.floor(w / 9));
      const step = Math.floor(data.length / bars);
      const bw = (canvas.width / bars) * 0.62;
      g.fillStyle = "#ffd23f";
      for (let b = 0; b < bars; b++) {
        let peak = 0;
        for (let j = 0; j < step; j++) peak = Math.max(peak, Math.abs(data[b * step + j] - 128));
        const bh = Math.max(2 * dpr, (peak / 128) * canvas.height * 1.6);
        g.fillRect(b * (canvas.width / bars), (canvas.height - bh) / 2, bw, Math.min(bh, canvas.height));
      }
      raf = want.size ? requestAnimationFrame(draw) : 0;
      if (!want.size) g.clearRect(0, 0, canvas.width, canvas.height);
    };
    const render = () => {
      words.forEach((w) => w.setAttribute("aria-pressed", String(want.has(w.dataset.sound))));
      stopBtn.disabled = want.size === 0;
      const top = order[order.length - 1] || "rest";
      layers.forEach((l) => l.toggleAttribute("data-on", l.dataset.layer === top));
      allBtn.querySelector(".sign-shape").textContent = want.size === 4 ? "Playing it all" : "Hear it all";
      status.textContent = want.size ? "Playing " + order.map((k) => LABEL[k]).join(", ") + "." : "";
      if (want.size && !raf && analyser && !reduce) raf = requestAnimationFrame(draw);
    };
    const start = async (k) => {
      want.add(k);
      order = order.filter((x) => x !== k).concat(k);
      render();
      if (!ensure()) {
        if (!tags[k]) { tags[k] = new Audio(SRC[k]); tags[k].loop = true; }
        tags[k].play().catch(() => {});
        return;
      }
      try {
        const b = await getBuf(k);
        if (!want.has(k) || live[k]) return;
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.loopStart = 0.03;
        s.loopEnd = Math.max(0.1, b.duration - 0.03);
        const gn = ctx.createGain();
        const t = ctx.currentTime;
        gn.gain.setValueAtTime(0, t);
        gn.gain.linearRampToValueAtTime(1, t + 0.9);
        s.connect(gn);
        gn.connect(master);
        s.start(t, 0.03);
        live[k] = { s, gn };
        render();
      } catch (e) {
        want.delete(k);
        order = order.filter((x) => x !== k);
        render();
        status.textContent = "That sound could not play on this device.";
      }
    };
    const stop = (k) => {
      want.delete(k);
      order = order.filter((x) => x !== k);
      if (tags[k]) tags[k].pause();
      const n = live[k];
      if (n && ctx) {
        const t = ctx.currentTime;
        n.gn.gain.cancelScheduledValues(t);
        n.gn.gain.setValueAtTime(n.gn.gain.value, t);
        n.gn.gain.linearRampToValueAtTime(0, t + 0.5);
        n.s.stop(t + 0.55);
        delete live[k];
      }
      render();
    };
    words.forEach((w) => w.addEventListener("click", () => {
      const k = w.dataset.sound;
      if (want.has(k)) stop(k); else start(k);
    }));
    allBtn.addEventListener("click", () => Object.keys(SRC).forEach((k) => { if (!want.has(k)) start(k); }));
    stopBtn.addEventListener("click", () => [...want].forEach(stop));
    d.addEventListener("visibilitychange", () => { if (d.hidden) [...want].forEach(stop); });
  }

  // numbers that count up once
  const nums = [...d.querySelectorAll("[data-count]")];
  const runCount = (el) => {
    const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || "0", 10);
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce) return;
    const t0 = performance.now(), dur = 1500;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (to * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const phys = [...d.querySelectorAll(".n-fill, .n-marks")];
  if (phys.length && "IntersectionObserver" in window && !reduce) {
    const io2 = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { io2.unobserve(en.target); en.target.classList.add("go"); if (en.target.matches(".n-marks")) [...en.target.children].forEach((m, k) => { m.style.transitionDelay = (0.06 * k) + "s"; }); } }), { threshold: 0.5 });
    phys.forEach((el) => io2.observe(el));
  } else phys.forEach((el) => el.classList.add("go"));
  if (nums.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); runCount(en.target); } }), { threshold: 0.6 });
    nums.forEach((n) => io.observe(n));
  }

  // planner: writes the WhatsApp message
  d.querySelectorAll("[data-planner]").forEach((f) => {
    const date = f.querySelector('input[type="date"]');
    const name = f.querySelector('input[type="text"]');
    const out = f.querySelector("output");
    const prev = f.querySelector("[data-preview]");
    const send = f.querySelector("[data-send]");
    let n = 2;
    const today = new Date();
    if (date) date.min = today.toISOString().slice(0, 10);
    const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
    const compose = () => {
      let msg = "Hi! I found you on your website. I'd like to visit Kimcha Village";
      if (date && date.value) {
        const dt = new Date(date.value + "T12:00:00");
        msg += " on " + dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
      }
      msg += n === 1 ? " on my own." : " with " + n + " people.";
      const acts = [...f.querySelectorAll('input[name="do"]:checked')].map((c) => c.value);
      if (acts.length) msg += (n === 1 ? " I'd" : " We'd") + " like " + list(acts) + ".";
      if (name && name.value.trim()) msg += " My name is " + name.value.trim() + ".";
      prev.textContent = msg;
      send.href = "https://wa.me/16492458237?text=" + encodeURIComponent(msg);
    };
    f.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
      n = Math.min(40, Math.max(1, n + parseInt(b.dataset.step, 10)));
      out.textContent = String(n);
      compose();
    }));
    f.addEventListener("input", compose);
    f.addEventListener("change", compose);
    f.addEventListener("submit", (e) => { e.preventDefault(); compose(); window.open(send.href, "_blank"); });
    compose();
  });

  // phone dock: shows while scrolling back up, after the first screen
  const dock = d.querySelector(".dock");
  if (dock) {
    let last = window.scrollY;
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      dock.classList.toggle("show", y < last - 4 && y > window.innerHeight * 0.9);
      if (y > last + 4 || y < window.innerHeight * 0.9) dock.classList.remove("show");
      last = y;
    }, { passive: true });
  }

  // motion
  const g = window.gsap;
  if (!g || reduce) return;
  if (window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);
  const tl = g.timeline({ defaults: { ease: "power4.out" } });
  tl.from(".hero-board", { y: -26, rotation: -3, transformOrigin: "0% 0%", opacity: 0, duration: 0.9, ease: "back.out(1.7)" }, 0.1)
    .from(".ln-in", { yPercent: 115, duration: 0.9, stagger: 0.1 }, 0.35)
    .from("[data-intro]", { y: 18, opacity: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" }, 0.75)
    .from(".hang-board", { rotation: -12, y: -20, opacity: 0, duration: 1, stagger: 0.12, ease: "elastic.out(1, 0.45)" }, 0.6)
    .from(".top > *", { y: -16, opacity: 0, duration: 0.5, stagger: 0.05, ease: "power3.out" }, 0);
  if (!window.ScrollTrigger) return;
  const swing = ".nboard, .mile, .wl-board, .bring-boards li";
  const drop = ".qboard, .tz-board, .review-board, .g-card";
  d.querySelectorAll("main > section:not(.hero)").forEach((sec) => {
    const rise = [...sec.querySelectorAll("[data-rise]")].filter((el) => !el.matches(swing) && !el.matches(drop));
    if (rise.length) g.from(rise, { y: 26, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: sec, start: "top 82%", once: true } });
    const boards = sec.querySelectorAll(swing);
    if (boards.length) g.from(boards, { rotation: -3, y: -16, opacity: 0, transformOrigin: "50% 0%", duration: 1, ease: "elastic.out(1, 0.55)", stagger: 0.1, scrollTrigger: { trigger: sec, start: "top 78%", once: true } });
    const big = sec.querySelectorAll(drop);
    if (big.length) g.from(big, { y: -30, opacity: 0, duration: 0.9, ease: "back.out(1.8)", stagger: 0.1, scrollTrigger: { trigger: sec, start: "top 78%", once: true } });
  });
  d.querySelectorAll(".fsign").forEach((s, k) => g.from(s, { x: k % 2 ? -40 : 40, opacity: 0, duration: 0.7, ease: "back.out(1.6)", delay: k * 0.07, scrollTrigger: { trigger: ".fingerpost", start: "top 80%", once: true } }));
  d.querySelectorAll(".tz-photo img, .g-photo img").forEach((img) => g.fromTo(img, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
  g.to(".listen-bg", { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".listen", start: "top bottom", end: "bottom top", scrub: true } });
})();

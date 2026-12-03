// Kimcha Village Bird Sanctuary, website concept (#47).
// 1) Menu on small screens. 2) "Hear the morning here": each noun of Charmaine's sentence plays a
// real recording (Web Audio, looped, faded in and out; plays with the iPhone's silent switch on where
// Safari allows it). 3) The motion layer with GSAP and ScrollTrigger.
(() => {
  const d = document;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const menuBtn = d.querySelector(".menu-btn");
  if (menuBtn) {
    const set = (open) => { menuBtn.setAttribute("aria-expanded", String(open)); d.body.classList.toggle("menu-open", open); };
    menuBtn.addEventListener("click", () => set(menuBtn.getAttribute("aria-expanded") !== "true"));
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.body.classList.contains("menu-open")) { set(false); menuBtn.focus(); } });
  }

  const L = d.querySelector("[data-listen]");
  if (L) {
    const SRC = { birds: "sound/birds.mp3", ocean: "sound/ocean.mp3", waves: "sound/waves.mp3", wind: "sound/wind.mp3" };
    const LABEL = { birds: "the birds", ocean: "the ocean", waves: "the waves", wind: "the wind" };
    const words = [...L.querySelectorAll("[data-sound]")];
    const allBtn = L.querySelector("[data-all]");
    const stopBtn = L.querySelector("[data-stop]");
    const status = L.querySelector(".ls-status");
    const AC = window.AudioContext || window.webkitAudioContext;
    const bufs = {}, live = {}, tags = {};
    const want = new Set();
    let order = [], ctx = null, master = null;

    const ensure = () => {
      if (!AC) return null;
      if (!ctx) {
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    };
    const getBuf = (k) => bufs[k] || (bufs[k] = fetch(SRC[k])
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then((ab) => new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko))));

    const render = () => {
      words.forEach((w) => w.setAttribute("aria-pressed", String(want.has(w.dataset.sound))));
      stopBtn.disabled = want.size === 0;
      allBtn.textContent = want.size === 4 ? "Playing it all" : "Hear it all";
      status.textContent = want.size ? "Playing " + order.map((k) => LABEL[k]).join(", ") + "." : "";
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
        const g = ctx.createGain();
        const t = ctx.currentTime;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(1, t + 0.9);
        s.connect(g);
        g.connect(master);
        s.start(t, 0.03);
        live[k] = { s, g };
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
        n.g.gain.cancelScheduledValues(t);
        n.g.gain.setValueAtTime(n.g.gain.value, t);
        n.g.gain.linearRampToValueAtTime(0, t + 0.5);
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

  const motion = () => {
    const g = window.gsap;
    if (!g || reduce) return;
    if (window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);
    const tl = g.timeline({ defaults: { ease: "power4.out" } });
    if (d.querySelector(".mosaic")) tl.from(".mosaic .t", { clipPath: "inset(0 0 100% 0)", duration: 0.9, stagger: 0.06 }, 0);
    tl.from(".ln-in", { yPercent: 115, duration: 0.95, stagger: 0.11 }, 0.25)
      .from("[data-intro]", { y: 22, opacity: 0, duration: 0.7, stagger: 0.09, ease: "power3.out" }, 0.75);
    if (!window.ScrollTrigger) return;
    d.querySelectorAll("main > section:not(.mast)").forEach((sec) => {
      const items = sec.querySelectorAll("[data-rise]");
      if (!items.length) return;
      g.from(items, { y: 28, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08,
        scrollTrigger: { trigger: sec, start: "top 85%", once: true } });
    });
    d.querySelectorAll(".mosaic img").forEach((img) => g.to(img, { scale: 1.08, ease: "none",
      scrollTrigger: { trigger: img.closest(".mast"), start: "top top", end: "bottom top", scrub: true } }));
    d.querySelectorAll(".do-row img, .tz-photo img").forEach((img) => g.fromTo(img, { scale: 1.1 }, { scale: 1, ease: "none",
      scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: true } }));
  };
  motion();
})();

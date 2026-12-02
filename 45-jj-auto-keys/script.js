/* JJ Auto Keys (sample #45): the key that gets cut from the car you type, the WhatsApp message it
   writes, and the motion layer. Everything works without it. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const WA = "https://wa.me/16493318690?text=";
  const enc = (t) => encodeURIComponent(t).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

  /* ---------------------------------------------------------------- Tell us your car */
  $$("[data-keyform]").forEach((form) => {
    const box = form.closest(".keybox");
    const blade = box.querySelector("[data-blade]");
    const stock = box.querySelector("[data-stock]");
    const cutter = box.querySelector("[data-cutter]");
    const say = box.querySelector(".key-say");
    const send = box.querySelector("[data-keysend]");
    const X0 = 210, X1 = 590, TOP = 82;
    const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h; };
    const cuts = (s) => { let h = hash(s.toLowerCase().trim() || "jj"); const out = []; for (let i = 0; i < 6; i++) { out.push(h % 5); h = Math.floor(h / 5) + 7 * (i + 1); } return out; };
    const bladePath = (c) => {
      let d = `M196 ${TOP} H222`;
      c.forEach((depth, i) => {
        const x = 246 + i * 58, deep = TOP + 6 + depth * 4.5;
        d += ` L${x - 16} ${TOP} L${x - 6} ${deep} L${x + 6} ${deep} L${x + 16} ${TOP}`;
      });
      return d + ` H596 L626 110 L596 138 H196 Z`;
    };
    const NEED = {
      spare: ["A spare key for", "I need a spare key for my"],
      fob: ["A key fob for", "I need a key fob for my"],
      lost: ["A new key for", "I lost all my keys for my"],
      locked: ["Getting you back into", "I'm locked out of my"],
    };
    let anim = 0, last = "";
    const cutTo = (c) => {
      blade.setAttribute("d", bladePath(c));
      cancelAnimationFrame(anim);
      if (reduce) { stock.setAttribute("x", X1); stock.setAttribute("width", 0); cutter.style.opacity = "0"; return; }
      cutter.style.opacity = "1";
      const t0 = performance.now(), dur = 1300;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const x = X0 + (X1 - X0) * e;
        stock.setAttribute("x", x);
        stock.setAttribute("width", Math.max(0, X1 - x));
        cutter.setAttribute("transform", `translate(${x} 58) rotate(${k * 720})`);
        if (k < 1) anim = requestAnimationFrame(step); else cutter.style.opacity = "0";
      };
      anim = requestAnimationFrame(step);
    };
    const update = (andCut) => {
      const make = form.make.value.trim(), model = form.model.value.trim(), year = form.year.value.replace(/\D/g, "").slice(0, 4);
      const car = [year, make, model].filter(Boolean).join(" ") || "your car";
      const need = NEED[form.need.value] || NEED.spare;
      const article = /^(your car|[aeiou8]|18)/i.test(car) ? "an" : "a";
      say.textContent = `${need[0]} ${car === "your car" ? car : article + " " + car}.`;
      const msg = `Hi! I found you on your website. ${need[1]} ${car === "your car" ? "car" : car}. I'm at: `;
      send.href = WA + enc(msg);
      const sig = `${year}|${make}|${model}`;
      if (andCut && sig !== last) { last = sig; cutTo(cuts(sig)); }
    };
    let timer = 0;
    form.addEventListener("input", (e) => {
      const isText = e.target.matches("input[name=make], input[name=model], input[name=year]");
      update(false);
      clearTimeout(timer);
      if (isText) timer = setTimeout(() => update(true), 450);
    });
    form.addEventListener("submit", (e) => e.preventDefault());
    // First cut when the tool comes into view.
    stock.setAttribute("x", X0); stock.setAttribute("width", X1 - X0);
    cutter.setAttribute("transform", `translate(${X0} 58)`);
    update(false);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { io.disconnect(); update(true); }
    }, { threshold: 0.5 });
    io.observe(box.querySelector(".keysvg"));
  });

  /* ---------------------------------------------------------------- Motion layer */
  const motion = () => {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("motion");
    const first = $$(".topbar .tile, .hero .tile, .hero-pair .tile, .page-top .tile");
    gsap.from(first, { y: 26, opacity: 0, scale: 0.98, duration: 0.7, ease: "power3.out", stagger: 0.07 });
    gsap.from(".hero-name h1, .pt-text h1", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", delay: 0.25 });
    $$(".s-list li, .m-list li, .c-hours dl div, .kf-need label, .credit-list li, .pt-photo").forEach((el) => { if (!el.closest("[data-rise]") || el.matches("li.tile")) el.setAttribute("data-rise", ""); });
    ScrollTrigger.batch("[data-rise]", {
      start: "top 90%",
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.75, ease: "power2.out", stagger: 0.07, overwrite: true }),
    });
    $$(".svc-photo img, .s-photo img, .c-photo img, .c-photo2 img, .m-photo img").forEach((img) => {
      gsap.fromTo(img, { scale: 1.1 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.from(".foot .tile", { y: 30, opacity: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, scrollTrigger: { trigger: ".foot", start: "top 90%", once: true } });
  };
  if (document.readyState === "complete") motion(); else window.addEventListener("load", motion);
})();

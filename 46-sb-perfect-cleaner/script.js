/* S&B Perfect Cleaner (sample #46): the dusty porthole you wipe clean, the logo's checks that tick
   themselves, the quote that writes the WhatsApp message, and the motion layer.
   Without this script the page still reads and works: the room shows clean and every link is real. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const WA = "https://wa.me/16492413528?text=";
  const enc = (t) => encodeURIComponent(t).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const CK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"></circle><path d="M6.8 12.6l3.4 3.4 7-7.6" pathLength="1"></path></svg>';

  /* ---------------------------------------------------------------- the checks tick themselves */
  const canTick = !reduce && "IntersectionObserver" in window;
  const tickList = (list) => {
    $$("li", list).forEach((li, i) => {
      if (!li.classList.contains("is-ticked")) setTimeout(() => li.classList.add("is-ticked"), 80 + i * 110);
    });
  };
  if (canTick) {
    root.classList.add("ticks-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { io.unobserve(en.target); tickList(en.target); }
      });
    }, { threshold: 0.2 });
    $$("[data-ticks]").forEach((l) => io.observe(l));
  }

  /* ---------------------------------------------------------------- the porthole: wipe the dust off */
  const ph = $("[data-porthole]");
  if (ph) {
    const stage = $("[data-stage]", ph);
    const canvas = $(".ph-dust", ph);
    const ctx = canvas.getContext("2d");
    const cloth = $(".ph-cloth", ph);
    const imgs = $$(".ph-img", ph);
    const label = $("[data-room-name]", ph);
    const hint = $("[data-hint]", ph);
    const btn = $("[data-wipe]", ph);
    const coarse = matchMedia("(pointer: coarse)").matches;
    hint.textContent = coarse ? "Swipe side to side to wipe the dust off" : "Move across the picture to wipe the dust off";
    const N = 24;
    let grid = new Uint8Array(N * N), inside = 1, cleaned = 0, W = 1, H = 1, R = 1, dpr = 1;
    let done = false, demoRun = false, last = null, loop = 0, current = 0, down = false, ready = false;

    const setupGrid = () => {
      grid = new Uint8Array(N * N); inside = 0; cleaned = 0;
      for (let gy = 0; gy < N; gy++) {
        for (let gx = 0; gx < N; gx++) {
          const cx = (gx + 0.5) / N - 0.5, cy = (gy + 0.5) / N - 0.5;
          if (cx * cx + cy * cy <= 0.24) inside++; else grid[gy * N + gx] = 2;
        }
      }
    };

    const drawDust = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(rect.width * dpr));
      H = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = W; canvas.height = H;
      R = W * 0.085;
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowBlur = 0;
      ctx.clearRect(0, 0, W, H);
      // A soft copy of the room: drawn tiny, then stretched back, so it looks seen through dust.
      try {
        const small = document.createElement("canvas");
        small.width = 28; small.height = 28;
        small.getContext("2d").drawImage(imgs[0], 0, 0, 28, 28);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(small, 0, 0, W, H);
      } catch (e) { /* the film below still covers it */ }
      ctx.fillStyle = "rgba(214, 206, 188, 0.74)";
      ctx.fillRect(0, 0, W, H);
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 10; i++) {
        const x = rnd() * W, y = rnd() * H, r = (0.12 + rnd() * 0.22) * W;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(140, 126, 98, 0.32)");
        g.addColorStop(1, "rgba(140, 126, 98, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 1600; i++) {
        const x = rnd() * W, y = rnd() * H, r = (0.4 + rnd() * 1.5) * dpr;
        ctx.fillStyle = rnd() > 0.5 ? "rgba(112, 100, 78, 0.38)" : "rgba(255, 255, 255, 0.4)";
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      }
      setupGrid();
      ready = true;
    };

    const mark = (x, y, rr) => {
      const r = rr / W, fx = x / W, fy = y / H;
      for (let gy = Math.floor((fy - r) * N); gy <= Math.floor((fy + r) * N); gy++) {
        for (let gx = Math.floor((fx - r) * N); gx <= Math.floor((fx + r) * N); gx++) {
          if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
          const k = gy * N + gx;
          if (grid[k]) continue;
          const cx = (gx + 0.5) / N, cy = (gy + 0.5) / N;
          if ((cx - fx) ** 2 + (cy - fy) ** 2 <= r * r) { grid[k] = 1; cleaned++; }
        }
      }
    };

    const wipeTo = (x, y, big) => {
      if (!ready || done) return;
      const rr = big ? R * 1.3 : R;
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.lineWidth = rr * 2;
      ctx.strokeStyle = "#000";
      ctx.shadowColor = "#000";
      ctx.shadowBlur = rr * 0.5;
      ctx.beginPath();
      if (last) ctx.moveTo(last.x, last.y); else ctx.moveTo(x - 0.5, y);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (last) {
        const steps = Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) / (rr * 0.5)));
        for (let i = 1; i <= steps; i++) mark(last.x + ((x - last.x) * i) / steps, last.y + ((y - last.y) * i) / steps, rr);
      } else mark(x, y, rr);
      last = { x, y };
      if (cleaned / inside >= 0.5) finish();
    };

    const startLoop = () => {
      clearInterval(loop);
      loop = setInterval(() => {
        if (document.hidden || !done) return;
        imgs[current].classList.remove("is-on");
        current = (current + 1) % imgs.length;
        imgs[current].classList.add("is-on");
        label.textContent = imgs[current].dataset.room;
      }, 5200);
    };

    const finish = () => {
      if (done) return;
      done = true; down = false; last = null;
      cloth.style.opacity = "0";
      ph.classList.remove("show-hint", "is-wiping");
      ph.classList.add("is-clean");
      btn.textContent = "Dust it again";
      label.textContent = imgs[current].dataset.room;
      if (!reduce) setTimeout(startLoop, 2400);
    };

    const redust = () => {
      clearInterval(loop);
      imgs.forEach((im, i) => im.classList.toggle("is-on", i === 0));
      current = 0;
      label.textContent = imgs[0].dataset.room;
      done = false; last = null;
      ph.classList.remove("is-clean", "is-wiping");
      drawDust();
      ph.classList.add("show-hint");
      btn.textContent = "Wipe it clean";
    };

    const pos = (e) => {
      const r = stage.getBoundingClientRect();
      return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
    };
    canvas.addEventListener("pointerdown", (e) => {
      if (done) return;
      down = true; last = null;
      ph.classList.add("is-wiping");
      const p = pos(e); wipeTo(p.x, p.y);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (done || !(e.pointerType === "mouse" || down)) return;
      ph.classList.add("is-wiping");
      const p = pos(e); wipeTo(p.x, p.y);
    });
    const lift = () => { down = false; last = null; };
    canvas.addEventListener("pointerup", lift);
    canvas.addEventListener("pointercancel", lift);
    canvas.addEventListener("pointerleave", () => { last = null; });
    btn.addEventListener("click", () => (done ? redust() : finish()));

    // On first sight, an invisible cloth wipes the logo's check mark through the dust.
    const demo = () => {
      if (demoRun || done || !ready) return;
      demoRun = true;
      const P = [[0.25, 0.5], [0.43, 0.69], [0.77, 0.3]];
      const L1 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
      const L2 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
      const t0 = performance.now(), dur = 1600;
      last = null;
      cloth.style.opacity = "0.7";
      const step = (now) => {
        if (done) { cloth.style.opacity = "0"; return; }
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const d = e * (L1 + L2);
        let x, y;
        if (d <= L1) { const f = d / L1; x = P[0][0] + (P[1][0] - P[0][0]) * f; y = P[0][1] + (P[1][1] - P[0][1]) * f; }
        else { const f = (d - L1) / L2; x = P[1][0] + (P[2][0] - P[1][0]) * f; y = P[1][1] + (P[2][1] - P[1][1]) * f; }
        wipeTo(x * W, y * H, true);
        cloth.style.left = x * 100 + "%";
        cloth.style.top = y * 100 + "%";
        if (k < 1) requestAnimationFrame(step);
        else { last = null; cloth.style.opacity = "0"; if (!done) ph.classList.add("show-hint"); }
      };
      requestAnimationFrame(step);
    };

    const start = () => {
      drawDust();
      if (reduce) { ph.classList.add("show-hint"); return; }
      const io = new IntersectionObserver((en) => {
        if (en.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(demo, 700); }
      }, { threshold: 0.4 });
      io.observe(stage);
    };
    const first = imgs[0];
    if (first.complete && first.naturalWidth) start();
    else first.addEventListener("load", start, { once: true });

    let lastW = stage.clientWidth;
    window.addEventListener("resize", () => {
      if (Math.abs(stage.clientWidth - lastW) < 24) return;
      lastW = stage.clientWidth;
      if (!done && ready) { drawDust(); last = null; ph.classList.add("show-hint"); }
    });
  }

  /* ---------------------------------------------------------------- the quote that writes itself */
  const form = $("[data-quote]");
  if (form) {
    const say = $("[data-sum-say]"), list = $("[data-sum-list]"), send = $("[data-sum-send]");
    const vals = { beds: 2, baths: 1 };
    const CLEAN = {
      regular: "a regular clean", deep: "a deep clean", kitchen: "kitchen cleaning",
      pool: "pool cleaning", turnover: "a turnover between guests", contract: "a cleaning contract",
    };
    const PLACE = { home: "a home", villa: "a private villa", hotel: "a hotel", office: "an office" };
    const OFTEN = { once: "just once", weekly: "every week", biweekly: "every two weeks", monthly: "every month" };
    const EXTRA = {
      fridge: "inside the fridge", oven: "inside the oven", cabinets: "inside the cabinets",
      windows: "the windows", laundry: "laundry and fresh linens", patio: "the patio or balcony",
    };
    const INCL = {
      regular: ["Kitchen counters, sink and stovetop", "Bathrooms scrubbed and disinfected", "Dust, top to bottom", "Floors vacuumed and mopped", "Bins emptied, fresh bags"],
      deep: ["Everything in a regular clean", "Grout and tiles scrubbed", "Baseboards, doors and frames", "Light fixtures and fans", "Behind and under the furniture"],
      kitchen: ["Counters, sink and stovetop", "The cabinets, inside and out", "The outside of every appliance", "Floors scrubbed and mopped"],
      pool: ["The surface skimmed", "Walls and tiles brushed", "The floor of the pool vacuumed", "Skimmer baskets emptied"],
      turnover: ["Beds made with fresh linen", "Towels folded and set out", "Kitchen and bathrooms spotless", "A fresh finish before check-in"],
      contract: ["Regular visits on the days you choose", "The S&B checklist on every visit", "Any time from 8 a.m. to 11 p.m.", "From $1,000, depending on the type and size"],
    };
    const HOTEL = ["Rooms made up with fresh linen", "Towels folded and set out", "Bathrooms scrubbed and disinfected", "Floors vacuumed and mopped", "Common areas tidied"];
    const OFFICE = ["Desks, phones and keyboards wiped", "Floors vacuumed and mopped", "The kitchen and break room", "Restrooms disinfected", "Bins emptied, fresh bags"];
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const joinAnd = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    let lastKey = "";

    const update = () => {
      const f = new FormData(form);
      const place = f.get("place") || "home";
      const clean = f.get("clean") || "regular";
      const often = f.get("often") || "once";
      const extras = f.getAll("extra");
      const area = f.get("area") || "Downtown";
      const day = f.get("day");
      const name = String(f.get("name") || "").trim();
      const office = place === "office", hotel = place === "hotel", pool = clean === "pool";
      $('[data-label="beds"]').textContent = office || hotel ? "Rooms" : "Bedrooms";
      $('[data-label="baths"]').textContent = office ? "Restrooms" : "Bathrooms";
      const rooms = office
        ? `${plural(vals.beds, "room", "rooms")} and ${plural(vals.baths, "restroom", "restrooms")}`
        : `${plural(vals.beds, hotel ? "room" : "bedroom", hotel ? "rooms" : "bedrooms")} and ${plural(vals.baths, "bathroom", "bathrooms")}`;
      const thing = (pool ? "at " : "for ") + PLACE[place] + (pool ? "" : ` with ${rooms}`);
      let dayTxt = "";
      if (day) {
        const [y, m, d] = day.split("-").map(Number);
        dayTxt = new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
      }
      const ex = extras.map((x) => EXTRA[x]).filter(Boolean);
      say.textContent = `${cap(CLEAN[clean])} ${thing} in ${area}, ${OFTEN[often]}.` +
        (ex.length ? ` Extras: ${joinAnd(ex)}.` : "") + (dayTxt ? ` On ${dayTxt}.` : "");
      const msg = `Hi! I found you on your website. I'd like a quote for ${CLEAN[clean]} ${thing} in ${area}, ${OFTEN[often]}.` +
        (ex.length ? ` Extras: ${joinAnd(ex)}.` : "") +
        (dayTxt ? ` The day I'd like: ${dayTxt}.` : "") +
        (name ? ` My name is ${name}.` : "");
      send.href = WA + enc(msg);
      const base = office && clean === "regular" ? OFFICE
        : hotel && (clean === "regular" || clean === "turnover") ? HOTEL : INCL[clean];
      const items = base.concat(ex.map(cap));
      const key = items.join("|");
      if (key !== lastKey) {
        lastKey = key;
        list.innerHTML = items.map((t) => `<li>${CK}<span>${t}</span></li>`).join("");
        if (canTick) { list.setAttribute("data-ticks", ""); tickList(list); }
      }
    };

    $$("[data-step]", form).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.step;
      const where = form.elements.place.value;
      const lo = 1, hi = where === "hotel" ? 60 : where === "office" ? 20 : 8;
      vals[k] = Math.max(lo, Math.min(hi, vals[k] + Number(b.dataset.d)));
      $(`[data-val="${k}"]`).textContent = vals[k];
      update();
    }));
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", (e) => e.preventDefault());
    update();
  }

  /* ---------------------------------------------------------------- phone dock: away while reading down */
  // It never covers the first screen (that one has its own buttons): it comes up when you scroll
  // back up further down the page, and goes away again while you read on.
  const dock = $(".dock");
  if (dock) {
    let y0 = window.scrollY;
    dock.classList.add("is-away");
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (Math.abs(y - y0) < 6) return;
      dock.classList.toggle("is-away", y > y0 || y < window.innerHeight * 0.8);
      y0 = y;
    }, { passive: true });
  }

  /* ---------------------------------------------------------------- motion layer */
  const motion = () => {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("motion");
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".top > *", { opacity: 0, duration: 0.6, stagger: 0.06 }, 0)
      .from(".hero-card, .pt-card", { y: 36, opacity: 0, duration: 0.8 }, 0.05)
      .from(".hero-card > *, .pt-card > *", { y: 22, opacity: 0, duration: 0.7, stagger: 0.08 }, 0.25)
      .from(".porthole, .pt-photo", { scale: 0.84, opacity: 0, duration: 1.1, ease: "power2.out" }, 0.1);
    ScrollTrigger.batch("[data-rise]", {
      start: "top 94%",
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, overwrite: true }),
    });
    $$(".tk-photo .round, .svc-photo .round, .wh-big .round").forEach((img) => {
      gsap.fromTo(img, { scale: 1.1, rotate: -3 }, {
        scale: 1, rotate: 0, ease: "none",
        scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
    if ($(".wh-small")) {
      gsap.fromTo(".wh-small", { y: 30 }, { y: -30, ease: "none", scrollTrigger: { trigger: ".where", start: "top bottom", end: "bottom top", scrub: true } });
    }
    const line = $(".band-line");
    if (line && window.SplitText) {
      gsap.registerPlugin(window.SplitText);
      const split = new window.SplitText(line, { type: "words" });
      gsap.from(split.words, {
        yPercent: 70, opacity: 0, duration: 0.85, stagger: 0.08, ease: "power3.out",
        scrollTrigger: { trigger: line, start: "top 86%", once: true },
      });
    }
    gsap.from(".foot > *", {
      y: 30, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power2.out",
      scrollTrigger: { trigger: ".foot", start: "top 92%", once: true },
    });
  };
  motion();
})();

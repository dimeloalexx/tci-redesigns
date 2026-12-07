// Barry's Golden Jerk, concept #50.
// The fire is lit Wednesday, Friday and Saturday from 3:30 to 11 pm, Cayman time (UTC-5, no daylight saving),
// as on the door sign and the Google listing.
(function () {
  "use strict";
  var WA = "13459176713";
  var FIRE_DAYS = [3, 5, 6];            // 0 = Sunday
  var OPEN = 15 * 60 + 30, CLOSE = 23 * 60;
  var DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cayman wall clock as a Date whose UTC fields are the local fields.
  function cayman() { return new Date(Date.now() - 5 * 3600 * 1000); }
  function mins(d) { return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function clock(m) {
    var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
    return h12 + (mm ? ":" + (mm < 10 ? "0" : "") + mm : "") + " " + ap;
  }
  function span(total) {
    var d = Math.floor(total / 1440), h = Math.floor((total % 1440) / 60), m = total % 60, out = [];
    if (d) out.push(d + (d === 1 ? " day" : " days"));
    if (h) out.push(h + (h === 1 ? " hour" : " hours"));
    if (!d && m) out.push(m + (m === 1 ? " minute" : " minutes"));
    return out.join(" and ") || "a moment";
  }
  function fireState() {
    var now = cayman(), day = now.getUTCDay(), m = mins(now);
    if (FIRE_DAYS.indexOf(day) > -1 && m >= OPEN && m < CLOSE) return { lit: true, day: day, left: CLOSE - m };
    for (var k = 0; k < 8; k++) {
      var dd = (day + k) % 7;
      if (FIRE_DAYS.indexOf(dd) < 0) continue;
      if (k === 0 && m >= OPEN) continue;
      return { lit: false, day: day, next: dd, wait: k * 1440 + OPEN - m, k: k };
    }
  }
  function renderFire() {
    var s = fireState();
    document.querySelectorAll("[data-fire]").forEach(function (box) {
      var state = box.querySelector(".fire-state"), week = box.querySelector(".week");
      box.classList.toggle("lit", s.lit);
      if (s.lit) {
        state.innerHTML = "<b>The fire is lit.</b> Barry's is open until 11 pm tonight." +
          "<span class=\"fire-when\">Closes in " + span(s.left) + ".</span>";
      } else {
        var when = s.k === 0 ? "today" : s.k === 1 ? "tomorrow" : DAY[s.next];
        state.innerHTML = "The fire is out. <b>Next fire: " + when + " at 3:30 pm.</b>" +
          "<span class=\"fire-when\">That's in " + span(s.wait) + ".</span>";
      }
      if (week) {
        week.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
          var on = FIRE_DAYS.indexOf(d) > -1, today = d === s.day;
          return "<li class=\"" + (on ? "on" : "") + (today ? " today" : "") + "\"><span aria-hidden=\"true\">" + SHORT[d].charAt(0) +
            "</span><span class=\"sr\">" + DAY[d] + (on ? ", fire day" : ", closed") + (today ? ", today" : "") + "</span></li>";
        }).join("");
      }
    });
  }
  if (document.querySelector("[data-fire]")) { renderFire(); setInterval(renderFire, 60000); }

  // Menu word on phones.
  var menuBtn = document.querySelector(".menu-word"), nav = document.querySelector(".nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.textContent = open ? "Close" : "Pages";
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) { if (nav.classList.contains("open") && !nav.contains(e.target)) setMenu(false); });
  }

  // Entrances: heading, then text, then picture, once per section.
  var rises = document.querySelectorAll(".rise");
  if ("IntersectionObserver" in window && !reduce) {
    document.querySelectorAll("section, .rowsx").forEach(function (sec) {
      sec.querySelectorAll(".rise").forEach(function (el, i) { el.style.setProperty("--i", i); });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rises.forEach(function (el) { io.observe(el); });
  } else {
    rises.forEach(function (el) { el.classList.add("in"); });
  }

  // Proof: the lit review title moves through the sentence every two seconds.
  var names = document.querySelectorAll(".proof-line .nm");
  if (names.length && !reduce) {
    var n = 0; names[0].classList.add("lit");
    setInterval(function () { names[n].classList.remove("lit"); n = (n + 1) % names.length; names[n].classList.add("lit"); }, 2000);
  } else names.forEach(function (x) { x.classList.add("lit"); });

  // Signature move: the monument feels heavy. It settles a little as the first screen leaves,
  // and the footer wordmark grows into place as the footer arrives.
  var mon = document.querySelector(".monument"), hero = document.querySelector(".hero"), wm = document.querySelector(".wordmark");
  function onScroll() {
    var vh = window.innerHeight;
    if (mon && hero) {
      var p = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight));
      var sc = 1 - 0.07 * p;
      mon.style.transform = "scale(" + sc + ")";
    }
    if (wm) {
      var r = wm.getBoundingClientRect(), q = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh * 0.35)));
      wm.style.transform = "scale(" + (0.93 + 0.07 * q) + ")";
    }
  }
  if (!reduce) {
    var ticking = false;
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); } }, { passive: true });
    onScroll();
  }

  // The order button follows once the first screen has gone.
  var heroEl = document.querySelector(".hero"), floatBtn = document.querySelector(".float-order");
  // It steps aside again where the page already ends in its own order rows and footer.
  var endEl = document.querySelector(".rowsx") || document.querySelector(".foot");
  function placeOrder() {
    var past = heroEl.getBoundingClientRect().bottom < 0;
    var atEnd = endEl && endEl.getBoundingClientRect().top < window.innerHeight;
    document.documentElement.classList.toggle("show-order", past && !atEnd);
  }
  if (heroEl && floatBtn) {
    var placing = false;
    window.addEventListener("scroll", function () { if (!placing) { placing = true; requestAnimationFrame(function () { placeOrder(); placing = false; }); } }, { passive: true });
    window.addEventListener("resize", placeOrder);
    placeOrder();
  }

  // Moving pictures: play only while on screen; never under reduced motion.
  document.querySelectorAll("video[data-loop]").forEach(function (v) {
    if (reduce) { v.removeAttribute("autoplay"); v.pause(); return; }
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    }).observe(v);
  });

  // Order slip (menu page): builds a WhatsApp message for Barry.
  var slip = document.querySelector("#slip");
  if (slip) {
    var counts = {};
    slip.querySelectorAll(".step").forEach(function (st) {
      var key = st.getAttribute("data-key"), out = st.querySelector("output");
      counts[key] = 0;
      st.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        counts[key] = Math.max(0, Math.min(20, counts[key] + (b.value === "+" ? 1 : -1)));
        out.textContent = counts[key];
      });
    });
    // Pick-up days: the next four fire days.
    var daySel = slip.querySelector("#day"), now = cayman(), m = mins(now), added = 0;
    daySel.innerHTML = "";
    for (var k = 0; k < 14 && added < 4; k++) {
      var d = new Date(now.getTime() + k * 86400000), wd = d.getUTCDay();
      if (FIRE_DAYS.indexOf(wd) < 0) continue;
      if (k === 0 && m >= CLOSE - 30) continue;
      var label = (k === 0 ? "Today, " : k === 1 ? "Tomorrow, " : "") + DAY[wd] + " " + d.getUTCDate() + " " + MONTH[d.getUTCMonth()];
      var o = document.createElement("option"); o.textContent = label; o.value = label; daySel.appendChild(o); added++;
    }
    var timeSel = slip.querySelector("#time");
    timeSel.innerHTML = "";
    for (var t = OPEN; t <= CLOSE - 30; t += 30) {
      var op = document.createElement("option"); op.textContent = clock(t); op.value = clock(t); timeSel.appendChild(op);
    }
    var msg = slip.querySelector(".slip-msg");
    slip.addEventListener("submit", function (e) {
      e.preventDefault();
      var items = [];
      slip.querySelectorAll(".step").forEach(function (st) {
        var k = st.getAttribute("data-key"), label = st.getAttribute("data-label");
        if (counts[k]) items.push(counts[k] + " x " + label);
      });
      if (!items.length) { msg.textContent = "Add at least one thing with the + buttons first."; slip.querySelector(".step button[value='+']").focus(); return; }
      var name = slip.querySelector("#name").value.trim();
      var text = "Hi Barry! I'd like to order jerk for pick-up on " + daySel.value + " at about " + timeSel.value + ":\n- " +
        items.join("\n- ") + (name ? "\nName: " + name : "") + "\nHow much will it be?";
      msg.textContent = "Opening WhatsApp with your order for Barry...";
      window.location.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
    });
  }
})();

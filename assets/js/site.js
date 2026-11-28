/* ajay-kumar.com — site behaviour (v3). Vanilla JS, no build step. */
(() => {
  "use strict";
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reduceMotion = reduce;
  const touch = matchMedia("(hover: none)").matches;
  const $ = (s, el) => (el || document).querySelector(s);

  if (touch) document.querySelector('.scene[data-i="0"] p').textContent = "Scroll to watch the jobs get scheduled.";

  /* ---------- preloader ---------- */
  const loader = $("#loader"), count = $("#count");
  let n = 0;
  const tick = () => {
    n = Math.min(100, n + Math.ceil((100 - n) / 9));
    count.textContent = n;
    if (n < 100) setTimeout(tick, reduce ? 0 : 45); else setTimeout(() => loader.classList.add("done"), 250);
  };
  tick();

  /* ---------- cursor ---------- */
  const cur = $("#cur"), ring = $("#ring");
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; cur.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
  document.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("pointerenter", () => ring.classList.add("big"));
    el.addEventListener("pointerleave", () => ring.classList.remove("big"));
  });

  /* ---------- particle field ---------- */
  const cv = $("#field"), ctx = cv.getContext("2d");
  let W = 0, H = 0, DPR = Math.min(2, devicePixelRatio || 1);
  const N = touch || innerWidth < 700 ? 700 : 1400;
  const P = [];
  for (let i = 0; i < N; i++) P.push({ x: Math.random(), y: Math.random(), hx: Math.random(), hy: Math.random(), vx: 0, vy: 0, s: Math.random(), bad: Math.random() < 0.025 });

  // graph nodes for scene 3
  const nodes = [];
  for (let k = 0; k < 26; k++) {
    const a = k * 2.399963, r = 0.08 + 0.33 * Math.sqrt(k / 26);
    nodes.push({ x: 0.62 + r * Math.cos(a) * 0.85, y: 0.42 + r * Math.sin(a) });
  }
  const edges = [];
  nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, (a.y - b.y)) < 0.17) edges.push([i, j]); }));

  const lanes = 6;
  const targets = (scene, p, i, t) => {
    switch (scene) {
      case 0: { // chaos, gentle drift
        return [p.hx + 0.03 * Math.sin(t * 0.0004 + i), p.hy + 0.03 * Math.cos(t * 0.0005 + i * 1.3)];
      }
      case 1: { // GPU lanes, moving right
        const lane = i % lanes;
        const x = ((p.s + t * 0.00006 * (1 + lane % 2)) % 1);
        return [0.08 + x * 0.88, 0.2 + lane * (0.5 / (lanes - 1))];
      }
      case 2: { // two bars: 1.0 and 0.25
        const left = i < N * 0.8;
        const k = left ? i : i - Math.floor(N * 0.8);
        const cols = 22, col = k % cols, row = Math.floor(k / cols);
        const rows = left ? Math.ceil(N * 0.8 / cols) : Math.ceil(N * 0.2 / cols);
        const x0 = left ? 0.40 : 0.70;
        return [x0 + col * 0.0095, 0.74 - (row / rows) * (left ? 0.58 : 0.145)];
      }
      case 3: { // knowledge graph
        const nd = nodes[i % nodes.length];
        const a = p.s * 6.283 + t * 0.0003, r = 0.006 + 0.028 * ((i * 7919) % 97) / 97;
        return [nd.x + r * Math.cos(a), nd.y + r * Math.sin(a) * 1.4];
      }
      case 4: { // tidy grid, bad ones caught in a box
        if (p.bad) { const b = i % 30; return [0.83 + (b % 6) * 0.016, 0.22 + Math.floor(b / 6) * 0.03]; }
        const cols = Math.ceil(Math.sqrt(N * 1.6)), c = i % cols, r = Math.floor(i / cols);
        return [0.30 + c * (0.44 / cols), 0.16 + r * (0.5 / Math.ceil(N / cols))];
      }
    }
    return [p.hx, p.hy];
  };

  const resize = () => {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  addEventListener("resize", resize); resize();

  const story = $("#story"), scenes = [...document.querySelectorAll(".scene")], chap = $("#chap"), barfill = $("#barfill");
  let prog = 0, sceneOn = 0;
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  const frame = (t) => {
    // cursor ring easing
    rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;

    // story progress 0..4
    const r = story.getBoundingClientRect();
    const total = story.offsetHeight - innerHeight;
    prog = Math.max(0, Math.min(4, (-r.top / total) * 4.6));
    const a = Math.floor(prog), b = Math.min(4, a + 1), f = ease(Math.max(0, Math.min(1, (prog - a) * 1.25)));
    const idx = Math.min(4, Math.round(prog));
    if (idx !== sceneOn) { scenes.forEach((s, i) => s.classList.toggle("on", i === idx)); sceneOn = idx; chap.textContent = `0${idx + 1} / 05`; }
    barfill.style.transform = `scaleX(${prog / 4})`;

    ctx.clearRect(0, 0, W, H);
    const cxp = mx / W, cyp = my / H;

    if (sceneOn === 3 || (a === 2 && f > 0.6) || (a === 3 && f < 0.4)) {
      const k = sceneOn === 3 ? 1 : 0.5;
      ctx.strokeStyle = `rgba(23,20,31,${0.12 * k})`; ctx.lineWidth = 1;
      ctx.beginPath();
      edges.forEach(([i, j]) => { ctx.moveTo(nodes[i].x * W, nodes[i].y * H); ctx.lineTo(nodes[j].x * W, nodes[j].y * H); });
      ctx.stroke();
    }

    for (let i = 0; i < N; i++) {
      const p = P[i];
      const [ax, ay] = targets(a, p, i, t), [bx, by] = targets(b, p, i, t);
      let tx = ax + (bx - ax) * f, ty = ay + (by - ay) * f;
      // stir with the cursor
      const dx = p.x - cxp, dy = (p.y - cyp) * (H / W), d2 = dx * dx + dy * dy;
      if (d2 < 0.012 && !touch) { const push = (0.012 - d2) * 2.2; p.vx += dx * push; p.vy += dy * push * (W / H); }
      p.vx += (tx - p.x) * 0.045; p.vy += (ty - p.y) * 0.045;
      p.vx *= 0.82; p.vy *= 0.82;
      p.x += reduce ? (tx - p.x) : p.vx; p.y += reduce ? (ty - p.y) : p.vy;

      const showBad = p.bad && prog > 3.4;
      const dim = a === 2 || b === 2 ? (i >= N * 0.8 ? 1 : 0.55 + 0.45 * (1 - (a === 2 ? (b === 2 ? 1 : 1 - f) : f))) : 1;
      ctx.fillStyle = showBad ? "#FF5A3C" : `rgba(23,20,31,${0.78 * dim})`;
      const size = showBad ? 3.2 : 1.6 + p.s * 1.2;
      ctx.fillRect(p.x * W - size / 2, p.y * H - size / 2, size, size);
    }
    if (sceneOn === 2) {
      ctx.fillStyle = "#5D5869"; ctx.font = "13px Instrument Sans, sans-serif";
      ctx.fillText("High-core CPU cluster · 1.00", 0.40 * W, 0.775 * H);
      ctx.fillStyle = "#FF5A3C";
      ctx.fillText("CPU-GPU cluster · 0.25", 0.70 * W, 0.775 * H);
    }
    if (prog > 3.4) {
      ctx.strokeStyle = "#FF5A3C"; ctx.lineWidth = 1.2;
      ctx.strokeRect(0.825 * W, 0.205 * H, 0.105 * W, 0.17 * H);
      ctx.fillStyle = "#FF5A3C"; ctx.font = "12px Instrument Sans, sans-serif";
      ctx.fillText("CAUGHT", 0.825 * W, 0.195 * H);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /* ---------- word-by-word manifesto ---------- */
  const man = $("#manifesto");
  man.innerHTML = man.textContent.split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
  const words = [...man.querySelectorAll(".w")];
  const lightWords = () => {
    const r = man.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    const lit = Math.floor(p * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", reduce || i < lit));
  };
  addEventListener("scroll", lightWords, { passive: true }); lightWords();

  /* ---------- reveals ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- hover peek on work rows ---------- */
  const peek = $("#peek"), tile = $("#peekTile");
  let px = 0, py = 0;
  document.querySelectorAll(".row").forEach((row) => {
    row.addEventListener("pointerenter", () => {
      tile.textContent = row.dataset.peek;
      tile.style.background = row.dataset.img ? `center/cover url(${row.dataset.img})` : row.dataset.color;
      peek.classList.add("on");
    });
    row.addEventListener("pointerleave", () => peek.classList.remove("on"));
  });
  const followPeek = () => { px += (mx + 170 - px) * 0.14; py += (my - py) * 0.14; peek.style.left = px + "px"; peek.style.top = py + "px"; requestAnimationFrame(followPeek); };
  followPeek();

  /* ---------- magnetic button ---------- */
  const mag = $("#magnet");
  mag.addEventListener("pointermove", (e) => {
    const r = mag.getBoundingClientRect();
    mag.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.35}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  });
  mag.addEventListener("pointerleave", () => { mag.style.transform = ""; });

  /* ---------- local time ---------- */
  const clock = $("#clock");
  const setClock = () => { clock.textContent = "Columbia, MO · " + new Date().toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" }); };
  setClock(); setInterval(setClock, 30000);

  /* ---------- filters (projects + publications) ---------- */
  $$("[data-filter-group]").forEach((group) => {
    const target = group.dataset.filterGroup;
    const items = $$(target);
    group.addEventListener("click", (e) => {
      const btn = e.target.closest("button"); if (!btn) return;
      $$("button", group).forEach((b) => b.classList.toggle("active", b === btn));
      const f = btn.dataset.filter;
      items.forEach((it) => { it.hidden = !(f === "all" || (it.dataset.tags || "").split(" ").includes(f)); });
    });
  });

  /* ---------- contact form ---------- */
  const form = $("#contact-form");
  if (form) {
    const status = $(".status", form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const action = form.getAttribute("action") || "";
      const name = data.get("name"), email = data.get("email"), subject = data.get("subject"), message = data.get("message");
      // Until a form endpoint is configured, hand the message to the visitor's mail app.
      if (!action || action.includes("YOUR_FORM_ID")) {
        const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
        window.location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${body}`;
        status.textContent = "Opening your mail app…";
        return;
      }
      status.textContent = "Sending…";
      try {
        const r = await fetch(action, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (r.ok) { form.reset(); status.textContent = "Sent. I will reply within a day or two."; }
        else throw new Error("bad status");
      } catch (err) {
        status.textContent = "Could not send. Please email me directly at " + form.dataset.to;
      }
    });
  }

  /* ---------- talk map ---------- */
  const mapEl = $("#talk-map");
  if (mapEl && window.L) {
    const map = L.map(mapEl, { scrollWheelZoom: false, worldCopyJump: true }).setView([35, -40], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 12,
    }).addTo(map);
    const icon = L.divIcon({ className: "", html: '<div class="map-pin"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });
    const stops = [
      [40.015, -105.27, "Boulder, CO", "IEEE IISWC 2026 · paper talk"],
      [39.95, -75.165, "Philadelphia, PA", "ACM BCB 2025 · paper talk"],
      [43.615, -116.2, "Boise, ID", "ACM CIKM 2024 · demo"],
      [45.764, 4.835, "Lyon, France", "ISMB/ECCB 2023 · G2PDeep tutorial"],
      [40.35, -74.66, "Princeton, NJ", "Siemens Technology · research internship, 2026"],
      [38.94, -92.33, "Columbia, MO", "University of Missouri · Ph.D., NSF workshop 2026"],
      [17.385, 78.486, "Hyderabad, India", "IRRI South Asia Hub · trained 100+ scientists"],
      [28.61, 77.21, "New Delhi, India", "University of Delhi · DIC-SPA"],
      [25.27, 82.99, "Varanasi, India", "Banaras Hindu University · M.Sc."],
    ];
    stops.forEach(([lat, lng, place, what]) => {
      L.marker([lat, lng], { icon }).addTo(map).bindPopup(`<b>${place}</b><br>${what}`);
    });
  }

})();

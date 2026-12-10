(() => {
  "use strict";

  // All Goosemas times are US Eastern, regardless of the visitor's timezone.
  const TZ = "America/New_York";

  // Goosemas dates by year (month is 1-based). Years not listed fall back to DEFAULT.
  // Each day runs midnight to midnight Eastern time.
  const GOOSEMAS = {
    2026: { eve: [12, 10], days: [[12, 11], [12, 12]] },
  };
  const DEFAULT = { eve: [12, 10], days: [[12, 11], [12, 12]] };

  // Testing: ?now=2026-12-10T23:59:50-05:00 starts the clock at that moment and keeps ticking.
  const params = new URLSearchParams(location.search);
  const override = params.get("now") ? new Date(params.get("now")) : null;
  const offset = override && !isNaN(override) ? override.getTime() - Date.now() : 0;
  const now = () => new Date(Date.now() + offset);

  // Wall-clock parts of an instant in Eastern time.
  const partsFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  });
  function etParts(date) {
    const p = {};
    for (const { type, value } of partsFmt.formatToParts(date)) p[type] = Number(value);
    return p;
  }

  // The instant when it is y-m-d h:min in Eastern time (handles EST/EDT).
  function et(y, m, d, h = 0, min = 0) {
    const want = Date.UTC(y, m - 1, d, h, min);
    let guess = want;
    for (let i = 0; i < 2; i++) {
      const p = etParts(new Date(guess));
      const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
      guess += want - seen;
    }
    return new Date(guess);
  }

  function window_(year) {
    const cfg = GOOSEMAS[year] || DEFAULT;
    const days = cfg.days.map(([m, d]) => et(year, m, d));
    const [lm, ld] = cfg.days[cfg.days.length - 1];
    return {
      year,
      eve: et(year, ...cfg.eve),
      start: days[0],
      end: et(year, lm, ld + 1),
      days,
    };
  }

  function status(t) {
    const year = etParts(t).year;
    const w = window_(year);
    if (t < w.eve) return { state: "before", w, target: w.start };
    if (t < w.start) return { state: "eve", w, target: w.start };
    if (t < w.end) {
      let day = 1;
      w.days.forEach((d, i) => { if (t >= d) day = i + 1; });
      return { state: "goosemas", w, target: w.end, day };
    }
    const next = window_(year + 1);
    return { state: "after", w: next, prev: w, target: next.start };
  }

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const answer = $("answer");
  const subtitle = $("subtitle");
  const countdown = $("countdown");
  const countdownLabel = $("countdown-label");
  const nums = {};
  document.querySelectorAll(".num").forEach((el) => (nums[el.dataset.unit] = el));

  const fmtDate = (d) => d.toLocaleDateString(undefined, { timeZone: TZ, weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const fmtTime = (d, tz) => d.toLocaleTimeString(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit" });

  // "(Thu 9:00 PM your time)" when the visitor isn't on Eastern time.
  const localTZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sameAsET = (d) => fmtTime(d, TZ) === fmtTime(d, localTZ);
  function yourTime(d) {
    if (sameAsET(d)) return "";
    const day = d.toLocaleDateString(undefined, { timeZone: TZ, weekday: "short" }) === d.toLocaleDateString(undefined, { weekday: "short" })
      ? "" : `${d.toLocaleDateString(undefined, { weekday: "short" })} `;
    return ` (${day}${fmtTime(d, localTZ)} your time)`;
  }

  const COPY = {
    before: (s) => ({
      answer: "Not yet. 🪿",
      sub: `The flock is still migrating. Goosemas Eve lands on ${fmtDate(s.w.eve)}, and Goosemas arrives at midnight ET on ${fmtDate(s.w.start)}${yourTime(s.w.start)}.`,
      label: `Countdown to Goosemas ${s.w.year}`,
    }),
    eve: (s) => ({
      answer: "It's Goosemas Eve! ✨",
      sub: `Hang your stockings by the merch table. Put the Hot Tea on. Goosemas begins at midnight ET${yourTime(s.w.start)}.`,
      label: "Goosemas begins in",
    }),
    goosemas: (s) => ({
      answer: "YES! IT'S GOOSEMAS! 🎄",
      sub: `Day ${s.day} of ${s.w.days.length}. Honk if you love jams. Merry Goosemas to the whole flock!`,
      label: "Goosemas magic remaining",
    }),
    after: (s) => ({
      answer: "Goosemas has passed. 🥲",
      sub: `Goosemas ${s.prev.year} is in the books. Rest those dancing feet: the flock returns at midnight ET on ${fmtDate(s.w.start)}${yourTime(s.w.start)}.`,
      label: `Countdown to Goosemas ${s.w.year}`,
    }),
  };

  let currentKey = null;

  function render() {
    const t = now();
    const s = status(t);
    const key = `${s.state}-${s.w.year}-${s.day || 0}`;

    if (key !== currentKey) {
      currentKey = key;
      const c = COPY[s.state](s);
      document.body.dataset.state = s.state;
      document.body.className = `state-${s.state}`;
      if (s.state === "goosemas" || s.state === "eve") document.body.classList.add("celebrate");
      answer.textContent = c.answer;
      subtitle.textContent = c.sub;
      countdownLabel.textContent = c.label;
      // No countdown once Goosemas is over; the subtitle says when it returns.
      countdown.hidden = s.state === "after";
      document.title = s.state === "goosemas" ? "🎄 YES! It's Goosemas!" : s.state === "eve" ? "✨ It's Goosemas Eve!" : "Is It Goosemas?";
      renderCalendar(s, t);
      startCelebration(s.state);
      buildAftermath(s.state);
    }

    document.documentElement.style.setProperty("--glow", glowLevel(s, t).toFixed(3));

    const ms = Math.max(0, s.target - t);
    const total = Math.floor(ms / 1000);
    setNum("days", Math.floor(total / 86400), false);
    setNum("hours", Math.floor((total % 86400) / 3600), true);
    setNum("minutes", Math.floor((total % 3600) / 60), true);
    setNum("seconds", total % 60, true);
  }

  // Snow glow ramps up over the celebration: 0.25 -> 0.6 across Eve, 0.6 -> 1 across Goosemas.
  function glowLevel(s, t) {
    const progress = (from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
    if (s.state === "eve") return 0.25 + 0.35 * progress(s.w.eve, s.w.start);
    if (s.state === "goosemas") return 0.6 + 0.4 * progress(s.w.start, s.w.end);
    return 0;
  }

  function setNum(unit, value, pad) {
    const el = nums[unit];
    const text = pad ? String(value).padStart(2, "0") : String(value);
    if (el.textContent === text) return;
    el.textContent = text;
    el.classList.remove("tick");
    void el.offsetWidth; // restart animation
    el.classList.add("tick");
  }

  function renderCalendar(s, t) {
    const w = s.w;
    const items = [{ date: w.eve, label: "Goosemas Eve", cls: "eve" }].concat(
      w.days.map((d, i) => ({ date: d, label: `Goosemas Day ${i + 1}`, cls: "" }))
    );
    const ymd = (d) => { const p = etParts(d); return `${p.year}-${p.month}-${p.day}`; };
    const today = ymd(t);
    const opt = (o) => ({ timeZone: TZ, ...o });
    $("days").innerHTML = items
      .map(
        (it) => `
      <div class="day ${it.cls} ${ymd(it.date) === today ? "today" : ""}">
        <div class="top">${it.label}</div>
        <div class="date">${it.date.toLocaleDateString(undefined, opt({ month: "short", day: "numeric" }))}</div>
        <div class="dow">${it.date.toLocaleDateString(undefined, opt({ weekday: "long" }))}, ${etParts(it.date).year}</div>
      </div>`
      )
      .join("");
  }

  // ---------- Decorations ----------
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function buildLights() {
    const colors = ["#d62839", "#1f8a4c", "#f6c445", "#3fa9f5", "#ff8a1f", "#ff5ac8"];
    const n = Math.ceil(window.innerWidth / 48) + 2;
    const ul = document.querySelector(".lights");
    ul.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const li = document.createElement("li");
      li.style.setProperty("--c", colors[i % colors.length]);
      li.style.animationDelay = `${(i % 3) * 0.45}s`;
      ul.appendChild(li);
    }
  }

  function buildSnow() {
    if (reduceMotion) return;
    const box = $("snow");
    // U+FE0E asks for text (not emoji) presentation, so iOS draws a glyph that takes
    // the CSS color instead of the fixed blue snowflake emoji.
    const glyphs = ["❄\uFE0E", "❅\uFE0E", "❆\uFE0E", "•"];
    for (let i = 0; i < 60; i++) {
      const f = document.createElement("span");
      f.className = "flake";
      f.textContent = glyphs[i % glyphs.length];
      f.style.left = `${Math.random() * 100}vw`;
      f.style.fontSize = `${8 + Math.random() * 16}px`;
      f.style.opacity = (0.4 + Math.random() * 0.6).toFixed(2);
      f.style.setProperty("--drift", `${(Math.random() - 0.5) * 120}px`);
      f.style.setProperty("--fall-dur", `${8 + Math.random() * 12}s`);
      f.style.setProperty("--fall-delay", `${-Math.random() * 20}s`);
      f.style.setProperty("--psy-dur", `${2 + Math.random() * 3}s`);
      f.style.setProperty("--psy-delay", `${-Math.random() * 5}s`);
      box.appendChild(f);
    }
  }

  // ---------- Celebration (Goosemas + Eve) ----------
  let flockTimer = null;
  let confettiRunning = false;

  function startCelebration(state) {
    clearInterval(flockTimer);
    flockTimer = null;
    confettiRunning = false;
    if (reduceMotion || (state !== "goosemas" && state !== "eve")) return;

    const isGoosemas = state === "goosemas";
    launchFlock(isGoosemas ? 7 : 4);
    flockTimer = setInterval(() => launchFlock(isGoosemas ? 7 : 4), isGoosemas ? 6000 : 9000);
    startConfetti(isGoosemas ? 160 : 70, isGoosemas);
  }

  // V-formation of geese crossing the sky
  function launchFlock(size) {
    const flock = $("flock");
    const baseTop = 10 + Math.random() * 50;
    const duration = 7 + Math.random() * 3;
    for (let i = 0; i < size; i++) {
      const row = Math.ceil(i / 2);
      const side = i % 2 === 0 ? 1 : -1;
      const g = document.createElement("div");
      g.className = "flying-goose";
      g.textContent = "🪿";
      g.style.top = `calc(${baseTop}vh + ${i === 0 ? 0 : side * row * 34}px)`;
      g.style.animationDuration = `${duration}s`;
      g.style.animationDelay = `${row * 0.25}s`;
      g.addEventListener("animationend", () => g.remove());
      flock.appendChild(g);
    }
  }

  function startConfetti(count, heavy) {
    const canvas = $("confetti");
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener("resize", resize);

    const colors = ["#d62839", "#1f8a4c", "#f6c445", "#ffffff", "#ff8a1f"];
    const shapes = heavy ? ["rect", "rect", "circle", "star", "feather"] : ["star", "circle", "feather"];
    const make = (initial) => ({
      x: Math.random() * innerWidth,
      y: initial ? Math.random() * innerHeight : -20,
      vy: 1 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 1.2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      size: 5 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      wobble: Math.random() * Math.PI * 2,
    });
    const parts = Array.from({ length: count }, () => make(true));
    confettiRunning = true;

    const star = (r) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 ? r / 2.2 : r;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    };

    const frame = () => {
      if (!confettiRunning) {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        removeEventListener("resize", resize);
        return;
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.wobble += 0.05;
        p.x += p.vx + Math.sin(p.wobble) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > innerHeight + 20) Object.assign(p, make(false));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2); ctx.fill(); }
        else if (p.shape === "star") star(p.size / 1.4);
        else {
          // goose feather
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.35, p.size * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#c9d3d6";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.1);
          ctx.lineTo(0, p.size * 1.3);
          ctx.stroke();
        }
        ctx.restore();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Click the goose to honk
  document.querySelector(".goose-stage").addEventListener("click", () => {
    const h = document.querySelector(".honk");
    h.style.animation = "none";
    void h.offsetWidth;
    h.style.animation = "honkpop 1.2s ease-in-out 1";
    setTimeout(() => (h.style.animation = ""), 1250);
  });

  // ---------- Aftermath (after Goosemas) ----------
  // A passed-out goose: on its back, feet up, X eyes, hat knocked off.
  const SLEEPY_GOOSE = `
    <svg viewBox="0 0 130 80" xmlns="http://www.w3.org/2000/svg">
      <path d="M78 34 L74 10 M96 34 L100 12" stroke="#1d2b22" stroke-width="4" stroke-linecap="round"/>
      <path d="M74 10 L64 4 L82 2 Z M100 12 L92 3 L110 5 Z" fill="#ff8a1f" stroke="#1d2b22" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="84" cy="52" rx="40" ry="20" fill="#fdfdfd" stroke="#1d2b22" stroke-width="4"/>
      <path d="M68 48 Q86 66 106 50" fill="none" stroke="#c9d3d6" stroke-width="4" stroke-linecap="round"/>
      <path d="M48 56 Q30 66 18 62" fill="none" stroke="#1d2b22" stroke-width="20" stroke-linecap="round"/>
      <path d="M48 56 Q30 66 18 62" fill="none" stroke="#fdfdfd" stroke-width="13" stroke-linecap="round"/>
      <circle cx="16" cy="62" r="12" fill="#fdfdfd" stroke="#1d2b22" stroke-width="4"/>
      <path d="M8 70 L-2 78 L12 75 Z" fill="#ff8a1f" stroke="#1d2b22" stroke-width="3" stroke-linejoin="round"/>
      <path d="M10 56 L16 62 M16 56 L10 62" stroke="#1d2b22" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M44 74 Q36 56 52 52 Q54 64 60 72 Z" fill="#d62839" stroke="#1d2b22" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="62" cy="74" r="5" fill="#fff" stroke="#1d2b22" stroke-width="2.5"/>
    </svg>`;

  // The pinned footer's height varies with wrapping, so measure it for the CSS.
  function measureFooter() {
    const h = document.body.classList.contains("state-after") ? document.querySelector("footer").offsetHeight : 0;
    document.documentElement.style.setProperty("--footer-h", `${h}px`);
  }
  addEventListener("resize", measureFooter);

  let aftermathBuilt = false;
  function buildAftermath(state) {
    const box = $("aftermath");
    measureFooter();
    if (state !== "after") { box.innerHTML = ""; aftermathBuilt = false; return; }
    if (aftermathBuilt) return;
    aftermathBuilt = true;

    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const parts = [];

    // Litter: glowing snowflakes, feathers, confetti
    const width = Math.max(320, innerWidth);
    const litterCount = Math.round(width / 9);
    const confettiColors = ["#d62839", "#1f8a4c", "#f6c445", "#ffffff", "#ff8a1f", "#3fa9f5", "#ff5ac8"];
    for (let i = 0; i < litterCount; i++) {
      const x = rand(0, 100).toFixed(2), y = rand(30, 96).toFixed(1), r = rand(0, 360).toFixed(0);
      const kind = pick(["flake", "flake", "feather", "confetti", "confetti", "confetti"]);
      if (kind === "flake") {
        const hue = Math.floor(rand(0, 360));
        parts.push(`<span class="litter flake" style="left:${x}%;top:${y}%;--h:${hue};--r:${r}deg;--d:${rand(1.5, 4).toFixed(2)}s;--delay:${-rand(0, 4).toFixed(2)}s;font-size:${rand(10, 20).toFixed(0)}px">${pick(["❄\uFE0E", "❅\uFE0E", "❆\uFE0E"])}</span>`);
      } else if (kind === "feather") {
        parts.push(`<span class="litter feather" style="left:${x}%;top:${y}%;--r:${r}deg;width:${rand(14, 24).toFixed(0)}px"></span>`);
      } else {
        parts.push(`<span class="litter confetti" style="left:${x}%;top:${y}%;--r:${r}deg;background:${pick(confettiColors)}"></span>`);
      }
    }

    // Passed-out geese, spread across the width with some jitter
    const geese = Math.max(3, Math.round(width / 210));
    for (let i = 0; i < geese; i++) {
      const x = ((i + 0.5) / geese) * 100 + rand(-4, 4);
      const flip = Math.random() < 0.5 ? -1 : 1;
      const size = rand(0.6, 0.85).toFixed(2); // fraction of the ground height
      parts.push(`
        <div class="sleepy" style="left:${x.toFixed(1)}%;top:${rand(30, 48).toFixed(0)}%;width:calc(var(--ground-h) * ${size});--flip:${flip};--tilt:${rand(-8, 8).toFixed(0)}deg">
          ${SLEEPY_GOOSE}
          <span class="zzz" style="--delay:${-rand(0, 3).toFixed(2)}s"><i>z</i><i>z</i><i>Z</i></span>
        </div>`);
    }
    box.innerHTML = parts.join("");
  }

  buildLights();
  buildSnow();
  addEventListener("resize", buildLights);
  render();
  // Align ticks to the second boundary for crisp second-precision updates.
  const loop = () => {
    render();
    setTimeout(loop, 1000 - (now().getTime() % 1000) + 5);
  };
  setTimeout(loop, 1000 - (now().getTime() % 1000) + 5);
})();

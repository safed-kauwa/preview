/* Safed Kauwa: the "Show more" grid under On stage. Same hand-placed layout, hovers, scrubbing, filters and
   player as the studio's /pitch page, in this site's black and white. */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, COLS = 24;
const go = (v) => v.play()?.catch(() => {});

export function pitch(root) {
  const grid = $(".pg", root), tiles = $$(".pt", grid), vids = tiles.filter((t) => t.dataset.kind === "v");
  let filter = null, on = false;
  const ar = (t) => +t.dataset.w / +t.dataset.h, shown = (t) => !filter || filter === t.dataset.kind, vid = (t) => $("video", t);

  /* ---------- layouts ---------- */
  function clear() {
    grid.classList.remove("free", "masonry", "vgrid"); grid.style.gridTemplateColumns = grid.style.gridAutoRows = "";
    tiles.forEach((t) => { t.style.cssText = ""; t.hidden = !shown(t); grid.append(t); if (!shown(t)) vid(t)?.pause(); });
    $$(".pcol", grid).forEach((c) => c.remove());
  }
  function layout() {
    clear(); const cs = getComputedStyle(grid), gap = parseFloat(cs.columnGap) || 0, W = grid.clientWidth; if (!W) return;
    if (filter === "v") { // upright videos stand between two columns of wide ones
      const wide = W >= 600 ? 2 : 1, L = (W - wide * gap - gap * 9 / 16) / (wide + 81 / 128), Lh = L * 9 / 16, P = (2 * Lh + gap) * 9 / 16;
      grid.classList.add("vgrid"); grid.style.gridTemplateColumns = wide === 2 ? `${L}px ${P}px ${L}px` : `${P}px ${L}px`; grid.style.gridAutoRows = Lh + "px";
      tiles.filter(shown).sort((a, b) => (ar(a) < 1 ? 0 : 1) - (ar(b) < 1 ? 0 : 1)).forEach((t) => { const up = ar(t) < 1; grid.append(t); t.style.gridColumn = up ? (wide === 2 ? "2" : "1") : "auto"; t.style.gridRow = up ? "span 2" : "span 1"; });
    } else if (filter) { // photos: shortest column first
      const n = W >= 1100 ? 4 : W >= 600 ? 3 : 2, cols = Array.from({ length: n }, () => { const c = document.createElement("div"); c.className = "pcol"; grid.append(c); return [c, 0]; });
      grid.classList.add("masonry"); tiles.filter(shown).forEach((t) => { const c = cols.reduce((a, b) => (b[1] < a[1] ? b : a)); c[0].append(t); c[1] += 1 / ar(t) + .04; t.style.aspectRatio = ar(t); });
    } else if (W >= 860) { // the hand-placed grid
      grid.classList.add("free"); grid.style.gridTemplateColumns = `repeat(${COLS}, minmax(0, 1fr))`; grid.style.gridAutoRows = (W - gap * (COLS - 1)) / COLS + "px";
      tiles.forEach((t) => { const [x, y, w, h] = t.dataset.at.split(" ").map(Number); t.style.gridColumn = `${x + 1} / span ${w}`; t.style.gridRow = `${y + 1} / span ${h}`; });
    } else { // small screens: full rows, in the same order
      const want = W < 520 ? 230 : 300, rows = []; let row = [], sum = 0;
      tiles.forEach((t) => {
        const a = ar(t);
        if (row.length) { const h1 = (W - gap * row.length) / (sum + a), h0 = (W - gap * (row.length - 1)) / sum; if (h1 < want * .72 || (Math.abs(h0 - want) <= Math.abs(h1 - want) && h0 <= want * 1.6)) { rows.push(row); row = []; sum = 0; } }
        row.push(t); sum += a;
      });
      if (row.length) rows.push(row);
      rows.forEach((r) => { const s = r.reduce((n, t) => n + ar(t), 0), room = W - gap * (r.length - 1) - .5, h = room / s; r.forEach((t) => { t.style.width = ar(t) * h + "px"; t.style.height = h + "px"; }); });
    }
  }
  // tiles pop in one after another, in reading order
  function pop() {
    if (calm) return;
    tiles.filter(shown).map((t) => { const r = t.getBoundingClientRect(); return { t, y: Math.round(r.top / 40), x: r.left }; }).sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach(({ t }, i) => { t.classList.remove("pop"); void t.offsetWidth; t.style.animationDelay = Math.min(i * 45, 700) + "ms"; t.classList.add("pop"); });
  }
  tiles.forEach((t) => t.addEventListener("animationend", (e) => { if (e.animationName === "tilePop") { t.classList.remove("pop"); t.style.animationDelay = ""; } }));

  const fs = $$("[data-f]", root);
  fs.forEach((b) => b.addEventListener("click", () => {
    let f = b.dataset.f || null; if (f === filter) { if (!f) return; f = null; } filter = f;
    fs.forEach((x) => x.setAttribute("aria-pressed", (x.dataset.f || null) === filter)); grid.classList.add("swap");
    setTimeout(() => { layout(); pop(); grid.classList.remove("swap"); look(); }, calm ? 0 : 220);
  }));

  /* ---------- videos in the grid: silent, only while on screen; move across one to scrub it ---------- */
  const look = () => vids.forEach((t) => { const r = t.getBoundingClientRect(); if (on && shown(t) && !box.open && !calm && r.bottom > -200 && r.top < innerHeight + 200) go(vid(t)); else vid(t).pause(); });
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting !== undefined)) look(); }, { rootMargin: "200px" });
  vids.forEach((t) => {
    const v = vid(t), bar = $(".pt__scrub i", t); let raf = 0, at = 0; v.muted = true; io.observe(t);
    t.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { t.classList.add("scrubbing"); v.pause(); } });
    t.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !v.duration) return; const r = t.getBoundingClientRect(); at = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); bar.style.width = at * 100 + "%";
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; v.currentTime = at * v.duration; });
    });
    t.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { t.classList.remove("scrubbing"); look(); } });
  });

  /* ---------- viewer ---------- */
  const box = document.createElement("dialog"); box.className = "lb"; box.setAttribute("aria-label", "Photo and video viewer");
  const I = { play: "M4 2h2v2h2v2h2v4H8v2H6v2H4z", pause: "M3 2h4v12H3zM9 2h4v12H9z", vol: "M2 6h2V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H2zM10 6h1v4h-1zM12 4h1v8h-1z", mute: "M2 6h2V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H2zM10 6h1v1h1V6h1v1h-1v2h1v1h-1V9h-1v1h-1V9h1V7h-1z", full: "M2 2h5v2H4v3H2zM9 2h5v5h-2V4H9zM2 9h2v3h3v2H2zM12 9h2v5H9v-2h3z", x: "M3 3h2v2h2v2h2V5h2V3h2v2h-2v2H9v2h2v2h2v2h-2v-2H9V9H7v2H5v2H3v-2h2V9h2V7H5V5H3z", prev: "M10 2h2v2h-2v2H8v4h2v2h2v2h-2v-2H8v-2H6V9H5V7h1V6h2V4h2z", next: "M6 2H4v2h2v2h2v4H6v2H4v2h2v-2h2v-2h2V9h1V7h-1V6H8V4H6z" };
  const ic = (k) => `<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="${I[k]}"/></svg>`;
  box.innerHTML = `<canvas class="lb__viz" aria-hidden="true"></canvas><div class="pl paused" hidden><video playsinline loop></video><button type="button" class="pl__big" aria-label="Play">${ic("play")}</button><div class="pl__bar"><button type="button" data-play aria-label="Play">${ic("play")}</button><span class="pl__time">0:00 / 0:00</span><div class="pl__track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="pl__rail"><i class="pl__buf"></i><i class="pl__fill"></i></div></div><button type="button" data-mute aria-label="Mute">${ic("vol")}</button><button type="button" data-full aria-label="Full screen">${ic("full")}</button></div></div><img alt="" hidden><button type="button" class="lb__x" aria-label="Close">${ic("x")}</button><button type="button" class="lb__p" aria-label="Previous">${ic("prev")}</button><button type="button" class="lb__n" aria-label="Next">${ic("next")}</button><p class="lb__cap" role="status"></p>`;
  document.body.append(box);
  const pl = $(".pl", box), v = $("video", pl), im = $(":scope > img", box), viz = $(".lb__viz", box), track = $(".pl__track", box), fill = $(".pl__fill", box), buf = $(".pl__buf", box), time = $(".pl__time", box), play = $("[data-play]", box), big = $(".pl__big", box), mute = $("[data-mute]", box);
  let now = 0, shutT = 0;

  // sound bars along the bottom, stacked in pixels
  let ctx = null, an = null, freq = null, raf = 0, levels = []; const g = viz.getContext("2d");
  function sound() { try { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); const s = ctx.createMediaElementSource(v); an = ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = .78; s.connect(an); an.connect(ctx.destination); freq = new Uint8Array(an.frequencyBinCount); } if (ctx.state === "suspended") ctx.resume(); } catch { an = null; } }
  function draw() {
    raf = requestAnimationFrame(draw); const d = Math.min(2, devicePixelRatio || 1), W = viz.clientWidth, H = viz.clientHeight; if (viz.width !== Math.round(W * d)) { viz.width = Math.round(W * d); viz.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const px = 4, step = 10, n = Math.floor(W / step), live = an && !v.paused, room = Math.max(8, Math.min(H - 6, viz.getBoundingClientRect().bottom - pl.getBoundingClientRect().bottom - 10)); if (live) an.getByteFrequencyData(freq); g.fillStyle = "#fff";
    for (let i = 0; i < n; i++) {
      const k = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2); let t = 0; if (live) { t = freq[Math.min(freq.length - 1, Math.floor(Math.pow(k, 1.6) * freq.length * .72))] / 255; t = t * t * 1.15; }
      let c = levels[i] || 0; c += (t - c) * (t > c ? .45 : .12); levels[i] = c; const rows = Math.max(1, Math.round(Math.min(1, c) * room / (px + 2))), x = i * step + (W - n * step) / 2;
      for (let r = 0; r < rows; r++) { g.globalAlpha = 1 - r / rows * .7; g.fillRect(x, H - (r + 1) * (px + 2), px * 1.5, px); }
    }
    g.globalAlpha = 1;
  }
  const quiet = () => { cancelAnimationFrame(raf); raf = 0; levels = []; g.clearRect(0, 0, viz.width, viz.height); };

  function show(i, dir = 1) {
    now = (i + tiles.length) % tiles.length; for (let n = 0; n < tiles.length && !shown(tiles[now]); n++) now = (now + dir + tiles.length) % tiles.length;
    const t = tiles[now], isV = t.dataset.kind === "v"; v.pause(); pl.hidden = !isV; im.hidden = isV; $(".lb__cap", box).textContent = $(".pt__cap", t).textContent;
    if (isV) { im.removeAttribute("src"); sound(); if (!raf) draw(); v.poster = vid(t).poster; v.style.aspectRatio = ar(t); v.src = t.dataset.src; if (t.classList.contains("scrubbing") && vid(t).currentTime) { const at = vid(t).currentTime; v.addEventListener("loadedmetadata", () => { v.currentTime = at; }, { once: true }); } v.muted = false; v.play()?.catch((e) => { if (e.name === "NotAllowedError") { v.muted = true; go(v); } }); /* sound blocked: play silently */ }
    else { quiet(); v.removeAttribute("src"); v.load(); im.src = t.dataset.src; im.alt = $("img", t).alt; }
    if (!box.open) { clearTimeout(shutT); box.showModal(); document.documentElement.style.overflow = "hidden"; requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("open"))); look(); }
  }
  function shut() { if (!box.classList.contains("open")) return; box.classList.remove("open"); quiet(); v.pause(); shutT = setTimeout(() => { box.close(); v.removeAttribute("src"); v.load(); im.removeAttribute("src"); document.documentElement.style.overflow = ""; tiles[now].focus({ preventScroll: true }); tiles[now].scrollIntoView({ block: "nearest" }); look(); }, calm ? 0 : 350); }
  tiles.forEach((t, i) => t.addEventListener("click", () => show(i)));
  $(".lb__x", box).onclick = shut; $(".lb__p", box).onclick = () => show(now - 1, -1); $(".lb__n", box).onclick = () => show(now + 1);
  box.addEventListener("click", (e) => e.target === box && shut()); box.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
  let sx = null; box.addEventListener("touchstart", (e) => { sx = e.target.closest(".pl__bar") ? null : e.touches[0].clientX; }, { passive: true }); box.addEventListener("touchend", (e) => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) d < 0 ? show(now + 1) : show(now - 1, -1); sx = null; });

  // player
  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const paint = () => { const d = v.duration || 0, p = d ? v.currentTime / d * 100 : 0; fill.style.width = p + "%"; track.setAttribute("aria-valuenow", Math.round(p)); track.setAttribute("aria-valuetext", fmt(v.currentTime)); time.textContent = fmt(v.currentTime) + " / " + fmt(d); if (d && v.buffered.length) buf.style.width = v.buffered.end(v.buffered.length - 1) / d * 100 + "%"; };
  let idle = 0; const wake = () => { pl.classList.remove("idle"); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => { if (!pl.classList.contains("seeking") && !pl.contains(document.activeElement)) pl.classList.add("idle"); }, 2200); };
  const sync = () => { const p = v.paused; pl.classList.toggle("paused", p); for (const b of [play, big]) { b.innerHTML = ic(p ? "play" : "pause"); b.setAttribute("aria-label", p ? "Play" : "Pause"); } wake(); };
  const toggle = () => (v.paused ? go(v) : v.pause());
  ["timeupdate", "durationchange", "progress", "loadedmetadata"].forEach((e) => v.addEventListener(e, paint)); ["play", "pause"].forEach((e) => v.addEventListener(e, sync));
  v.addEventListener("volumechange", () => { mute.innerHTML = ic(v.muted ? "mute" : "vol"); mute.setAttribute("aria-label", v.muted ? "Unmute" : "Mute"); });
  v.onclick = play.onclick = big.onclick = toggle; mute.onclick = () => { v.muted = !v.muted; };
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : pl.requestFullscreen ? pl.requestFullscreen() : v.webkitEnterFullscreen?.()); $("[data-full]", box).onclick = full; pl.addEventListener("pointermove", wake);
  const seek = (e) => { const r = track.getBoundingClientRect(); if (v.duration) { v.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * v.duration; paint(); } };
  track.addEventListener("pointerdown", (e) => { pl.classList.add("seeking"); track.setPointerCapture(e.pointerId); seek(e); }); track.addEventListener("pointermove", (e) => pl.classList.contains("seeking") && seek(e)); for (const e of ["pointerup", "pointercancel"]) track.addEventListener(e, () => { pl.classList.remove("seeking"); wake(); });
  box.addEventListener("keydown", (e) => {
    const isV = !pl.hidden, k = e.key;
    if (e.target === track && (k === "ArrowLeft" || k === "ArrowRight")) { e.preventDefault(); v.currentTime += k === "ArrowRight" ? 5 : -5; return; }
    if (k === "ArrowRight") show(now + 1); else if (k === "ArrowLeft") show(now - 1, -1); else if (isV && (k === "k" || (k === " " && e.target.tagName !== "BUTTON"))) { e.preventDefault(); toggle(); } else if (isV && k === "m") v.muted = !v.muted; else if (isV && k === "f") full();
  });

  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (on) { layout(); look(); } }, 150); });
  return {
    open() { on = true; root.hidden = false; vids.forEach((t) => { const e = vid(t); if (!e.src) { e.src = e.dataset.src; e.preload = "metadata"; } }); layout(); pop(); look(); },
    close() { on = false; look(); root.hidden = true; },
  };
}

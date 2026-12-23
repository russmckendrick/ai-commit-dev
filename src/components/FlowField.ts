// Two bundles of curves share a focal point at the terminal. Light and code
// travel along the same paths, so they stay in sync during scroll and resize.
export function flowField(canvas: HTMLCanvasElement, panel: HTMLElement) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const theatre = canvas.closest<HTMLElement>(".theatre")!;
  const scenes = Array.from(theatre.querySelectorAll<HTMLElement>(".scene"));
  const next = theatre.querySelector<HTMLButtonElement>(".next-shot")!;
  const freeze = theatre.querySelector<HTMLButtonElement>(".freeze")!;
  const scrub = theatre.querySelector<HTMLElement>(".scrub i")!;
  const root = document.documentElement;
  const motion = matchMedia(
    "(prefers-reduced-motion: reduce), (max-height: 480px)",
  );
  const shell = canvas.closest<HTMLElement>(".intro")!;
  let w = 0,
    h = 0,
    focus = 0,
    top = 0,
    length = 1,
    t = 0,
    frame = 0,
    last = 0;
  let inView = true,
    still = false,
    light = false;
  let px = 0,
    py = 0,
    x = 0,
    y = 0,
    scroll = 0,
    burst = 0;
  let palette: string[][] = [];
  let seed = 731;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 620 }, () => ({
    x: rand(),
    y: rand(),
    z: rand(),
    phase: rand() * 6.28,
  }));
  const sparks = Array.from({ length: 1250 }, () => ({
    at: rand(),
    speed: 0.06 + rand() * 0.14,
    lane: rand(),
    scatter: (rand() - 0.5) ** 3 * 970,
    size: rand() ** 3 * 1.65 + 0.45,
  }));
  const tokens = [
    "+ fn",
    "@@",
    "− 42",
    "{ }",
    "diff",
    "+ let",
    "</>",
    "0x1f",
    "=>",
    "+12",
    "()",
    "git",
    "− 3",
    "::",
    "&&",
    "+ test",
  ];
  const { sin, cos, PI } = Math;
  function wake() {
    if (!frame && inView && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function settings() {
    const css = getComputedStyle(root);
    const token = (k: string) => css.getPropertyValue("--" + k).trim();
    light = css.colorScheme === "light";
    palette = light
      ? [
          [token("accent"), token("blue"), "#2685cc"],
          ["#7942da", "#7567ca", token("blue")],
        ]
      : [
          [token("accent"), "#26e6ee", token("blue")],
          [token("violet"), "#ad75ff", "#6185ff"],
        ];
    still = motion.matches || root.classList.contains("still");
    freeze.textContent = still ? "▶" : "Ⅱ";
    freeze.title = still ? "Play animation" : "Pause animation";
    freeze.setAttribute("aria-label", freeze.title);
    if (motion.matches)
      scenes.forEach((s) => {
        s.removeAttribute("style");
        s.inert = false;
      });
    if (still) {
      scroll = 0;
      x = y = 0;
      shell.style.setProperty("--drift", "0px");
    }
    wake();
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.6, 2150 / w);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx!.setTransform(scale, 0, 0, scale, 0, 0);
    const rect = shell.getBoundingClientRect();
    top = rect.top + scrollY;
    focus = h * 0.55;
    length = Math.max(1, shell.offsetHeight - theatre.offsetHeight);
    scroll = progress();
    wake();
  }
  const viewport = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wake();
  });
  viewport.observe(theatre);
  const clamp = (a: number) => Math.min(1, Math.max(0, a));
  const progress = () =>
    clamp(
      (scrollY - top + (parseFloat(getComputedStyle(theatre).top) || 0)) /
        length,
    );
  const ease = (a: number) => {
    const v = clamp(a);
    return v * v * (3 - 2 * v);
  };
  const range = (p: number, a: number, b: number) => ease((p - a) / (b - a));
  const stops = [0, 0.28, 0.57, 0.94];
  const captions = [
    "Scroll to explore",
    "Read the diff",
    "Draft the message",
    "Try it below",
  ];
  let chapter = -1;
  const help = document.querySelector<HTMLDialogElement>(".home-keys")!;
  const guide = theatre.querySelector<HTMLButtonElement>(".show-keys")!;
  guide.onclick = () => help.showModal();
  help.onclick = (e) => {
    if (e.target === help) help.close();
  };

  // Use the destination while a smooth scroll is in flight. A second tap
  // advances again even before the previous transition finishes.
  let pending: number | undefined;
  function resetDestination() {
    pending = undefined;
  }
  for (const event of [
    "wheel",
    "touchstart",
    "pointerdown",
    "resize",
    "scrollend",
  ])
    window.addEventListener(event, resetDestination, { passive: true });

  function moveBy(step: number) {
    const nav = document.querySelector(".nav")!.getBoundingClientRect().height;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(
        "#features,#providers,#visualizations,#install",
      ),
    );
    const targets = (
      motion.matches ? [0] : stops.map((s) => top - nav + s * length)
    ).concat(
      sections.map((el) => {
        const rect = el.getBoundingClientRect();
        const gap = Math.max(12, (innerHeight - nav - rect.height) / 2);
        return rect.top + scrollY - nav - gap;
      }),
    );
    const from = pending ?? scrollY;
    const destination =
      step > 0
        ? targets.find((v) => v > from + 24)
        : targets.reverse().find((v) => v < from - 24);
    if (destination === undefined) return;
    pending = Math.max(
      0,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        destination,
      ),
    );
    const target = sections.find(
      (el) =>
        Math.abs(el.getBoundingClientRect().top + scrollY - nav - pending!) <
        innerHeight / 2,
    );
    const focus = target ?? theatre;
    focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    window.scrollTo({ top: pending, behavior: still ? "instant" : "smooth" });
  }
  next.onclick = () => moveBy(1);
  document.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      document.querySelector("dialog[open]")
    )
      return;
    const el = e.target;
    if (
      !(el instanceof HTMLElement) ||
      el.isContentEditable ||
      el.closest("input,textarea,select,.console,[role=menu]")
    )
      return;
    if (e.key === "?") {
      e.preventDefault();
      help.showModal();
      return;
    }
    const group = el.closest(".demo-tabs,.orbit,.platforms > div:first-child");
    if (
      group &&
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
    ) {
      const items = Array.from(group.querySelectorAll("button"));
      const delta = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1;
      const button =
        items[
          (items.indexOf(el as HTMLButtonElement) + delta + items.length) %
            items.length
        ];
      e.preventDefault();
      button.focus({ preventScroll: true });
      button.click();
      return;
    }
    if (e.shiftKey) return;
    const arrow = ["ArrowDown", "ArrowUp"].includes(e.key);
    if (
      arrow &&
      (el.closest("a,button,.nav") ||
        scrollY >= top + length + 24 ||
        motion.matches)
    )
      return;
    if (!arrow && e.key !== "j" && e.key !== "k") return;
    e.preventDefault();
    if (!e.repeat) moveBy(e.key === "j" || e.key === "ArrowDown" ? 1 : -1);
  });
  freeze.onclick = () => window.dispatchEvent(new Event("aic:motion"));
  window.addEventListener("scroll", wake, { passive: true });
  const voxels = Array.from({ length: 3200 }, (_, i) => {
    const tooth = i % 2;
    const dy = rand() * 48 - 24;
    const dot = i % 14 === 0;
    const a = rand() * PI * 2,
      r = Math.sqrt(rand()) * 6;
    return {
      x: dot
        ? 29 + cos(a) * r
        : -18 + tooth * 27 + rand() * 16 - Math.abs(dy) * 0.75,
      y: dot ? 21 + sin(a) * r : dy,
      z: (rand() - 0.5) * 6,
      color: dot ? 2 : tooth,
      angle: rand() * PI * 2,
      distance: 0.1 + rand() * 0.8,
      noise: rand(),
    };
  });
  function logo(p: number) {
    if (!ctx || p < 0.31 || p > 0.79) return;
    const arrive = range(p, 0.31, 0.505),
      leave = range(p, 0.628, 0.79);
    const spread = 1 - arrive + leave;
    const radius = Math.min(w * 0.011, h * 0.008);
    const turn = (1 - arrive) * PI * 1.3 - leave * PI;
    const scale = radius * (0.88 + arrive * 0.12 + leave * 1.9);
    const shades = [palette[0][2], palette[0][0], palette[1][0]];
    const spin = sin(t * 0.8) * 0.14 + x * 0.28 + turn;
    const cs = cos(spin),
      sn = sin(spin);
    for (const q of voxels) {
      const angle = q.angle + spread * 5 + turn + t * 0.24;
      const source = q.distance * spread;
      const u = (q.x * cs + q.z * sn) * scale;
      const v = (q.y + sin(q.x * 0.14 + t * 2) * 0.42) * scale;
      const xx = w / 2 + u + cos(angle) * source * w * 0.81;
      const yy = h * 0.49 + v + sin(angle) * source * h * 0.72;
      const size = (1.1 + q.noise * 1.9) * Math.min(1.65, radius * 0.36);
      ctx.fillStyle = shades[q.color];
      ctx.globalAlpha = (1 - spread ** 2) * (0.38 + 0.47 * q.noise);
      ctx.fillRect(xx, yy, size, size);
      if (q.noise > 0.88) {
        ctx.globalAlpha *= 0.09;
        ctx.fillRect(xx - size, yy - size, size * 3, size * 3);
      }
    }
  }
  function direct(p: number) {
    if (motion.matches) return;
    const phase = p < 0.145 ? 0 : p < 0.395 ? 1 : p < 0.691 ? 2 : 3;
    if (phase !== chapter) {
      chapter = phase;
      next.querySelector("span")!.textContent = captions[phase];
      scenes.forEach((s, i) => {
        s.inert = i !== phase;
      });
    }
    scrub.style.transform = "scaleX(" + p + ")";
    const move = still ? 0 : 1;
    const exit = range(p, 0.015, 0.17),
      enter = range(p, 0.1, 0.225),
      scatter = range(p, 0.322, 0.455);
    const formed = range(p, 0.406, 0.51),
      dissolve = range(p, 0.634, 0.732),
      draft = range(p, 0.672, 0.836);
    const place = (
      i: number,
      opacity: number,
      scale: number,
      dy: number,
      tilt: number,
    ) => {
      const el = scenes[i];
      el.style.opacity = String(opacity);
      el.style.visibility = opacity < 0.002 ? "hidden" : "visible";
      el.style.transform =
        "perspective(1250px) translate3d(0," +
        dy * move +
        "vh,0) rotateX(" +
        tilt * move +
        "deg) scale(" +
        (1 + (scale - 1) * move) +
        ")";
    };
    place(0, 1 - exit, 1 + exit * 0.7, -16 * exit, -exit * 7);
    place(
      1,
      enter * (1 - scatter),
      0.54 + 0.46 * enter + 0.66 * scatter,
      (1 - enter) * 26 - scatter * 14,
      (1 - enter) * 32 - scatter * 12,
    );
    place(
      2,
      formed * (1 - dissolve),
      0.76 + 0.24 * formed + dissolve * 0.35,
      0,
      0,
    );
    place(3, draft, 0.72 + 0.28 * draft, (1 - draft) * 16, (1 - draft) * 15);
    theatre.style.setProperty("--scramble", String(scatter * move));
    theatre.style.setProperty("--words", String(range(p, 0.7, 0.895)));
    theatre.style.setProperty(
      "--shade",
      String(0.9 - 0.66 * enter + 0.24 * formed - 0.18 * draft),
    );
  }
  const size = new ResizeObserver(resize);
  size.observe(shell);
  size.observe(theatre);
  new MutationObserver(settings).observe(root, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  motion.addEventListener("change", settings);
  document.addEventListener("visibilitychange", wake);
  shell.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    px = e.clientX / innerWidth - 0.5;
    py = e.clientY / innerHeight - 0.5;
  });
  shell.addEventListener("pointerleave", () => {
    px = py = 0;
  });
  panel.addEventListener("click", () => {
    if (!still) burst = 1;
  });
  function draw(now: number) {
    frame = 0;
    if (!inView || document.hidden || !ctx) return;
    if (!still) {
      const dt = Math.min(0.045, (now - last) / 1000);
      t += dt;
      x += (px - x) * dt * 4;
      y += (py - y) * dt * 4;
      scroll += (progress() - scroll) * (1 - Math.exp(-dt * 14));
      burst = Math.max(0, burst - dt * 1.5);
    }
    last = now;
    ctx.clearRect(0, 0, w, h);
    const compact = w < 740;
    if (still) scroll = progress();
    const p = motion.matches ? 0 : scroll;
    direct(p);
    const drift = still ? 0 : p * h * 1.35;
    const energy = range(p, 0.3, 0.54) * (1 - range(p, 0.6, 0.82));
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    for (const p of stars) {
      const sx = p.x * w + x * 60 * p.z;
      const sy =
        (p.y * h +
          drift * (0.16 + p.z * 0.55) +
          y * 32 * p.z -
          t * (2 + p.z * 5) +
          h) %
        h;
      const r = 0.55 + p.z * p.z * 1.45;
      ctx.fillStyle = palette[Number(p.x > 0.5)][2];
      ctx.globalAlpha =
        (0.22 + 0.16 * sin(t * 1.6 + p.phase)) *
        (0.45 + p.z) *
        Math.min(1, Math.abs(p.x - 0.5) * 3);
      ctx.fillRect(sx, sy, r, r);
      if (p.z > 0.965) {
        ctx.fillRect(sx - 3, sy + 0.5, 8, 0.8);
        ctx.fillRect(sx + 0.5, sy - 3, 0.8, 8);
      }
    }
    for (let side = 0; side < 2; side++) {
      const colors = palette[side];
      const dir = side ? -1 : 1;
      const origin = side ? w : 0;
      const end = w * 0.5 + 34 * x;
      const travel = (end - origin) * dir;
      const phase = t * 0.74 + side * 1.34 + p * 7;
      const strength = (compact ? 0.42 : 1) * Math.min(1.28, w / 1180 + 0.25);
      const focal =
        focus +
        h * (0.27 - 0.36 * range(p, 0.02, 0.48) + 0.18 * range(p, 0.62, 0.86));
      // Precompute the spine and the two rotating axes of an elliptical cross-section.
      const steps = compact ? 70 : 128;
      const points: { center: number; a: number; b: number; depth: number }[] =
        [];
      for (let j = 0; j <= steps; j++) {
        const u = j / steps,
          v = 1 - u;
        const arc = sin(u * 7.4 - phase * 0.87);
        const sweep = sin(u * 10.3 - phase + 0.25);
        const radius = (100 + 36 * arc) * strength * v ** 0.68;
        const center =
          focal -
          v * v * h * (0.35 + side * 0.065 - energy * 0.27) +
          (arc * 66 + sweep * 24) * strength * v +
          y * 92 * v +
          sin(p * PI * 3) * v * h * 0.12;
        const angle = u * 6.4 + phase * 0.8 + side;
        points.push({
          center,
          a: radius * sin(angle),
          b: radius * cos(angle) * 0.64,
          depth: sin(p * PI * 4) * v * h * 0.1,
        });
      }
      function height(i: number, lane: number) {
        const p = points[i];
        return (
          p.center + p.a * lane + p.b * (1 - 2 * lane * lane) + p.depth * lane
        );
      }
      ctx.save();
      ctx.translate(origin, 0);
      ctx.scale(dir, 1);
      const fade = ctx.createLinearGradient(0, 0, travel, 0);
      colors.forEach((c, i) => fade.addColorStop(i / 2, c));
      ctx.strokeStyle = fade;
      const lanes = compact ? 31 : 62;
      for (let k = 0; k < lanes; k++) {
        const lane = (k / (lanes - 1)) * 2 - 1;
        ctx.beginPath();
        for (let j = 0; j <= steps; j++)
          ctx.lineTo((j / steps) * travel, height(j, lane));
        ctx.globalAlpha =
          (light ? 0.58 : 1.6) *
          (0.055 + 0.14 * (0.5 + 0.5 * sin(k * 0.46 - phase * 2)));
        ctx.lineWidth = k % 11 === 0 ? 1.45 : 0.65;
        ctx.stroke();
        if (k % 9 === 0) {
          ctx.lineWidth = 13;
          ctx.globalAlpha = light ? 0.009 : 0.045;
          ctx.stroke();
        }
      }
      // Glints run inwards, with a brief surge when the visitor edits a file.
      const limit = compact ? 310 : sparks.length;
      for (let k = 0; k < limit; k++) {
        const s = sparks[k];
        const u = (s.at + t * s.speed + side * 0.37 + p * 1.6) % 1;
        const lane = s.lane * 2 - 1;
        const j = Math.floor(u * steps);
        const yy =
          height(j, lane) +
          (height(j + 1, lane) - height(j, lane)) * (u * steps - j) +
          s.scatter * (1 - u) * strength +
          sin(u * 21 + t * 3) * 2;
        const xx = u * travel;
        const glow = 0.5 + 0.5 * sin(s.at * 30 + t * 2.2);
        ctx.fillStyle = colors[k % 3];
        ctx.globalAlpha =
          (0.18 + glow * 0.65) * (1 - u ** 4) * (light ? 0.7 : 1);
        const r = s.size * (1 + burst * 0.65);
        ctx.fillRect(xx, yy, r, r);
        if (s.size > 1.7) {
          ctx.globalAlpha *= 0.17;
          ctx.fillRect(xx - 2, yy - 2, r + 4, r + 4);
        }
      }
      for (let k = 0; k < 9; k++) {
        const u = (k * 0.337 + t * 0.22 + side * 0.21) % 1;
        const lane = sin(k * 27);
        ctx.beginPath();
        for (
          let j = Math.max(0, Math.floor((u - 0.085) * steps));
          j <= Math.floor(u * steps);
          j++
        ) {
          ctx.lineTo((j / steps) * travel, height(j, lane));
        }
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = (0.55 + burst * 0.35) * sin(u * PI);
        ctx.stroke();
      }
      ctx.restore();
      if (!compact) {
        ctx.font = '500 12px "JetBrains Mono Variable", monospace';
        for (let k = 0; k < 8; k++) {
          const u = (k * 0.137 + t * 0.038 + side * 0.08) % 1;
          const j = Math.round(u * steps);
          ctx.globalAlpha =
            0.6 * Math.min(1, u * 20) * Math.max(0, 1 - u * 2.3);
          ctx.fillStyle = colors[k % 3];
          ctx.fillText(
            tokens[k + 8 * side],
            origin + dir * u * travel - 16,
            height(j, sin(k * 52)) +
              (k % 2 ? -1 : 1) * (90 + k * 12) * (1 - u) +
              drift * 0.12,
          );
        }
      }
    }
    logo(p);
    if (!still) wake();
  }
  settings();
  resize();
}

const $ = (s) => document.querySelector(s);
const canvas = $("#sky"),
  ctx = canvas.getContext("2d"),
  layer = document.createElement("canvas"),
  c = layer.getContext("2d");
let w,
  h,
  x,
  y,
  r,
  d,
  px = 0,
  py = 0,
  t = 0,
  last = 0,
  paused = matchMedia("(prefers-reduced-motion:reduce)").matches;
const tau = Math.PI * 2;
function setup() {
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  const nextW = canvas.clientWidth,
    nextH = canvas.clientHeight,
    nextD = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(1700000 / (nextW * nextH)),
    );
  if (nextW === w && nextH === h && nextD === d) return;
  w = nextW;
  h = nextH;
  d = nextD;
  canvas.width = w * d;
  canvas.height = h * d;
  ctx.scale(d, d);
  let mobile = w <= 760;
  x = w * (mobile ? 0.51 : 0.754);
  y = h * (mobile ? 0.3 : 0.505);
  r = mobile ? Math.min(w * 0.33, h * 0.17) : Math.min(w * 0.182, h * 0.302);
  layer.width = layer.height = 6 * r * d;
  c.scale(d, d);
  c.translate(3 * r, 3 * r);
  let seed = 873,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let glow = c.createRadialGradient(0, 0, r * 0.42, 0, 0, r * 2.7);
  ["#00000000", "#00ff9344", "#00fa8c17", "#00dd7800"].forEach((v, i) =>
    glow.addColorStop([0, 0.12, 0.32, 1][i], v),
  );
  c.fillStyle = glow;
  c.fillRect(-3 * r, -3 * r, 6 * r, 6 * r);
  c.globalCompositeOperation = "lighter";
  for (let i = 0, count = mobile ? 300 : 560; i < count; i++) {
    let a = rand() * tau,
      phase = rand() * tau,
      b = rand(),
      curl = 0.85 + rand() * 0.65;
    c.beginPath();
    for (let j = 0, steps = mobile ? 220 : 320; j < steps; j++) {
      let u = j / steps,
        q = 0.44 + u * u * 2.45;
      let angle = a + curl * Math.log(q) + 0.12 * Math.sin(phase + u * 5);
      let radius =
        r *
        q *
        (1 +
          0.045 * Math.sin(5 * angle - 5 * q) +
          0.07 * Math.sin(3 * angle - 3 * q + phase) +
          0.05 * Math.cos(8 * angle - 6 * q));
      let X = Math.cos(angle) * radius,
        Y = Math.sin(angle) * radius;
      c.lineTo(X, Y);
      if (rand() < 0.38) {
        let size = (0.32 + rand() ** 4 * 1.65) * Math.min(1, r / 170);
        c.fillStyle = rand() < 0.13 ? "#c2ffdf" : "#38ff94";
        c.globalAlpha = rand() * (1 - u) ** 1.4 * (0.3 + b);
        c.fillRect(X + rand() * 5, Y + rand() * 5, size, size);
      }
    }
    c.strokeStyle = "#20ff80";
    c.globalAlpha = 0.008 + b ** 5 * 0.052;
    c.lineWidth = 0.6;
    c.stroke();
  }
  // Fine luminous strands follow the inner edge of the rotating field.
  for (let k = 0, strands = mobile ? 82 : 155; k < strands; k++) {
    let offset = rand(),
      base = rand() * tau;
    c.beginPath();
    for (let j = 0, steps = mobile ? 220 : 320; j < steps; j++) {
      let f = j / (steps - 1),
        a = base + f * 3.7;
      let rad =
        r *
        (0.54 +
          0.05 * Math.sin(3 * a + offset) +
          0.05 * Math.cos(5 * a + 2 * offset) +
          0.6 * f * f * offset);
      c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    c.globalAlpha = 0.028 + 0.09 * rand() ** 4;
    c.strokeStyle = "#37ffac";
    c.lineWidth = 0.85;
    c.stroke();
  }
  draw();
}
function draw() {
  if (!layer.width || !layer.height) return;
  ctx.fillStyle = "#020403";
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1 - smooth(1, 2, journey.p);
  ctx.font = "11px monospace";
  for (let i = 1, streams = w <= 760 ? 46 : 95; i < streams; i++) {
    let X = ((i * 721.537) % 1) * w,
      Y =
        ((((i * 317.317) % 1) * (h + 340) + t * (15 + (i % 40))) % (h + 340)) -
        150;
    for (let j = 0, tails = w <= 760 ? 10 : 16; j < tails; j++) {
      ctx.fillStyle =
        "rgba(53,255,140," + ((16 - j) * 0.009 * (i % 7)) / 6 + ")";
      ctx.fillText(
        "01ア7カ9ネ45F"[Math.floor(i * j + t * 2) % 10],
        X,
        Y - j * 14,
      );
    }
  }
  ctx.save();
  ctx.globalAlpha = 1 - smooth(0.25, 0.95, journey.p);
  ctx.translate(
    x + px + (w / 2 - x) * smooth(0, 0.84, journey.p),
    y + py + (h / 2 - y) * smooth(0, 0.84, journey.p),
  );
  let scale =
    1 +
    9 * smooth(0, 1.05, journey.p) ** 2 -
    (paused ? 0 : 0.22 * Math.exp(-t * 4));
  ctx.scale(scale, scale);
  ctx.rotate(t * 0.032);
  ctx.fillStyle = "#020403";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.5, 0, tau);
  ctx.fill();
  ctx.drawImage(layer, -3 * r, -3 * r, 6 * r, 6 * r);
  for (let i = 1, particles = w <= 760 ? 340 : 650; i < particles; i++) {
    let a = i * 13.22,
      q = (i * 0.12347 + t * 0.032) % 1;
    ctx.fillStyle = "rgba(104,255,178," + Math.sin(q * Math.PI) * 0.8 + ")";
    ctx.fillRect(
      Math.cos(a + q) * r * (0.5 + q * 2.3),
      Math.sin(a + q) * r * (0.5 + q * 2.3),
      1.6,
      1.6,
    );
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  let g =
    w <= 760
      ? ctx.createLinearGradient(0, h * 0.32, 0, h * 0.64)
      : ctx.createLinearGradient(0, 0, w * 0.66, 0);
  g.addColorStop(0, w <= 760 ? "#02040300" : "#020403bf");
  g.addColorStop(0.64, "#020403ba");
  g.addColorStop(1, w <= 760 ? "#020403ed" : "#02040300");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
const root = document.documentElement;
const panels = [...document.querySelectorAll("[data-scene]")];
const journey = {
  p: 0,
  velocity: 0,
  flash: 0,
  loop: 0,
  quality: 0,
  dirty: true,
};
const clamp = (v) => Math.min(1, Math.max(0, v));
function smooth(a, b, v) {
  let f = clamp((v - a) / (b - a));
  return f * f * (3 - 2 * f);
}
let centers = [],
  previous = 0;
document.addEventListener("focusin", (e) => {
  const panel = e.target.closest("[data-scene]");
  if (
    panel &&
    !journey.loop &&
    Math.abs(journey.p - panels.indexOf(panel)) > 0.36
  ) {
    window.scrollTo({
      top: centers[panels.indexOf(panel)],
      behavior: "instant",
    });
  }
});
function measure() {
  centers = panels.map(
    (el) => el.offsetTop + el.offsetHeight / 2 - innerHeight / 2,
  );
  centers[0] = 0;
  centers[centers.length - 1] = document.body.scrollHeight - innerHeight;
  sync();
}
function sync() {
  if (!centers.length || journey.loop) return;
  let n = 0;
  while (n < centers.length - 2 && scrollY > centers[n + 1]) n++;
  const p = n + clamp((scrollY - centers[n]) / (centers[n + 1] - centers[n]));
  journey.velocity = Math.min(1, Math.abs(p - previous) * 14);
  previous = journey.p = p;
  journey.dirty = true;
  root.classList.toggle("deep", p > 0.16);
  $("main").style.opacity = 1 - smooth(0.03, 0.52, p);
  panels.forEach((section, i) => {
    const el = section.querySelector(".copy");
    if (!el) return;
    const delta = p - i,
      dist = Math.abs(delta);
    if (section.classList.contains("atlas")) {
      // Dim the field separately so particles never bleed through the entire grid.
      const shade = 1 - smooth(0.27, 0.79, dist);
      document.getElementById("space").style.setProperty("--atlas-shade", shade);
      const reveal = 1 - smooth(0.12, 0.51, dist);
      el.style.pointerEvents = reveal < 0.85 ? "none" : "";
      el.style.opacity = paused ? reveal : Number(reveal > 0);
      el.style.transform = paused ? "" :
        "translateY(" + (scrollY - centers[i]) * 0.68 + "px)";
      // Sweep a feathered edge across opaque cards instead of zooming a translucent sheet.
      const edge = 178 * reveal;
      el.style.maskImage = paused || reveal === 1 || !reveal ? "" :
        `linear-gradient(${delta < 0 ? "to bottom" : "to top"}, black ${edge - 78}%, transparent ${edge}%)`;
      return;
    }
    if (section.id === "privacy") section.style.setProperty("--presence", 1 - smooth(0.13, 0.46, dist));
    const tunnel = i >= 3 && i <= 4;
    const opacity = 1 - smooth(0.21, 0.5, dist);
    el.style.opacity = opacity;
    el.style.pointerEvents = dist > 0.48 ? "none" : "";
    el.style.transform = paused
      ? ""
      : "translateY(" +
        Math.max(-1, Math.min(1, delta)) *
          innerHeight *
          (tunnel ? 0.85 : 0.57) +
        "px) scale(" +
        (tunnel
          ? 1 + Math.max(-1, Math.min(1, delta)) * 0.44
          : 1 - 0.08 * Math.min(dist, 1)) +
        ")";
  });
}
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.create({
  start: 0,
  end: "max",
  onUpdate: sync,
  onRefresh: measure,
});
new ResizeObserver(measure).observe(document.body);
addEventListener("scroll", sync, { passive: true });
function resizeScene() {
  setup();
  measure();
  journey.dirty = true;
}
addEventListener("resize", resizeScene);
resizeScene();
root.classList.toggle("paused", paused);
function pulse() {
  journey.flash = 1;
  journey.dirty = true;
}
for (const btn of document.querySelectorAll(".node button"))
  btn.onclick = () => {
    const note = btn.parentNode.querySelector("p");
    note.hidden = !note.hidden;
    btn.setAttribute("aria-expanded", !note.hidden);
    pulse();
  };
for (const item of document.querySelectorAll("#faq details")) {
  const summary = item.querySelector("summary");
  summary.onclick = (e) => {
    e.preventDefault();
    if (item.dataset.animating) return;
    const opening = !item.open;
    if (opening)
      for (const other of document.querySelectorAll("#faq details[open]"))
        if (other !== item) setFaqOpen(other, false);
    setFaqOpen(item, opening);
  };
}
function setFaqOpen(item, opening) {
  if (paused || typeof item.animate !== "function") {
    item.open = opening;
    return;
  }
  if (item.dataset.animating) {
    for (const animation of item.getAnimations()) animation.cancel();
    delete item.dataset.animating;
    item.style.overflow = "";
  }
  item.dataset.animating = 1;
  const before = item.offsetHeight,
    summary = item.querySelector("summary");
  item.open = true;
  item.style.overflow = "hidden";
  const animation = item.animate(
    [
      { height: before + "px" },
      {
        height:
          (opening ? item.scrollHeight : summary.offsetHeight + 1) + "px",
      },
    ],
    { duration: 300, easing: "ease-in-out" },
  );
  animation.onfinish = () => {
    item.open = opening;
    delete item.dataset.animating;
    item.style.overflow = "";
  };
}
$("#return").onclick = () => {
  if (paused) {
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  root.classList.add("returning");
  journey.loop = 0.0001;
  gsap.to(journey, {
    loop: 1,
    duration: 2.6,
    ease: "power2.inOut",
    onUpdate() {
      journey.dirty = true;
    },
    onComplete() {
      window.scrollTo({ top: 0, behavior: "instant" });
      history.replaceState(null, "", "#home");
      journey.loop = 0;
      root.classList.remove("returning");
      sync();
      gsap.from("main,header", { autoAlpha: 0, duration: 0.65 });
    },
  });
};
addEventListener("pointermove", (e) => {
  if (!paused) {
    px = (e.clientX / w - 0.5) * 18;
    py = (e.clientY / h - 0.5) * 18;
  }
});

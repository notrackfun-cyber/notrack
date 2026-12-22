// Each plate is drawn from a family of cross sections.
for (const plate of document.querySelectorAll(".trace")) {
  const shape = Number(plate.dataset.trace);
  let lines = "";
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      v = 2 * t - 1;
    let d = "";
    for (let j = 0; j <= 96; j++) {
      const a = (j * Math.PI) / 48,
        c = Math.cos(a),
        s = Math.sin(a);
      let x, y;
      switch (shape) {
        case 1:
          x = 56 * c + 17 * Math.sin(a * 2 + t * 4);
          y = 30 * s + 18 * Math.cos(3 * a + t * 4);
          break;
        case 2:
          x = 53 * c + 14 * v;
          y = 17 * s + 32 * v;
          break;
        case 3:
          x = 67 * c;
          y = 42 * s;
          [x, y] = [
            x * Math.cos(t * 2.7) - y * Math.sin(t * 2.7) * 0.22,
            x * Math.sin(t * 2.7) * 0.72 + y * Math.cos(t * 2.7) * 0.22,
          ];
          break;
        case 4:
          x = 47 * Math.sign(c) * Math.sqrt(Math.abs(c)) + 24 * v;
          y = 23 * Math.sign(s) * Math.sqrt(Math.abs(s)) - 20 * v;
          break;
        case 5:
          x = 54 * c + 10 * Math.cos(4 * a + t * 6);
          y = 30 * Math.sin(2 * a) + 11 * Math.sin(4 * a + t * 6);
          break;
        case 6:
          x = 140 * (j / 96 - 0.5);
          y = 22 * v + 26 * Math.sin(x / 22 + t * 3) * Math.cos(x / 53);
      }
      d += (j ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    lines += '<path opacity="' + (0.44 + 0.55 * t) + '" d="' + d + '"/>';
  }
  plate.innerHTML =
    '<svg viewBox="-90 -65 180 130" fill="none" stroke="currentColor" stroke-width=".8"><g transform="rotate(-13)">' +
    lines +
    "</g></svg>";
}
const chapters = document.querySelectorAll(".manual section");
if (chapters.length) {
  function markChapter() {
    const active =
      [...chapters].filter((s) => s.getBoundingClientRect().top <= 130).pop() ||
      chapters[0];
    for (const link of document.querySelectorAll(".manual nav a")) {
      if (link.hash === "#" + active.id)
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  addEventListener("scroll", markChapter, { passive: true });
  markChapter();
}

const banner = document.querySelector(".ecosystem-banner");
const privacy = document.querySelector("#privacy");
if ("IntersectionObserver" in window) {
  const motionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
    },
    { threshold: 0.01 },
  );
  if (banner) motionObserver.observe(banner);
  if (privacy) motionObserver.observe(privacy);
} else {
  banner?.classList.add("is-visible");
  privacy?.classList.add("is-visible");
}

if (document.querySelector("#features")) {
  const rail = document.createElement("aside");
  rail.className = "scene-index";
  rail.setAttribute("aria-label", "Jump to section");
  const stops = [
    "Home",
    "About",
    "Features",
    "Privacy",
    "Tokenomics",
    "Roadmap",
    "FAQ",
  ];
  const markers = stops.map((name) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () =>
      document.getElementById(name.toLowerCase()).scrollIntoView();
    rail.append(button);
    return button;
  });
  document.body.append(rail);
  function showSection() {
    const current = [0, 1, 2, 2, 2, 3, 4, 5, 5, 5, 6][Math.round(journey.p)];
    rail.hidden = current == null || current === 0;
    markers.forEach((button, i) => {
      if (current === i) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", showSection, { passive: true });
  addEventListener("resize", showSection);
  showSection();
}

const reduce = matchMedia("(prefers-reduced-motion: reduce)");

if (!reduce.matches && window.gsap) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from("main", { opacity: 0.25, y: 16, duration: 0.65 });
  if (matchMedia("(pointer:fine)").matches) {
    const pointer = document.createElement("div");
    pointer.className = "pointer";
    pointer.hidden = true;
    document.body.append(pointer);
    window.addEventListener("pointermove", (e) => {
      pointer.hidden = paused;
      pointer.style.left = e.clientX - 11 + "px";
      pointer.style.top = e.clientY - 11 + "px";
      pointer.style.scale = e.target.closest("button,a,summary") ? "1.65" : "1";
    });
    document.addEventListener("mouseleave", () => (pointer.hidden = true));
    for (const button of document.querySelectorAll("main .primary")) {
      button.onpointermove = (e) => {
        if (paused) return;
        const rect = button.getBoundingClientRect();
        button.style.translate =
          (e.clientX - rect.left - rect.width / 2) * 0.09 +
          "px " +
          (e.clientY - rect.top - rect.height / 2) * 0.18 +
          "px";
      };
      button.onpointerleave = () => (button.style.translate = "");
    }
  }
}
const menu = $("#menu");
function toggleMenu(show) {
  $("#links").classList.toggle("open", show);
  menu.setAttribute("aria-expanded", String(show));
  menu.textContent = show ? "Close" : "Menu";
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") === "false");
document.addEventListener("click", (e) => {
  if (e.target !== menu) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});
const aboutWord = $("#about h2").firstChild;
const aboutText = aboutWord.nodeValue;
ScrollTrigger.create({
  trigger: "#about",
  start: "top 78%",
  onEnter() {
    if (paused) return;
    const state = { n: 0 };
    gsap.to(state, {
      n: aboutText.length,
      duration: 0.64,
      onUpdate() {
        aboutWord.nodeValue = Array.from(aboutText, (ch, i) =>
          i < state.n || ch === " " ? ch : "V8XR"[i % 4],
        ).join("");
      },
    });
  },
});

const $ = (selector) => document.querySelector(selector);
const film = $("video"),
  view = $("#view"),
  seek = $("#seek"),
  volume = $("#volume"),
  cinema = $("#cinema");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let departing = 0;
let mode = "cover",
  timer,
  stamp = 0;
function screen(next) {
  mode = next;
  document.body.dataset.mode = mode;
  stamp = performance.now();
  for (const id of ["cover", "end", "view"])
    $("#" + id).hidden = (id === "view" ? "film" : id) !== next;
  if (next !== "film") film.pause();
  if (next === "end") $("#enter").focus({ preventScroll: true });
  if (next === "cover") $("#play").focus({ preventScroll: true });
  if (next === "film") view.classList.remove("idle");
}
function notice(s) {
  $("#message").textContent = s;
}
async function play(restart = false) {
  if (mode !== "film") screen("film");
  if (!film.hasAttribute("src")) film.src = "notrack.mp4";
  else if (restart) film.currentTime = 0;
  notice("");
  try {
    await film.play();
  } catch (e) {
    if (mode === "film" && e.name !== "AbortError")
      notice("Playback unavailable. Try again or open the MP4.");
  }
}
function toggle() {
  if (film.paused) play();
  else film.pause();
}
function controls() {
  clearTimeout(timer);
  view.classList.remove("idle");
  if (!film.paused) timer = setTimeout(() => view.classList.add("idle"), 2600);
}
function sync() {
  const paused = film.paused;
  $("#toggle").setAttribute("aria-label", paused ? "Play" : "Pause");
  $("#toggle svg").innerHTML = paused
    ? '<path d="M6 4 20 12 6 20Z" fill="currentColor"/>'
    : '<path d="M8 5v14m8-14v14" stroke-width="4"/>';
  controls();
}
function clock() {
  const seconds = Math.floor(film.currentTime);
  seek.value = film.currentTime;
  seek.style.setProperty("--level", (100 * film.currentTime) / 35 + "%");
  $("#clock").textContent =
    "00:" + String(seconds).padStart(2, "0") + " / 00:35";
}
function audio() {
  const silent = film.muted || !film.volume;
  $("#mute").setAttribute("aria-label", silent ? "Unmute" : "Mute");
  $("#waves").setAttribute(
    "d",
    silent ? "M16 9l6 6m-6 0 6-6" : "M16 8q4 4 0 8m3-11q7 7 0 14",
  );
  volume.value = silent ? 0 : film.volume;
  volume.style.setProperty("--level", volume.value * 100 + "%");
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (cinema.requestFullscreen) await cinema.requestFullscreen();
    else film.webkitEnterFullscreen();
  } catch {
    notice("Fullscreen isn’t available in this browser.");
  }
}
document.onfullscreenchange = () =>
  $("#full").setAttribute(
    "aria-label",
    document.fullscreenElement ? "Exit fullscreen" : "Fullscreen",
  );
$("#play").onclick =
  $("#again").onclick =
  $("#restart").onclick =
    () => play(true);
$("#skip").onclick = film.onended = () => screen("end");
$("#back").onclick = () => screen("cover");
$("#toggle").onclick = toggle;
$("#mute").onclick = () => {
  if (film.volume === 0) {
    film.volume = 0.75;
    film.muted = false;
  } else film.muted = !film.muted;
};
$("#full").onclick = fullscreen;
volume.oninput = () => {
  film.volume = +volume.value;
  film.muted = film.volume === 0;
  audio();
};
seek.oninput = () => {
  film.currentTime = +seek.value;
  clock();
};
film.ontimeupdate = clock;
film.onplay = film.onpause = sync;
film.onvolumechange = audio;
film.onwaiting = () => notice("Loading…");
film.onplaying = film.oncanplay = () => notice("");
film.onerror = () => {
  $("#message").innerHTML =
    '<a href="notrack.mp4">Open the trailer file ↗</a>';
};
film.onclick = () => {
  if (view.classList.contains("idle") && matchMedia("(pointer:coarse)").matches)
    controls();
  else toggle();
};
film.ondblclick = fullscreen;
for (const e of ["pointermove", "focusin", "input"])
  view.addEventListener(e, controls);
view.addEventListener("pointerdown", (e) => {
  if (e.target !== film) controls();
});
document.addEventListener("keydown", (e) => {
  if (mode !== "film" || e.ctrlKey || e.altKey || e.metaKey) return;
  controls();
  if (e.target.matches("input") && e.key.startsWith("Arrow")) return;
  switch (e.key.toLowerCase()) {
    case " ":
    case "k":
      toggle();
      break;
    case "f":
      fullscreen();
      break;
    case "r":
      play(true);
      break;
    case "m":
      $("#mute").click();
      break;
    case "arrowleft":
    case "arrowright":
      film.currentTime = Math.min(
        35,
        Math.max(0, film.currentTime + (e.key === "ArrowLeft" ? -5 : 5)),
      );
      break;
    case "arrowup":
    case "arrowdown":
      film.muted = false;
      film.volume = Math.max(
        0,
        Math.min(1, film.volume + (e.key === "ArrowUp" ? 0.1 : -0.1)),
      );
      break;
    case "escape":
      if (!document.fullscreenElement) screen("cover");
      break;
    default:
      return;
  }
  e.preventDefault();
});
window.addEventListener("pagehide", () => film.pause());
window.addEventListener("pageshow", () => {
  departing = 0;
  cinema.classList.remove("depart");
});
$("#enter").onclick = (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || reduce.matches) return;
  e.preventDefault();
  if (departing) return;
  departing = performance.now();
  cinema.classList.add("depart");
  setTimeout(() => location.assign("/"), 1150);
};

// The cover dust and post-film fingerprint share a single particle buffer.
async function particles() {
  const canvas = $("canvas"),
    gl = canvas.getContext("webgl2", { alpha: true });
  if (!gl) return fallback();
  canvas.addEventListener("webglcontextlost", fallback, { once: true });
  const logo = $(".brand img");
  await logo.decode();
  const mask = document.createElement("canvas");
  mask.width = 486;
  mask.height = 588;
  const brush = mask.getContext("2d");
  brush.drawImage(logo, 0, 0, 486, 588);
  const pixels = brush.getImageData(0, 0, 486, 588).data,
    indices = [];
  for (let i = 0; i < pixels.length / 4; i++)
    if (pixels[i * 4 + 3] > 128) indices.push(i);
  const data = new Float32Array(32000 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const p = indices[Math.floor(Math.random() * indices.length)];
    data.set(
      [
        (p % 486) / 486 - 0.5,
        0.5 - Math.floor(p / 486) / 588,
        Math.random(),
        Math.random(),
      ],
      i,
    );
  }
  const program = gl.createProgram();
  function shader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, "#version 300 es\n" + src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 layout(location=0) in vec4 a;
 uniform vec4 rect;
 uniform float phase,t,dpr,exitMix;
 out float light;
 void main(){
 vec2 v=a.zw;
 if(phase<0.){
 vec2 loc=fract(v+vec2(.012*sin(t*.15+v.y*80.),t*.008*(.3+v.x)));
 gl_Position=vec4(loc*2.-1.,0.,1.);
 light=.14+.28*pow(sin(4.*v.x+t*.65),2.);
 gl_PointSize=dpr*(1.+2.*pow(v.x,6.));
 }else{
 vec2 pos=a.xy+vec2(.004*sin(t*2.+v.x*19.),.003*sin(v.y*23.+t));
 pos+=2.6*(v-.5)*(1.-smoothstep(.0,1.,phase));
 float a=v.x*6.28318+v.y*2.7+t*.25;
 float radius=.54+1.78*v.y*v.y+.06*sin(a*5.+t);
 vec2 ring=vec2(cos(a),sin(a))*radius*rect.zw*vec2(.81,.67);
 vec2 point=mix(rect.xy+pos*rect.zw,ring,exitMix);
 gl_Position=vec4(point*(1.+.6*exitMix),0.,1.);
 gl_PointSize=dpr*(1.+v.x);
 light=.37*phase;
 }
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `precision highp float;
 in float light;out vec4 result;
 void main(){result=vec4(.065,1.,.51,light*(1.-smoothstep(.21,.5,length(gl_PointCoord-.5))));}`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fallback();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  const u = (name) => gl.getUniformLocation(program, name);
  const rect = u("rect"),
    phase = u("phase"),
    time = u("t"),
    ratio = u("dpr"),
    leaving = u("exitMix");
  let last = -100,
    dirty = true;
  addEventListener("resize", () => (dirty = true));
  function update(now) {
    requestAnimationFrame(update);
    if (!canvas.isConnected) return;
    if (document.hidden || mode === "film" || now - last < 32) return;
    if (reduce.matches && !dirty && last > stamp) return;
    last = now;
    dirty = false;
    const w = innerWidth,
      h = innerHeight,
      d = Math.min(devicePixelRatio, 1.5);
    if (
      canvas.width !== Math.round(w * d) ||
      canvas.height !== Math.round(h * d)
    ) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    const end = mode === "end";
    if (end) {
      const r = $("#print").getBoundingClientRect();
      gl.uniform4f(
        rect,
        (r.left + r.right) / w - 1,
        1 - (r.top + r.bottom) / h,
        (2 * r.width) / w,
        (2 * r.height) / h,
      );
    }
    gl.uniform1f(time, reduce.matches ? 0 : now * 0.001);
    gl.uniform1f(
      phase,
      end ? (reduce.matches ? 1 : Math.min(1, (now - stamp) / 1100)) : -1,
    );
    gl.uniform1f(ratio, d);
    gl.uniform1f(leaving, departing ? Math.min(1, (now - departing) / 800) : 0);
    gl.drawArrays(gl.POINTS, 0, end ? 32000 : 320);
  }
  requestAnimationFrame(update);
}
async function fallback() {
  const old = $("canvas");
  if (old.dataset.fallback) return;
  const surface = document.createElement("canvas");
  surface.dataset.fallback = "true";
  surface.setAttribute("aria-hidden", "true");
  old.replaceWith(surface);
  const ctx = surface.getContext("2d"),
    logo = $(".brand img");
  const temp = document.createElement("canvas");
  temp.width = 243;
  temp.height = 294;
  const brush = temp.getContext("2d");
  await logo.decode();
  brush.drawImage(logo, 0, 0, 243, 294);
  const pixels = brush.getImageData(0, 0, 243, 294).data;
  const samples = [];
  for (let i = 0; i < pixels.length / 4; i++) {
    if (pixels[4 * i + 3] > 125 && Math.random() < 0.42)
      samples.push([
        (i % 243) / 243,
        Math.floor(i / 243) / 294,
        Math.random() - 0.5,
        Math.random() - 0.5,
      ]);
  }
  let last = -100;
  function draw(now) {
    requestAnimationFrame(draw);
    if (document.hidden || mode === "film" || now - last < 50) return;
    last = now;
    const w = innerWidth,
      h = innerHeight;
    if (surface.width !== w || surface.height !== h) {
      surface.width = w;
      surface.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#00f878";
    if (mode === "cover") {
      ctx.globalAlpha = 0.35;
      for (const [x, y] of samples.slice(0, 210))
        ctx.fillRect(
          x * w,
          (y * h + (reduce.matches ? 0 : now * 0.005)) % h,
          1.4,
          1.4,
        );
    } else {
      const r = $("#print").getBoundingClientRect(),
        k = reduce.matches ? 1 : Math.min(1, (now - stamp) / 1100);
      ctx.globalAlpha = k * 0.76;
      for (const [x, y, a, b] of samples)
        ctx.fillRect(
          r.left + r.width * (x + a * (1 - k) ** 2),
          r.top + r.height * (y + b * (1 - k) ** 2),
          1.5,
          1.5,
        );
    }
  }
  requestAnimationFrame(draw);
}
particles().catch(fallback);

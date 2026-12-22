import {token} from "./token.js";
import * as T from "./vendor/three.module.js";
import { targets } from "./targets.js";

import { vertexShader, fragmentShader, particleColor, titleLight } from "./field.js?v=emerald2";

const surface = $("#world"),
  logo = $(".brand img");
const gl = surface.getContext("webgl2", { alpha: true, antialias: false });
const profiles = [
  [24000, 0.78],
  [46000, 1],
  [92000, 1.4],
  [144000, 2],
];
const software =
  gl &&
  gl.getExtension("WEBGL_debug_renderer_info") &&
  /SwiftShader|llvmpipe/i.test(
    gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    ),
  );
const touchDevice = matchMedia("(pointer:coarse)").matches;
const maxAuto = () =>
  w <= 760 ? 1 : touchDevice || (software && w * h > 1600000) ? 2 : 3;
let auto = maxAuto(),
  quality = 0,
  frames = 0,
  elapsed = 0;
let render = () => {},
  refresh = true;
const moving = new T.Vector2(),
  target = new T.Vector2();
function aim(e) {
  target.set((2 * e.clientX - w) / h, 1 - (2 * e.clientY) / h);
}
addEventListener("pointermove", aim);
addEventListener("pointerdown", aim);
addEventListener("resize", () => {
  refresh = true;
  auto = maxAuto();
});
function init() {
  const renderer = new T.WebGLRenderer({
    canvas: surface,
    context: gl,
    alpha: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(53.130102, w / h, 0.05, 30);
  const track = new T.CatmullRomCurve3(
    Array.from(
      { length: panels.length },
      (_, i) =>
        new T.Vector3(
          ...(i === 0 || i > 10
            ? [0, 0, 2]
            : [
                0.04 * Math.sin(i * 2),
                0.027 * Math.cos(i),
                2 + 0.055 * Math.sin(i * 3),
              ]),
        ),
    ),
  );
  const geometry = new T.BufferGeometry(),
    count = w <= 760 || touchDevice ? 46000 : 144000;
  const seeds = Float32Array.from({ length: count * 3 }, () => Math.random());
  geometry.setAttribute("position", new T.BufferAttribute(seeds, 3));
  for (const [name, attr] of Object.entries(targets(logo, count)))
    geometry.setAttribute(name, attr);
  const uniforms = { mouse: { value: moving } };
  for (const name of "time p pixel aspect small portal flash loop density velocity".split(
    " ",
  ))
    uniforms[name] = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader,
    fragmentShader,
  });
  const field = new T.Points(geometry, material);
  field.frustumCulled = false;
  scene.add(field);
  let coin;
  const coinCenter = new T.Vector3();
  const title = heroTitle(scene, geometry, uniforms);
  surface.addEventListener("webglcontextlost",()=>root.classList.remove("particle-title"));
  render = (p, dt) => {
    const level = journey.quality || auto;
    if (refresh || level !== quality) {
      quality = level;
      refresh = false;
      const [amount, cap] = profiles[level - 1];
      const ratio = Math.min(
        Math.max(1, devicePixelRatio),
        cap,
        Math.sqrt(
          (level * (software && !journey.quality ? 535000 : 1100000)) / (w * h),
        ),
      );
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      geometry.setDrawRange(0, amount);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uniforms.pixel.value = ratio * Math.max(1, Math.min(1.48, h / 940));
      uniforms.density.value =
        Math.min(2.4, Math.pow(92000 / amount, 0.75)) *
        Math.min(1.3, Math.max(0.32, (w * h) / 1200000));
      surface.dataset.level = level;
    }
    const aspect = w / h,
      small = w <= 760,
      loop = journey.loop;
    const reveal = 1 - smooth(.15, .95, Math.abs(journey.p - 6));
    if (reveal > 0 && !coin) coin = token(scene);
    coin?.(t,reveal,coinCenter.set(small?0:aspect*.48,small?.54:0,0),small?Math.min(.315,aspect*.57):Math.min(.63,aspect*.31),moving.x/aspect,moving.y);
    const values = {
      time: t,
      p,
      aspect,
      small: +small,
      portal:
        ((2 * r) / h) *
        (paused ? 1 : 1 - 0.22 * Math.exp(-t * 4) + 0.012 * Math.sin(t * 0.85)),
      flash: journey.flash,
      loop,
      velocity: journey.velocity,
    };
    for (const key in values) uniforms[key].value = values[key];
    if (!paused) moving.lerp(target, 0.09);
    track.getPoint(p / (panels.length - 1), camera.position);
    const gain = 0.032 * smooth(0, 1, p) * (1 - loop);
    camera.position.x += gain * moving.x;
    camera.position.y += gain * moving.y;
    camera.rotation.z =
      0.035 * Math.sin((p - 2) * 3) * (smooth(1, 2, p) - smooth(4, 5, p));
    title(p, renderer.getPixelRatio());
    renderer.render(scene, camera);
    if(!gl.isContextLost())root.classList.add("particle-title");
    if (!journey.quality && !paused && dt < 350) {
      elapsed += dt;
      frames++;
      if (frames >= 60) {
        if (elapsed > 1440 && auto > 1) auto--;
        else if (elapsed < 1060 && auto < maxAuto()) auto++;
        elapsed = frames = 0;
      }
    }
  };
}
function atmosphere(p) {
  ctx.globalAlpha = 1;
  ctx.globalAlpha = smooth(0.4, 1, p);
  ctx.fillStyle = "rgba(2,6,4," + smooth(1, 2, p) + ")";
  ctx.fillRect(0, 0, w, h);
  const mobile = w <= 760;
  const side = Math.cos(Math.PI * (p - smooth(6, 7, p)));
  let cx = w * (mobile ? 0.5 : 0.5 + 0.24 * side),
    cy = h * (mobile ? 0.27 : 0.5);
  const calm = smooth(9, 10, p);
  cx += (w * 0.5 - cx) * calm;
  cy += (h * 0.48 - cy) * calm;
  const halo = ctx.createRadialGradient(
    cx + px,
    cy + py,
    0,
    cx,
    cy,
    Math.max(w, h) * 0.58,
  );
  halo.addColorStop(0, "#00452c88");
  halo.addColorStop(0.54, "#00271c55");
  halo.addColorStop(1, "#00000000");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) {
    let n = (i * 0.381966 + t * 0.003) % 1;
    ctx.fillStyle = "rgba(103,255,180," + 0.35 * n + ")";
    ctx.fillRect(
      ((Math.sin(i * 12.23) * 451.39 + 500) % 1) * w + px * n,
      n * h,
      1 + n,
      1 + n,
    );
  }
  if (!gl) {
    ctx.globalAlpha = Math.max(
      0,
      1 - Math.abs(journey.p - 5),

      1 - Math.abs(p - 10),
    );
    const size = Math.min(0.35 * w, 0.43 * h);
    ctx.drawImage(logo, cx - size * 0.41, cy - size / 2, size * 0.82, size);
    ctx.globalAlpha = smooth(10, 11, p);
    ctx.font = w * 0.123 + 'px "Notrack Display"';
    ctx.fillStyle = "#00ff88";
    ctx.fillText("NOTRACK", w * 0.05, h * 0.48, w * 0.9);
    ctx.globalAlpha = 1;
  }
}
let skyTime = -1,
  oldP = -1;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = now - last;
  last = now;
  if (paused && !journey.dirty && !refresh) return;
  if (!paused) t += Math.min(0.1, dt / 1000) * (1 + journey.velocity * 0.65);
  journey.velocity *= 0.88;
  journey.flash *= 0.94;
  // Stretch the fingerprint-to-roadmap transition over the new token section.
  const p = journey.p + clamp(journey.p - 4) - clamp((journey.p - 5) / 2);
  if (
    now - skyTime > (p < 2 ? 48 : 85) ||
    Math.abs(oldP - p) > 0.01 ||
    journey.dirty
  ) {
    if (p < 2 || journey.loop > 0) {
      draw();
      if (p > 0.4 && p < 2) atmosphere(p);
      if (journey.loop > 0) {
        ctx.globalAlpha = smooth(0.3, 1, journey.loop);
        ctx.save();
        ctx.translate(x + px, y + py);
        ctx.rotate(t * 0.032);
        ctx.drawImage(layer, -3 * r, -3 * r, 6 * r, 6 * r);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    } else atmosphere(p);
    skyTime = now;
    oldP = p;
  }
  render(p, dt);
  journey.dirty = false;
}
await Promise.all([
  logo.decode(),
  document.fonts.load('400 100px "Notrack Display"'),
  document.fonts.ready,
]);
if (gl) init();
else {
  refresh = false;
}
measure();
requestAnimationFrame(frame);

// Reuse the finale's glyph samples without taking particles out of the vortex.
function heroTitle(scene,source,shared){
 const geometry=new T.BufferGeometry()
 for(const name of ['position','word'])geometry.setAttribute(name,source.getAttribute(name))
 const box=new T.Vector4()
 const material=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,blending:T.NormalBlending,
  uniforms:{time:shared.time,box:{value:box},fade:{value:1},ratio:{value:1},scatter:{value:0}},
  vertexShader:`
  attribute vec2 word;
  uniform vec4 box;
  uniform float time,fade,ratio,scatter;
  varying vec4 tint;
  varying float shape;
  void main(){
   float spark=pow(position.y,9.);
   vec2 point=word;
   point.y+=.023*sin(time*2.+word.x*24.);
   point+=scatter*(position.xy-.5)*vec2(.235,1.3);
   float depth=.026*sin(word.x*6.+time);
   gl_Position=vec4(box.xy+point*box.zw/(1.-depth*.5),0.,1.);
   gl_PointSize=max(1.,ratio*(1.23+1.14*position.y));
   shape=0.;
   // Compensate for the darker backdrop without adding overlapping highlights.
   tint=vec4(min(vec3(1.),${particleColor}+vec3(.08,.065,.10)),fade*min(1.,1.4*(${titleLight})));
  }`,fragmentShader
 })
 const points=new T.Points(geometry,material)
 points.frustumCulled=false
 scene.add(points)
 const heading=$('h1'),dot=$('h1 span')
 return (p,ratio)=>{
 points.visible=p<.52
 if(!points.visible)return
 const bounds=heading.getBoundingClientRect(),width=dot.getBoundingClientRect().left-bounds.left
 const height=bounds.height*.56
 box.set((2*bounds.left+width)/w-1,1-(bounds.top+bounds.bottom)/h,width/w,height*1.65/h)
 const gather=2.2, hold=2, disperse=.8
 const phase=t%(gather+hold+disperse)
 const cycle=1-smooth(0,gather,phase)+smooth(gather+hold,gather+hold+disperse,phase)
 const spread=paused?0:Math.max(cycle,smooth(.04,.51,p))
 material.uniforms.scatter.value=spread
 material.uniforms.fade.value=(1-smooth(.03,.52,p))*(1-.48*spread)
 material.uniforms.ratio.value=ratio
 geometry.setDrawRange(0,Math.min(60000,Math.round(width*height*.61*Math.min(1,ratio*ratio))))
 }
}

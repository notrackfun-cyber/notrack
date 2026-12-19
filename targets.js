import * as T from "./vendor/three.module.js";
export function targets(logo, count) {
  const surface = document.createElement("canvas");
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  function sample(width, height, paint) {
    surface.width = width;
    surface.height = height;
    paint();
    const image = ctx.getImageData(0, 0, width, height).data,
      points = [];
    for (let i = 0; i < width * height; i++)
      if (image[i * 4 + 3] > 128) points.push(i);
    const result = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const j = points[Math.floor(Math.random() * points.length)];
      result[2 * i] = 2 * ((j % width) / width - 0.5);
      result[2 * i + 1] = 1 - (2 * Math.floor(j / width)) / height;
    }
    return new T.BufferAttribute(result, 2);
  }
  const fingerprint = sample(486, 588, () =>
    ctx.drawImage(logo, 0, 0, 486, 588),
  );
  const word = sample(1800, 390, () => {
    ctx.fillStyle = "white";
    ctx.font = '240px "Notrack Display"';
    ctx.letterSpacing = "15.6px";
    ctx.textAlign = "center";
    ctx.scale(1,1.52);ctx.fillText("NOTRACK", 908, 205, 1760);
  });
  return { fingerprint, word };
}

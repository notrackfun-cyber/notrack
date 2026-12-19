export function biometric(canvas) {
  const ctx = canvas.getContext("2d"),
    img = new Image(),
    points = [];
  img.width = 200;
  img.height = 240;
  img.onload = () => {
    ctx.drawImage(img, 0, 0, 200, 240);
    const data = ctx.getImageData(0, 0, 200, 240).data;
    for (let y = 0; y < 240; y += 2)
      for (let x = 0; x < 200; x += 2)
        if (data[4 * (y * 200 + x) + 3] > 100)
          points.push([x * 2 + 280, y * 2 + 160, Math.random()]);
  };
  img.src = "../fingerprint-transparent.svg";
  let end = 0,
    frame,
    last = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 33) return;
    last = now;
    const t = reduced ? 0 : now / 1000,
      k = end ? Math.min(1, (now - end) / 1100) : 0;
    ctx.clearRect(0, 0, 960, 800);
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 240; i++) {
      const a = (i * Math.PI) / 120 + t * 0.06,
        r = i % 10 ? 337 : 326;
      ctx.strokeStyle = i % 10 ? "#236347" : "#75ffbf";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(480 + r * Math.cos(a), 400 + r * Math.sin(a));
      ctx.lineTo(480 + 342 * Math.cos(a), 400 + 342 * Math.sin(a));
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = i === 3 ? "#00ff9a99" : "#39ff952f";
      ctx.lineWidth = i === 3 ? 3 : 1;
      ctx.beginPath();
      ctx.arc(
        480,
        400,
        [290, 315, 361, 315, 396][i],
        t + i,
        t + i + (i === 3 ? 0.85 : 6.283),
      );
      ctx.stroke();
    }
    const scan = 400 + 230 * Math.sin(t * 1.35);
    for (const [x, y, a] of points) {
      const f = k * k * a * 6;
      ctx.globalAlpha = (1 - k) * (0.68 + 0.3 * Math.sin(a * 50 + t * 2));
      ctx.fillStyle =
        Math.abs(y - scan) < 23 ? "white" : a > 0.6 ? "#86ffce" : "#00ff80";
      const s = 2 + a * 2;
      ctx.fillRect(
        x + Math.sin(a * 800 + t) * 2 + (x - 480) * f,
        y + Math.cos(a * 90 + t) * 2 + (y - 400) * f,
        s,
        s,
      );
    }
    ctx.globalAlpha = 1 - k;
    const beam = ctx.createLinearGradient(185, 0, 775, 0);
    ["transparent", "#27ff8a", "white", "#27ff8a", "transparent"].forEach(
      (v, i) => beam.addColorStop(i / 4, v),
    );
    ctx.fillStyle = beam;
    ctx.fillRect(185, scan, 590, 2);
    ctx.globalAlpha = 1;
  }
  return {
    start() {
      end = 0;
      tick(performance.now());
    },
    stop() {
      cancelAnimationFrame(frame);
    },
    dissolve(id) {
      ctx.clearRect(0, 0, 960, 800);
      ctx.font = "bold 54px monospace";
      ctx.fillText(id, 170, 410);
      const data = ctx.getImageData(0, 0, 960, 800).data,
        old = points.splice(0);
      for (let y = 340; y < 430; y += 2)
        for (let x = 150; x < 820; x += 2)
          if (data[(y * 960 + x) * 4 + 3] > 100)
            points.push([x, y, Math.random()]);
      end = performance.now();
      tick(end);
      return () => {
        points.splice(0, points.length, ...old);
        end = 0;
      };
    },
  };
}

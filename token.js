import * as T from "./vendor/three.module.js";
function plate(size, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  paint(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function token(scene) {
  const group = new T.Group();
  scene.add(group);
  const base = plate(1024, (c) => {
    c.fillStyle = "#283638";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8000; i++) {
      c.fillStyle = Math.random() > 0.5 ? "#c2fff812" : "#00000022";
      c.fillRect(
        Math.random() * 1024,
        Math.random() * 1024,
        Math.random() * 100,
        1,
      );
    }
    c.translate(512, 512);
    c.fillStyle = "#e7fff7";
    c.font = '34px "Notrack Display", Space';
    c.textAlign = "center";
    for (const letter of "NOTRACK  /  NOTRACK  /  NOTRACK  /  NOTRACK  /  ") {
      c.fillText(letter, 0, -411);
      c.rotate((Math.PI * 2) / 48);
    }
    for (let i = 0; i < 180; i++) {
      c.fillRect(-1, -386, 2, i % 5 ? 7 : 17);
      c.rotate(Math.PI / 90);
    }
    for(let i=1;i<106;i++){
      c.beginPath()
      c.arc(0,0,i*3.2,0,Math.PI*2)
      c.strokeStyle=i%12===0?'#99bfbf55':'#080d0e55'
      c.stroke()
    }
    c.fillStyle="#64ffb7";
    c.font='112px "Notrack Display"';
    c.textBaseline="middle";
    c.shadowColor="#00ff99";
    c.shadowBlur=15;
    c.fillText("NTK",0,0,520);
  });
  const studio = plate(256, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = "#080e10";
    c.fillRect(0, 0, 512, 512);
    for (const [x, width, col] of [
      [20, 90, "#abeedc"],
      [155, 14, "white"],
      [267, 82, "#e1fcff"],
      [375, 28, "#00ff91"],
      [448, 8, "white"],
    ]) {
      const g = c.createLinearGradient(x, 0, x + width, 0);
      g.addColorStop(0, "#000");
      g.addColorStop(0.7, col);
      g.addColorStop(1, "#000");
      c.fillStyle = g;
      c.fillRect(x, 50, width, 390);
    }
  });
  studio.mapping = T.EquirectangularReflectionMapping;
  const steel = new T.MeshStandardMaterial({
    color: 0x899aa1,
    metalness: 0.95,
    roughness: 0.24,
    envMap: studio,
    envMapIntensity: 2,
  });
  const face = new T.MeshStandardMaterial({
    map: base,
    metalness: 0.72,
    envMapIntensity: 0.36,
    roughness: 0.37,
    envMap: studio,
  });
  const neon = new T.MeshBasicMaterial({ color: 0x00ff99 });
  const mesh = (geometry, material, z = 0) => {
    const item = new T.Mesh(geometry, material);
    item.position.z = z;
    group.add(item);
    return item;
  };
  mesh(new T.CylinderGeometry(0.99, 0.99, 0.145, 128), steel).rotation.x =
    Math.PI / 2;
  mesh(new T.CircleGeometry(0.978, 128), face, 0.074);
  for (const [radius, thickness, z, mat] of [
    [0.978, 0.026, 0.067, steel],
    [0.932, 0.007, 0.08, neon],
    [0.898, 0.008, 0.078, steel],
    [0.765, 0.009, 0.076, steel],
    [0.689, 0.004, 0.077, neon],
    [0.996, 0.007, 0, neon],
    [0.978, 0.025, -0.067, steel],
  ])
    mesh(new T.TorusGeometry(radius, thickness, 6, 104), mat, z);
  const ridges = new T.InstancedMesh(
    new T.BoxGeometry(0.012, 0.026, 0.135),
    steel,
    240,
  );
  const temp = new T.Object3D();
  for (let i = 0; i < 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    temp.position.set(0.991 * Math.cos(a), 0.991 * Math.sin(a), 0);
    temp.rotation.z = a;
    temp.updateMatrix();
    ridges.setMatrixAt(i, temp.matrix);
  }
  group.add(ridges);
  const key = new T.DirectionalLight(0xeeffff, 3.8),
    rim = new T.DirectionalLight(0x35ffad, 2.2);
  key.position.set(-2, 3, 3);
  rim.position.set(3, -1, 1);
  scene.add(key, rim);
  return (time, amount, center, radius, mx, my) => {
    group.visible = amount > 0.005;
    group.position.copy(center);
    group.scale.setScalar(radius * amount);
    group.rotation.set(
      0.16 + my * 0.22 + 0.09 * Math.sin(time * 0.7),
      0.34 + mx * 0.28 + 0.18 * Math.cos(time * 0.5) + (1 - amount) * 1.8,
      -0.17,
    );
    key.position.x = Math.sin(time * 0.74) * 3;
  };
}

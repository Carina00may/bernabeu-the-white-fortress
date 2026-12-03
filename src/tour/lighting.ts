import * as T from 'three';
import { box, disc, group, m, mesh, orb, print, sign, tube } from './objects';
import { Layout } from './layout';
/** The silverware reflects a studio-like arrangement of window and softbox strips.
 * The lathed inner wall stays visible when the visitor looks into the cup. */
export function lightSilver(renderer: T.WebGLRenderer) {
  const w = 256,
    h = 128,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        i = 4 * (y * w + x);
      const glow = (c: number, r: number) => Math.exp(-Math.pow((u - c) / r, 4));
      const l =
        0.035 +
        0.24 * v +
        (glow(0.15, 0.037) * 8 + glow(0.52, 0.087) * 3.4 + glow(0.84, 0.014) * 12) * Math.min(1, v * 3) +
        0.75 * Math.exp(-Math.pow((v - 0.45) / 0.026, 2));
      data.set([l * 1.03, l, l * 0.98, 1], i);
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const generator = new T.PMREMGenerator(renderer);
  m.silver.envMap = generator.fromEquirectangular(tex).texture;
  m.silver.envMapIntensity = 0.92;
  generator.dispose();
  tex.dispose();
}
export function finishing(l: Layout) {
  const room = (name: string) => l.areas.find((a) => a.id === name)!.g;
  const g = room('cups');
  const centre = group(g, 0, 4.02, -3.4);
  disc(centre, 0, -0.03, 0, 4.2, 0.13, 4.2, m.ink);
  for (const r of [1.47, 1.57, 2.03]) {
    const o = mesh(centre, new T.TorusGeometry(r, 0.015, 8, 96), r > 1.6 ? m.gold : m.lamp, 0, -0.105, 0);
    o.rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    box(g, s * 2.12, 0.013, -0.2, 0.022, 0.014, 14.9, m.gold);
    for (const z of [-5.6, -3.7, -1.8, 0.1, 2, 3.9, 5.8]) {
      box(g, s * 5.2, 3.55, z, 1.08, 0.16, 1.49, m.ink);
      box(g, s * 5.15, 3.46, z, 0.79, 0.018, 0.035, m.lamp);
    }
  }
  const trophy = l.actions.find((a) => a.id === 'cup')!.object!;
  const metal = new T.MeshStandardMaterial({
    color: '#c2bba9',
    metalness: 0.9,
    roughness: 0.25,
    envMap: m.silver.envMap,
  });
  // Emboss an original football medallion and laurel into the front of the study.
  const coin = disc(trophy, 0, 0.414, 0.226, 0.102, 0.009, 0.102, metal);
  coin.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    tube(
      trophy,
      [
        [0, 0.32, 0.224],
        [s * 0.057, 0.346, 0.222],
        [s * 0.075, 0.387, 0.215],
        [s * 0.084, 0.432, 0.209],
      ],
      0.0028,
      metal,
    );
    for (let i = 0; i < 5; i++) {
      const leaf = orb(
        trophy,
        s * (0.037 + i * 0.009),
        0.336 + i * 0.016,
        0.222 - i * 0.002,
        0.019,
        0.008,
        0.007,
        metal,
      );
      leaf.rotation.z = s * 0.6;
    }
  }
  for (const id of ['shirts', 'shop', 'history']) {
    const g = room(id);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const z = -7.65 + i * 0.8;
        if (s < 0 && Math.abs(z) < 1.85) continue;
        box(g, s * 5.83, 1.03, z, 0.09, 1.94, 0.032, id === 'shop' ? m.oak : m.steel);
      }
      for (const z of [-5.2, 4.9]) box(g, s * 5.83, 3.92, z, 0.12, 0.075, 5.3, m.lamp);
    }
    if (id === 'shirts')
      for (const x of [-3.55, 0, 3.55]) {
        box(g, x, 2.08, -6.42, 2.59, 2.78, 0.12, m.walnut);
        box(g, x, 2.05, -6.34, 2.35, 2.54, 0.035, m.blue);
      }
  }
  const suite = room('suite');
  for (let i = 0; i < 16; i++) {
    box(suite, -3.9 + i * 0.35, 2.84, -3.62, 0.115, 0.1, 6.8, m.walnut);
  }
  const rug = box(suite, -2, 0.014, -2.37, 4.4, 0.018, 3.68, m.carpet, true);
  rug.rotation.y = 0.15;
  for (const s of [-1, 1]) {
    const cushion = box(suite, -2.21 + s * 0.68, 0.76, -3.64, 0.49, 0.36, 0.14, m.sand, true);
    cushion.rotation.set(-0.18, 0.26, s * 0.12);
  }
  const hist = room('history');
  for (let i = 0; i < 3; i++) {
    const x = -3.3 + i * 3.3;
    print(
      hist,
      x,
      2.14,
      7.89,
      2.68,
      2.35,
      (p, W, H) => {
        p.fillStyle = '#d8cfba';
        p.fillRect(0, 0, W, H);
        p.fillStyle = '#433d38';
        p.font = H * 0.095 + 'px Georgia';
        p.fillText(['El estadio', 'Chamartín', 'Madrid'][i], W * 0.07, H * 0.18);
        p.fillRect(W * 0.07, H * 0.23, W * 0.86, 2);
        p.strokeStyle = '#8e8370';
        for (let j = 0; j < 32; j++) {
          p.beginPath();
          p.moveTo(W * 0.08 + j * W * 0.026, H * 0.66);
          p.lineTo(W * 0.16 + j * W * 0.022, H * 0.4 + H * 0.075 * Math.sin(j * 0.16));
          p.stroke();
        }
        p.font = H * 0.045 + 'px serif';
        p.fillText('ESTUDIO DE ARQUITECTURA', W * 0.075, H * 0.85);
      },
      Math.PI,
    );
  }
  const hall = room('hall0');
  for (const [a, b] of [
    [-36, -30],
    [-14, -8],
    [8, 14],
    [30, 33],
  ]) {
    box(hall, 2.17, 1.81, (a + b) / 2, 0.13, 3.62, b - a, m.ivory);
  }
  // Side panels enclose the terminal on both ends of its mezzanine approach.
  for (let i = 0; i < 5; i++) {
    const y = [0.96, 8, 25.22, 45.2, 64][i],
      g = l.room('portal' + i, -90, y, 34);
    for (const x of [-1.83, 1.83]) box(g, x, 1.55, 1.3, 0.25, 3.1, 0.34, m.steel);
    box(g, 0, 3.05, 1.3, 3.88, 0.22, 0.34, m.steel);
    sign(g, 0, 2.91, 1.1, 2.28, 0.27, 'L' + i + '    ASCENSOR', '', '#223442', Math.PI);
  }
}

import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const standard = (color: string, roughness = 0.64, metalness = 0.03) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
function grain(color: string, wood = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const p = c.getContext('2d')!;
  p.fillStyle = color;
  p.fillRect(0, 0, 256, 256);
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 15000; i++) {
    p.fillStyle = random() > 0.5 ? '#fff1' : '#0001';
    p.fillRect(random() * 256, random() * 256, wood ? random() * 95 : 1, wood ? 0.6 : 1.7);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 2);
  return new T.MeshStandardMaterial({ map, roughness: wood ? 0.48 : 0.86 });
}
export const m = {
  navy: standard('#142338'),
  ink: standard('#182026'),
  blue: standard('#273f60'),
  white: standard('#eee8db'),
  sand: standard('#b9a68c'),
  walnut: grain('#754d33', true),
  oak: grain('#bc9569', true),
  stone: grain('#746f69'),
  ivory: grain('#c5bdab'),
  carpet: grain('#304455'),
  cloth: grain('#efece2'),
  violet: grain('#504574'),
  gold: standard('#b79757', 0.3, 0.7),
  silver: standard('#d8dce1', 0.16, 0.94),
  steel: standard('#8d969e', 0.36, 0.76),
  leaf: standard('#467156'),
  leather: standard('#895d47', 0.46),
  glass: new T.MeshPhysicalMaterial({
    color: '#b8dddf',
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    metalness: 0.18,
    roughness: 0.12,
    side: T.DoubleSide,
  }),
  lamp: new T.MeshBasicMaterial({ color: '#fff1d3' }),
  green: new T.MeshBasicMaterial({ color: '#8fcca0' }),
};
const boxGeo = new T.BoxGeometry(),
  soft = new RoundedBoxGeometry(1, 1, 1, 2, 0.09),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 36),
  ball = new T.SphereGeometry(0.5, 28, 18);
type Mat = T.Material;
export function mesh(
  g: T.Object3D,
  geo: T.BufferGeometry,
  mat: Mat,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
export const box = (
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: Mat,
  rounded = false,
) => mesh(g, rounded ? soft : boxGeo, mat, x, y, z, w, h, d);
export const disc = (
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: Mat,
) => mesh(g, cyl, mat, x, y, z, w, h, d);
export const orb = (
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: Mat,
) => mesh(g, ball, mat, x, y, z, w, h, d);
export function tube(g: T.Object3D, points: number[][], r: number, mat: Mat) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...(p as [number, number, number])))),
      32,
      r,
      9,
      false,
    ),
    mat,
    0,
    0,
    0,
  );
}
export function group(g: T.Object3D, x: number, y: number, z: number) {
  const o = new T.Group();
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
export function print(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  paint: (p: CanvasRenderingContext2D, W: number, H: number) => void,
  yaw = 0,
) {
  const c = document.createElement('canvas');
  c.width = Math.min(2048, Math.max(448, Math.round((800 * w) / h)));
  c.height = Math.round((c.width * h) / w);
  const p = c.getContext('2d')!;
  paint(p, c.width, c.height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const o = mesh(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z);
  o.rotation.y = yaw;
  return o;
}
export function sign(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  title: string,
  sub = '',
  bg = '#1a293b',
  yaw = 0,
) {
  return print(
    g,
    x,
    y,
    z,
    w,
    h,
    (p, W, H) => {
      p.fillStyle = bg;
      p.fillRect(0, 0, W, H);
      p.fillStyle = '#ddc69e';
      p.textAlign = 'center';
      p.font = '500 ' + Math.min(H * 0.48, W / (title.length * 0.62)) + 'px Georgia';
      p.fillText(title, W / 2, H * (sub ? 0.53 : 0.68));
      if (sub) {
        p.fillStyle = '#e5e1d6';
        p.font = '500 ' + Math.min(H * 0.17, W / (sub.length * 0.7)) + 'px sans-serif';
        p.fillText(sub, W / 2, H * 0.81);
      }
    },
    yaw,
  );
}
export function stadiumArt(p: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  p.save();
  p.translate(x, y);
  p.scale(w / 200, h / 100);
  p.lineWidth = 1.1;
  p.strokeStyle = '#c2a97e';
  for (let i = 0; i < 11; i++) {
    p.beginPath();
    p.ellipse(99, 38 + i * 3.8, 92 - i * 0.65, 23 - i * 0.6, -0.12, 0, Math.PI * 2);
    p.stroke();
  }
  p.beginPath();
  p.ellipse(99, 37, 56, 12, -0.12, 0, Math.PI * 2);
  p.stroke();
  p.restore();
}
export function cup(g: T.Object3D, x: number, y: number, z: number, scale = 1) {
  const o = group(g, x, y, z);
  o.scale.setScalar(scale);
  const shape = [
    [0.0, 0],
    [0.185, 0],
    [0.195, 0.027],
    [0.17, 0.053],
    [0.108, 0.067],
    [0.076, 0.105],
    [0.085, 0.145],
    [0.16, 0.194],
    [0.21, 0.29],
    [0.228, 0.48],
    [0.218, 0.61],
    [0.226, 0.664],
    [0.248, 0.686],
    [0.248, 0.699],
    [0.232, 0.699],
    [0.213, 0.67],
    [0.19, 0.53],
    [0.14, 0.33],
    [0, 0.23],
  ];
  mesh(
    o,
    new T.LatheGeometry(
      shape.map(([a, b]) => new T.Vector2(a, b)),
      72,
    ),
    m.silver,
    0,
    0,
    0,
  );
  for (const s of [-1, 1])
    tube(
      o,
      [
        [s * 0.215, 0.6, 0],
        [s * 0.29, 0.72, 0],
        [s * 0.4, 0.78, 0],
        [s * 0.427, 0.73, 0],
        [s * 0.405, 0.62, 0],
        [s * 0.315, 0.49, 0],
        [s * 0.264, 0.4, 0],
        [s * 0.195, 0.37, 0],
      ],
      0.023,
      m.silver,
    );
  for (const [r, h] of [
    [0.19, 0.026],
    [0.085, 0.117],
    [0.223, 0.642],
  ]) {
    const t = mesh(o, new T.TorusGeometry(r, 0.006, 8, 64), m.silver, 0, h, 0);
    t.rotation.x = Math.PI / 2;
  }
  return o;
}
export function shirt(g: T.Object3D, x: number, y: number, z: number, mat: Mat, num: string) {
  const o = group(g, x, y, z);
  // Rings around a hollow torso keep the shoulders rounded and the hem open.
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    bands = [
      [-0.36, 0.218, 0.087],
      [-0.27, 0.216, 0.091],
      [-0.13, 0.201, 0.098],
      [0.02, 0.21, 0.108],
      [0.17, 0.233, 0.117],
      [0.266, 0.235, 0.105],
      [0.325, 0.181, 0.084],
      [0.363, 0.116, 0.069],
    ];
  for (let j = 0; j < bands.length; j++) {
    const [y0, w, d] = bands[j];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48,
        theta = 2 * Math.PI * u,
        fold = 0.008 * Math.cos(theta * 12 + y0 * 5) + 0.003 * Math.sin(theta * 21 - y0 * 8);
      const nx = Math.cos(theta),
        nz = Math.sin(theta);
      vertices.push(nx * (w + fold), y0 - 0.017 * nz * nz * (j === 0 ? 1 : 0.25), (d + fold) * nz + 0.036);
      uv.push(u, j / (bands.length - 1));
      if (i < 48 && j < bands.length - 1) {
        const k = j * 49 + i;
        indices.push(k, k + 49, k + 1, k + 1, k + 49, k + 50);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(o, geo, mat, 0, 0, 0).name='fabric-body';
  for (const side of [-1, 1]) {
    const a = new T.Vector3(side * 0.192, 0.262, 0.034),
      b = new T.Vector3(side * 0.368, 0.106, 0.036),
      sleeve = mesh(o, new T.CylinderGeometry(0.084, 0.106, a.distanceTo(b), 32, 3, true), mat, 0, 0, 0);
    sleeve.position.copy(a).lerp(b, 0.5);
    sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    const cuff = mesh(o, new T.CylinderGeometry(0.085, 0.087, 0.021, 32, 1, true), m.gold, b.x, b.y, b.z);
    cuff.quaternion.copy(sleeve.quaternion);
  }
  const neck = mesh(o, new T.TorusGeometry(0.104, 0.013, 10, 48), m.gold, 0, 0.36, 0.036);
  neck.rotation.x = Math.PI / 2;
  neck.scale.y = 0.72;
  const hem = mesh(o, new T.TorusGeometry(0.217, 0.005, 6, 48), mat, 0, -0.363, 0.036);
  hem.rotation.x = Math.PI / 2;
  hem.scale.y = 0.41;
  disc(o, -0.094, 0.188, 0.149, 0.034, 0.007, 0.034, m.gold).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    tube(
      o,
      [
        [s * 0.225, 0.32, 0.093],
        [s * 0.3, 0.25, 0.094],
        [s * 0.39, 0.162, 0.09],
      ],
      0.009,
      m.gold,
    );
    tube(
      o,
      [
        [s * 0.18, 0.04, 0.084],
        [s * 0.142, -0.1, 0.093],
        [s * 0.155, -0.32, 0.091],
      ],
      0.007,
      mat,
    );
  }
  if (num) sign(o, 0, -0.02, 0.158, 0.21, 0.19, num, '', mat === m.violet ? '#524978' : '#e2ddd1');
  return o;
}
export function shoe(g: T.Object3D, x: number, y: number, z: number) {
  const o = group(g, x, y, z);
  orb(o, 0, 0.05, 0, 0.13, 0.083, 0.31, m.ink);
  orb(o, 0, 0.095, -0.034, 0.117, 0.14, 0.22, m.leather);
  for (let i = 0; i < 4; i++)
    box(o, 0, 0.147, -0.052 + i * 0.025, 0.09, 0.012, 0.011, m.white).rotation.y = 0.22;
  return o;
}
export function football(g: T.Object3D, x: number, y: number, z: number) {
  const o = group(g, x, y, z);
  orb(o, 0, 0, 0, 0.24, 0.24, 0.24, m.white);
  const poly = new T.DodecahedronGeometry(0.1215);
  const pos = poly.attributes.position;
  for (let i = 0; i < pos.count; i += 9) {
    const n = new T.Vector3();
    for (let j = i; j < i + 9; j++) n.add(new T.Vector3().fromBufferAttribute(pos, j));
    n.normalize();
    const patch = mesh(o, new T.CircleGeometry(0.044, 5), m.ink, n.x * 0.115, n.y * 0.115, n.z * 0.115);
    patch.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  }
  return o;
}
export function miniature(g: T.Object3D, x: number, y: number, z: number) {
  const o = group(g, x, y, z),
    N = 72;
  const point = (t: number, rx: number, rz: number, y: number) => {
    const c = Math.cos(t),
      s = Math.sin(t),
      k = (Math.abs(c) ** 3.5 + Math.abs(s) ** 3.5) ** (-1 / 3.5);
    return [rx * c * k, y, rz * s * k];
  };
  function strip(a: (t: number) => number[], b: (t: number) => number[], mat: Mat) {
    const p: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = (2 * Math.PI * i) / N;
      p.push(...a(t), ...b(t));
      if (i < N) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 2, 2 * i + 3, 2 * i + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(o, geo, mat, 0, 0, 0).name='fabric-body';
  }
  const edge = (t: number, h: number, inset = 0) =>
    point(
      t,
      0.64 + 0.047 * Math.sin(Math.PI * h) + inset,
      0.51 + 0.035 * Math.sin(Math.PI * h) + inset,
      0.027 + h * (0.239 + 0.032 * Math.sin(t * 2 + 0.42)),
    );
  strip(
    (t) => edge(t, 1, -0.016),
    (t) => edge(t, 0, -0.016),
    m.ink,
  );
  for (let i = 0; i < 13; i++)
    strip(
      (t) => edge(t, (i + 0.78) / 13),
      (t) => edge(t, i / 13, 0.006),
      m.steel,
    );
  strip(
    (t) => point(t, 0.365, 0.23, 0.254),
    (t) => edge(t, 1),
    m.silver,
  );
  for (let j = 0; j < 5; j++)
    strip(
      (t) => point(t, 0.385 + j * 0.035, 0.24 + j * 0.032, 0.087 + j * 0.029),
      (t) => point(t, 0.423 + j * 0.035, 0.274 + j * 0.032, 0.087 + j * 0.029),
      m.blue,
    );
  box(o, 0, 0.041, 0, 0.73, 0.038, 0.44, m.leaf);
  for (const s of [-1, 1]) {
    box(o, 0, 0.062, s * 0.19, 0.65, 0.002, 0.005, m.white);
    box(o, s * 0.325, 0.062, 0, 0.005, 0.002, 0.385, m.white);
  }
  box(o, 0, 0.062, 0, 0.005, 0.002, 0.38, m.white);
  return o;
}
export function plant(g: T.Object3D, x: number, z: number, s = 1) {
  const o = group(g, x, 0, z);
  o.scale.setScalar(s);
  disc(o, 0, 0.28, 0, 0.52, 0.56, 0.52, m.ivory);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      r = 0.15 + (i % 3) * 0.07;
    const leaf = orb(o, r * Math.cos(a), 0.72 + (i % 5) * 0.12, r * Math.sin(a), 0.14, 0.65, 0.07, m.leaf);
    leaf.rotation.set(Math.sin(a) * 0.65, a, Math.cos(a) * 0.65);
  }
  return o;
}
export function chair(g: T.Object3D, x: number, z: number, yaw = 0, mat: Mat = m.blue, w = 0.58) {
  const o = group(g, x, 0, z);
  o.rotation.y = yaw;
  box(o, 0, 0.44, 0, w, 0.15, 0.54, mat, true);
  box(o, 0, 0.71, -0.22, w, 0.54, 0.12, mat, true).rotation.x = -0.1;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box(o, a * (w * 0.39), 0.2, b * 0.18, 0.047, 0.4, 0.047, m.steel);
  return o;
}

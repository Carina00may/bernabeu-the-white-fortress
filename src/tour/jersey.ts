// The armholes are openings in the torso grid. Each sleeve starts with the
// same oriented boundary indices, so smoothing and rotation cannot open a seam.
import * as T from 'three';

type Panel = 'front' | 'back' | 'rib' | 'piping';
type Quad = [number, number, number, number];
function cutAndSew() {
  const vertices: T.Vector3[] = [];
  const faces: { points: Quad; panel: Panel }[] = [];
  const vertex = (x: number, y: number, z: number) => vertices.push(new T.Vector3(x, y, z)) - 1;
  const quad = (points: Quad, panel?: Panel) => {
    const front = points.reduce((sum, i) => sum + vertices[i].z, 0) > 0;
    faces.push({ points, panel: panel ?? (front ? 'front' : 'back') });
  };
  // Each row is [height, half width, half depth]. The first and last rows
  // turn back into the garment, giving the hem and neck a finished edge.
  const rows = [
    [-0.352, 0.218, 0.083],
    [-0.365, 0.221, 0.085],
    [-0.363, 0.224, 0.088],
    [-0.357, 0.224, 0.089],
    [-0.342, 0.223, 0.09],
    [-0.29, 0.221, 0.091],
    [-0.22, 0.218, 0.092],
    [-0.15, 0.214, 0.093],
    [-0.08, 0.211, 0.097],
    [0, 0.214, 0.102],
    [0.072, 0.22, 0.11],
    [0.106, 0.225, 0.113],
    [0.142, 0.229, 0.115],
    [0.18, 0.231, 0.116],
    [0.216, 0.231, 0.114],
    [0.251, 0.231, 0.108],
    [0.282, 0.226, 0.097],
    [0.31, 0.204, 0.092],
    [0.328, 0.173, 0.084],
    [0.342, 0.132, 0.076],
    [0.347, 0.104, 0.067],
    [0.351, 0.095, 0.06],
    [0.356, 0.087, 0.055],
    [0.354, 0.083, 0.052],
    [0.345, 0.084, 0.052],
  ];
  const sectors = 64,
    armLow = 11,
    armHigh = 16,
    spread = 9;
  const rings = rows.map(([height, width, depth], row) =>
    Array.from({ length: sectors }, (_, i) => {
      const t = (i * 2 * Math.PI) / sectors,
        nx = Math.cos(t),
        nz = Math.sin(t);
      const drape = Math.pow(Math.max(0, (0.3 - height) / 0.67), 1.3);
      const fold =
        (0.0075 * Math.sin(11 * t + height * 3) + 0.004 * Math.sin(19 * t - height * 5 + 0.6)) *
        (0.23 + drape);
      const neck = Math.max(0, Math.min(1, (row - 14) / 5));
      const y =
        height -
        neck * (0.073 * Math.max(nz, 0) ** 1.3 + 0.019 * Math.max(-nz, 0) ** 2) +
        drape ** 3 * (0.006 * Math.cos(5 * t + 0.3) - 0.006 * nz * nz);
      const flank = Math.exp(-((Math.abs(nx) - 0.78) ** 2) / 0.035);
      const pleat =
        0.006 * flank * Math.sin(30 * height + 6 * nx + 0.6) * Math.max(0, 1 - Math.abs(height) / 0.35);
      return vertex(
        (width + fold) * nx + 0.004 * drape * Math.sin(height * 5),
        y + 0.003 * nx * drape,
        (depth + fold + pleat) * nz,
      );
    }),
  );
  const at = (j: number, i: number) => rings[j][(i + sectors) % sectors];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < sectors; i++) {
      const inArm = Math.min(i + 0.5, sectors - i - 0.5, Math.abs(i + 0.5 - sectors / 2)) < spread;
      if (j >= armLow && j < armHigh && inArm) continue;
      quad(
        [at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i + 1)],
        j >= 20 ? (j === 21 ? 'piping' : 'rib') : undefined,
      );
    }
  for (const side of [1, -1]) {
    const mid = side === 1 ? 0 : sectors / 2;
    // Walk the cut in the same direction as the missing torso faces.
    const cut: number[] = [];
    for (let j = armLow; j < armHigh; j++) cut.push(at(j, mid - spread));
    for (let i = -spread; i < spread; i++) cut.push(at(armHigh, mid + i));
    for (let j = armHigh; j > armLow; j--) cut.push(at(j, mid + spread));
    for (let i = spread; i > -spread; i--) cut.push(at(armLow, mid + i));
    let prior = cut;
    const lengths = [0.12, 0.26, 0.42, 0.6, 0.77, 0.89, 0.915, 0.94, 0.98, 1, 1.008, 0.972];
    for (const [k, t] of lengths.entries()) {
      const ring = cut.map((index) => {
        const root = vertices[index],
          a = Math.atan2(root.z / 0.086, (root.y - 0.194) / 0.088);
        const h = Math.cos(a),
          z = Math.sin(a);
        const inset = k >= 10 ? 0.004 : 0;
        const end = new T.Vector3(
          side * (0.309 + (0.067 - inset) * h),
          0.05 + (0.041 - inset) * h,
          (0.076 - inset) * z + 0.008,
        );
        const p = root.clone().lerp(end, t);
        const bow = Math.sin(Math.PI * Math.min(1, t));
        p.x += side * bow * (0.012 + 0.011 * h);
        p.y += bow * (0.009 + 0.008 * h);
        p.z += bow * 0.004 * Math.sin(3 * a + t * 1.6);
        return vertex(p.x, p.y, p.z);
      });
      for (let i = 0; i < ring.length; i++) {
        const next = (i + 1) % ring.length;
        quad([prior[i], prior[next], ring[next], ring[i]], k >= 6 ? (k === 7 ? 'piping' : 'rib') : undefined);
      }
      prior = ring;
    }
  }
  // Fair the shoulder transition without changing the narrow finished trims.
  const neighbors = vertices.map(() => new Set<number>());
  for (const { points } of faces)
    for (let i = 0; i < 4; i++) {
      neighbors[points[i]].add(points[(i + 1) % 4]);
      neighbors[points[i]].add(points[(i + 3) % 4]);
    }
  for (let pass = 0; pass < 7; pass++) {
    const old = vertices.map((p) => p.clone());
    for (let i = 0; i < old.length; i++) {
      const p = old[i],
        x = Math.abs(p.x);
      if (x < 0.12 || x > 0.265 || p.y < 0.1 || p.y > 0.333 || neighbors[i].size < 3) continue;
      const mean = new T.Vector3();
      for (const n of neighbors[i]) mean.add(old[n]);
      vertices[i].lerp(mean.divideScalar(neighbors[i].size), 0.42);
    }
  }
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const packed = new Map<number, number>();
  const pack = (i: number) => {
    if (packed.has(i)) return packed.get(i)!;
    const p = vertices[i],
      id = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    uv.push(0.5 + p.x / 0.84, 0.5 + p.y / 0.82);
    packed.set(i, id);
    return id;
  };
  const geometry = new T.BufferGeometry();
  for (const [slot, panel] of ['front', 'back', 'rib', 'piping'].entries()) {
    const start = indices.length;
    for (const f of faces)
      if (f.panel === panel) {
        const [a, b, c, d] = f.points.map(pack);
        indices.push(a, b, d, b, c, d);
      }
    geometry.addGroup(start, indices.length - start, slot);
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

const geometry = cutAndSew();
type Style = 'white' | 'violet' | 'archive';
const cached = new Map<Style, T.MeshStandardMaterial[]>();
function fabric(style: Style, back: boolean, name = '', number = '') {
  const violet = style === 'violet',
    archive = style === 'archive';
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const p = c.getContext('2d')!;
  p.fillStyle = violet ? '#51426e' : archive ? '#ded2b4' : '#eae6db';
  p.fillRect(0, 0, 1024, 1024);
  // Alternating knit courses and restrained tonal jacquard stripes.
  for (let x = 0; x < 1024; x += 36) {
    p.fillStyle = 'rgba(255,255,255,.027)';
    p.fillRect(x, 0, 15, 1024);
  }
  p.lineWidth = 1;
  for (let y = 0; y < 1024; y += 4) {
    p.strokeStyle = y % 8 ? 'rgba(36,28,44,.045)' : 'rgba(255,255,255,.082)';
    p.beginPath();
    for (let x = -4; x < 1024; x += 4) {
      p.moveTo(x + (y % 8 ? 2 : 0), y);
      p.lineTo(x + 2 + (y % 8 ? 2 : 0), y + 2);
    }
    p.stroke();
  }
  // Raglan topstitch and twin-needle bottom hem are printed into the cloth.
  for (const side of [-1, 1]) {
    p.save();
    p.translate(512, 0);
    p.scale(side, 1);
    p.strokeStyle = violet ? '#756683' : '#c3bbaa';
    p.lineWidth = 2;
    p.setLineDash([3, 2]);
    p.beginPath();
    p.moveTo(110, 82);
    p.bezierCurveTo(157, 115, 218, 207, 242, 375);
    p.stroke();
    p.restore();
  }
  p.strokeStyle = 'rgba(67,55,65,.27)';
  p.lineWidth = 1;
  p.setLineDash([3, 2]);
  for (const y of [948, 952]) {
    p.beginPath();
    p.moveTo(200, y);
    p.quadraticCurveTo(515, y + 9, 825, y);
    p.stroke();
  }
  p.setLineDash([]);
  p.textAlign = 'center';
  if (back) {
    // The rear panel faces -Z. Reverse the artwork in its shared planar UVs.
    p.translate(1024, 0);
    p.scale(-1, 1);
    p.fillStyle = violet ? '#f6edd6' : '#28384c';
    p.font = '600 39px system-ui,sans-serif';
    p.fillText(name, 512, 332, 335);
    p.font = 'bold 193px Helvetica Neue,Arial,sans-serif';
    p.fillText(number, 512, 535, 305);
    p.fillStyle = violet ? '#d8bc8b' : '#84714d';
    p.fillRect(495, 207, 34, 3);
  } else {
    const ink = violet ? '#f1deaa' : '#48465a';
    p.strokeStyle = ink;
    p.fillStyle = ink;
    p.lineWidth = 2.6;
    p.beginPath();
    p.moveTo(603, 260);
    p.lineTo(645, 260);
    p.lineTo(641, 289);
    p.quadraticCurveTo(624, 308, 607, 289);
    p.closePath();
    p.stroke();
    p.font = 'bold 23px Georgia,serif';
    p.fillText('B', 624, 286);
    p.font = '600 13px system-ui,sans-serif';
    p.fillText('MADRID', 405, 279);
    p.fillRect(387, 286, 36, 2);
    if (archive) {
      p.strokeStyle = ink;
      p.lineWidth = 3;
      p.beginPath();
      p.moveTo(512, 143);
      p.lineTo(512, 220);
      p.stroke();
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.95, metalness: 0 });
}
function materials(style: Style) {
  let palette = cached.get(style);
  if (!palette) {
    const trim = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.9, side: T.DoubleSide });
    palette = [
      fabric(style, false),
      fabric(style, true),
      trim(style === 'violet' ? '#393148' : style === 'archive' ? '#c8b691' : '#cec9ba'),
      trim('#ba9d6c'),
    ];
    cached.set(style, palette);
  }
  return palette;
}
export function jersey(style: Style) {
  const mesh = new T.Mesh(geometry, materials(style));
  mesh.name = 'fabric-body';
  return mesh;
}
export function personaliseJersey(group: T.Object3D, name: string, number: string, violet: boolean) {
  const mesh = group.getObjectByName('fabric-body') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial[]>;
  const previous = mesh.material[1];
  const style = violet ? 'violet' : 'white',
    palette = materials(style).slice();
  palette[1] = fabric(style, true, name, number);
  palette[1].userData.personalised = true;
  mesh.material = palette;
  if (previous.userData.personalised) {
    previous.map?.dispose();
    previous.dispose();
  }
}

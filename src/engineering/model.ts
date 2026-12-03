import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const steel = new T.MeshStandardMaterial({ color: 0x81909b, metalness: 0.66, roughness: 0.37 });
const dark = new T.MeshStandardMaterial({ color: 0x253847, metalness: 0.48, roughness: 0.45 });
const concrete = new T.MeshStandardMaterial({ color: 0x798387, roughness: 0.9 });
const brass = new T.MeshStandardMaterial({ color: 0xc99e50, metalness: 0.55, roughness: 0.4 });
const unit = new T.BoxGeometry(),
  pipe = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function part(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = unit,
) {
  const mesh = new T.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  g.add(mesh);
  return mesh;
}
function beam(g: T.Group, a: T.Vector3, b: T.Vector3, r: number, m: T.Material = steel) {
  const p = a.clone().lerp(b, 0.5),
    delta = b.clone().sub(a);
  const mesh = part(g, m, p.x, p.y, p.z, r, delta.length(), r, pipe);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
  return mesh;
}
function batch(g: T.Group) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  for (const c of [...g.children])
    if (c instanceof T.Mesh) {
      const list = buckets.get(c.material) || [];
      c.updateMatrix();
      list.push(c.geometry.clone().applyMatrix4(c.matrix));
      buckets.set(c.material, list);
      g.remove(c);
    }
  for (const [m, list] of buckets) {
    g.add(new T.Mesh(mergeGeometries(list), m));
    list.forEach((geo) => geo.dispose());
  }
}
export const width = 82 / 6;
export const bay = -41 + width / 2;
const smooth = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);
export function machinery(grass: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>) {
  const group = new T.Group(),
    rack = new T.Group(),
    track = new T.Group(),
    lift = new T.Group(),
    trays: T.Group[] = [],
    carriers: T.Group[] = [],
    shelves: T.Group[] = [];
  group.add(rack, track, lift);
  const lamps = new T.MeshStandardMaterial({ color: 0xf9e1ae, emissive: 0xffe1b0, emissiveIntensity: 1.8 });
  for (let i = 0; i < 6; i++) {
    const tray = new T.Group();
    trays.push(tray);
    group.add(tray);
    const geo = new T.PlaneGeometry(width - 0.018, 118),
      uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 6);
    const surface = new T.Mesh(geo, grass.material);
    surface.rotation.x = -Math.PI / 2;
    surface.receiveShadow = true;
    tray.add(surface);
    part(tray, dark, 0, -0.31, 0, width - 0.045, 0.59, 117.98);
    for (const x of [-1, 1]) part(tray, steel, x * (width / 2 - 0.1), -0.56, 0, 0.19, 0.26, 118);
    for (let z = -55; z <= 55; z += 5) part(tray, steel, 0, -0.66, z, width - 0.3, 0.16, 0.26);
    batch(tray);
    const level = -4.6 * (6 - i);
    for (const side of [-1, 1]) {
      const shelf = new T.Group();
      shelf.userData.side = side;
      shelves.push(shelf);
      rack.add(shelf);
      for (let z = -58; z <= 58; z += 5.8) {
        part(shelf, brass, bay + side * (width / 2 + 0.45), level - 0.73, z, 1.8, 0.26, 0.65);
      }
      batch(shelf);
    }
    // Services and observation galleries are outside the vertical travel envelope.
    for (const side of [-1, 1]) {
      const x = bay + side * (width / 2 + 1.9);
      part(rack, concrete, x, level - 0.72, 0, 3, 0.34, 122);
      for (const h of [0.41, 1.02])
        beam(rack, V(x - side * 1.3, level + h, -60), V(x - side * 1.3, level + h, 60), 0.07);
      for (let z = -58; z <= 58; z += 5.8) {
        part(rack, steel, x - side * 1.3, level + 0.12, z, 0.065, 1.85, 0.065);
        part(rack, lamps, x - side * 1.35, level + 2.2, z, 0.22, 0.17, 4.9);
      }
      for (const h of [1.36, 1.65])
        beam(rack, V(x + side * 1.25, level + h, -60), V(x + side * 1.25, level + h, 60), 0.17, brass);
    }
  }
  for (const side of [-1, 1])
    for (let z = -60; z <= 60; z += 10) {
      const x = bay + side * (width / 2 + 3.4);
      part(rack, steel, x, -15, z, 0.48, 28.3, 0.5);
      beam(rack, V(x, -28, z), V(x, -18, z + 8), 0.24);
      part(rack, dark, x, -14.3, z + 3, 1.3, 1.4, 3.4);
      for (let j = 0; j < 9; j++)
        part(rack, steel, x - side * 0.71, -14.75 + j * 0.12, z + 3, 0.14, 0.046, 3);
    }
  part(rack, concrete, bay, -14.9, -61, width + 8, 29, 0.45);
  part(rack, concrete, bay + 1.65, -14.9, 61, width + 4.7, 29, 0.45);
  const cabin = new T.Group(),
    liftX = bay - 9.15;
  group.add(cabin);
  part(cabin, dark, liftX, -0.19, 62.6, 2.65, 0.35, 2.9);
  part(cabin, steel, liftX, 0.58, 64, 2.65, 0.06, 0.08);
  for (const x of [liftX - 1.28, liftX + 1.28]) {
    part(rack, steel, x, -13.85, 64, 0.13, 30, 0.15);
    part(cabin, steel, x, 0.69, 62.6, 0.07, 0.07, 2.85);
    for (const z of [61.22, 64]) part(cabin, brass, x, 0.51, z, 0.08, 1.16, 0.08);
  }
  batch(cabin);
  for (const side of [-1, 1]) {
    const x = bay + side * (width / 2 + 3.85);
    part(rack, concrete, x, -14.8, 0, 0.5, 28.9, 122);
    for (let j = 1; j <= 6; j++) {
      const y = -4.6 * j;
      beam(rack, V(x - side * 0.69, y + 2.5, -60), V(x - side * 0.69, y + 2.5, 60), 0.66);
      for (let z = -55; z < 58; z += 11) {
        beam(
          rack,
          V(x - side * 0.69, y + 2.5, z - 0.075),
          V(x - side * 0.69, y + 2.5, z + 0.075),
          0.76,
          dark,
        );
        part(rack, dark, x - side * 0.54, y + 0.91, z, 1.1, 1.24, 1.6);
        for (let n = 0; n < 6; n++)
          part(rack, steel, x - side * 1.12, y + 0.49 + n * 0.16, z, 0.07, 0.052, 1.15);
      }
    }
  }
  part(rack, dark, bay, -29.6, 0, width + 8, 1, 123);
  batch(rack);
  part(track, concrete, 7, -1.78, 0, 68.25, 0.55, 120);
  for (let z = -55; z <= 55; z += 11) {
    part(track, steel, 7, -1.13, z, 68.2, 0.24, 0.19);
    for (const side of [-1, 1]) {
      const carriage = new T.Group();
      part(carriage, brass, 0, 0, z, 1.8, 0.47, 0.72);
      part(carriage, steel, 0, 0.36, z, 1.45, 0.25, 0.8);
      batch(carriage);
      lift.add(carriage);
      carriage.userData.side = side;
      carriers.push(carriage);
    }
  }
  batch(track);
  // Four end-mounted telescopic jacks drive the synchronized lifting shoes.
  const cylinders: T.Group[] = [],
    head = new T.Group();
  rack.add(head);
  for (let k = 0; k < 4; k++) {
    const ram = new T.Group();
    cylinders.push(ram);
    rack.add(ram);
    for (const x of [bay - 4.2, bay + 4.2])
      for (const z of [-60.2, 60.2]) {
        part(
          ram,
          k === 0 ? dark : steel,
          x,
          -32.3 + 1.55 * k,
          z,
          0.92 - k * 0.15,
          8.8,
          0.92 - k * 0.15,
          pipe,
        );
        part(ram, brass, x, -27.99 + 1.55 * k, z, 1.02 - k * 0.15, 0.18, 1.02 - k * 0.15, pipe);
        if (k === 0) part(head, steel, x, -0.97, z, 1.5, 0.48, 2.1);
      }
    batch(ram);
  }
  batch(head);
  function update(progress: number) {
    const scaled = T.MathUtils.clamp(progress, 0, 1) * 6,
      i = Math.min(5, Math.floor(scaled)),
      u = scaled - i;
    trays.forEach((tray, j) => {
      const t = T.MathUtils.clamp(scaled - j, 0, 1),
        y = -4.6 * (6 - j);
      tray.position.set(bay + j * width * (1 - smooth(t, 0, 0.39)), 0.16 + y * smooth(t, 0.39, 0.72), 0);

      // Sliding support dogs engage only after the tray is at its level.
      for (const shelf of [shelves[j * 2], shelves[j * 2 + 1]])
        shelf.position.x = shelf.userData.side * 0.78 * (1 - smooth(t, 0.69, 0.75));
    });
    const depth = -4.6 * (6 - i);
    lift.position.set(
      bay + i * width * (1 - smooth(u, 0, 0.39)),
      depth * (smooth(u, 0.39, 0.72) - smooth(u, 0.78, 0.94)) - 0.96,
      0,
    );
    const jackY = depth * (smooth(u, 0.39, 0.72) - smooth(u, 0.78, 0.94));
    head.position.y = jackY;
    cylinders.forEach((ram, k) => (ram.position.y = (k * (22.4 + jackY)) / 3));
    const pickup = (i < 5 ? i + 1 : 0) * width * smooth(u, 0.94, 1);
    for (const c of carriers)
      c.position.x =
        pickup + c.userData.side * (width * 0.3 + 5.2 * (smooth(u, 0.72, 0.78) - smooth(u, 0.94, 1)));
  }
  const fill = new T.HemisphereLight(0xffecd3, 0x72848a, 0.8);
  group.add(fill);
  update(0);
  return {
    group,
    rack,
    track,
    trays,
    lift,
    cabin,
    update,
    light: (on: boolean) => {
      fill.intensity = on ? 0.8 : 0.08;
      lamps.emissiveIntensity = on ? 1.8 : 0;
      lamps.color.setHex(on ? 0xf9e1ae : 0x626565);
    },
  };
}

function courtTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 1408;
  const p = c.getContext('2d')!;
  p.scale(48, 48);
  p.translate(8, 14.667);
  for (let row = 0; row < 59; row++)
    for (let col = 0; col < 9; col++) {
      p.fillStyle = ['#d2a16e', '#cc9664', '#d3a675', '#c99560'][(row * 7 + col * 11) % 4];
      p.fillRect(-10 + col * 2.4 + (row % 2) * 1.2, -14.67 + row * 0.5, 2.4, 0.5);
    }
  p.lineWidth = 0.069;
  p.strokeStyle = '#fff5df';
  p.strokeRect(-7.5, -14, 15, 28);
  p.beginPath();
  p.moveTo(-7.5, 0);
  p.lineTo(7.5, 0);
  p.stroke();
  const arc = (x: number, z: number, r: number, a: number, b: number) => {
    p.beginPath();
    p.arc(x, z, r, a, b);
    p.stroke();
  };
  arc(0, 0, 1.8, 0, Math.PI * 2);
  for (const side of [-1, 1]) {
    p.save();
    p.scale(1, side);
    p.fillStyle = '#294859';
    p.fillRect(-2.45, 8.2, 4.9, 5.8);
    p.strokeRect(-2.45, 8.2, 4.9, 5.8);
    arc(0, 8.2, 1.8, Math.PI, 2 * Math.PI);
    arc(0, 12.42, 6.75, Math.PI, 2 * Math.PI);
    p.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function venueLayouts() {
  const concert = new T.Group(),
    basket = new T.Group(),
    expo = new T.Group();
  const blue = new T.MeshStandardMaterial({ color: 0x22466b, roughness: 0.56 });
  const ivory = new T.MeshStandardMaterial({ color: 0xece8d9, roughness: 0.66 });
  const amber = new T.MeshStandardMaterial({ color: 0xffdda0, emissive: 0xd48a43, emissiveIntensity: 1 });
  const display = new T.MeshStandardMaterial({
    color: 0x80b7dd,
    emissive: 0x537fbd,
    emissiveIntensity: 0.95,
  });
  part(concert, dark, 0, 1.3, -33, 44, 2.5, 19);
  for (const x of [-23, -14, 14, 23]) {
    part(concert, steel, x, 9, -40, 0.42, 18, 0.42);
    for (let h = 4; h < 16; h += 1.55) part(concert, dark, x, h, -30, 1.7, 1.44, 1.7);
  }
  for (const z of [-40, -26]) {
    for (const y of [17, 18]) part(concert, steel, 0, y, z, 47, 0.16, 0.16);
    for (let x = -22; x < 23; x += 2) beam(concert, V(x, 17, z), V(x + 2, 18, z), 0.15);
  }
  for (let j = -10; j <= 10; j++) {
    const h = 5 + (6 * (1 + Math.cos(j * 0.38))) / 2;
    part(concert, j % 3 ? display : amber, j * 1.8, 3 + h / 2, -40, 1.66, h, 0.32);
  }
  for (let z = -13; z < 44; z += 2.5)
    for (const bank of [-14, -5, 5, 14])
      for (let i = 0; i < 9; i++) {
        const x = bank + (i - 4) * 0.81;
        part(concert, blue, x, 0.48, z, 0.66, 0.11, 0.55);
        part(concert, dark, x, 0.69, z + 0.24, 0.68, 0.46, 0.08);
      }
  const floor = new T.Mesh(
    new T.PlaneGeometry(16, 29.33),
    new T.MeshStandardMaterial({ map: courtTexture(), roughness: 0.55 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.1;
  basket.add(floor);
  for (const s of [-1, 1]) {
    part(basket, blue, 0, 1.4, 16 * s, 0.5, 2.8, 0.65);
    beam(basket, V(0, 2.6, 16 * s), V(0, 3.7, 12.8 * s), 0.17);
    part(basket, ivory, 0, 3.73, 12.8 * s, 1.83, 1.06, 0.085);
    const hoop = new T.Mesh(new T.TorusGeometry(0.23, 0.026, 8, 24), brass);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0, 3.15, 12.49 * s);
    basket.add(hoop);
    for (let n = 0; n < 12; n++) {
      const a = (n * Math.PI) / 6;
      beam(
        basket,
        V(0.23 * Math.cos(a), 3.15, s * 12.49 + 0.23 * Math.sin(a)),
        V(0.16 * Math.cos(a + 0.4), 2.78, s * 12.49 + 0.16 * Math.sin(a + 0.4)),
        0.014,
        ivory,
      );
    }
    for (let k = 0; k < 5; k++)
      for (let j = -12; j <= 12; j++) {
        part(basket, blue, s * (10 + k * 0.96), 0.58 + k * 0.42, j * 0.95, 0.81, 0.19, 0.61);
        part(basket, blue, s * (10.35 + k * 0.96), 0.84 + k * 0.42, j * 0.95, 0.14, 0.58, 0.61);
      }
  }
  const score = document.createElement('canvas');
  score.width = 512;
  score.height = 192;
  const ctx = score.getContext('2d')!;
  ctx.fillStyle = '#112738';
  ctx.fillRect(0, 0, 512, 192);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f9de9b';
  ctx.font = '72px monospace';
  ctx.fillText('68 — 64', 256, 102);
  ctx.font = '27px monospace';
  ctx.fillText('Q4     02:18', 256, 160);
  const sm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(score) });
  for (const s of [-1, 1]) {
    const board = new T.Mesh(new T.PlaneGeometry(7, 2.65), sm);
    board.position.set(0, 7.8, 21 * s);
    board.rotation.y = s > 0 ? Math.PI : 0;
    basket.add(board);
    part(basket, dark, 0, 4, 21.2 * s, 0.35, 8, 0.37);
  }
  const galleryNames = ['ESTRUCTURA', 'CUBIERTA', 'HIPOGEO'];
  const signage = galleryNames.map((title, i) => {
    const art = document.createElement('canvas');
    art.width = 768;
    art.height = 256;
    const c = art.getContext('2d')!;
    c.fillStyle = ['#203b53', '#365054', '#413e4a'][i];
    c.fillRect(0, 0, 768, 256);
    c.strokeStyle = '#c8b892';
    c.lineWidth = 2;
    for (let k = 0; k < 12; k++) {
      c.beginPath();
      c.ellipse(584, 125, 46 + k * 8, 17 + k * 3, -0.24, 0, 2 * Math.PI);
      c.stroke();
    }
    c.fillStyle = '#f1ebde';
    c.font = '18px monospace';
    c.fillText('BERNABÉU  /  ARCHITECTURE', 32, 62);
    c.font = '49px Georgia';
    c.fillText(title, 32, 153);
    const tex = new T.CanvasTexture(art);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map: tex });
  });
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 3; col++) {
      const x = (col - 1) * 20,
        z = (row - 1.5) * 18,
        type = (col + row) % 3;
      part(expo, ivory, x, 0.18, z, 14, 0.32, 13);
      part(expo, ivory, x, 2.9, z - 5.6, 14, 5.5, 0.33);
      const graphic = new T.Mesh(new T.PlaneGeometry(12, 4), signage[type]);
      graphic.position.set(x, 2.96, z - 5.41);
      expo.add(graphic);
      part(expo, brass, x, 5.6, z - 5.25, 14, 0.12, 0.62);
      part(expo, dark, x, 1.06, z + 0.5, 5.9, 1.45, 3.5);
      part(expo, ivory, x, 1.84, z + 0.5, 6.2, 0.15, 3.8);
      if (type === 0) {
        for (let n = 0; n < 9; n++) {
          const ring = new T.Mesh(new T.TorusGeometry(1, 0.057, 8, 56), steel);
          ring.position.set(x, 1.99 + n * 0.13, z + 0.5);
          ring.rotation.x = -Math.PI / 2;
          ring.scale.set(2.45, 1.42, 1);
          expo.add(ring);
        }
      }
      if (type === 1) {
        for (let n = 0; n < 5; n++) {
          const zz = z - 0.76 + n * 0.61;
          beam(expo, V(x - 2.55, 1.93, zz), V(x, 3.49, zz), 0.11, brass);
          beam(expo, V(x, 3.49, zz), V(x + 2.55, 1.93, zz), 0.11, brass);
        }
      }
      if (type === 2) {
        for (let n = 0; n < 6; n++)
          part(expo, n % 2 ? blue : steel, x, 2 + n * 0.22, z + 0.5, 4.5, 0.105, 1.45);
        for (const s of [-1, 1]) part(expo, brass, x + s * 2.35, 2.66, z + 0.5, 0.11, 1.55, 1.8);
      }
    }
  for (const g of [concert, basket, expo]) {
    batch(g);
    g.visible = false;
  }
  const rig = new T.Group();
  concert.add(rig);
  for (let i = -3; i <= 3; i++) {
    const shaft = new T.Mesh(
      new T.ConeGeometry(2.4, 21, 24, 1, true),
      new T.MeshBasicMaterial({
        color: i % 2 ? 0x9acaff : 0xffdc9a,
        opacity: 0.075,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
    );
    shaft.geometry.translate(0, -10.5, 0);
    shaft.position.set(i * 6.3, 16.8, -26);
    shaft.rotation.x = -0.65;
    rig.add(shaft);
  }
  concert.userData.lights = (time: number) =>
    rig.children.forEach((o, i) => {
      o.rotation.z = 0.4 * Math.sin(time * 0.48 + i * 0.72);
      o.rotation.x = -0.69 + 0.15 * Math.cos(time * 0.38 + i);
    });
  return { concert, basket, expo };
}

import * as T from 'three';
import { Layout, floors } from './layout';
import {
  group,
  box,
  disc,
  mesh,
  orb,
  plant,
  chair,
  m,
  shirt,
  sign,
  print,
  stadiumArt,
  tube,
  shoe,
} from './objects';
import legends from '../data/legends.json';
import { approvedCaption } from '../integration';
function radial() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const p = c.getContext('2d')!,
    grad = p.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,.78)');
  grad.addColorStop(0.47, 'rgba(255,255,255,.54)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  p.fillStyle = grad;
  p.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
const mask = radial(),
  shadow = new T.MeshBasicMaterial({
    map: mask,
    color: '#221e23',
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  }),
  warm = new T.MeshBasicMaterial({
    map: mask,
    color: '#f0cc96',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
  plane = new T.PlaneGeometry();
function stamp(g: T.Group, x: number, z: number, w: number, d: number, y = 0.017, mat = shadow) {
  const o = mesh(g, plane, mat, x, y, z, w, d);
  o.rotation.x = -Math.PI / 2;
  o.renderOrder = 1;
}
export function enrich(l: Layout) {
  const area = (id: string) => l.areas.find((a) => a.id === id)!.g;
  for (const id of ['cups', 'locker', 'shirts', 'history', 'press', 'suite', 'shop']) {
    const g = area(id);
    for (const r of l.blocks.filter(
      (r) =>
        r.y === g.position.y && Math.abs(r.x - g.position.x) < 5.75 && Math.abs(r.z - g.position.z) < 7.8,
    ))
      stamp(g, r.x - g.position.x, r.z - g.position.z, r.w + 0.82, r.d + 0.82);
    for (const s of [-1, 1]) {
      stamp(g, 0, s * 7.7, 14, 1.6);
      for (const z of [-5.8, 0, 5.8]) stamp(g, s * 4.35, z, 3, 3, 0.012, warm);
    }
    for (let z = -6; z <= 6; z += 2.4)
      box(g, 0, 0.007, z, 11.98, 0.007, 0.013, id === 'cups' || id === 'press' ? m.ink : m.sand);
  }
  const locker = area('locker');
  for (const s of [-1, 1]) {
    sign(
      locker,
      0,
      3.24,
      s * 7.89,
      10,
      0.71,
      s < 0 ? 'VESTUARIO LOCAL' : 'REAL MADRID',
      'CIUDAD DEPORTIVA  /  MADRID',
      '#192e44',
      s < 0 ? 0 : Math.PI,
    );
  }
  for(const x of [-1.5,-1.39]){const sock=orb(locker,x,.556,-6.06,.083,.10,.24,m.cloth);sock.rotation.y=.2;box(locker,x,.598,-6.08,.062,.013,.025,m.blue);}
  // Narrow acoustic fins, ventilation grilles, side consoles and camera monitors.
  const press = area('press');
  for (let i = 0; i < 41; i++)
    box(press, 5.85, 2.31, -7.6 + i * 0.38, 0.15, 3.21, 0.085, i % 4 === 0 ? m.walnut : m.ink);
  for (let i = 0; i < 3; i++) {
    const x = -3.6 + i * 3.6;
    box(press, x, 3.43, -3.61, 1.1, 0.12, 0.82, m.ink);
    box(press, x, 3.35, -3.61, 1.02, 0.04, 0.72, m.lamp);
    box(press, x, 3.86, -3.61, 0.05, 0.72, 0.05, m.steel);
  }
  l.solid(press, 0.6, 0.49, 6.45, 3.4, 0.12, 1.02, m.walnut);
  for (const x of [-0.73, 1.87]) box(press, x, 0.24, 6.45, 0.16, 0.48, 0.78, m.steel);
  for (const x of [-0.1, 1.15]) {
    box(press, x, 0.79, 6.47, 0.63, 0.4, 0.042, m.ink);
    sign(press, x, 0.79, 6.443, 0.57, 0.35, 'PRENSA', 'CANAL 01', '#344b56', Math.PI);
  }
  const kits = area('shirts');
  legends
    .filter((a) => approvedCaption(a.name) === a.name)
    .forEach((a, i) => {
      const z = 0.45 + i * 3.3;
      sign(kits, 5.88, 1.72, z, 2.92, 0.9, a.name, a.role + '   /   ' + a.years, '#374748', -Math.PI / 2);
      l.action(kits, 4.82, 1.5, z, 'archive', a.label + ' · 人物档案', undefined, a.story);
    });
  const shop = area('shop');
  // Low display objects occupy the front half of the counter, below the till screen.
  for(const x of [.8,1.18,1.56]){
    const shell=new T.SphereGeometry(.12,24,12,0,Math.PI*2,0,Math.PI*.5);
    mesh(shop,shell,m.blue,x,1.09,6.06,1,.9,1);
    orb(shop,x,1.096,6.16,.21,.019,.16,m.blue);
    orb(shop,x,1.199,6.06,.025,.018,.025,m.gold);
  }
  for(let i=0;i<3;i++){const x=3.15+i*.21;const ring=mesh(shop,new T.TorusGeometry(.034,.004,8,32),m.gold,x,1.094,5.98);ring.rotation.x=Math.PI/2;box(shop,x,1.093,6.04,.046,.012,.086,m.navy,true);}
  const rack = group(shop, -4.38, 0, 2.95);
  for (const x of [-1, 1]) {
    box(rack, x, 0.88, 0, 0.045, 1.76, 0.045, m.steel);
    box(rack, x, 0.065, 0, 0.18, 0.13, 0.62, m.ink, true);
  }
  box(rack, 0, 1.75, 0, 2.05, 0.04, 0.04, m.steel);
  for (let i = 0; i < 6; i++) {
    const x = -0.77 + i * 0.31;
    const hanger = group(rack, x, 0, 0);
    hanger.rotation.y = 1.1;
    shirt(hanger, 0, 1.24, 0, i % 3 === 0 ? m.violet : m.cloth, '');
    tube(
      hanger,
      [
        [0, 1.77, 0],
        [-0.04, 1.8, 0],
        [-0.05, 1.72, 0],
        [0, 1.66, 0],
        [0, 1.567, 0],
      ],
      0.012,
      m.gold,
    );
    tube(hanger,[[-.18,1.522,0],[-.08,1.551,0],[0,1.567,0],[.08,1.551,0],[.18,1.522,0]],.012,m.oak);
  }
  l.rect(l.blocks, shop, -4.38, 2.95, 2.39, 0.82);
  for (let i = 0; i < 4; i++) {
    const z = -3.92 + i * 2.44;
    sign(
      shop,
      5.85,
      2.19,
      z,
      2.19,
      0.31,
      ['ACCESORIOS', 'BALONES', 'CALZADO', 'RECUERDOS'][i],
      '',
      '#34453e',
      -Math.PI / 2,
    );
  }
  for (const [x, z] of [
    [-3.9, 6.72],
    [4.95, -6.57],
  ]) {
    plant(shop, x, z);
    l.rect(l.blocks, shop, x, z, 0.65, 0.65);
  }
  const vip = area('suite');
  l.action(vip, 4.99, 1.4, 3.4, 'suiteView', '切换包厢观赛机位');
  for (let i = 0; i < 29; i++) box(vip, -0.8 + i * 0.235, 2.4, 7.87, 0.055, 1.7, 0.08, m.oak);
  // Door on the pitch-facing side opens onto a railed private viewing balcony.
  l.rect(l.paths, vip, 6, 6.4, 0.9, 1.46);
  const balcony = l.room('balcony', -75.04, 25.22, 0);
  l.floor(balcony, 0, 0, 2.08, 15.9, m.oak);
  for (const s of [-1, 1]) box(balcony, 0, 0.57, s * 7.88, 2.08, 1.14, 0.045, m.glass);
  box(balcony, 1, 0.58, 0, 0.045, 1.16, 15.8, m.glass);
  box(balcony, 1, 1.18, 0, 0.06, 0.055, 15.8, m.steel);
  const door = group(vip, 6, 0, 5.64);
  box(door, 0, 1.35, 0.72, 0.045, 2.70, 1.44, m.glass);
  box(door, 0, 1.35, 1.4, 0.055, 2.70, 0.05, m.steel);
  box(door, -0.05, 1.1, 1.22, 0.07, 0.24, 0.04, m.gold);
  l.action(vip, 5.62, 1.45, 6.4, 'balconyDoor', '开合观赛露台门', door);
  l.rect(l.blocks, vip, 6, -1.18, 0.03, 13.64);
  l.rect(l.blocks, vip, 6, 7.55, 0.03, 0.88);
  const gate = area('gate');
  for (const s of [-1, 1]) {
    if (s < 0) l.solid(gate, 1.2, 1.64, -2.35, 10, 3.26, 0.13, m.stone);
    else
      for (const [x, w] of [
        [-1.23, 5.14],
        [5.26, 1.88],
      ])
        l.solid(gate, x, 1.64, 2.35, w, 3.26, 0.13, m.stone);
    for (let i = 0; i < 22; i++) {
      const x = -3.8 + i * 0.45;
      if (s < 0 || x < 1.3 || x > 4.32) box(gate, x, 1.63, s * 2.26, 0.045, 3.21, 0.05, m.oak);
    }
  }
  const approach = l.room('approach', -110, 0, -32);
  const ramp = box(approach, 0, 0.453, 0, 12.25, 0.1, 4.65, m.stone);
  ramp.rotation.z = Math.atan2(0.94, 12);
  for (const s of [-1, 1]) {
    const rail = box(approach, 0, 1.51, s * 2.25, 12.25, 0.063, 0.063, m.steel);
    rail.rotation.z = ramp.rotation.z;
    for (let k = 0; k < 5; k++)
      box(approach, -6 + k * 3, 0.53 + k * 0.235, s * 2.25, 0.055, 1.06, 0.055, m.steel);
  }
  l.rect(l.paths, approach, -8, 0, 4.6, 8);
  const art = (g: T.Group, x: number, y: number, z: number, w: number, h: number, yaw: number) =>
    print(
      g,
      x,
      y,
      z,
      w,
      h,
      (p, W, H) => {
        p.fillStyle = '#223746';
        p.fillRect(0, 0, W, H);
        stadiumArt(p, 0, H * 0.12, W, H * 0.74);
      },
      yaw,
    );
  art(gate, -0.8, 1.7, -2.18, 3.8, 2.2, 0);
  sign(
    gate,
    -1.24,
    1.75,
    2.18,
    3.82,
    1.25,
    'Bienvenidos',
    'PUNTO DE ACCESO  /  BERNABÉU',
    '#384954',
    Math.PI,
  );
  for (const i of [0, 1, 2]) {
    const g = area('hall' + i);
    for (const [za, zb] of [
      [-36, -34],
      [-28, -11.5],
      [-9.3, 27],
      [32, 35],
    ])
      box(g, -2.23, 1.79, (za + zb) / 2, 0.14, 3.58, zb - za, m.sand);
    for (const z of [-15, 6, 18]) {
      sign(g, -2.14, 2.26, z, 3.3, 0.74, 'BERNABÉU', 'TOUR   /   NIVEL ' + i, '#273949', Math.PI / 2);
      for (let k = 0; k < 4; k++) box(g, -2.13, 1.31, z - 0.73 + k * 0.48, 0.05, 0.72, 0.08, m.oak);
    }
    if (i === 0) {
      l.solid(g, -1.49, 0.53, 4.3, 0.86, 1.06, 2.9, m.walnut);
      box(g, -1.49, 1.09, 4.3, 0.93, 0.06, 3.05, m.ivory);
      disc(g, -1.5, 1.22, 4.2, 0.13, 0.21, 0.13, m.white);
      sign(g, -2.14, 2.1, 4.3, 2.4, 0.51, 'CAFÉ DE MADRID', '', '#51493f', Math.PI / 2);
    }
  }
  const sky = area('sky');
  sign(sky,12,1.13,1.48,1.5,.26,'MIRADOR','PUESTA DE SOL','#554a3c',Math.PI);
  l.action(sky,12,1.15,1.22,'sunset','在观景台等日落');
  const gallery=area('cups');
  sign(gallery,-4.7,1.16,2.1,.62,.23,'NOCTURNO','VISITA NOCTURNA','#263443');
  l.action(gallery,-4.7,1.2,2.15,'museum','欣赏午夜展厅');
  sign(gate,-1.1,1.6,2.26,1.45,.48,'EL CÉSPED','GALERÍA TÉCNICA','#28343d',Math.PI);
  l.action(gate,-1.1,1.6,2.03,'engineering','查看地下草坪工程');
  for (let x = -27; x <= 25; x += 6) {
    box(sky, x, 0.16, -1.78, 0.4, 0.11, 0.045, m.lamp);
    box(sky, x, 0.16, 1.78, 0.4, 0.11, 0.045, m.lamp);
  }
  for (const x of [-20, 4, 18]) {
    const c = chair(sky, x, 1.16, Math.PI, m.walnut, 1.64);
    l.rect(l.blocks, sky, x, 1.16, 1.65, 0.56);
    l.action(sky, x, 1, 0.65, 'seat', '在观景步道休息', c);
  }
  // A continuous inner concourse wraps below the seating bowl. Its straight west side shares the tour lobby.
  const hall = l.room('ring', 0, 0.96, 0),
    pts: T.Vector3[] = [];
  const push = (x: number, z: number) => pts.push(new T.Vector3(x, 0, z));
  push(-90, -35);
  push(-90, -64);
  for (const [cx, cz, from] of [
    [-55, -64, 180],
    [55, -64, 270],
    [55, 64, 0],
    [-55, 64, 90],
  ]) {
    for (let j = 0; j <= 12; j++) {
      const a = ((from + j * 7.5) * Math.PI) / 180;
      push(cx + 35 * Math.cos(a), cz + 35 * Math.sin(a));
    }
  }
  push(-94, 43);
  push(-94, 34);
  push(-90, 34);
  for (let j = 1; j < pts.length; j++) {
    const a = pts[j - 1],
      b = pts[j],
      length = a.distanceTo(b);
    if (length < 0.01) continue;
    const mid = a.clone().lerp(b, 0.5),
      yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const chunk = group(hall, mid.x, 0, mid.z);
    chunk.rotation.y = yaw;
    box(chunk, 0, -0.08, 0, 4, 0.16, length + 0.1, m.ivory);
    box(chunk, 0, 3.6, 0, 4, 0.15, length + 0.1, m.white);
    for (let k = 0; k < length; k += 2) {
      const p = a.clone().lerp(b, k / length);
      l.rect(l.paths, hall, p.x, p.z, 3.25, 3.25);
    }
    for (const s of [-1, 1]) {
      box(chunk, s * 2.04, 1.78, 0, 0.12, 3.56, length + 0.1, m.sand);
      box(chunk, s * 1.96, 0.34, 0, 0.06, 0.12, length, m.steel);
    }
    if (j % 4 === 0 || length > 10) {
      const z = -length * 0.23;
      sign(
        chunk,
        1.955,
        2.07,
        z,
        2.35,
        0.85,
        'ANILLO ' + String(j).padStart(2, '0'),
        'BERNABÉU  /  CIRCULACIÓN',
        '#23394b',
        -Math.PI / 2,
      );
      box(chunk, -1.88, 1.07, z, 0.16, 0.66, 0.41, m.steel);
      box(chunk, -1.78, 1.07, z, 0.032, 0.54, 0.33, new T.MeshStandardMaterial({ color: '#943d35' }));
      for (let k = 0; k < 5; k++) box(chunk, 1.91, 2.93, z - 1.2 + k * 0.56, 0.055, 0.6, 0.07, m.walnut);
    }
    for (let z = -length / 2 + 1; z < length / 2; z += 4.5) {
      box(chunk, 0, 3.44, z, 3.67, 0.16, 0.22, m.oak);
      box(chunk, 0, 3.35, z, 2.5, 0.025, 0.065, m.lamp);
    }
  }
  l.action(hall, -90, 1.5, -40, 'map', '查看楼层导览');
  sign(hall, -91.91, 2, -48, 5, 0.9, 'ANILLO OESTE', 'MUSEO  ↑     /     ACCESO  ↑', '#24384c', Math.PI / 2);
  // Compact escalator beside the west stair. Each tread cycles along the inclined track.
  const esc = l.room('escalator', -96.24, 0.96, -20.2);
  const landing = l.room('escalatorLanding', -94.3, 8, -10.4);
  l.floor(landing, 0, 0, 5.6, 2.1, m.ivory);
  const foot = l.room('escalatorFoot', -94.4, 0.96, -30);
  l.floor(foot, 0, 0, 5.3, 2.2, m.ivory);
  const steps: T.Mesh[] = [];
  for (let i = 0; i < 40; i++) steps.push(box(esc, 0, 0, 0, 1.14, 0.22, 0.51, m.steel));
  for (const s of [-1, 1]) {
    const track = box(esc, s * 0.65, 4.35, 0, 0.075, 0.08, 20.89, m.ink);
    track.rotation.x = -Math.atan2(7.04, 19.6);
  }
  const shaft = l.room('shaft', -90, 0.96, 37);
  const h = 66.02;
  for (const side of [-1, 1]) box(shaft, side * 1.86, h / 2, 0, 0.13, h, 3.55, m.steel);
  box(shaft, 0, h / 2, 1.76, 3.83, h, 0.14, m.walnut);
  const gates: T.Mesh[][] = [];
  for (const [i, y] of floors.entries()) {
    const station = l.room('station' + i, -90, y, 37);
    const pair = [-1, 1].map((s) => box(station, s * 0.84, 1.42, -1.65, 1.68, 2.84, 0.065, m.steel));
    gates.push(pair);
    const height = (floors[i + 1] ?? 67) - y - 2.84;
    if (height > 0) box(station, 0, 2.84 + height / 2, -1.67, 3.83, height, 0.12, m.steel);
  }
  const roof = area('sky');
  for (const s of [-1, 1]) box(roof, 0, -0.22, s * 1.49, 59, 0.36, 0.16, m.steel);
  for (const x of [-28, -19, -10, 0, 10, 19])
    for (const s of [-1, 1]) box(roof, x, -2.35, s * 1.49, 0.19, 4.7, 0.19, m.steel);
  return { steps, door, esc, gates };
}

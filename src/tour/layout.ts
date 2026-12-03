import * as T from 'three';
import { group, box, disc, m, sign, print, stadiumArt, plant } from './objects';
export type Point = [number, number, number];
export type Stop = {
  id: string;
  name: string;
  en: string;
  level: number;
  pos: Point;
  aim: Point;
  story: string;
};
export const floors = [0.96, 8, 25.22, 45.2, 64];
export const levelNames = ['地面及场边', '博物馆', '私人包厢', '高层看台', '屋顶步道'];
const stop = (
  id: string,
  name: string,
  en: string,
  level: number,
  pos: Point,
  aim: Point,
  story: string,
): Stop => ({ id, name, en, level, pos, aim, story });
export const stops = [
  stop(
    'gate',
    '检票大厅',
    'ACCESO',
    0,
    [-100, 2.65, -32],
    [-87, 2.1, -32],
    '从西侧入口检票，沿公共走廊前往展厅。',
  ),
  stop(
    'history',
    '历史长廊',
    'ARCHIVO',
    1,
    [-86, 9.7, -16],
    [-80, 9.7, -27],
    '用建筑模型和档案年表回望球场。',
  ),
  stop(
    'cups',
    '欧冠荣誉厅',
    'COPAS DE EUROPA',
    1,
    [-85.8, 9.71, 5.9],
    [-80.8, 9.48, -6.4],
    '沿十五届夺冠年份，细看银杯与双耳的曲线。',
  ),
  stop(
    'shirts',
    '球衣展区',
    'CAMISETAS',
    1,
    [-85.2, 9.7, 26.4],
    [-80.8, 9.8, 16],
    '观看原创年代球衣、球鞋与围巾。',
  ),
  stop('stands', '高层看台', 'GRADERÍO', 3, [-95.7, 46.88, 28], [-5, 9, 0], '沿原有高层看台俯瞰草坪。'),
  stop(
    'locker',
    '主队更衣室',
    'VESTUARIO',
    0,
    [-85.0, 2.64, 2.5],
    [-80.3, 2.33, -5.8],
    '选择参观号码，从准备区步入球员通道。',
  ),
  stop('passage', '球员通道', 'TÚNEL', 0, [-66, 2.54, 0], [-39, 2.28, 0], '跟随重复的门框与顶灯走向草坪。'),
  stop('touch', '草坪边缘', 'CÉSPED', 0, [-36, 1.88, 1], [-4, 12, -20], '从原有替补席之间进入比赛场地。'),
  stop(
    'press',
    '新闻发布厅',
    'PRENSA',
    0,
    [-85.8, 2.66, 26.8],
    [-81.8, 2.64, 15.2],
    '坐到主席台前，参加虚构的赛后采访。',
  ),
  stop(
    'suite',
    '私人观赛包厢',
    'PALCO',
    2,
    [-82.8, 26.91, 3.4],
    [-50, 21.1, -7.8],
    '在暖木内饰与落地窗之间观看真实场内。',
  ),
  stop(
    'sky',
    '屋顶观景步道',
    'MIRADOR',
    4,
    [-46, 65.68, 34],
    [-8, 51, 1],
    '从城市侧平台步行至屋顶内缘。此步道为原创路线。',
  ),
  stop(
    'shop',
    '球迷商店',
    'LA TIENDA',
    0,
    [-85.2, 2.65, -16.8],
    [-81, 2.65, -27],
    '挑选球衣与微缩球场，领取虚拟纪念品。',
  ),
];
export const years = [
  1956, 1957, 1958, 1959, 1960, 1966, 1998, 2000, 2002, 2014, 2016, 2017, 2018, 2022, 2024,
];
type Rect = { x: number; z: number; w: number; d: number; y: number };
export type Action = { p: T.Vector3; label: string; id: string; object?: T.Object3D; detail?: string };
export class Layout {
  root = new T.Group();
  areas: { g: T.Group; id: string }[] = [];
  paths: Rect[] = [];
  blocks: Rect[] = [];
  actions: Action[] = [];
  room(id: string, x: number, y: number, z: number) {
    const g = group(this.root, x, y, z);
    this.areas.push({ g, id });
    return g;
  }
  floor(g: T.Group, x: number, z: number, w: number, d: number, mat: T.Material = m.stone) {
    box(g, x, -0.09, z, w, 0.18, d, mat);
    this.rect(this.paths, g, x, z, w, d);
  }
  rect(list: Rect[], g: T.Group, x: number, z: number, w: number, d: number) {
    list.push({ x: g.position.x + x, z: g.position.z + z, y: g.position.y, w, d });
  }
  solid(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material,
    round = false,
  ) {
    this.rect(this.blocks, g, x, z, w, d);
    return box(g, x, y, z, w, h, d, mat, round);
  }
  action(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    id: string,
    label: string,
    object?: T.Object3D,
    detail?: string,
  ) {
    this.actions.push({ p: g.position.clone().add(new T.Vector3(x, y, z)), id, label, object, detail });
  }
  height(x: number, z: number, y: number) {
    const near = (r: Rect, t: number) => Math.abs(r.x - x) <= r.w / 2 + t && Math.abs(r.z - z) <= r.d / 2 + t;
    let ground = this.paths.find((r) => Math.abs(r.y - y) < 0.75 && near(r, -0.12))?.y;
    if (x >= -95.4 && x <= -92.4 && z >= -30.4 && z <= 30.4) {
      const ramp = 0.96 + 7.04 * T.MathUtils.clamp((z + 30) / 60, 0, 1);
      if (Math.abs(ramp - y) < 0.75) ground = ramp;
    }
    if (x >= -116.1 && x <= -103.85 && Math.abs(z + 32) < 2.13 && y < 1.65)
      ground = 0.02 + 0.94 * T.MathUtils.clamp((x + 116) / 12, 0, 1);
    if (x > -96.85 && x < -95.65 && z >= -30.3 && z <= -10.2) {
      const ramp = 0.96 + 7.04 * T.MathUtils.clamp((z + 30) / 19.6, 0, 1);
      if (Math.abs(y - ramp) < 0.65) ground = ramp;
    }
    if (x >= -77 && x <= -34 && Math.abs(z) < 1.84 && y < 2)
      ground = 0.96 - 0.8 * T.MathUtils.clamp((x + 77) / 36, 0, 1);
    if (
      Math.abs(y - 0.16) < 0.7 &&
      Math.abs(x) <= 39 &&
      Math.abs(z) <= 56 &&
      Math.hypot(Math.max(0, Math.abs(x) - 34.5), Math.max(0, Math.abs(z) - 51.9)) < 5.7 &&
      Math.hypot(Math.abs(x) - 34, Math.abs(z) - 52.5) > 0.33 &&
      !(Math.abs(x) < 4.2 && Math.abs(z) > 52.1)
    )
      ground = 0.16;
    if (ground === undefined || this.blocks.some((r) => Math.abs(r.y - ground!) < 0.75 && near(r, 0.19)))
      return;
    return ground;
  }
  zone(p: T.Vector3) {
    if (p.y < 4 && Math.abs(p.x) < 39.5 && Math.abs(p.z) <= 56) return 'touch';
    if (p.y > 57) return p.z > 35.65 ? 'hall' : 'sky';
    if (p.y > 40) return p.x < -93 ? 'stands' : 'hall';
    if (p.y > 23) return p.x > -88 && Math.abs(p.z) < 9 ? 'suite' : 'hall';
    if (p.y > 8.9 && p.x > -88 && p.x < -74) return p.z < -12 ? 'history' : p.z > 12 ? 'shirts' : 'cups';
    if (p.y < 4 && p.x > -88 && p.x < 3 && Math.abs(p.z) < 31) {
      if (p.x > -39) return 'touch';
      if (Math.abs(p.z) < 2 && p.x > -76) return 'passage';
      if (p.x < -74 && p.z > -30 && p.z < 30) return p.z < -12 ? 'shop' : p.z > 12 ? 'press' : 'locker';
    }
    return p.z < -30 && p.y < 4 && p.x < -92 ? 'gate' : 'hall';
  }
}
export function chamber(
  l: Layout,
  id: string,
  level: number,
  z: number,
  wall: T.Material,
  floor: T.Material,
  openEast = false,
) {
  const g = l.room(id, -82, floors[level], z),
    h = level === 2 ? 2.78 : 4.2,
    d = 16,
    w = 12;
  l.floor(g, 0, 0, w, d, floor);
  box(g, 0, h, 0, w, 0.14, d, id === 'cups' ? m.ink : m.sand);
  for (const side of [-1, 1]) {
    l.solid(g, 0, h / 2, side * 8, 12, h, 0.16, wall);
    l.solid(g, -6, h / 2, side * 4.85, 0.16, h, 6.3, wall);
  }
  if (id === 'suite') {
    box(g, 6, h / 2, -1.18, 0.045, h, 13.64, m.glass);
    box(g, 6, h / 2, 7.55, 0.045, h, 0.88, m.glass);
  } else if (openEast) {
    for (const s of [-1, 1]) l.solid(g, 6, h / 2, s * 5, 0.16, h, 6, wall);
  } else l.solid(g, 6, h / 2, 0, 0.16, h, 16, wall);
  for (const s of [-1, 1])
    for (const dz of [-4.87, 4.87]) box(g, s * 5.94, 0.105, dz, 0.08, 0.2, 6.23, m.steel);
  // Keep the west doorway and player exit flush with the floor.
  for (const zc of [-5.9, 0, 5.9]) {
    box(g, 0, h - 0.12, zc, 10, 0.14, 0.18, m.ink);
    for (const x of [-4, 0, 4]) {
      disc(g, x, h - 0.26, zc, 0.22, 0.22, 0.22, m.ink);
      disc(g, x, h - 0.377, zc, 0.17, 0.018, 0.17, m.lamp);
    }
  }
  return g;
}
export function circulation(l: Layout) {
  for (const [i, y] of floors.entries()) {
    const g = l.room('hall' + i, -90, y, 0);
    if (i < 3) {
      l.floor(g, 0, 0, 4.5, 72, m.ivory);
      box(g, 0, 3.67, 0, 4.5, 0.17, 72, m.white);
      for (let z = -33; z <= 33; z += 6) {
        box(g, -2.16, 1.83, z, 0.18, 3.62, 0.35, m.steel);
        box(g, 0, 3.53, z, 4.2, 0.16, 0.34, m.oak);
        box(g, 0.4, 3.44, z, 2.9, 0.02, 0.08, m.lamp);
      }
      for (let z = -27; z < 33; z += 6) box(g, 0, 0.011, z, 4.48, 0.015, 0.025, m.steel);
      for (const [z, txt] of [
        [-22, i === 1 ? 'ARCHIVO' : 'TIENDA'],
        [0, i === 1 ? 'COPAS' : i === 2 ? 'PALCO' : 'VESTUARIO'],
        [22, i === 1 ? 'CAMISETAS' : 'PRENSA'],
      ] as const)
        if (i !== 2 || z === 0)
          sign(g, 2.02, 2.87, z, 2.8, 0.55, txt, 'BERNABÉU  /  TOUR', '#263c4b', -Math.PI / 2);
      for (const z of [-10, 12]) {
        plant(g, -1.5, z);
        l.rect(l.blocks, g, -1.5, z, 0.55, 0.55);
        disc(g, -1.72, 0.52, z + 1.2, 0.22, 0.55, 0.22, new T.MeshStandardMaterial({ color: '#b24a3c' }));
      }
    } else if (i === 3) {
      l.floor(g, -3.5, 32, 7.5, 6, m.stone);
      l.rect(l.paths, g, -5.9, 0, 2.7, 68);
    }
    l.floor(g, 0, 34, 4.45, 4, m.stone);
  }
  const hall = l.room('gate', -98, 0.96, -32);
  l.floor(hall, 0, 0, 12, 4.6, m.ivory);
  box(hall, 0, 3.28, 0, 12, 0.2, 4.6, m.steel);
  for (const z of [-1.8, 1.8]) {
    l.solid(hall, 0.35, 0.58, z, 1.6, 1.16, 0.32, m.steel, true);
    box(hall, 0.35, 1.18, z, 0.64, 0.08, 0.25, m.green);
    box(hall, 3.8, 1.6, z, 0.12, 3.2, 0.12, m.steel);
  }
  sign(hall, 2.4, 2.7, 0, 4.1, 0.66, 'BERNABÉU TOUR', 'ACCESO  /  VISITANTES', '#17293b', -Math.PI / 2);
  l.action(hall, -0.1, 1, 0, 'ticket', '领取参观门票');
  const r = l.room('ramp', -94, 0.96, 0);
  for (let i = 0; i < 100; i++) {
    let z = -30 + (i + 0.5) * 0.6;
    box(r, 0, (i + 1) * 0.0704 - 0.08, z, 3.25, 0.16, 0.61, m.stone);
  }
  for (const s of [-1, 1]) {
    const rail = box(r, s * 1.64, 4.57, 0, 0.07, 0.075, 60.5, m.steel);
    rail.rotation.x = -Math.atan2(7.04, 60);
    for (let i = 0; i <= 20; i++) box(r, s * 1.64, 0.53 + i * 0.352, -30 + i * 3, 0.06, 1.06, 0.06, m.steel);
  }
  for (const [z, y] of [
    [-30, 0.96],
    [30, 8],
  ]) {
    const land = l.room('landing' + z, -92, y, z);
    l.floor(land, 0, 0, 6, 3.5, m.ivory);
  }
  // Enclosed moving cabin docks at a side opening on each landing.
  const lift = l.room('lift', -90, 0.96, 37);
  box(lift, 0, -0.08, 0, 3.5, 0.16, 3.2, m.ivory);
  box(lift, 0, 1.4, 1.55, 3.5, 2.8, 0.1, m.oak);
  box(lift, 0, 2.84, 0, 3.5, 0.1, 3.2, m.lamp);
  for (const s of [-1, 1]) box(lift, s * 1.73, 1.4, 0, 0.1, 2.8, 3.2, m.steel);
  const doors = [-1, 1].map((s) => box(lift, s * 0.84, 1.42, -1.54, 1.68, 2.82, 0.09, m.steel));
  sign(lift, 0, 1.7, 1.49, 1.6, 0.44, 'ASCENSOR', 'BERNABÉU TOUR', '#192c40', Math.PI);
  for (let i = 0; i < floors.length; i++) {
    const g = l.room('dock' + i, -90, floors[i], 34);
    l.action(g, 0, 1, 0, 'lift', '呼叫电梯 · 选择楼层');
  }
  const sky = l.room('sky', -65, 64, 34);
  l.floor(sky, 0, 0, 59, 3.7, m.stone);
  for (const s of [-1, 1]) {
    box(sky, 0, 0.6, s * 1.84, 59, 1.17, 0.04, m.glass);
    box(sky, 0, 1.21, s * 1.84, 59, 0.065, 0.066, m.steel);
    for (let i = -29; i < 30; i += 2) box(sky, i, 0.61, s * 1.84, 0.055, 1.22, 0.055, m.steel);
  }
  for (const x of [-29.45, 29.45]) box(sky, x, 0.58, 0, 0.05, 1.16, 3.6, m.glass);
  l.action(sky, 27, 1, 0, 'photo', '屋顶摄影');
  return { lift, doors };
}
export function archiveWall(g: T.Group, title: string, sub: string, z: number, background: string) {
  print(
    g,
    0,
    2.03,
    z,
    11.72,
    3.58,
    (p, W, H) => {
      p.fillStyle = background;
      p.fillRect(0, 0, W, H);
      p.strokeStyle = '#cfb88938';
      for (let i = 0; i < 85; i++) {
        p.beginPath();
        p.moveTo(W * 0.64 + i * 11, H * 0.02);
        p.bezierCurveTo(W * 0.4 + i * 12, H * 0.7, W * 0.68 + i * 9, H * 0.6, W * 0.6 + i * 11, H);
        p.stroke();
      }
      p.fillStyle = '#d7be8e';
      p.font = '500 ' + H * 0.036 + 'px sans-serif';
      p.fillText('R E A L   M A D R I D   C . F .', W * 0.055, H * 0.19);
      p.font = H * 0.177 + 'px Georgia';
      p.fillStyle = '#f1eada';
      p.fillText(title, W * 0.05, H * 0.52, W * 0.86);
      p.font = H * 0.05 + 'px sans-serif';
      p.fillStyle = '#cebd9e';
      p.fillText(sub, W * 0.055, H * 0.73);
      p.fillRect(W * 0.055, H * 0.83, W * 0.11, 2);
    },
    0,
  );
}
export function chronology(l: Layout) {
  const g = chamber(l, 'history', 1, -22, m.ivory, m.oak);
  archiveWall(g, 'Archivo histórico', '1902 — 2024   /   MADRID', -7.89, '#4a3931');
  const records = [
    ['1902', 'Fundación', '马德里足球俱乐部成立。'],
    ['1947', 'Nuevo Chamartín', '12 月 14 日，新查马丁球场揭幕。'],
    ['1955', 'Santiago Bernabéu', '会员决定以圣地亚哥·伯纳乌为球场命名。'],
    ['2024', 'Nueva envolvente', '银色围护结构与环形大屏成为现代球场的醒目标识。'],
  ];
  records.forEach(([yr, title, detail], i) => {
    let z = -5.7 + i * 3.74;
    print(
      g,
      5.9,
      2,
      z,
      3.48,
      2.9,
      (p, W, H) => {
        p.fillStyle = i % 2 ? '#384755' : '#735d49';
        p.fillRect(0, 0, W, H);
        stadiumArt(p, W * 0.05, H * 0.12, W * 0.9, H * 0.4);
        p.fillStyle = '#f6e8cf';
        p.font = H * 0.215 + 'px Georgia';
        p.fillText(yr, W * 0.08, H * 0.76);
        p.font = H * 0.071 + 'px serif';
        p.fillText(title, W * 0.09, H * 0.91);
      },
      -Math.PI / 2,
    );
    l.action(g, 4.6, 1.5, z, 'archive', '阅读 ' + yr + ' 年档案', undefined, detail);
  });
  const pl = l.solid(g, 0, 0.46, -3.6, 3.1, 0.92, 1.75, m.walnut, true);
  return { g, pl };
}

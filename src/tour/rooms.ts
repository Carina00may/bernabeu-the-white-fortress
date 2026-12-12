import * as T from 'three';
import {
  m,
  mesh,
  group,
  box,
  disc,
  orb,
  tube,
  sign,
  cup,
  shirt,
  football,
  shoe,
  miniature,
  plant,
  chair,
  print,
} from './objects';
import { Layout, chamber, chronology, archiveWall, years } from './layout';

function display(g: T.Group, x: number, z: number, w: number, d: number, height: number) {
  box(g, x, 0.42, z, w, 0.84, d, m.ink, true);
  box(g, x, 0.856, z, w, 0.026, d, m.gold);
  box(g, x, 0.884, z, w * 0.97, 0.034, d * 0.97, m.walnut);
  for (const s of [-1, 1]) {
    box(g, x + s * w * 0.49, 0.9 + height / 2, z, 0.018, height, d * .98 - .018, m.glass);
    box(g, x, 0.9 + height / 2, z + s * d * 0.49, w * .98 - .018, height, 0.018, m.glass);
  }
  box(g, x, 0.91 + height, z, w, 0.028, d, m.glass);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(g, x + a * w * 0.49, 0.9 + height / 2, z + b * d * 0.49, 0.018, height, 0.018, m.gold);
}
function scarf(g: T.Group, x: number, y: number, z: number) {
  const textile=group(g,x,y,z);
  textile.rotation.x=-Math.PI/2;
  g=textile; x=y=z=0;
  box(g, x, y, z, 0.94, 0.15, 0.035, m.blue);
  for (let i = 0; i < 5; i++) box(g, x - 0.41 + i * 0.2, y, z + 0.019, 0.04, 0.15, 0.009, m.white);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      tube(
        g,
        [
          [x + s * 0.47, y - 0.064 + i * 0.024, z],
          [x + s * 0.51, y - 0.083 + i * 0.023, z],
          [x + s * 0.535, y - 0.1 + i * 0.024, z],
        ],
        0.005,
        m.sand,
      );
}
function mug(g: T.Group, x: number, y: number, z: number) {
  disc(g, x, y + 0.069, z, 0.1, 0.138, 0.1, m.white);
  disc(g, x, y + 0.14, z, 0.083, 0.003, 0.083, m.ink);
  tube(
    g,
    [
      [x + 0.044, y + 0.108, z],
      [x + 0.085, y + 0.11, z],
      [x + 0.086, y + 0.066, z],
      [x + 0.044, y + 0.039, z],
    ],
    0.009,
    m.white,
  );
}
function stool(g: T.Group, x: number, z: number) {
  disc(g, x, 0.045, z, 0.39, 0.09, 0.39, m.steel);
  disc(g, x, 0.39, z, 0.065, 0.7, 0.065, m.steel);
  disc(g, x, 0.79, z, 0.44, 0.12, 0.44, m.leather);
}
function gallery(l: Layout) {
  const g = chamber(l, 'cups', 1, 0, m.navy, m.carpet);
  archiveWall(g, 'Copas de Europa', '1956 – 2024     /     COLECCIÓN DE QUINCE VICTORIAS', -7.89, '#172639');
  for (const s of [-1, 1])
    for (let i = 0; i < 30; i++) {
      const z = -7.7 + i * 0.53;
      if (s === -1 && Math.abs(z) < 1.8) continue;
      box(g, s * 5.86, 2.05, z, 0.12, 3.99, 0.061, m.walnut);
    }
  // The centrepiece describes the modern cup. Early titles are commemorated by medals.
  const pedestal = group(g, 0, 0, -3.4);
  for (const [y, r, h, mat] of [
    [0.1, 2.35, 0.2, m.ink],
    [0.24, 1.95, 0.09, m.gold],
    [0.62, 1.62, 0.72, m.walnut],
    [1, 1.7, 0.07, m.gold],
    [1.075, 1.55, 0.08, m.navy],
  ] as const)
    disc(pedestal, 0, y, 0, r, h, r, mat);
  l.rect(l.blocks, g, 0, -3.4, 2.3, 2.3);
  const trophy = cup(g, 0, 1.115, -3.4, 1.5);
  l.action(
    g,
    0,
    1.54,
    -3.4,
    'cup',
    '观察双耳杯 · 荣誉档案',
    trophy,
    '现代双耳杯造型研究。2024 年皇马在温布利以 2 比 0 战胜多特蒙德，赢得第十五座欧洲冠军杯。',
  );
  for (const s of [-1, 1]) {
    const rim = mesh(g, new T.TorusGeometry(1.55, 0.035, 12, 100, Math.PI * 0.88), m.gold, 0, 1.67, -4.6);
    rim.rotation.z = s === 1 ? 0.19 : Math.PI + 0.19;
  }
  for (let i = 0; i < years.length; i++) {
    const side = i < 8 ? 1 : -1,
      j = i < 8 ? i : i - 8,
      z = i < 8 ? -6.55 + j * 1.83 : [-6.45, -4.95, -3.47, 2.65, 4.12, 5.62, 7.12][j],
      x = side * 4.98;
    display(g, x, z, 1.2, 1.35, 1.06);
    l.rect(l.blocks, g, x, z, 1.2, 1.35);
    let item: T.Object3D;
    if (i >= 6) item = cup(g, x, 0.9, z, 0.94);
    else {
      item = group(g, x, 0.9, z);
      disc(item, 0, 0.06, 0, 0.53, 0.12, 0.32, m.walnut);
      const medal = disc(item, 0, 0.4, 0, 0.54, 0.051, 0.54, m.gold);
      medal.rotation.x = 1.45;
      sign(item, 0, 0.4, 0.049, 0.3, 0.14, '' + years[i], '', '#766046');
    }
    sign(
      g,
      x - side * 0.608,
      0.58,
      z,
      1.12,
      0.43,
      String(years[i]),
      'COPA DE EUROPA',
      '#262b31',
      (-side * Math.PI) / 2,
    );
    l.action(
      g,
      x - side * 0.64,
      1.3,
      z,
      'edition',
      '查看 ' + years[i] + ' 荣誉卡',
      item,
      years[i] + ' 年 · 欧洲冠军杯夺冠纪念。',
    );
  }
  return g;
}
function kits(l: Layout) {
  const g = chamber(l, 'shirts', 1, 22, m.ivory, m.oak);
  archiveWall(g, 'La camiseta blanca', 'ARCHIVO TEXTIL    /    ESTUDIOS DE INDUMENTARIA', -7.89, '#4a483b');
  for (let i = 0; i < 3; i++) {
    const x = -3.55 + i * 3.55;
    display(g, x, -5.55, 2.45, 1.35, 2.05);
    l.rect(l.blocks, g, x, -5.55, 2.45, 1.35);
    const top = 2.64;
    for(const side of [-1,1]) {
      box(g,x+side*1.02,(.90+top)/2,-5.55,.025,top-.90,.025,m.steel);
    }
    box(g, x, top, -5.55, 2.09, 0.037, 0.037, m.steel);
    tube(
      g,
      [
        [x, top, -5.55],
        [x - 0.06, top + 0.04, -5.55],
        [x - 0.08, top - 0.06, -5.55],
        [x, top - 0.13, -5.55],
        [x, top - 0.23, -5.55],
      ],
      0.009,
      m.steel,
    );
    tube(g,[
        [x-.18,top-.282,-5.55],
        [x-.09,top-.253,-5.55],
        [x,top-.23,-5.55],
        [x+.09,top-.253,-5.55],
        [x+.18,top-.282,-5.55],
      ],
      0.012,
      m.gold,
    );
    const o = shirt(g, x, 2.08, -5.55, i === 2 ? m.violet : m.cloth, i===0?'vintage':'');
    shoe(g, x - 0.35, .893, -5.42);
    shoe(g, x - 0.15, .893, -5.42);
    sign(g, x, 0.58, -4.86, 1.72, 0.34, ['ALGODÓN', 'BLANCO', 'VIOLETA'][i], 'ESTUDIO DE TEJIDO', '#253342');
    l.action(g, x, 1.7, -4.82, 'kit', '近看球衣织物', o, '原创球衣设计研究，展示剪裁、袖口与衣领。');
  }
  sign(g, 5.89, 2.6, 1.1, 6.3, 0.95, 'Memoria blanca', 'LEYENDAS  /  ARCHIVO', '#3d4948', -Math.PI / 2);
  const t = l.solid(g, 3.8, 0.48, 1.4, 1.6, 0.96, 4.2, m.walnut, true);
  football(g, t.position.x, 1.085, 0.4);
  shoe(g, 3.6, 0.97, 1.45);
  scarf(g, 3.8, .978, 2.27);
  return g;
}
function dressing(l: Layout) {
  const g = chamber(l, 'locker', 0, 0, m.white, m.carpet, true);
  archiveWall(g, 'Vestuario local', 'REAL MADRID   /   PRIMER EQUIPO', -7.89, '#213550');
  const doors: T.Group[] = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = -4.55 + i * 1.5,
        z = s * 6.38,
        o = group(g, x, 0, z);
      o.rotation.y = s < 0 ? 0 : Math.PI;
      box(o, 0, 1.27, -0.3, 1.42, 2.54, 0.09, m.walnut);
      for (const a of [-1, 1]) box(o, a * 0.7, 1.28, 0, 0.054, 2.56, 0.7, m.oak);
      box(o, 0, 2.53, 0, 1.46, 0.1, 0.72, m.oak);
      box(o, 0, 2.42, 0, 1.27, 0.022, 0.04, m.lamp);
      box(o, 0, 1.98, 0, 1.39, 0.048, 0.58, m.oak);
      box(o, 0, 1.9, 0, 1.23, 0.029, 0.029, m.steel);
      tube(o,[[.022,1.90,0],[.012,1.927,0],[-.024,1.922,0],[-.028,1.888,0],[0,1.855,0],[0,1.81,0]],.007,m.steel);
      tube(o,[[-.18,1.725,0],[-.09,1.783,0],[0,1.81,0],[.09,1.783,0],[.18,1.725,0]],.014,m.oak);
      const kit = shirt(o, 0, 1.44, 0, m.cloth, '');
      sign(o, 0, 2.23, -0.235, 0.85, 0.23, String(i + 1 + (s > 0 ? 7 : 0)).padStart(2, '0'), '', '#363b3d');
      box(o, 0, 0.42, 0.18, 1.36, 0.16, 0.87, m.blue, true);
      box(o, 0, 0.2, 0.12, 1.32, 0.37, 0.68, m.oak);
      if(i%3!==1){
        const boot=shoe(o,-.38,.505,.25);
        if(boot)boot.rotation.y=.08*(i-3);
        shoe(o,-.20,.505,.28);
      }
      if (i % 2 === 0) {
        disc(o, 0.45, 0.65, 0.1, 0.086, 0.29, 0.086, m.silver);
        for(let fold=0;fold<(i===2?3:2);fold++){
          box(o,.21+fold*.006,.533+fold*.035,.21,.33,.038,.27,m.cloth,true);
        }
      }
      const hinge = group(o, -0.68, 0.86, 0.36);
      box(hinge, 0.665, 0.55, 0, 1.33, 1.1, 0.04, m.oak);
      box(hinge, 1.2, 0.57, 0.045, 0.035, 0.16, 0.045, m.steel);
      hinge.rotation.y = -1.37;
      doors.push(hinge);
      l.rect(l.blocks, g, x, z, 1.45, 1.1);
      l.action(g, x, 1.22, z - s * 0.81, 'door', '开合储物柜', hinge);
      if (i === 3 && s < 0)
        l.action(g, x, 1.6, z - s * 1.55, 'kit', '观察训练球衣', kit, '原创无姓名训练服。');
    }
  const bench = l.solid(g, 1.8, 0.44, 3.2, 3.4, 0.16, 0.65, m.oak, true);
  for (const x of [0.4, 3.2]) box(g, x, 0.19, 3.2, 0.27, 0.38, 0.46, m.steel);
  l.action(g, 1.8, 1, 2.78, 'seat', '坐在更衣长凳', bench);
  const boot = shoe(g, 2.8, 0.525, 3.17);
  l.action(g, 2.85, 1, 2.54, 'boot', '旋转观察足球鞋', boot);
  const personal = sign(g, -4.55, 2.22, -6.61, 1.15, 0.31, 'VISITANTE', '00', '#1f3046');
  l.action(g, -4.52, 1.6, -4.65, 'personal', '设置个人储物柜', personal);
  const board = sign(g, 5.86, 1.86, 4.48, 2.3, 1.52, 'TÁCTICA', '4 · 3 · 3', '#325141', -Math.PI / 2);
  l.action(g, 4.8, 1.56, 4.48, 'formation', '调整战术板阵型', board);
  box(g, 5.82, 1.69, -4.35, 0.045, 1.45, 2.45, m.silver);
  l.solid(g, 4.99, 0.47, -4.34, 1, 0.94, 1.72, m.ivory);
  box(g, 5.02, 1.09, -4.33, 0.55, 0.29, 0.34, m.white, true);
  box(g, 5.02, 1.1, -4.15, 0.18, 0.045, 0.015, m.leaf);
  box(g, 5.02, 1.1, -4.15, 0.045, 0.18, 0.016, m.leaf);
  return g;
}
function shop(l: Layout) {
  const g = chamber(l, 'shop', 0, -22, m.sand, m.ivory);
  archiveWall(g, 'La tienda', 'BERNABÉU    /    OBJETOS DE MADRID', -7.89, '#414e48');
  for (let i = 0; i < 3; i++) {
    const x = -3.55 + i * 3.55;
    disc(g, x, 0.12, -5.65, 1.48, 0.24, 1.48, m.walnut);
    disc(g, x, 1.029, -5.52, 0.035, 1.59, 0.047, m.steel);
    disc(g, x, 1.844, -5.52, 0.15, 0.05, 0.095, m.walnut);
    const o = shirt(g, x, 1.54, -5.52, i === 1 ? m.violet : m.cloth, '');
    l.rect(l.blocks, g, x, -5.65, 1.48, 1.48);
    l.action(g, x, 1.48, -4.8, i===0?'custom':'kit', i===0?'定制参观球衣':'观察球衣', o);
  }
  for (let i = 0; i < 4; i++) {
    let z = -4.2 + i * 2.6;
    l.solid(g, 5.36, 0.81, z, 0.93, 0.13, 2.45, m.oak);
    box(g, 5.36, 1.63, z, 0.93, 0.09, 2.45, m.oak);
    for (let j = 0; j < 4; j++) {
      mug(g, 5.08, 1.685, z - 0.85 + j * 0.55);
      football(g, 5.25, 1.0, z - 0.85 + j * 0.55);
    }
  }
  const isl = l.solid(g, -0.25, 0.47, -0.65, 3.44, 0.94, 1.8, m.walnut, true);
  box(g, -0.25, 0.965, -0.65, 3.55, 0.07, 1.91, m.ivory, true);
  const model = miniature(g, -0.73, 1.01, -0.65);
  football(g, 0.83, 1.13, -0.39);
  l.action(g, -0.85, 1.23, 0.31, 'model', '旋转微缩伯纳乌', model);
  l.action(g, 0.95, 1.2, 0.31, 'ball', '收藏纪念足球');
  scarf(g, 1.0, 1.019, -1.1);
  l.action(g, 1, 1.1, -1.76, 'scarf', '领取虚拟围巾');
  l.solid(g, 2.2, 0.54, 5.78, 4.3, 1.08, 1.03, m.oak, true);
  box(g, 2.6, 1.35, 5.78, 0.47, 0.35, 0.07, m.ink);
  for (let j = 0; j < 3; j++) {
    box(g, 0.66 + j * 0.39, 1.3, 5.78, 0.34, 0.43, 0.17, m.sand);
    tube(
      g,
      [
        [0.56 + j * 0.39, 1.49, 5.78],
        [0.65 + j * 0.39, 1.65, 5.78],
        [0.76 + j * 0.39, 1.49, 5.78],
      ],
      0.01,
      m.gold,
    );
  }
  return isl;
}
function press(l: Layout) {
  const g = chamber(l, 'press', 0, 22, m.blue, m.carpet);
  const bg = print(g, 0, 2.04, -7.88, 11.8, 3.83, (p, W, H) => {
    p.fillStyle = '#192e4b';
    p.fillRect(0, 0, W, H);
    p.textAlign = 'center';
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 10; i++) {
        p.fillStyle = (i + j) % 2 ? '#c7b483' : '#dee4e9';
        p.font = H * 0.041 + 'px Georgia';
        p.fillText((i + j) % 2 ? 'MADRID' : 'BERNABÉU', ((i + 0.5) * W) / 10, ((j + 0.7) * H) / 6);
      }
  });
  bg.name = 'Original press backdrop';
  l.solid(g, 0, 0.54, -5.3, 6.8, 1.08, 1.18, m.walnut, true);
  box(g, 0, 1.115, -5.3, 6.98, 0.1, 1.28, m.ivory, true);
  sign(g, 0, 0.62, -4.689, 3.84, 0.63, 'Sala de prensa', 'REAL MADRID  /  BERNABÉU', '#23374f');
  for (const x of [-2.15, 0, 2.15]) {
    chair(g, x, -6.56);
    disc(g, x, 1.21, -5.23, 0.19, 0.065, 0.19, m.ink);
    tube(
      g,
      [
        [x, 1.21, -5.23],
        [x, 1.43, -5.23],
        [x + 0.1, 1.51, -5.32],
        [x + 0.18, 1.5, -5.41],
      ],
      0.015,
      m.ink,
    );
    orb(g, x + 0.18, 1.5, -5.41, 0.065, 0.066, 0.11, m.ink);
    sign(g, x + 0.46, 1.28, -4.89, 0.54, 0.17, 'PRENSA', '', '#344152');
  }
  l.action(g, 0, 1.4, -6.35, 'interview', '主持虚构发布会');
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 1.23 + (i >= 3 ? 0.46 : -0.46),
        z = -1.9 + row * 1.56;
      const c = chair(g, x, z, Math.PI);
      l.rect(l.blocks, g, x, z, 0.58, 0.56);
      if (i === 2 || i === 3) l.action(g, x, 1, z + 0.42, 'seat', '坐在记者席', c);
    }
  for (const x of [-4.7, 4.7]) {
    const z = 4.9;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      tube(
        g,
        [
          [x, 1.41, z],
          [x + 0.22 * Math.sin(a), 0.72, z + 0.22 * Math.cos(a)],
          [x + 0.42 * Math.sin(a), 0, z + 0.42 * Math.cos(a)],
        ],
        0.026,
        m.steel,
      );
    }
    box(g, x, 1.58, z, 0.27, 0.31, 0.55, m.ink, true);
    disc(g, x, 1.58, z - 0.36, 0.22, 0.28, 0.22, m.ink).rotation.x = Math.PI / 2;
    l.rect(l.blocks, g, x, z, 0.9, 0.9);
  }
  return g;
}
function suite(l: Layout) {
  const g = chamber(l, 'suite', 2, 0, m.walnut, m.ivory, true);
  archiveWall(g, 'Salón privado', 'HOSPITALITY   /   ESTADIO SANTIAGO BERNABÉU', -7.89, '#493a32');
  for (let z = -7.9; z < 8; z += 3.18) box(g, 5.89, 1.35, z, 0.09, 2.70, 0.075, m.steel);
  for (const z of [-4.1, -1.7, 0.7, 3.1]) {
    const c = chair(g, 3.85, z, Math.PI / 2, m.leather, 0.85);
    l.rect(l.blocks, g, 3.85, z, 0.64, 0.86);
    l.action(g, 3.14, 1, z, 'seat', '坐在观景椅', c);
  }
  const sofa = chair(g, -2.25, -3.6, 0.26, m.leather, 2.6);
  l.rect(l.blocks, g, -2.25, -3.6, 2.65, 0.93);
  l.action(g, -2.24, 1, -2.85, 'seat', '在沙发上休息', sofa);
  for (const x of [-3.5, -1.03]) box(g, x, 0.59, -3.6, 0.2, 0.31, 0.68, m.leather, true);
  disc(g, -1.77, 0.46, -1.77, 1.54, 0.1, 1.08, m.ivory);
  disc(g, -1.77, 0.22, -1.77, 0.48, 0.44, 0.38, m.gold);
  l.rect(l.blocks, g, -1.77, -1.77, 1.55, 1.1);
  mug(g, -1.86, 0.52, -1.77);
  l.solid(g, -2.9, 0.53, 5.95, 4.3, 1.06, 1.1, m.walnut, true);
  box(g, -2.9, 1.12, 5.95, 4.44, 0.13, 1.23, m.ivory, true);
  for (const x of [-4, -2.9, -1.8]) {
    stool(g, x, 4.85);
    l.rect(l.blocks, g, x, 4.85, 0.45, 0.45);
    mug(g, x, 1.19, 5.92);
    disc(g, x + 0.24, 1.2, 5.92, 0.25, 0.026, 0.25, m.white);
    disc(g, x, 2.39, 5.97, 0.52, 0.15, 0.52, m.gold);
    disc(g, x, 2.30, 5.97, 0.46, 0.035, 0.46, m.lamp);
    box(g, x, 2.59, 5.97, 0.025, 0.30, 0.025, m.ink);
  }
  l.action(g, -2.88, 1.2, 5.27, 'menu', '查看吧台菜单与饮品');
  l.action(g, -4.65, 1.4, 1.38, 'light', '调节包厢灯光');
  sign(g, -5.89, 1.4, 2.18, 0.55, 0.36, 'LUZ', '', '#554c3e', Math.PI / 2);
  for (const [x, z] of [
    [3, -6.5],
    [2.2, 7.35],
  ]) {
    plant(g, x, z, 1.32);
    l.rect(l.blocks, g, x, z, 0.78, 0.78);
  }
  l.action(g, 5.25, 1.4, 0.1, 'photo', '窗边摄影');
  return g;
}
export function furnish(l: Layout) {
  const history = chronology(l);
  const scale = miniature(history.g, 0, 0.93, -3.6);
  scale.scale.setScalar(1.7);
  l.action(history.g, 0, 1.3, -2.6, 'model', '查看建筑模型', scale);
  gallery(l);
  kits(l);
  dressing(l);
  shop(l);
  press(l);
  suite(l);
  const t = l.room('passage', -58, 0.96, 0);
  const slope = (x: number) => -0.8 * T.MathUtils.clamp((x + 19) / 36, 0, 1);
  for (let i = 0; i < 18; i++) {
    const x = -17 + i * 2,
      y = slope(x);
    box(t, x, y - 0.09, 0, 2 / Math.cos(.022), 0.18, 4.12, m.carpet).rotation.z = -0.022;
    const h = Math.min(3.45, 2.53 + Math.max(0, 7 - x) * 0.095);
    for (const side of [-1, 1]) {
      box(t, x, y + h / 2, side * 2.04, 2, h, 0.12, i % 3 === 0 ? m.blue : m.navy);
      box(t, x, y + 0.17, side * 1.968, 2, 0.085, 0.016, m.gold);
    }
    box(t, x, y + h, 0, 2, 0.15, 4.12, m.ink);
    if (i % 2 === 0) {
      box(t, x, y + h - 0.09, 0, 0.12, 0.04, 3.81, m.lamp);
      for (const s of [-1, 1]) box(t, x, y + h / 2, s * 1.96, 0.12, h, 0.065, m.steel);
    }
  }
  sign(t, -4, 1.78, 1.96, 7.1, 0.94, 'HASTA EL FINAL', 'REAL MADRID  C. F.', '#203650', Math.PI);
  l.action(t, -16, 1.3, 0, 'cinema', '开启入场仪式');
  l.rect(l.paths, l.room('touch', -17, 0.16, 0), 0, 0, 37, 8);
}

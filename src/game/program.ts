import * as T from 'three';
import {kickSample} from './contact';
import type { Move } from './athlete';
export const phases = [
  ['empty', '赛前空场', 12],
  ['plaza', '广场聚集', 18],
  ['gate', '检票入场', 22],
  ['seating', '看台入座', 22],
  ['warm', '分组热身', 44],
  ['locker', '更衣室准备', 20],
  ['lights', '赛前灯光仪式', 18],
  ['entry', '球员入场', 48],
  ['kick', '开球', 8],
  ['first', '上半场', 114],
  ['half', '中场休息', 22],
  ['second', '下半场', 114],
  ['last', '最后一次机会', 25],
  ['goal', '进球庆祝', 18],
  ['end', '终场哨响', 10],
  ['salute', '向看台致谢', 18],
  ['exit', '球迷离场', 29],
  ['night', '深夜空场', 18],
] as const;
export const starts = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p[2], 0));
export const total = starts.at(-1)! + phases.at(-1)![2];
export const scenarios = ['友谊赛', '联赛主场之夜', '欧洲赛事主题之夜', '经典逆转模拟', '自由训练'];
export function clockState(time: number, scenario: number) {
  const i = Math.max(0, starts.filter((v) => v <= time).length - 1),
    [id, label, duration] = phases[i],
    local = time - starts[i];
  const half = id === 'first' ? 0 : 1,
    cycle = Math.floor(local / 38),
    attack = cycle % 2 === 0 ? half : 1 - half;
  const playtime = id === 'last' ? local : local % 38;
  const scored = playtime >= 24.75;
  let home = 0,
    away = scenario === 3 && i >= 8 ? 1 : 0;
  for (let h = 0; h < 2; h++)
    for (let c = 0; c < 2; c++) {
      if (i > (h ? 11 : 9) || (i === (h ? 11 : 9) && (cycle > c || (cycle === c && scored)))) {
        if ((c + h) % 2 === 0) home++;
        else if (!(scenario === 3 && h === 0)) away++;
      }
    }
  if (i >= 13 || (id === 'last' && scored)) home++;
  const minutes =
    id === 'first'
      ? (local / 114) * 45
      : id === 'second'
        ? 45 + (local / 114) * 45
        : id === 'last'
          ? 90 + (local / 25) * 2
          : i >= 13
            ? 92
            : i >= 10
              ? 45
              : 0;
  return {
    id,
    i,
    label,
    duration,
    local,
    progress: local / duration,
    home,
    away,
    clock:
      Math.floor(minutes).toString().padStart(2, '0') +
      ':' +
      Math.floor((minutes * 60) % 60)
        .toString()
        .padStart(2, '0'),
    attack: id === 'last' ? 0 : attack,
    playtime,
    goal: id === 'last' || (cycle < 2 && !(scenario === 3 && id === 'first' && cycle === 1)),
  };
}
export type State = ReturnType<typeof clockState>;
type Mark = [number, number, number, number]; // time, x, z, elevation above resting ball
const openPlay: Mark[] = [
  [0, 0, 0, 0],
  [2, 0, 0, 0],
  [3.25, -8, 4, 0],
  [5.5, -9, 8, 0],
  [7, 3, 14, 0],
  [9, 4, 17, 0],
  [11.4, 22, 24, 0],
  [16, 24, 36, 0],
  [18.2, 7, 34, 0],
  [20.4, 5, 38, 0],
  [21.7, -4, 41, 0],
  [24, -2, 44, 0],
  [24.75, 2.55, 52.62, 1.26],
  [24.87, 2.64, 54.35, 1.08],
  [25.4, 2.54, 54.72, 0],
  [26.4, 2.4, 54.1, 0],
  [29, 2.4, 54.1, 0],
  [34, 0, 0, 0],
  [38, 0, 0, 0],
];
const openRoles: Record<number, number> = {
  0: 9,
  1: 9,
  2: 6,
  3: 6,
  4: 7,
  5: 7,
  6: 10,
  7: 10,
  8: 7,
  9: 7,
  10: 8,
  11: 8,
};
const formation = [
  [0, -50],
  [-23, -25],
  [-8, -29],
  [9, -29],
  [23, -24],
  [-15, -8],
  [-6, 0],
  [10, 5],
  [-13, 21],
  [0, 12],
  [21, 21],
];
const smooth = (t: number) => t * t * (3 - 2 * t);
export type Routine = 'open' | 'corner' | 'freeKick';
const corner: Mark[] = openPlay.map((mark) => [...mark]);
const freeKick: Mark[] = openPlay.map((mark) => [...mark]);
corner.splice(
  0,
  12,
  [0, 0, 0, 0],
  [2, 0, 0, 0],
  [3.25, 8, 6, 0],
  [5.5, 12, 9, 0],
  [7, 22, 18, 0],
  [9, 23, 22, 0],
  [11.4, 32, 35, 0],
  [16, 34.15, 52.4, 0],
  [18.2, 33.8, 52.3, 0],
  [20.4, 33.8, 52.3, 0],
  [21.7, 33.8, 52.3, 0],
  [24, -1, 47.6, 1.95],
);
freeKick.splice(
  4,
  8,
  [7, 3, 16, 0],
  [9, 5, 18, 0],
  [11.4, 10, 25, 0],
  [16, 9, 28, 0],
  [18.2, 7.5, 30, 0],
  [20.4, 7.5, 30, 0],
  [21.7, 7.5, 30, 0],
  [24, 7.5, 30, 0],
);
const cornerRoles = { ...openRoles, 7: 10, 8: 10, 9: 10, 10: 10, 11: 8 };
const freeRoles = { ...openRoles, 8: 8, 9: 8, 10: 8, 11: 8 };
export function play(t: number, side: number, goal: boolean, routine: Routine = 'open') {
  const path = routine === 'corner' ? corner : routine === 'freeKick' ? freeKick : openPlay;
  const receivers: Record<number, number> =
    routine === 'corner' ? cornerRoles : routine === 'freeKick' ? freeRoles : openRoles;
  const sign = side ? -1 : 1,
    leg = Math.min(path.length - 2, path.filter((k) => k[0] <= t).length - 1),
    a = path[leg],
    b = path[leg + 1],
    u = T.MathUtils.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const carry = receivers[leg] !== undefined && receivers[leg] === receivers[leg + 1],
    arc =
      routine === 'corner' && leg === 10
        ? 3.3
        : routine === 'freeKick' && leg === 11
          ? 2.3
          : leg === 5
            ? 3.8
            : leg === 7
              ? 2
              : leg === 11
                ? 0.57
                : leg === 13
                  ? 0.25
                  : leg === 14
                    ? 0.12
                    : 0;
  // Within a carry the boot taps the ball ahead, then catches up as it rolls.
  const taps=Math.max(1,Math.round((b[0]-a[0])/.55)),beat=u*taps%1;
  const f=carry?smooth(u)+Math.sin(Math.PI*u)**2*.23*beat*(1-beat)/taps:u+.1*u*(1-u);
  let x = T.MathUtils.lerp(a[1], b[1], f),
    z = T.MathUtils.lerp(a[2], b[2], f),
    y = T.MathUtils.lerp(a[3], b[3], u) + 4 * arc * u * (1 - u);
  if (!goal && t >= 24) {
    if (t < 25.4) {
      x = 2.25 * Math.min(1, (t - 24) / 0.68) - 2 * (1 - Math.min(1, (t - 24) / 0.68));
      z = Math.min(z, 51.7);
      y = Math.max(y, 0.8);
    } else {
      const q = T.MathUtils.clamp((t - 25.4) / 8, 0, 1);
      x = 2.25 * (1 - q);
      z = 51.7 * (1 - q);
      y = (1 - q) * 0.8 + 5 * Math.sin(q * Math.PI);
    }
  }
  const ball = new T.Vector3(x * sign, 0.28 + y, z * sign);
  function player(i: number) {
    const role = i % 11,
      team = Math.floor(i / 11),
      own = team === side,
      m = own ? 1 : -1;
    let [px, pz] = formation[role];
    px *= m;
    pz *= m;
    let action: Move = 'idle',
      kickTime:number|undefined,
      faceX = x,
      faceZ = z;
    if (role === 0) {
      px = T.MathUtils.clamp(x * 0.115, -2.8, 2.8);
      pz = own ? -50.8 : 51.45;
      if (!own && t > 24.08 && t < 26.2) {
        action = 'save';
        px = 2.18 * Math.sin(Math.min(1, (t - 24.08) / 1.6) * Math.PI * 0.5);
      } else action = 'defend';
    } else {
      px += 2.3 * Math.sin(t * 0.24 + role * 1.7);
      pz += (own ? 0.24 : 0.21) * z + 1.5 * Math.sin(t * 0.27 + role);
      if (!own && routine === 'freeKick' && role >= 2 && role <= 5 && t >= 15 && t < 25) {
        const q = smooth(T.MathUtils.clamp((t - 15) / 4, 0, 1));
        px = T.MathUtils.lerp(px, 5.6 + (role - 3.5) * 0.62, q);
        pz = T.MathUtils.lerp(pz, 38.9, q);
        action = t > 24 ? 'header' : 'defend';
      }
      if (own) {
        let weight = 0,
          bestX = 0,
          bestZ = 0;
        for (let k = 0; k < 12; k++) {
          if (receivers[k] !== role) continue;
          const n = path[k],
            next = path[k + 1],
            same = receivers[k + 1] === role,
            stop = same ? next[0] : n[0],
            q = T.MathUtils.clamp((t - n[0]) / (next[0] - n[0]), 0, 1);
          const w = smooth(T.MathUtils.clamp(1 - Math.max(n[0] - t, t - stop, 0) / 4.8, 0, 1));
          if (w > weight) {
            weight = w;
            bestX = same ? T.MathUtils.lerp(n[1], next[1], smooth(q)) : n[1];
            bestZ = same ? T.MathUtils.lerp(n[2], next[2], smooth(q)) : n[2];
          }
          const sample=kickSample(t,n[0]);
          if(sample!==undefined && !same){
            action='pass';kickTime=sample;
            const dir=Math.atan2(next[1]-n[1],next[2]-n[2]);
            bestX=n[1]+.11*Math.cos(dir)-.44*Math.sin(dir)+.12;
            bestZ=n[2]-.11*Math.sin(dir)-.44*Math.cos(dir)+.29;
            faceX=n[1]+3*Math.sin(dir);faceZ=n[2]+3*Math.cos(dir);weight=1;
          }
        }
        px = T.MathUtils.lerp(px, bestX - 0.12, weight);
        pz = T.MathUtils.lerp(pz, bestZ - 0.29, weight);
      }
    }
    if (routine === 'corner' && role === 8 && own && t > 23.36 && t < 24.48) action = 'header';
    const jump =
      action === 'header' ? Math.sin(Math.PI * T.MathUtils.clamp((t - 23.45) / 1.05, 0, 1)) * 0.35 : 0;
    return {
      x: px * sign,
      z: pz * sign,
      jump,kickTime,
      action,
      yaw: Math.atan2((faceX - px) * sign, (faceZ - pz) * sign),
    };
  }
  return { ball, player, leg, dead: goal && t > 29 && t < 33.8 };
}

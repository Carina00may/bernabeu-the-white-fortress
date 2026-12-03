import * as T from 'three';
import { strikeDuration } from './contact';
import { gaitClip, gaits, type Gait } from './locomotion';

type Ring = [number, number, number, number, number]; // y, centre x/z, lateral & sagittal radii
type Kit = 'home' | 'away' | 'keeper' | 'official' | 'staff' | 'fan';
export type Move =
  | Gait
  | 'idle'
  | 'pass'
  | 'stretch'
  | 'saveRight'
  | 'save'
  | 'clap'
  | 'lift'
  | 'sit'
  | 'defend'
  | 'header'
  | 'cheer'
  | 'carry'
  | 'scarf';
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
const clips = new Map<Move, T.AnimationClip>();
function clip(move: Move) {
  if (clips.has(move)) return clips.get(move)!;
  if (move in gaits) {
    const action = gaitClip(move as Gait);
    clips.set(move, action);
    return action;
  }
  const duration =
    (
      {
        pass: strikeDuration,
        clap: 0.63,
        save: 1.23,
        saveRight: 1.23,
        header: 1.15,
      } as Partial<Record<Move, number>>
    )[move] ?? 2.5;
  const diving = move === 'save' || move === 'saveRight',
    lean = move === 'saveRight' ? 1 : -1;
  const tracks: T.KeyframeTrack[] = [];
  const track = (bone: string, pose: (t: number) => [number, number, number]) => {
    const values: number[] = [],
      times: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      times.push(u * duration);
      values.push(...new T.Quaternion().setFromEuler(new T.Euler(...pose(u), 'ZXY')).toArray());
    }
    tracks.push(new T.QuaternionKeyframeTrack(bone + '.quaternion', times, values));
  };
  tracks.push(new T.VectorKeyframeTrack('pelvis.position', [0, duration], [0, 0.93, 0, 0, 0.93, 0]));
  track('pelvis', (u) => [
    move === 'header' ? -0.15 * Math.sin(2 * Math.PI * u) : 0,
    0,
    diving ? lean * 0.83 * Math.sin(Math.PI * u) ** 2 : 0,
  ]);
  track('spine', (u) => [
    move === 'stretch' ? 0.45 + 0.12 * Math.sin(u * 6.28) : 0,
    Math.sin(u * 6.28) * 0.025,
    diving ? lean * 0.48 * Math.sin(Math.PI * u) ** 2 : 0,
  ]);
  track('head', (u) => [0, Math.sin(u * 6.28) * 0.08, 0]);
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const wave = (u: number) => Math.sin(u * Math.PI * 2) * s;
    const strike = (u: number) => {
      const keys = [0, 0.24, 0.43, 0.5, 0.63, 0.81, 1],
        values = [0, 0.53, 0.38, -0.39, -0.94, -0.57, 0];
      const i = Math.max(0, keys.findIndex((k) => k >= u) - 1);
      return T.MathUtils.lerp(values[i], values[i + 1], T.MathUtils.smoothstep(u, keys[i], keys[i + 1]));
    };
    track('hip' + side, (u) => [
      move === 'sit'
        ? -1.54
        : move === 'pass' && s < 0
          ? strike(u) * 1.13
          : move === 'stretch' && s > 0
            ? -0.68
            : move === 'defend'
              ? -0.35
              : 0,
      0,
      s * (move === 'defend' ? 0.21 : 0.025),
    ]);
    track('knee' + side, (u) => [
      move === 'sit'
        ? 1.53
        : move === 'defend'
          ? 0.6
          : move === 'pass' && s < 0
            ? 0.2 + 0.95 * Math.max(0, strike(u))
            : 0.06,
      0,
      0,
    ]);
    track('ankle' + side, (u) => [-0.08, 0, 0]);
    track('arm' + side, (u) => [
      move === 'clap'
        ? -0.95
        : diving
          ? -0.45
          : move === 'lift'
            ? -0.12
            : move === 'carry'
              ? -0.75
              : move === 'cheer' && s > 0
                ? -1.32 - 0.68 * Math.sin(Math.PI * u) ** 4
                : -0.09,
      0,
      s *
        (move === 'scarf'
          ? 2.86
          : move === 'lift'
            ? 2.98
            : move === 'carry'
              ? 0.38
              : move === 'cheer'
                ? s > 0
                  ? 0.52
                  : 0.14
                : diving
                  ? 1.65 * Math.sin(Math.PI * u) ** 2
                  : move === 'clap'
                    ? -0.27 + 0.16 * Math.cos(u * 6.28)
                    : 0.14),
    ]);
    track('elbow' + side, (u) => [
      move === 'scarf'
        ? -0.55
        : move === 'lift'
          ? -0.38
          : move === 'carry'
            ? -1.64
            : move === 'clap'
              ? -1.13
              : move === 'sit'
                ? -1.1
                : move === 'cheer'
                  ? -1.07 + 0.23 * wave(u)
                  : -0.22,
      0,
      0,
    ]);
  }
  const c = new T.AnimationClip(move, duration, tracks);
  clips.set(move, c);
  return c;
}
export function athlete(kit: Kit, index: number) {
  const root = new T.Group(),
    bones: T.Bone[] = [],
    names: Record<string, number> = {},
    bind: T.Vector3[] = [];
  const bone = (name: string, parent: string, x: number, y: number, z = 0) => {
    const b = new T.Bone(),
      p = new T.Vector3(x, y, z);
    b.name = name;
    if (parent) {
      b.position.copy(p).sub(bind[names[parent]]);
      bones[names[parent]].add(b);
    } else b.position.copy(p);
    names[name] = bones.length;
    bones.push(b);
    bind.push(p);
  };
  bone('pelvis', '', 0, 0.93);
  bone('spine', 'pelvis', 0, 1.03);
  bone('head', 'spine', 0, 1.54);
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    bone('hip' + side, 'pelvis', s * 0.107, 0.92);
    bone('knee' + side, 'hip' + side, s * 0.112, 0.51, 0.018);
    bone('ankle' + side, 'knee' + side, s * 0.116, 0.105);
    bone('arm' + side, 'spine', s * 0.205, 1.455);
    bone('elbow' + side, 'arm' + side, s * 0.24, 1.17);
    bone('hand' + side, 'elbow' + side, s * 0.25, 0.955, 0.02);
  }
  const pos: number[] = [],
    colors: number[] = [],
    ids: number[] = [],
    weights: number[] = [],
    idx: number[] = [];
  const skin = ['#b77952', '#d19c79', '#885539', '#e5b99a', '#a56b48'][index % 5],
    hair = ['#291f1c', '#362821', '#171719', '#433127'][index % 4];
  const jersey = {
    home: '#f6f4ed',
    away: '#252e55',
    keeper: '#55baa3',
    official: '#efb54e',
    staff: '#364352',
    fan: ['#e8e3d6', '#526174', '#ac997a'][index % 3],
  }[kit];
  const trim = kit === 'home' ? '#a58b56' : '#c4a26d',
    shorts = kit === 'home' ? '#d9dcdf' : kit === 'keeper' ? '#267666' : '#182336';
  const sockets: number[][] = [];
  function loft(
    b: string,
    color: string,
    rings: Ring[],
    n = 14,
    blend?: [string, number, number],
    torso = false,
  ) {
    const start = pos.length / 3,
      c = new T.Color(color);
    for (const [y, x, z, w, d] of rings) {
      const a = blend ? T.MathUtils.smoothstep(y, blend[1], blend[2]) : 0;
      for (let j = 0; j < n; j++) {
        const t = (j / n) * Math.PI * 2;
        pos.push(x + Math.sin(t) * w, y, z + Math.cos(t) * d);
        colors.push(c.r, c.g, c.b);
        ids.push(names[b], blend ? names[blend[0]] : 0, 0, 0);
        weights.push(1 - a, a, 0, 0);
      }
    }
    for (let r = 1; r < rings.length; r++)
      for (let j = 0; j < n; j++) {
        if (torso && (r === 4 || r === 5) && ((j >= 3 && j < 7) || (j >= 13 && j < 17))) continue;
        const a = start + (r - 1) * n + j,
          b = start + (r - 1) * n + ((j + 1) % n);
        idx.push(a, b, b + n, a, b + n, a + n);
      }
    if (torso)
      for (const j of [3, 13]) {
        const rim = [
          [3, j],
          [3, j + 1],
          [3, j + 2],
          [3, j + 3],
          [3, j + 4],
          [4, j + 4],
          [5, j + 4],
          [5, j + 3],
          [5, j + 2],
          [5, j + 1],
          [5, j],
          [4, j],
        ];
        sockets.push(rim.map(([r, k]) => start + r * n + k));
      }
    return start + (rings.length - 1) * n;
  }
  function detail(b: string, col: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    loft(
      b,
      col,
      [
        [-1, 0.05],
        [-0.68, 0.75],
        [0, 1],
        [0.72, 0.7],
        [1, 0.04],
      ].map(([u, r]) => [y + h * u, x, z, w * r, d * r]),
      10,
    );
  }
  loft(
    'pelvis',
    jersey,
    [
      [0.91, 0, 0, 0.178, 0.118],
      [1, 0, 0, 0.174, 0.126],
      [1.1, 0, 0, 0.153, 0.102],
      [1.28, 0, 0.006, 0.181, 0.12],
      [1.4, 0, 0.009, 0.215, 0.135],
      [1.47, 0, 0, 0.214, 0.104],
      [1.51, 0, 0.008, 0.09, 0.076],
    ],
    20,
    ['spine', 0.97, 1.17],
    true,
  );
  loft('spine', trim, [
    [1.505, 0, 0.008, 0.094, 0.08],
    [1.519, 0, 0.008, 0.084, 0.072],
  ]);
  loft('head', skin, [
    [1.5, 0, 0, 0.072, 0.066],
    [1.59, 0, 0.012, 0.065, 0.062],
  ]);
  loft(
    'head',
    skin,
    [
      [1.565, 0, 0.044, 0.047, 0.051],
      [1.59, 0, 0.031, 0.075, 0.083],
      [1.637, 0, 0.013, 0.095, 0.103],
      [1.69, 0, 0.007, 0.105, 0.106],
      [1.754, 0, 0, 0.103, 0.102],
      [1.795, 0, -0.004, 0.073, 0.076],
      [1.81, 0, 0, 0.023, 0.035],
    ],
    20,
  );
  loft(
    'head',
    hair,
    [
      [1.725, 0, -0.02, 0.106, 0.094],
      [1.758, 0, -0.003, 0.108, 0.109],
      [1.796, 0, -0.004, 0.089, 0.089],
      [1.816 + (index % 3) * 0.006, 0, -0.006, 0.04, 0.05],
      [1.824 + (index % 3) * 0.006, 0, 0, 0.003, 0.003],
    ],
    20,
  );
  detail('spine', trim, 0.084, 1.374, 0.121, 0.018, 0.023, 0.004);
  detail('head', skin, 0, 1.662, 0.11, 0.022, 0.031, 0.029);
  detail('head', '#8d5648', 0, 1.618, 0.113, 0.032, 0.005, 0.004);
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const h = 'hip' + side,
      k = 'knee' + side,
      a = 'ankle' + side,
      arm = 'arm' + side,
      e = 'elbow' + side;
    detail('head', skin, s * 0.102, 1.665, 0, 0.016, 0.031, 0.017);
    detail('head', '#ead4be', s * 0.043, 1.688, 0.105, 0.019, 0.007, 0.006);
    detail('head', '#352b27', s * 0.043, 1.688, 0.111, 0.007, 0.006, 0.003);
    detail('head', hair, s * 0.044, 1.704, 0.1, 0.027, 0.005, 0.007);
    loft(
      h,
      shorts,
      [
        [0.693, s * 0.112, 0, 0.093, 0.101],
        [0.715, s * 0.11, 0, 0.094, 0.105],
        [0.85, s * 0.101, -0.003, 0.108, 0.122],
        [0.95, s * 0.089, 0, 0.092, 0.127],
        [0.979, s * 0.085, 0, 0.089, 0.119],
      ],
      16,
      ['pelvis', 0.82, 0.95],
    );
    loft(
      k,
      skin,
      [
        [0.387, s * 0.114, -0.003, 0.051, 0.063],
        [0.46, s * 0.114, -0.004, 0.063, 0.068],
        [0.517, s * 0.112, 0.015, 0.058, 0.06],
        [0.55, s * 0.112, 0.014, 0.066, 0.073],
        [0.66, s * 0.109, 0, 0.085, 0.093],
        [0.78, s * 0.102, 0, 0.093, 0.102],
      ],
      16,
      [h, 0.46, 0.56],
    );
    loft(k, jersey, [
      [0.083, s * 0.116, 0, 0.041, 0.046],
      [0.19, s * 0.115, -0.016, 0.046, 0.053],
      [0.32, s * 0.114, -0.015, 0.065, 0.077],
      [0.407, s * 0.112, 0.001, 0.064, 0.068],
      [0.426, s * 0.112, 0.003, 0.057, 0.064],
    ]);
    loft(k, trim, [
      [0.39, s * 0.112, 0, 0.066, 0.07],
      [0.399, s * 0.112, 0, 0.065, 0.069],
    ]);
    loft(a, '#242b35', [
      [0.013, s * 0.116, 0.055, 0.054, 0.126],
      [0.035, s * 0.116, 0.059, 0.063, 0.136],
      [0.059, s * 0.116, 0.06, 0.062, 0.137],
      [0.092, s * 0.116, 0.018, 0.052, 0.084],
      [0.11, s * 0.116, -0.006, 0.045, 0.05],
    ]);
    loft(
      e,
      skin,
      [
        [0.939, s * 0.254, 0.021, 0.032, 0.031],
        [1.04, s * 0.25, 0.008, 0.044, 0.045],
        [1.124, s * 0.246, -0.002, 0.053, 0.052],
        [1.19, s * 0.238, 0, 0.044, 0.045],

        [1.225, s * 0.237, 0, 0.059, 0.059],
        [1.34, s * 0.228, 0, 0.068, 0.066],
      ],
      16,
      [arm, 1.13, 1.21],
    );
    const cuff = loft(
      arm,
      jersey,
      [
        [1.287, s * 0.244, 0, 0.068, 0.069],
        [1.302, s * 0.243, 0, 0.071, 0.071],
        [1.355, s * 0.238, 0, 0.076, 0.079],
        [1.402, s * 0.227, 0, 0.078, 0.089],
      ],
      12,
      ['spine', 1.36, 1.49],
    );
    // Knit the deltoid directly into the chest opening. Choose the cyclic
    // correspondence with the shortest bridges on each mirrored shoulder.
    const rim = sockets[s > 0 ? 0 : 1];
    let best = Infinity,
      ordered: number[] = [];
    for (const direction of [-1, 1])
      for (let shift = 0; shift < 12; shift++) {
        const rr = rim.map((_, i) => rim[(shift + direction * i + 24) % 12]);
        const cost = rr.reduce(
          (sum, id, i) =>
            sum + [0, 1, 2].reduce((d, k) => d + (pos[3 * id + k] - pos[3 * (cuff + i) + k]) ** 2, 0),
          0,
        );
        if (cost < best) {
          best = cost;
          ordered = rr;
        }
      }
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      idx.push(cuff + i, cuff + j, ordered[j], cuff + i, ordered[j], ordered[i]);
    }
    detail('hand' + side, skin, s * 0.226, 0.917, 0.052, 0.016, 0.036, 0.017);
    detail('hand' + side, kit === 'keeper' ? '#d3dadd' : skin, s * 0.254, 0.898, 0.027, 0.038, 0.075, 0.03);
  }
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(data, size));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
  g.computeVertexNormals();
  const mesh = new T.SkinnedMesh(g, cloth);
  mesh.add(bones[0]);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled = false;
  root.add(mesh);
  const mixer = new T.AnimationMixer(mesh);
  let current: T.AnimationAction | undefined,
    last = '';
  const feet = ['L', 'R'].map((side) => ({
    ankle: bones[names['ankle' + side]],
    knee: bones[names['knee' + side]],
    hip: bones[names['hip' + side]],
    anchor: new T.Vector3(),
    planted: false,
  }));
  const joint = new T.Vector3(),
    tip = new T.Vector3(),
    desired = new T.Vector3(),
    inv = new T.Quaternion(),
    rot = new T.Quaternion(),
    sole = new T.Quaternion();
  function plantFoot(foot: (typeof feet)[number], stance: boolean, forward: number) {
    if (!stance) {
      foot.planted = false;
      return;
    }
    foot.ankle.getWorldPosition(tip);
    if (!foot.planted || tip.distanceToSquared(foot.anchor) > 0.1) {
      foot.anchor.copy(tip);
      root.worldToLocal(foot.anchor);
      foot.anchor.z = forward;
      root.localToWorld(foot.anchor);
      foot.anchor.y = root.position.y + 0.105 * root.scale.y;
      foot.planted = true;
    }
    foot.hip.getWorldPosition(joint);
    const length = (foot.knee.position.length() + foot.ankle.position.length()) * root.scale.y - 0.001;
    const level = Math.sqrt(
      Math.max(0, length * length - (foot.anchor.x - joint.x) ** 2 - (foot.anchor.z - joint.z) ** 2),
    );
    bones[0].position.y -= Math.min(0.055, Math.max(0, joint.y - foot.anchor.y - level) / root.scale.y);
    foot.ankle.getWorldQuaternion(sole);
    const hipPos = foot.hip.getWorldPosition(joint),
      lengthA = foot.knee.position.length() * root.scale.y,
      lengthB = foot.ankle.position.length() * root.scale.y;
    const axis = desired.copy(foot.anchor).sub(hipPos);
    const reach = Math.min(axis.length(), lengthA + lengthB - 0.0001);
    axis.normalize();
    const pole = new T.Vector3(0, 0, 1).applyQuaternion(root.quaternion);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const along = (reach * reach + lengthA * lengthA - lengthB * lengthB) / (2 * reach);
    const kneeTarget = pole
      .multiplyScalar(Math.sqrt(Math.max(0, lengthA * lengthA - along * along)))
      .addScaledVector(axis, along)
      .add(hipPos);
    for (const [b, child, goal] of [
      [foot.hip, foot.knee, kneeTarget],
      [foot.knee, foot.ankle, foot.anchor],
    ] as const) {
      b.getWorldPosition(joint);
      b.parent!.getWorldQuaternion(inv).invert();
      child.getWorldPosition(tip).sub(joint).applyQuaternion(inv).normalize();
      desired.copy(goal).sub(joint).applyQuaternion(inv).normalize();
      rot.setFromUnitVectors(tip, desired);
      b.quaternion.premultiply(rot);
    }
    foot.ankle.parent!.getWorldQuaternion(inv).invert();
    foot.ankle.quaternion.copy(inv.multiply(sole));
  }
  function pose(move: Move, dt: number, rate = 1, clipTime?: number, turn = 0) {
    if (last !== move) {
      const next = mixer.clipAction(clip(move));
      const phase = current && last in gaits ? current.time / current.getClip().duration : index * 0.137;
      next.reset().setEffectiveWeight(1);
      next.time = move === 'pass' || move.startsWith('save') ? 0 : (phase % 1) * next.getClip().duration;
      next.play();
      current?.crossFadeTo(next, 0.15, false);
      current = next;
      last = move;
    }
    if (clipTime !== undefined && current) {
      current.time = clipTime;
      current.paused = true;
    } else if (current) current.paused = false;
    mixer.update(dt * rate);
    // The mixer writes absolute pose samples each evaluation. Layer the lean
    // towards the next support foot after sampling the locomotion clip.
    if (move in gaits) {
      bones[names.spine].rotateZ(-turn * 0.18);
      bones[names.spine].rotateY(turn * 0.26);
      bones[names.head].rotateY(turn * 0.17);
      const [v, period, stance] = gaits[move as Gait];
      const phase = (current?.time || 0) / period;
      feet.forEach((foot, i) => {
        const t = (phase + i * 0.5) % 1;
        plantFoot(foot, t < stance, (stance / 2 - t) * v * period);
      });
    } else feet.forEach((f) => (f.planted = false));
  }
  root.scale.setScalar(0.97 + (index % 5) * 0.016);
  return { root, pose, bones, names, mesh, feet };
}

import * as T from 'three';

// Distance per second, cycle duration, fraction of the cycle spent on the ground,
// ankle clearance at recovery, and forward lean for each authored gait.
export const gaits = {
  walk: [1.25, 1.06, 0.59, 0.105, 0.035],
  brisk: [1.8, 0.85, 0.51, 0.14, 0.06],
  jog: [2.45, 0.74, 0.4, 0.22, 0.1],
  run: [3.6, 0.68, 0.34, 0.29, 0.16],
  sprint: [5.6, 0.56, 0.25, 0.36, 0.23],
  celebrateRun: [3.6, 0.68, 0.34, 0.29, 0.14],
} as const;
export type Gait = keyof typeof gaits;
export function gaitFor(speed: number): Gait {
  return speed < 1.52
    ? 'walk'
    : speed < 2.02
      ? 'brisk'
      : speed < 3.12
        ? 'jog'
        : speed < 4.65
          ? 'run'
          : 'sprint';
}
// Pose landmarks: heel contact, loading, support, heel release, recovery, swing, extension.
const key = [0, 0.12, 0.3, 0.48, 0.61, 0.78, 0.91, 1];
function sample(t: number, values: number[]) {
  const i = Math.max(0, Math.min(key.length - 2, key.findIndex((k, j) => j > 0 && k >= t) - 1));
  const u = T.MathUtils.smoothstep(t, key[i], key[i + 1]);
  return T.MathUtils.lerp(values[i], values[i + 1], u);
}
export function gaitClip(name: Gait) {
  const [velocity, period, stance, clearance, lean] = gaits[name],
    frames = 64,
    tracks: T.KeyframeTrack[] = [];
  const cycles = name === 'celebrateRun' ? 3 : 1;
  const times = Array.from({ length: frames * cycles + 1 }, (_, i) => (period * i) / frames);
  const add = (bone: string, fn: (t: number) => number[]) => {
    const values = times.flatMap((_, i) => {
      const [x, y, z] = fn(i / frames);
      return new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')).toArray();
    });
    tracks.push(new T.QuaternionKeyframeTrack(bone + '.quaternion', times, values));
  };
  const twist = (u: number) => sample(u % 1, [1, 0.75, -0.15, -1, -0.75, 0.1, 0.85, 1]);
  const height = (t: number) =>
    0.867 -
    (velocity > 3 ? 0.026 : 0) +
    sample((t % 0.5) * 2, [0, -0.026, -0.036, -0.016, 0.008, 0.018, 0.007, 0]);
  tracks.push(
    new T.VectorKeyframeTrack(
      'pelvis.position',
      times,
      times.flatMap((_, i) => [0.015 * twist(i / frames), height(i / frames), 0]),
    ),
  );
  add('pelvis', (t) => [0, twist(t) * 0.065, twist(t) * 0.018]);
  add('spine', (t) => [lean, -twist(t) * 0.16, -twist(t) * 0.039]);
  add('head', (t) => [-lean * 0.8, twist(t) * 0.09, 0.01 * twist(t)]);
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const leg = (t: number) => {
      const u = (t + (s < 0 ? 0.5 : 0)) % 1,
        swing = Math.max(0, (u - stance) / (1 - stance));
      const span = velocity * period * stance;
      const forward =
        u < stance
          ? (stance / 2 - u) * velocity * period
          : span * sample(swing, [-0.5, -0.58, -0.47, -0.15, 0.16, 0.45, 0.54, 0.5]);
      const up = clearance * sample(swing, [0, 0.36, 0.88, 1, 0.74, 0.34, 0.09, 0]);
      const drop = height(t) - 0.01 - 0.105 - up;
      const knee = 2 * Math.acos(Math.min(0.997, Math.hypot(forward, drop) / 0.818));
      const hip = -Math.atan2(forward, drop) - knee / 2 + 0.044;
      return [
        hip,
        knee - 0.088,
        -hip -
          knee +
          0.088 +
          (u < stance
            ? sample(u / stance, [-0.14, -0.08, 0, 0, 0, 0.02, 0.11, 0.2])
            : sample(swing, [0.2, 0.35, 0.48, 0.34, 0.17, 0, -0.12, -0.14])),
      ];
    };
    for (const [i, b] of ['hip', 'knee', 'ankle'].entries()) add(b + side, (t) => [leg(t)[i], 0, 0]);
    const arm = (t: number) =>
      sample((t + (s < 0 ? 0.5 : 0)) % 1, [0.52, 0.42, 0.04, -0.56, -0.62, -0.18, 0.32, 0.52]);
    const punch = (t: number) =>
      name === 'celebrateRun' && s < 0 ? sample(t / cycles, [0, 0.04, 0.35, 1, 0.78, 0.16, 0, 0]) : 0;
    add('arm' + side, (t) => [
      T.MathUtils.lerp(arm(t) * (velocity < 2 ? 0.72 : 1.2), -2.24, punch(t)),
      s * 0.065,
      s * (0.09 + 0.32 * punch(t)),
    ]);
    add('elbow' + side, (t) => [-(velocity < 2 ? 0.33 : 1.12) + arm(t) * 0.36, 0, 0]);
  }
  return new T.AnimationClip(name, period * cycles, tracks);
}

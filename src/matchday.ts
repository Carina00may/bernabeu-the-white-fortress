import type { Point } from './tour/layout';
export const entranceRoute: Point[] = [
  [-84, 2.64, 3],
  [-81, 2.64, 1],
  [-77, 2.64, 0],
  [-70, 2.5, 0],
  [-55, 2.18, 0],
  [-44, 1.95, 0],
  [-36, 1.84, 0],
  [-32, 1.84, 0],
];
export const spectatorRoute: Point[] = [
  [-100, 0.96, -32],
  [-90, 0.96, -32],
  [-90, 0.96, 34],
  [-90, 45.2, 34],
  [-95.7, 45.2, 32],
];
type Signals = {
  admission: { ticket: string };
  seat: { ticket: string; instance: number };
  entry: {};
  warmup: {};
  kickoff: {};
  bench: { side: 'home' | 'away' };
  score: { home: number; away: number };
  goal: { side: 'home' | 'away' };
  flags: { sector: number };
  tifo: { sector: number };
  cheer: { origin: Point; intensity: number };
  halftime: {};
  fulltime: {};
  exit: { ticket: string };
  penalty: { side: 'home' | 'away' };
};
const bus = new EventTarget();
export const matchday = {
  on<K extends keyof Signals>(type: K, handler: (value: Signals[K]) => void) {
    const listener = (e: Event) => handler((e as CustomEvent<Signals[K]>).detail);
    bus.addEventListener(type, listener);
    return () => bus.removeEventListener(type, listener);
  },
  emit<K extends keyof Signals>(type: K, value: Signals[K]) {
    bus.dispatchEvent(new CustomEvent(type, { detail: value }));
  },
};

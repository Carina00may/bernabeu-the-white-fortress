import * as T from "three";

const params = new URLSearchParams(location.search);
export const captureMode = params.get("capture") === "1";
export type Pose = {
  position: [number, number, number];
  aim: [number, number, number];
  fov: number;
};
function dimensions() {
  const dimension = (key: string, fallback: number) =>
    T.MathUtils.clamp(
      Math.round(Number(params.get(key)) || fallback),
      240,
      4096,
    );
  return [dimension("width", 1920), dimension("height", 1080)] as const;
}
const outputSize = dimensions();
export const captureDimensions = () => outputSize;
export function installCapture(
  step: (pose?: Pose) => void,
  warm: () => Promise<unknown>,
  visit: (stop: string, pose?: Pose) => void,
  entrance: () => void,
) {
  function exit() {
    const url = new URL(location.href);
    for (const k of ["capture", "width", "height", "seed"])
      url.searchParams.delete(k);
    location.replace(url.href);
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") exit();
  });
  Object.defineProperty(window, "stadiumCapture", {
    value: { step, warm, visit, entrance, exit, fps: 30 },
  });
}

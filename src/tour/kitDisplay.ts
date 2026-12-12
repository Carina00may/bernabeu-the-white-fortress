import * as T from 'three';

// Reuse the actual exhibit mesh and its current print in a small product studio.
// The inspection camera stays in its room so walking and room audio resume in place.
export function kitDisplay(scene: T.Scene, camera: T.PerspectiveCamera) {
  const studio = new T.Group(),
    turntable = new T.Group(),
    layer = 4;
  studio.add(turntable);
  studio.visible = false;
  scene.add(studio);
  const backdrop = document.createElement('canvas');
  backdrop.width = backdrop.height = 512;
  const ctx = backdrop.getContext('2d')!;
  const gradient = ctx.createRadialGradient(229, 205, 10, 260, 250, 324);
  gradient.addColorStop(0, '#455361');
  gradient.addColorStop(0.65, '#293541');
  gradient.addColorStop(1, '#17222e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const map = new T.CanvasTexture(backdrop);
  map.colorSpace = T.SRGBColorSpace;
  const sweep = new T.Mesh(
    new T.PlaneGeometry(6, 4),
    new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }),
  );
  sweep.position.z = -1.4;
  studio.add(sweep);
  // Padded mount inside the shirt, with a slender pin beneath the hem.
  const pin = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.011, 0.75, 24),
    new T.MeshStandardMaterial({ color: 0x776a55, roughness: 0.55, metalness: 0.45 }),
  );
  pin.position.y = -0.59;
  turntable.add(pin);
  const insert = new T.Mesh(
    new T.SphereGeometry(1, 48, 24),
    new T.MeshStandardMaterial({ color: 0x25232b, roughness: 1 }),
  );
  insert.scale.set(0.124, 0.039, 0.036);
  insert.position.y = 0.265;
  turntable.add(insert);
  const sky = new T.HemisphereLight(0xfff4e6, 0xa0adc7, 1.2);
  studio.add(sky);
  const key = new T.DirectionalLight(0xfff1d9, 2.5);
  key.position.set(-1.2, 1.6, 1.25);
  const rim = new T.DirectionalLight(0xd8e6ff, 2);
  rim.position.set(0.9, 0.8, -0.9);
  for (const lamp of [key, rim]) {
    studio.add(lamp, lamp.target);
  }
  studio.traverse((o) => o.layers.set(layer));
  let copy: T.Mesh | undefined,
    previousMask = 1;
  function show(object: T.Object3D, center: T.Vector3) {
    if (!studio.visible) previousMask = camera.layers.mask;
    if (copy) turntable.remove(copy);
    copy = (object.getObjectByName('fabric-body') as T.Mesh).clone();
    copy.layers.set(layer);
    turntable.add(copy);
    studio.position.copy(center);
    studio.visible = true;
    camera.layers.set(layer);
  }
  function hide() {
    if (!studio.visible) return;
    studio.visible = false;
    camera.layers.mask = previousMask;
    if (copy) turntable.remove(copy);
    copy = undefined;
  }
  return {
    show,
    hide,
    get active() {
      return studio.visible;
    },
    rotate: (angle: number) => {
      turntable.rotation.y = angle;
    },
  };
}

import * as T from 'three';
function woven() {
  const art = document.createElement('canvas');
  art.width = 512;
  art.height = 80;
  const c = art.getContext('2d')!;
  c.fillStyle = '#eae6da';
  c.fillRect(0, 0, 512, 80);
  for (const off of [0, 422])
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 1 ? '#bd9f66' : '#283950';
      c.fillRect(off + i * 32, 0, 16, 80);
    }
  c.fillStyle = '#2c3a4b';
  c.textAlign = 'center';
  c.font = 'bold 31px Georgia';
  c.fillText('HALA MADRID', 256, 52);
  c.fillStyle = '#baa77e';
  c.fillRect(0, 4, 512, 3);
  c.fillRect(0, 73, 512, 3);
  const map = new T.CanvasTexture(art);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.96 });
}
let yarn: T.MeshStandardMaterial;
export function scarf() {
  yarn ??= woven();
  return new T.Mesh(new T.PlaneGeometry(1, 0.15, 14, 2), yarn);
}
export function fanProp(camera: T.Camera) {
  const root = new T.Group();
  camera.add(root);
  const cloth = scarf();
  cloth.scale.set(0.77, 0.68, 0.72);
  root.add(cloth);
  const flag = new T.Group(),
    pole = new T.Mesh(
      new T.CylinderGeometry(0.006, 0.006, 0.62, 6),
      new T.MeshBasicMaterial({ color: '#aa9271' }),
    );
  flag.add(pole);
  const banner = scarf();
  banner.scale.set(0.42, 1.65, 0.4);
  banner.position.set(0.205, 0.18, 0);
  flag.add(banner);
  root.add(flag);
  const phone = new T.Mesh(
    new T.BoxGeometry(0.086, 0.16, 0.015),
    new T.MeshStandardMaterial({ color: '#203244', roughness: 0.38 }),
  );
  const glow = new T.Mesh(
    new T.PlaneGeometry(0.076, 0.14),
    new T.MeshBasicMaterial({ color: '#fff6da', toneMapped: false }),
  );
  glow.position.z = 0.009;
  phone.add(glow);
  root.add(phone);
  let type = '',
    elapsed = 0;
  function show(k: string) {
    type = k;
    elapsed = 0;
    root.visible = k !== '';
    cloth.visible = k === 'scarf';
    flag.visible = k === 'flag';
    phone.visible = k === 'phone';
  }
  function tick(dt: number) {
    if (!root.visible) return;
    elapsed += dt;
    if (elapsed > 3.3) {
      show('');
      return;
    }
    const up = Math.min(1, elapsed * 3, (3.3 - elapsed) * 3),
      wave = Math.sin(elapsed * 4.4);
    root.position.set(type === 'scarf' ? 0 : 0.26, -0.46 + up * 0.21, -0.64);
    root.rotation.z = wave * (type === 'flag' ? 0.33 : 0.055);
    const mesh = type === 'flag' ? banner : cloth,
      a = mesh.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        amp = type === 'flag' ? x + 0.5 : 1 - Math.abs(x) * 1.6;
      a.setZ(i, 0.064 * amp * Math.sin(x * 8 - elapsed * 4));
    }
    a.needsUpdate = true;
  }
  show('');
  return { show, tick };
}

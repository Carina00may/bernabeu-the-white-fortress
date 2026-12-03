import * as T from 'three';
import { stadiumArt } from '../tour/objects';
const themes = ['THE WHITE FORTRESS', 'KINGS OF EUROPE', 'MADRID, OUR HOME'];
function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  draw(a.getContext('2d')!);
  const tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function supporterAtlas() {
  return texture(1024, 512, (c) => {
    const skin = ['#d2a47f', '#aa795a', '#996949', '#edbea0'],
      tops = ['#ede9df', '#f8f5ed', '#dddfe5', '#34415b', '#8992a0', '#b7a594', '#eff0ec', '#657388'];
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(i * 128, row * 128);
        const stroke = (color: string, w: number, pts: number[][]) => {
          c.strokeStyle = color;
          c.lineWidth = w;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.beginPath();
          pts.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)));
          c.stroke();
        };
        const col = tops[i],
          s = skin[i % 4],
          raised = row >= 2,
          base = (row % 2) * 4;
        stroke('#323a45', 12, [
          [54, 79],
          [49, 99],
          [47, 124],
        ]);
        stroke('#3a414a', 12, [
          [69, 79],
          [77, 100],
          [76, 124],
        ]);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(48, 47 + base);
        c.quadraticCurveTo(63, 40 + base, 78, 48 + base);
        c.lineTo(75, 84);
        c.quadraticCurveTo(62, 89, 52, 83);
        c.fill();
        for (const sign of [-1, 1]) {
          const x = 64 + sign * 13,
            y = 50 + base,
            ex = 64 + sign * (raised ? 27 : 19),
            ey = raised ? 40 + base : 66,
            fx = 64 + sign * (raised ? 31 : 9),
            fy = raised ? 23 + base : 75;
          stroke(s, 6, [
            [x, y],
            [ex, ey],
            [fx, fy],
          ]);
          stroke(col, 10, [
            [x, y],
            [x + (ex - x) * 0.6, y + (ey - y) * 0.6],
          ]);
        }
        c.fillStyle = s;
        c.fillRect(59, 39 + base, 10, 10);
        c.beginPath();
        c.ellipse(64, 34 + base, 9, 12, 0, 0, 7);
        c.fill();
        c.fillStyle = ['#41362e', '#312b27', '#262627', '#735941'][i % 4];
        c.beginPath();
        c.ellipse(64, 29 + base, 9.2, 7.2, 0, Math.PI, Math.PI * 2 + 0.28);
        c.fill();
        if (raised) {
          stroke(i % 3 ? '#eeebe1' : '#ac9766', 5, [
            [31, 21 + base],
            [63, 24 + base],
            [96, 21 + base],
          ]);
        } else {
          stroke('#cfc9b7', 3, [
            [57, 47 + base],
            [59, 63 + base],
          ]);
          stroke('#d8d6cc', 3, [
            [71, 47 + base],
            [69, 61 + base],
          ]);
        }
        c.restore();
      }
  });
}
export function stands(seats: number[]) {
  const group = new T.Group(),
    map = supporterAtlas(),
    geom = new T.InstancedBufferGeometry();
  const plane = new T.PlaneGeometry(1.9, 1.82);
  geom.index = plane.index;
  geom.setAttribute('position', plane.attributes.position);
  geom.setAttribute('uv', plane.attributes.uv);
  const loc: number[] = [],
    seeds: number[] = [],
    n = seats.length / 5;
  let rand = 4231;
  const random = () => (rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0) / 4294967296;
  const grid = new Map<string, number[]>();
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const i of order) {
    const j = i * 5;
    const cell = Math.floor(seats[j] / 5) + ',' + Math.floor(seats[j + 2] / 5);
    if (!grid.has(cell)) grid.set(cell, []);
    grid.get(cell)!.push(loc.length / 3);
    loc.push(seats[j], seats[j + 1], seats[j + 2]);
    seeds.push(random(), random(), random());
  }
  geom.setAttribute('seat', new T.InstancedBufferAttribute(new Float32Array(loc), 3));
  geom.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 3));
  const un = { atlas: { value: map }, time: { value: 0 }, energy: { value: 0 }, phones: { value: 0 } };
  const crowd = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      uniforms: un,
      side: T.DoubleSide,
      vertexShader: `
    attribute vec3 seat, seed; uniform float time,energy; varying vec2 coord; varying float lamp; varying vec2 local;
    void main(){vec3 toEye=cameraPosition-seat; vec3 right=normalize(vec3(toEye.z,0.,-toEye.x)+vec3(.0001,0.,0.));
      float pulse=sin(time*(1.7+seed.x)+seed.y*42.);
      float up=smoothstep(.03,.28,energy-seed.z+.09*sin(seat.z*.06-time*.75));
      vec3 p=seat+right*(position.x*(.79+.15*seed.y)+pulse*.025*uv.y);
      p.y+=.29+(.74+.26*up)*(position.y+.91)+up*.05*pulse;
      float row=step(.66,pulse)+2.*step(.5,up);
      coord=(vec2(floor(seed.y*7.99),3.-row)+uv)/vec2(8.,4.);
      local=uv;lamp=step(.935,seed.x)*(.65+.35*pulse);
      gl_Position=length(toEye-vec3(0.,1.,0.))<6.3?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `
    uniform sampler2D atlas;uniform float phones;varying vec2 coord;varying vec2 local;varying float lamp;
    void main(){vec4 c=texture2D(atlas,coord);if(c.a<.52)discard;
      gl_FragColor=vec4(c.rgb*.84+vec3(phones*lamp*(1.-smoothstep(.015,.045,length(local-vec2(.55,.53))))*3.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  crowd.frustumCulled = false;
  group.add(crowd);
  const arts = themes.map((name, i) =>
    texture(1536, 640, (c) => {
      const W = 1536,
        H = 640,
        bg = ['#e9e6da', '#172b4a', '#dae1df'][i],
        ink = i === 1 ? '#e5d4ac' : '#233b54';
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.save();
      c.globalAlpha = 0.16;
      for (let j = -600; j < W; j += 82) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(j, 0);
        c.lineTo(j + 34, 0);
        c.lineTo(j + 530, H);
        c.lineTo(j + 380, H);
        c.fill();
      }
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.strokeRect(23, 22, W - 46, H - 44);
      c.strokeRect(35, 35, W - 70, H - 70);
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = 'bold 22px sans-serif';
      c.fillText('M A D R I D     /     E S P A Ñ A', 768, 86);
      if (i === 0) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(565, 174);
        for (let j = 0; j < 6; j++) {
          const x = 565 + j * 68;
          c.lineTo(x, 139);
          c.lineTo(x + 36, 139);
          c.lineTo(x + 36, 169);
          c.lineTo(x + 68, 169);
        }
        c.lineTo(953, 260);
        c.quadraticCurveTo(770, 353, 582, 261);
        c.closePath();
        c.fill();
        stadiumArt(c, 579, 147, 367, 156);
      }
      if (i === 1) {
        c.fillStyle = '#c8a96e';
        c.beginPath();
        c.moveTo(607, 156);
        c.lineTo(688, 205);
        c.lineTo(768, 108);
        c.lineTo(848, 205);
        c.lineTo(929, 156);
        c.lineTo(894, 273);
        c.lineTo(642, 273);
        c.fill();
        c.fillRect(650, 287, 236, 10);
      }
      if (i === 2) {
        for (let j = 0; j < 27; j++) {
          const h = 22 + 54 * Math.abs(Math.sin(j * 9));
          c.fillRect(520 + j * 18, 281 - h, 17, h);
          if (j % 7 === 0) c.fillRect(524 + j * 18, 158, 7, 123);
        }
      }
      c.fillStyle = ink;
      c.font = 'bold 100px Georgia';
      c.fillText(name, 768, 438, 1410);
      c.fillRect(648, 473, 240, 3);
      c.font = '27px Georgia';
      c.fillText('S A N T I A G O    B E R N A B É U', 768, 550);
    }),
  );
  const cloth = new T.PlaneGeometry(1, 1, 55, 26),
    mat = new T.MeshBasicMaterial({ map: arts[0], side: T.DoubleSide, color: '#dddcd8' });
  const banner = new T.Mesh(cloth, mat);
  banner.position.set(0, 33.8, 97);
  banner.rotation.y = Math.PI;
  group.add(banner);
  banner.frustumCulled = false;
  const flags: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  for (let i = 0; i < 32; i++) {
    const j = i * 5 * Math.floor(n / 32),
      x = seats[j],
      y = seats[j + 1],
      z = seats[j + 2];
    const f = new T.Mesh(
      new T.PlaneGeometry(2.4, 1.48, 8, 3),
      new T.MeshBasicMaterial({ color: i % 3 ? '#ebe7db' : '#35436a', side: T.DoubleSide }),
    );
    f.geometry.translate(1.2, 0, 0);
    f.position.set(x, y + 3, z);
    f.rotation.y = Math.atan2(-x, -z);
    group.add(f);
    flags.push(f);
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.025, 0.025, 3.1, 5),
      new T.MeshBasicMaterial({ color: '#918b7d' }),
    );
    pole.position.set(x, y + 1.9, z);
    f.userData.pole = pole;
    group.add(pole);
  }
  function update(t: number, fill: number, energy: number, unroll: number, theme: number, special: boolean) {
    geom.instanceCount = Math.floor(n * fill);
    un.time.value = t;
    un.energy.value = energy;
    un.phones.value = special ? energy : 0;
    banner.visible = unroll > 0.003 && fill > 0.1;
    mat.map = arts[theme];
    if (banner.visible) {
      mat.map.repeat.y = unroll;
      mat.map.offset.y = 1 - unroll;
      const a = cloth.attributes.position,
        uv = cloth.attributes.uv;
      for (let j = 0; j < a.count; j++) {
        const u = uv.getX(j),
          v = (1 - uv.getY(j)) * unroll;
        a.setXYZ(
          j,
          (u - 0.5) * 63,
          -v * 23 + 0.32 * Math.sin(u * 20 + t) * v,
          v * 25 + 0.58 * Math.sin(u * 32 + t * 1.5) * v,
        );
      }
      a.needsUpdate = true;
    }
    flags.forEach((f, i) => {
      f.visible = f.userData.pole.visible = fill > (i + 0.5) / 32;
      if (!f.visible) return;
      const a = f.geometry.attributes.position;
      for (let k = 0; k < a.count; k++) {
        const x = a.getX(k);
        a.setZ(k, x * (0.17 + 0.08 * energy) * Math.sin(2.8 * x - t * 3 + i));
      }
      a.needsUpdate = true;
    });
  }
  function near(eye: T.Vector3, fill: number) {
    const cx = Math.floor(eye.x / 5),
      cz = Math.floor(eye.z / 5),
      list: { x: number; y: number; z: number; d: number }[] = [];
    for (let x = cx - 1; x <= cx + 1; x++)
      for (let z = cz - 1; z <= cz + 1; z++)
        for (const i of grid.get(x + ',' + z) ?? []) {
          if (i >= n * fill) continue;
          const k = i * 3,
            dx = loc[k] - eye.x,
            dy = loc[k + 1] + 1 - eye.y,
            dz = loc[k + 2] - eye.z,
            d = dx * dx + dy * dy + dz * dz;
          if (d < 6.3 ** 2 && d > 4.2 ** 2)
            list.push({ x: loc[k], y: loc[k + 1], z: loc[k + 2], d });
        }
    return list.sort((a, b) => a.d - b.d);
  }
  return { group, update, near };
}

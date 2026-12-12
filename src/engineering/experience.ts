import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { buildBowl } from '../bowl';
import type { buildShell } from '../shell';
import { bay, machinery, venueLayouts } from './model';
import { stops } from '../tour/layout';
import './panel.css';
type Bowl = ReturnType<typeof buildBowl>;
type Shell = ReturnType<typeof buildShell>;
const clamp = T.MathUtils.clamp,
  smooth = T.MathUtils.smoothstep;
type Venue = 'football' | 'concert' | 'basket' | 'expo';
type Tab = 'grass' | 'roof' | 'section' | 'venue';
const lenses = {
  grass: [
    [30, 49, 49],
    [-6, -2, -9],
  ],
  roof: [
    [110, 136, 132],
    [0, 48, 0],
  ],
  detail: [
    [16, 66, -24],
    [0, 56, -56],
  ],
  underground: [
    [bay - 10, -8.6, 45],
    [bay, -10, 20],
  ],
  section: [
    [202, 85, 119],
    [-8, 16, 0],
  ],
  venue: [
    [23, 43, 53],
    [0, 0, -4],
  ],
  basket: [
    [18, 14, 26],
    [0, 2, 0],
  ],
  exploded: [
    [271, 154, 228],
    [-12, 83, 2],
  ],
} as const;
export function engineering(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  bowl: Bowl,
  shell: Shell,
  hooks: {
    section: (on: boolean) => void;
    photo: () => void;
    leave: () => void;
    roof: () => number;
    setRoof: (v: number) => void;
  },
) {
  const camera = new T.PerspectiveCamera(45, 1, 0.12, 3200),
    orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enabled = false;
  orbit.enableDamping = true;
  orbit.minDistance = 3;
  orbit.maxDistance = 500;
  const plant = machinery(bowl.grass),
    venues = venueLayouts(),
    root = new T.Group();
  const deck = new T.Group(),
    tiles = new T.InstancedMesh(
      new T.BoxGeometry(82 / 12 - 0.025, 0.19, 118 / 16 - 0.025),
      new T.MeshStandardMaterial({ color: 0x687780, roughness: 0.84 }),
      192,
    );
  deck.add(tiles);
  const tilePose = new T.Matrix4();
  let priorCover = -1;
  const reveal = new T.Plane(new T.Vector3(0, -1, 0), 30);
  for (const venue of Object.values(venues))
    venue.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material = o.material.clone();
        o.material.clippingPlanes = [reveal];
      }
    });

  root.add(plant.group, ...Object.values(venues), deck);
  scene.add(root);
  root.visible = false;
  const studio = new T.Mesh(
    new T.SphereGeometry(1100, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying float h;void main(){h=position.y/1100.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.095,.128,.16),vec3(.39,.47,.52),smoothstep(-.65,.38,h)),1.);}',
    }),
  );
  root.add(studio);
  studio.renderOrder = -2;
  const layers = [
    ...shell.group.children.map((obj) => ({
      obj,
      offset:
        obj.name === 'Fachada'
          ? 85
          : obj.name === 'Cubierta fija'
            ? 116
            : obj.name === 'Cubierta retráctil'
              ? 146
              : 85,
    })),
    ...bowl.terraceGroups.map((obj, i) => ({ obj, offset: 8 + i * 17 })),
    { obj: bowl.screenAssembly, offset: 65 },
    { obj: plant.track, offset: -4 },
    { obj: plant.rack, offset: -15 },
  ];
  const home = layers.map((l) => l.obj.position.clone());
  let active = false,
    tab: Tab = 'grass',
    p = 0,
    target = 0,
    roof = 0,
    roofTarget = 0,
    savedRoof = 0,
    split = 0,
    splitTarget = 0,
    cut = 'none',
    venue: Venue = 'football',
    assembly = 0,
    lights = true,
    level = 1;
  let descent = false;
  let lens: keyof typeof lenses = 'grass',
    transition = 0,
    facade = true,
    canopy = true,
    detail = '';
  const dest = new T.Vector3(),
    focus = new T.Vector3(),
    from = new T.Vector3(),
    lookFrom = new T.Vector3();
  const pane = document.createElement('aside');
  pane.id = 'engineering';
  pane.hidden = true;
  document.querySelector('main')!.append(pane);
  const button = (cmd: string, label: string) => '<button data-eng="' + cmd + '">' + label + '</button>';
  const range = (id: string, v: number, label: string) =>
    '<label>' +
    label +
    '<input aria-label="' +
    label +
    '" id="' +
    id +
    '" type="range" min="0" max="1000" value="' +
    Math.round(v * 1000) +
    '"></label>';
  const sections = { grass: '草坪系统', roof: '活动屋顶', section: '建筑剖解', venue: '场馆转换' };
  const venueNames = { football: '足球比赛', concert: '音乐会', basket: '篮球赛事', expo: '大型展览' };
  function view(v: keyof typeof lenses) {
    descent = v === 'underground' && lens !== 'underground';
    lens = v;
    const [pos, aim] = lenses[v];
    dest.fromArray(pos);
    focus.fromArray(aim);
    if (v === 'underground') {
      dest.y = -4.6 * level + 1.68;
      focus.y = dest.y - 0.85;
    }
    from.copy(camera.position);
    lookFrom.copy(orbit.target);
    transition = 1;
    orbit.enablePan = v !== 'underground';
    orbit.minDistance = v === 'underground' ? 2 : 4;
  }
  function draw() {
    let body = '';
    if (tab === 'grass')
      body =
        range('trayProgress', p, '收纳行程') +
        '<div>' +
        button('store', '收纳') +
        button('restore', '恢复') +
        button('pause', '暂停') +
        '</div><div>' +
        button('field', '场内观察') +
        button('down', '乘梯至养护层') +
        '</div>';
    if (tab === 'grass' && lens === 'underground')
      body +=
        '<label>养护层<select id="engLevel">' +
        Array.from(
          { length: 6 },
          (_, i) =>
            '<option value="' +
            (i + 1) +
            '" ' +
            (level === i + 1 ? 'selected' : '') +
            '>B' +
            (i + 1) +
            '</option>',
        ) +
        '</select></label><div>' +
        button('light', lights ? '关闭生长灯' : '开启生长灯') +
        '</div><p>虚拟检修廊 · 环境示意 21 °C / 65% RH</p>';
    if (tab === 'roof')
      body =
        range('roofProgress', roof, '闭合行程') +
        '<div>' +
        button('openRoof', '开启') +
        button('closeRoof', '闭合') +
        button('pause', '暂停') +
        '</div><div>' +
        button('roofView', '俯瞰') +
        button('roofDetail', '桁架近景') +
        '</div>';
    if (tab === 'section')
      body =
        '<label>切面<select id="cutAxis">' +
        [
          ['none', '完整建筑'],
          ['x', '纵向'],
          ['z', '横向'],
          ['floor', '中层楼面'],
          ['base', '地面层'],
        ]
          .map(
            ([v, n]) => '<option value="' + v + '" ' + (cut === v ? 'selected' : '') + '>' + n + '</option>',
          )
          .join('') +
        '</select></label>' +
        range('split', split, '结构分离') +
        '<div>' +
        button('facade', facade ? '隐藏外壳' : '显示外壳') +
        button('canopy', canopy ? '隐藏屋顶' : '显示屋顶') +
        '</div><label>房间定位<select id="engRoom"><option value="">选择房间</option>' +
        stops
          .filter((s) => ['suite', 'locker', 'cups', 'shop'].includes(s.id))
          .map((s) => '<option value="' + s.id + '">' + s.name + '</option>')
          .join('') +
        '</select></label><p>' +
        (detail || '点击模型查看构件用途。') +
        '</p>';
    if (tab === 'venue')
      body =
        '<div>' +
        Object.entries(venueNames)
          .map(([v, n]) => button(v, n))
          .join('') +
        '</div><p>活动布局将在六块草坪入库、地板就位后装配。</p>';
    pane.innerHTML =
      '<small>ENGINEERING EXPERIENCE</small><h2>建筑工程探索</h2><nav>' +
      Object.entries(sections)
        .map(([k, n]) => '<button data-eng="' + k + '" aria-pressed="' + (k === tab) + '">' + n + '</button>')
        .join('') +
      '</nav><section>' +
      body +
      '</section><output></output><footer>' +
      button('reset', '复位') +
      button('photo', '摄影') +
      button('exit', '结束探索') +
      '</footer>';
  }
  function reset() {
    target = p = assembly = split = splitTarget = 0;
    roof = roofTarget = 0;
    venue = 'football';
    cut = 'none';
    facade = canopy = lights = true;
    level = 1;
    detail = '';
    plant.light(true);
  }
  function enter() {
    if (active) return;
    active = true;
    savedRoof = hooks.roof();
    reset();
    roof = roofTarget = savedRoof;
    tab = 'grass';
    orbit.enabled = true;
    camera.position.fromArray(lenses.grass[0]);
    orbit.target.fromArray(lenses.grass[1]);
    view('grass');
    root.visible = true;
    pane.hidden = false;
    document.querySelector('[data-nav].sel')?.classList.remove('sel');
    document.body.classList.add('engineering');
    draw();
  }
  function leave() {
    if (!active) return;
    active = false;
    rooms = false;
    orbit.enabled = false;
    root.visible = false;
    pane.hidden = true;
    document.body.classList.remove('engineering', 'engPhoto');
    const sky = scene.getObjectByName('Atmosphere');
    if (sky) sky.visible = true;
    renderer.localClippingEnabled = false;
    renderer.clippingPlanes = [];
    layers.forEach((l, i) => l.obj.position.copy(home[i]));
    shell.group.children.forEach((o) => (o.visible = true));
    bowl.grass.visible = bowl.slab.visible = true;
    bowl.pitchKit.forEach((o) => (o.visible = true));
    hooks.section(false);
    hooks.setRoof(savedRoof);
    renderer.shadowMap.needsUpdate = true;
    hooks.leave();
  }
  function switchTab(t: Tab) {
    tab = t;
    cut = 'none';
    detail = '';
    split = splitTarget = 0;
    facade = canopy = true;
    view(t === 'roof' ? 'roof' : t === 'section' ? 'section' : t === 'venue' ? 'venue' : 'grass');
    draw();
  }
  pane.onclick = (e) => {
    const k = (e.target as HTMLElement).closest('button')?.dataset.eng;
    if (!k) return;
    if (k in sections) {
      switchTab(k as Tab);
      return;
    }
    if (k in venueNames) {
      venue = k as Venue;
      target = venue === 'football' ? 0 : 1;
      view(venue === 'basket' ? 'basket' : 'venue');
    }
    switch (k) {
      case 'store':
        target = 1;
        break;
      case 'restore':
        venue = 'football';
        target = 0;
        break;
      case 'pause':
        if (tab === 'roof') roofTarget = roof;
        else target = p;
        break;
      case 'openRoof':
        roofTarget = 0;
        break;
      case 'closeRoof':
        roofTarget = 1;
        break;
      case 'roofView':
        view('roof');
        break;
      case 'roofDetail':
        view('detail');
        break;
      case 'down':
        view('underground');
        break;
      case 'field':
        view('grass');
        break;
      case 'light':
        lights = !lights;
        plant.light(lights);
        break;
      case 'facade':
        facade = !facade;
        break;
      case 'canopy':
        canopy = !canopy;
        break;
      case 'reset':
        reset();
        switchTab('grass');
        break;
      case 'exit':
        leave();
        return;
      case 'photo':
        document.body.classList.add('engPhoto');
        hooks.photo();
        return;
    }
    draw();
  };
  pane.oninput = (e) => {
    const el = e.target as HTMLInputElement,
      v = Number(el.value) / 1000;
    if (el.id === 'trayProgress') {
      venue = 'football';
      assembly = 0;
      p = target = v;
    }
    if (el.id === 'roofProgress') roof = roofTarget = v;
    if (el.id === 'split') {
      splitTarget = v;
      if (lens !== 'exploded') view('exploded');
    }
    if (el.id === 'engLevel') {
      level = Number(el.value);
      view('underground');
    }
    if (el.id === 'cutAxis') {
      cut = el.value;
      view('section');
    }
    if (el.id === 'engRoom') {
      const room = stops.find((s) => s.id === el.value);
      if (room) {
        cut = 'none';
        split = splitTarget = 0;
        facade = canopy = false;
        view('section');
        dest.fromArray(room.pos);
        focus.fromArray(room.aim);
        detail = room.name;
        draw();
      }
    }
  };
  const ray = new T.Raycaster();
  renderer.domElement.addEventListener('click', (e) => {
    if (!active || tab !== 'section') return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height),
      camera,
    );
    const hit = ray.intersectObjects([shell.group, bowl.group, plant.group], true).find((v) => {
      let o: T.Object3D | null = v.object;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return renderer.clippingPlanes.every((p) => p.distanceToPoint(v.point) >= 0);
    });
    if (!hit) return;
    let o: T.Object3D | null = hit.object;
    detail = '看台结构 · 为座席及公共通道提供支承。';
    while (o) {
      if (o.name === 'Fachada') detail = '金属百叶 · 构成连续的银色建筑外壳。';
      if (o.name.includes('Cubierta')) detail = '屋盖 · 桁架跨越看台并支承覆盖构件。';
      if (o === plant.group) detail = '草坪系统 · 托盘沿轨道进入分层养护库。';
      if (bowl.terraceGroups.includes(o as T.Group))
        detail = o.name + ' · 混凝土阶面支承座椅，后侧通廊连接出入口。';
      if (o === bowl.screenAssembly) detail = '环形大屏 · 在看台上方显示比赛信息。';
      o = o.parent;
    }
    draw();
  });
  const advance = (v: number, t: number, step: number) =>
    v + Math.sign(t - v) * Math.min(Math.abs(t - v), step);
  const planes = {
    x: new T.Plane(new T.Vector3(-1, 0, 0), 0),
    z: new T.Plane(new T.Vector3(0, 0, -1), 0),
    floor: new T.Plane(new T.Vector3(0, -1, 0), 27),
    base: new T.Plane(new T.Vector3(0, -1, 0), 6),
  };
  let rigTime=0;
  let displayed: Venue = 'football',
    rooms = false;
  function tick(dt: number) {
    if (!active) return;
    if (assembly === 0) displayed = venue;
    const showing = displayed !== 'football' && displayed !== venue;
    assembly = advance(assembly, showing || p < 1 || venue === 'football' ? 0 : 1, dt * 0.65);
    if (assembly === 0) displayed = venue;
    if (!showing || assembly === 0) p = advance(p, target, dt / 40);
    roof = advance(roof, roofTarget, dt / 8);
    if(Math.abs(split-splitTarget)>.00001)renderer.shadowMap.needsUpdate=true;
    hooks.setRoof(roof);
    split = T.MathUtils.damp(split, splitTarget, 8, dt);
    layers.forEach((l, i) => (l.obj.position.y = home[i].y + l.offset * split));
    plant.update(p);
    bowl.grass.visible = bowl.slab.visible = false;
    bowl.pitchKit.forEach((o) => (o.visible = p === 0 && target === 0));
    const covered = smooth(p, 0.965, 1);
    deck.visible = covered > 0;
    if (covered !== priorCover) {
      for (let j = 0; j < 192; j++) {
        const col = j % 12,
          row = Math.floor(j / 12),
          u = smooth(
            covered,
            ((11 - col) * 0.6 + row * 0.13) / 14,
            ((11 - col) * 0.6 + row * 0.13) / 14 + 0.35,
          );
        tilePose.makeTranslation(
          -41 + ((col + 0.5) * 82) / 12,
          -1.03 + u * 0.955,
          -59 + ((row + 0.5) * 118) / 16,
        );
        tiles.setMatrixAt(j, tilePose);
      }
      tiles.instanceMatrix.needsUpdate = true;
      tiles.computeBoundingSphere();
      priorCover = covered;
    }
    for (const [id, g] of Object.entries(venues)) {
      g.visible = displayed === id && assembly > 0;
      g.position.z = 0;
    }
    rigTime+=dt;
    if (venues.concert.visible) venues.concert.userData.lights(rigTime);
    reveal.constant = 20 * smooth(assembly, 0, 1);
    renderer.localClippingEnabled = assembly > 0 && assembly < 1;
    shell.group.children.forEach(
      (o) => (o.visible = o.name === 'Fachada' ? facade : o.name.includes('Cubierta') ? canopy : true),
    );
    const plane = planes[cut as keyof typeof planes];
    renderer.clippingPlanes = plane ? [plane] : [];
    studio.visible = tab === 'section';
    studio.position.copy(camera.position);
    const sky = scene.getObjectByName('Atmosphere');
    if (sky) sky.visible = !studio.visible;
    if (lens !== 'underground') plant.cabin.position.y = 0;
    const showRooms = tab === 'section';
    if (showRooms !== rooms) {
      rooms = showRooms;
      hooks.section(rooms);
    }
    if (transition > 0) {
      transition = Math.max(0, transition - dt / (descent ? 3.2 : 1.6));
      const f = 1 - transition,
        u = smooth(f, 0, 1);
      if (descent) {
        const gate = new T.Vector3(bay - 9.15, 1.68, 62.6),
          dock = gate.clone();
        dock.y = dest.y;
        if (f < 0.32) camera.position.lerpVectors(from, gate, smooth(f, 0, 0.32));
        else if (f < 0.73) camera.position.lerpVectors(gate, dock, smooth(f, 0.32, 0.73));
        else camera.position.lerpVectors(dock, dest, smooth(f, 0.73, 1));
        plant.cabin.position.y = dock.y * smooth(f, 0.32, 0.73) - 1.68 * smooth(f, 0.32, 0.73);
      } else camera.position.lerpVectors(from, dest, u);
      orbit.target.lerpVectors(lookFrom, focus, u);
    }
    orbit.update();
    if (lens === 'underground' && transition === 0) {
      camera.position.x = clamp(camera.position.x, bay - 9.8, bay - 7.4);
      camera.position.y = clamp(camera.position.y, -4.6 * level + 0.55, -4.6 * level + 2.9);
      camera.position.z = clamp(camera.position.z, -59, 59);
      camera.lookAt(orbit.target);
    }
    camera.near = lens==='underground' ? .12 : T.MathUtils.clamp(camera.position.length()*.007,.18,2.5);
    camera.far = lens==='underground' && !transition ? 220 : 3000;
    const canvas=renderer.domElement;
    camera.aspect = canvas.width / canvas.height;
    camera.updateProjectionMatrix();
    const phase = (p * 6) % 1,
      stage =
        p === 0
          ? '草坪就位'
          : p === 1
            ? '六块托盘已入库'
            : phase < 0.39
              ? '横向运输'
              : phase < 0.72
                ? '承载升降'
                : '承托交接';
    pane.querySelector('output')!.textContent =
      tab === 'roof'
        ? '屋顶闭合 ' + Math.round(roof * 100) + '%'
        : tab === 'section'
          ? '建筑工程示意 · 分离 ' + Math.round(split * 100) + '%'
          : stage + '　' + Math.floor(p * 6) + ' / 6' + (assembly > 0 ? '　' + venueNames[displayed] : '');
    for (const [id, v] of [
      ['trayProgress', p],
      ['roofProgress', roof],
    ] as const) {
      const input = pane.querySelector<HTMLInputElement>('#' + id);
      if (input) input.value = String(Math.round(v * 1000));
    }
  }
  return {
    enter,
    leave,
    tick,
    camera,
    resetView(){view(lens);},
    prepareMatch() {
      venue = 'football';
      target = 0;
      switchTab('grass');
    },
    get ready() {
      return p === 0 && assembly === 0 && target === 0;
    },
    get active() {
      return active;
    },
    get metrics() {
      return { p, roof, split, tab, venue, assembly, lens, level };
    },
  };
}

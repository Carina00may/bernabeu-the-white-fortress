import {rainWindow} from './rainWindow';
import * as T from 'three';
import { Cameras, views } from '../camera';
import { approvedCaption } from '../integration';
import { Ambience } from '../audio';
import { Layout, circulation, floors, levelNames, stops, type Action, type Point } from './layout';
import { furnish } from './rooms';
import { m, sign, group, print } from './objects';
import { loadPass, savePass, drawPass, readPhotos } from './pass';
import { finishing, lightSilver } from './lighting';
import { matchday, entranceRoute } from '../matchday';
import { enrich } from './detail';
import { batchRooms } from './batch';
import './tour.css';

const $ = <E extends HTMLElement = HTMLElement>(q: string) => document.querySelector<E>(q)!;
const v = (p: Point) => new T.Vector3(...p);
const safe = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]!);
const btn = (action: string, label: string) => '<button data-tour="' + action + '">' + label + '</button>';
const smooth = (x: number) => x * x * (3 - 2 * x);
views.tour = { label: '球场参观', pos: stops[0].pos, aim: stops[0].aim, inside: true, fov: 72 };
type Motion = (dt: number) => boolean;
export function createTour(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  cameras: Cameras,
  audio: Ambience,
  hooks: { sync: () => void; toast: (s: string) => void; photo: () => void; time: (s: string) => void; moment:(s:string)=>void; engineer:()=>void },
  pass=loadPass(),
  seats:readonly number[]=[],
) {
  lightSilver(renderer);
  const l = new Layout(),
    { lift, doors } = circulation(l);
  // Pick actual seats in the last row beside the west upper concourse.
  for(const aisleZ of [-28,-14,0,14,28]){
    let best=-1,minDistance=Infinity;
    for(let i=0;i<seats.length;i+=5){
      if(seats[i]>-93||seats[i+1]<44)continue;
      const distance=Math.abs(seats[i+2]-aisleZ);
      if(distance<minDistance){minDistance=distance;best=i;}
    }
    if(best>=0)l.actions.push({id:'terraceSeat',label:'坐在顶层看台',p:new T.Vector3(seats[best],seats[best+1]+1.17,seats[best+2])});
  }
  furnish(l);
  const detail = enrich(l);
  finishing(l);
  batchRooms(l, [...detail.steps, ...doors, ...detail.gates.flat()]);
  const windowWeather=rainWindow(l.areas.find(a=>a.id==='suite')!.g);
  scene.add(l.root);
  l.root.visible = false;

  const cam = cameras.camera,
    stage = $('#stage'),
    panel = $('#tourPanel'),
    hud = $('#tourLocation'),
    prompt = $('#tourPrompt');
  const spot = new T.PointLight(0xffedce, 0, 17, 2),
    fill = new T.PointLight(0xe1ecff, 0, 20, 2),
    caseLamp = new T.PointLight(0xffdfac, 0, 4, 2);
  const exhibitSpot = new T.SpotLight(0xfff3db, 0, 8, 0.68, 0.6, 2);
  exhibitSpot.position.set(-82, 11.87, -3.4);
  exhibitSpot.target.position.set(-82, 9.4, -3.4);
  scene.add(spot, fill, caseLamp, exhibitSpot, exhibitSpot.target);
  const held = group(cam, 0.25, -0.21, -0.45);
  scene.add(cam);
  discDrink(held);
  held.visible = false;
  function discDrink(g: T.Group) {
    const mat = new T.MeshStandardMaterial({ color: '#eddfc4', roughness: 0.33 });
    const mug = new T.Mesh(new T.CylinderGeometry(0.047, 0.035, 0.14, 32), mat);
    g.add(mug);
    const tea = new T.Mesh(new T.CircleGeometry(0.041, 32), new T.MeshStandardMaterial({ color: '#a67039' }));
    tea.rotation.x = -Math.PI / 2;
    tea.position.y = 0.071;
    g.add(tea);
  }
  const cupboard = l.actions.find((a) => a.id === 'personal')!,
    tactics = l.actions.find((a) => a.id === 'formation')!;
  let sectioned = false,
    active = false,
    zone = '',
    mapLevel = 0,
    selected = 'gate',
    guided = true,
    open = '',
    nearest: Action | undefined,
    inspect: Action | undefined;
  let guidanceTick = 0,
    suiteView = 0;
  let motion: Motion | undefined,
    restore: T.Vector3 | undefined,
    heading: T.Vector3 | undefined,
    angle = 0,
    orbit = false,
    lastX = 0,
    downX = 0,
    downY = 0,
    seatBase = 0,
    light = 1,
    formation = 0,
    stepDistance = 0,
    noteTime = 0;
  const lastPos = new T.Vector3(),
    objectCenter = new T.Vector3();
  let radius = 1.6;
  const doorTargets = new Map<T.Object3D, number>();
  const cabinFloor = () =>
    floors.reduce((a, b) =>
      Math.abs(b - cam.position.y + 1.68) < Math.abs(a - cam.position.y + 1.68) ? b : a,
    );
  function currentStop() {
    return stops.find((s) => s.id === zone);
  }
  function next() {
    return stops.find((s) => !pass.seen.includes(s.id));
  }
  function updateHUD() {
    const s = currentStop();
    hud.innerHTML =
      '<small>BERNABÉU TOUR</small><strong>' +
      (s?.name || '公共走廊') +
      '</strong><span>' +
      (guided && next() ? '下一站 · ' + next()!.name : '自由参观') +
      '</span>';
    $('#tourCount').textContent = pass.seen.length + ' / 12';
  }
  function guideText() {
    const dest = next();
    if (!guided || !dest || motion || open) return;
    const eye = cam.position;
    let waypoint = v(dest.pos),
      hint = dest.name;
    const floor = floors.reduce(
      (best, y, i) => (Math.abs(y + 1.68 - eye.y) < Math.abs(floors[best] + 1.68 - eye.y) ? i : best),
      0,
    );
    if (floor !== dest.level) {
      waypoint.set(-90, eye.y, 34);
      hint = '电梯 → ' + levelNames[dest.level];
    }
    if (currentStop() && eye.x > -87.9 && eye.x < -74 && Math.abs(eye.z - waypoint.z) > 9 && floor < 3) {
      waypoint.set(
        -90,
        eye.y,
        zone === 'press' || zone === 'shirts' ? 22 : zone === 'shop' || zone === 'history' ? -22 : 0,
      );
      hint = '出门进入公共走廊';
    } else if (eye.x < -87.8 && waypoint.x > -88 && Math.abs(eye.z - waypoint.z) > 3 && floor < 3) {
      waypoint.x = -90;
      waypoint.z =
        dest.id === 'history' || dest.id === 'shop'
          ? -22
          : dest.id === 'press' || dest.id === 'shirts'
            ? 22
            : 0;
      hint = '沿走廊前往' + dest.name;
    }
    const d = waypoint.sub(eye),
      dir = cam.getWorldDirection(new T.Vector3()),
      angle = Math.atan2(-dir.z * d.x + dir.x * d.z, dir.x * d.x + dir.z * d.z);
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(angle / (Math.PI / 4)) + 8) % 8];
    const label = hud.querySelector('span');
    if (label) label.textContent = arrow + ' ' + hint + ' · ' + Math.round(Math.hypot(d.x, d.z)) + ' m';
  }
  function unlocked(id: string) {
    if (stops.some((s) => s.id === id) && !pass.seen.includes(id)) {
      if (id === 'gate') matchday.emit('admission', { ticket: pass.serial });
      pass.seen.push(id);
      savePass(pass);
      if (pass.seen.length === 12) hooks.toast('十二枚印章已集齐，纪念证书已解锁');
    }
  }
  function close() {
    panel.hidden = true;
    open = '';
    window.speechSynthesis?.cancel();
    if (inspect && restore && heading) {
      cameras.place(restore, heading);
      inspect = undefined;
      restore = undefined;
    }
    cameras.suspended = !!motion;
    cameras.seated=seatBase!==0;
  }
  function leave() {
    if (!active) return;
    close();
    motion = undefined;
    seatBase = 0;cameras.seated=false;
    cameras.eyeHeight = 1.68;
    cameras.suspended = false;
    active = false;
    held.visible = false;
    zone = '';
    audio.tourSound('', 0, 0, 0, -1);
    document.body.classList.remove('touring');
    l.root.visible = false;
    prompt.hidden = true;
    spot.intensity = fill.intensity = caseLamp.intensity = exhibitSpot.intensity = 0;
  }
  function go(id: string) {
    const s = stops.find((s) => s.id === id);
    if (!s) return;
    close();
    active = true;
    motion = undefined;
    seatBase = 0;cameras.seated=false;
    cameras.eyeHeight = 1.68;
    cameras.suspended = false;
    document.body.classList.add('touring');
    l.root.visible = true;
    cameras.place(v(s.pos), v(s.aim));
    lastPos.copy(cam.position);
    zone = id;
    unlocked(id);
    mapLevel = s.level;
    selected = id;
    updateHUD();
    hooks.sync();
  }
  function modal(id: string, title: string, body: string) {
    if (document.pointerLockElement) document.exitPointerLock();
    open = id;
    cameras.suspended = true;
    prompt.hidden = true;
    panel.dataset.open = id;
    panel.innerHTML = '<div class="tourTitle"><h3>' + title + '</h3>' + btn('close', '×') + '</div>' + body;
    panel.hidden = false;
  }
  function map() {
    const items = stops.filter((s) => s.level === mapLevel),
      s = items.find((s) => s.id === selected) || items[0];
    selected = s.id;
    const section =
      '<svg class="cutMap" viewBox="0 0 320 112" aria-label="西看台楼层剖面"><path d="M18 96V32Q24 15 59 10L188 15 99 26 60 28 55 96Z" fill="#60757e"/><path d="m60 34 14 1v6h10v6h10v6h10v6h10v6h10v6h10v6h10v6h10v6h18v6h125" fill="none" stroke="#c5ac7f" stroke-width="3"/>' +
      [90, 77, 58, 37, 14]
        .map(
          (y, i) =>
            '<g data-floor="' +
            i +
            '" role="button"><rect x="22" y="' +
            (y - 5) +
            '" width="' +
            (i === 4 ? 92 : 42) +
            '" height="9" fill="' +
            (i === mapLevel ? '#e2c594' : '#344554') +
            '"/></g>',
        )
        .join('') +
      '<text x="210" y="88" fill="#acb6bb" font-size="9">CÉSPED</text></svg>';
    modal(
      'map',
      '楼层导览',
      section +
        '<div class="floorTabs">' +
        floors.map((_, i) => btn('floor-' + i, (i === mapLevel ? '● ' : '') + 'L' + i)).join('') +
        '</div><p>' +
        levelNames[mapLevel] +
        ' · 艺术化空间规划</p><div class="tourList">' +
        items.map((r) => btn('select-' + r.id, (pass.seen.includes(r.id) ? '● ' : '○ ') + r.name)).join('') +
        '</div><h4>' +
        s.name +
        '</h4><p>' +
        s.story +
        '</p>' +
        btn('go-' + s.id, '前往此处 ↗') +
        btn('guide', guided ? '切换为自由参观' : '开启推荐路线'),
    );
  }
  function ticket() {
    modal(
      'ticket',
      '我的参观门票',
      '<canvas id="passCanvas"></canvas><label>参观人<input id="visitor" maxlength="18" value="' +
        safe(pass.name) +
        '"></label>' +
        btn('name', '更新门票') + btn('letter','保存数字纪念信') + btn('album','私人相册') +
        (pass.seen.length === 12 ? btn('certificate', '保存纪念证书 PNG') : '') +
        '<p>纪念收藏 · ' +
        (pass.cards.map(safe).join('、') || '尚待探索') +
        '</p>',
    );
    drawPass($('#passCanvas'), pass);
  }
  function collect(s: string) {
    if (!pass.cards.includes(s)) {
      pass.cards.push(s);
      savePass(pass);
    }
    hooks.toast('已收藏 · ' + s);
  }
  function setPersonal() {
    const old = cupboard.object as T.Mesh,
      parent = old.parent!;
    parent.remove(old);
    (old.material as T.MeshBasicMaterial).map?.dispose();
    (old.material as T.Material).dispose();
    old.geometry.dispose();
    cupboard.object = sign(parent, -4.55, 2.23, -6.6, 1.18, 0.34, pass.name, pass.number, '#1b3041');
  }
  setPersonal();
  function personalShirt() {
    const custom = l.actions.find((a) => a.id === 'custom')!.object!;
    custom.traverse((o) => {
      if (o instanceof T.Mesh && (o.material === m.cloth || o.material === m.violet))
        o.material = pass.tone === 'violet' ? m.violet : m.cloth;
    });
    const body=custom.getObjectByName('fabric-body') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    if(body.material.userData.personalised){body.material.map?.dispose();body.material.dispose();}
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=768;
    const ink=canvas.getContext('2d')!,violet=pass.tone==='violet';
    ink.fillStyle=violet?'#574b72':'#e9e6dc';ink.fillRect(0,0,2048,768);
    ink.globalAlpha=violet?.08:.35;ink.drawImage(m.cloth.map!.image,0,0,2048,768);ink.globalAlpha=1;
    ink.translate(512,0);ink.scale(-1,1);ink.textAlign='center';ink.fillStyle=violet?'#f2e8ce':'#1c304c';
    ink.font='600 47px sans-serif';ink.fillText(pass.name,0,367,380);
    ink.font='600 188px sans-serif';ink.fillText(pass.number,0,559,335);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    body.material=new T.MeshStandardMaterial({map,roughness:.88});body.material.userData.personalised=true;
    return custom;
  }
  personalShirt();
  function board() {
    const old = tactics.object as T.Mesh,
      parent = old.parent!;
    old.removeFromParent();
    (old.material as T.MeshBasicMaterial).map?.dispose();
    (old.material as T.Material).dispose();
    old.geometry.dispose();
    tactics.object = print(
      parent,
      5.86,
      1.86,
      4.48,
      2.3,
      1.52,
      (p, W, H) => {
        p.fillStyle = '#2e5146';
        p.fillRect(0, 0, W, H);
        p.strokeStyle = '#cfdbc6';
        p.strokeRect(W * 0.04, H * 0.1, W * 0.92, H * 0.81);
        p.strokeRect(W * 0.5, H * 0.1, 0, H * 0.81);
        p.beginPath();
        p.arc(W / 2, H / 2, H * 0.15, 0, 7);
        p.stroke();
        [1, ...(formation ? [4, 4, 2] : [4, 3, 3])].forEach((n, col) => {
          for (let i = 0; i < n; i++) {
            p.beginPath();
            p.fillStyle = '#efe8cb';
            p.arc(W * (0.12 + col * 0.25), H * (0.12 + (0.75 * (i + 0.5)) / n), H * 0.036, 0, 7);
            p.fill();
          }
        });
      },
      -Math.PI / 2,
    );
  }
  board();
  function remember() {
    restore = cam.position.clone();
    heading = cam.getWorldDirection(new T.Vector3()).add(restore);
  }
  function inspectFrame() {
    const p = objectCenter
      .clone()
      .add(new T.Vector3(Math.sin(angle) * radius, radius * 0.22, Math.cos(angle) * radius));
    cam.position.copy(p);
    cameras.face(objectCenter);
  }
  function examine(a: Action) {
    if (!a.object) return;
    remember();
    inspect = a;
    const bounds = new T.Box3().setFromObject(a.object);
    bounds.getCenter(objectCenter);
    const size = bounds.getSize(new T.Vector3());
    radius = Math.max(0.44, Math.max(size.x, size.y, size.z) * 1.48);
    angle = Math.atan2(restore!.x - objectCenter.x, restore!.z - objectCenter.z);
    inspectFrame();
    modal(
      'inspect',
      a.label.split(' · ')[0],
      '<p>' +
        safe(a.detail || '原创微缩模型，可拖动环视物件。') +
        '</p><div>' +
        btn('spin', '旋转 45°') +
        btn('speak', '语音讲解') +
        btn('card', '收藏纪念卡') +
        '</div>',
    );
  }
  function animate(duration: number, fn: (q: number) => void, end: () => void) {
    let t = 0;
    cameras.suspended = true;
    motion = (dt) => {
      t = Math.min(1, t + dt / duration);
      fn(t);
      if (t === 1) {
        end();
        return true;
      }
      return false;
    };
  }
  function enterField() {
    go('locker');
    matchday.emit('entry', {});
    const path = new T.CatmullRomCurve3(
      entranceRoute.map((p) => new T.Vector3(...p)),
      false,
      'centripetal',
    );
    animClose();
    animate(
      17,
      (q) => {
        const pos = path.getPointAt(q);
        cam.position.copy(pos);
        const aim = path.getPointAt(Math.min(0.999, q + 0.1));
        if (q > 0.77) aim.lerp(new T.Vector3(17, 27, -12), smooth((q - 0.77) / 0.23));
        cameras.face(aim);
      },
      () => {
        cameras.suspended = false;
        matchday.emit('warmup', {});
        hooks.toast('已抵达场边 · WASD 继续探索');
      },
    );
  }
  function animClose() {
    close();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function ride(i: number) {
    animClose();
    const y0 = cabinFloor(),
      y1 = floors[i],
      start = cam.position.clone(),
      end = new T.Vector3(-90, y1 + 1.68, 34);
    lift.position.y = y0;
    audio.cue('lift');
    animate(
      5 + Math.abs(y1 - y0) * 0.045,
      (q) => {
        let gap = 1;
        if (q < 0.18) {
          cam.position.lerpVectors(start, new T.Vector3(-90, y0 + 1.68, 37), smooth(q / 0.18));
          gap = 1;
        } else if (q < 0.32) gap = 1 - smooth((q - 0.18) / 0.14);
        else if (q < 0.7) {
          gap = 0;
          lift.position.y = T.MathUtils.lerp(y0, y1, smooth((q - 0.32) / 0.38));
          cam.position.set(-90, lift.position.y + 1.68, 37);
        } else if (q < 0.83) gap = smooth((q - 0.7) / 0.13);
        else cam.position.lerpVectors(new T.Vector3(-90, y1 + 1.68, 37), end, smooth((q - 0.83) / 0.17));
        doors.forEach((d, j) => (d.position.x = (j ? 1 : -1) * (0.84 + gap * 1.58)));
        detail.gates.forEach((pair, k) =>
          pair.forEach((d, j) => {
            const docked = Math.abs(floors[k] - lift.position.y) < 0.1;
            d.position.x = (j ? 1 : -1) * (0.84 + (docked ? gap : 0) * 1.58);
          }),
        );
        cameras.face(cam.position.clone().add(new T.Vector3(0, 0, q < 0.17 ? 1 : -1)));
        hud.querySelector('span')!.textContent = '电梯 · ' + levelNames[i];
      },
      () => {
        cam.position.copy(end);
        cameras.suspended = false;
        updateHUD();
      },
    );
  }
  function sit(a: Action) {
    animClose();
    remember();
    seatBase = cam.position.y;
    const start = cam.position.clone(),
      pos = a.object?.getWorldPosition(new T.Vector3()) || a.p.clone();
    if(a.id!=='terraceSeat')pos.y = seatBase - 0.52;
    const dir =
      zone === 'stands' ? new T.Vector3(-pos.x,6-pos.y,-pos.z) : zone === 'suite'
        ? new T.Vector3(10, -0.7, 0)
        : zone === 'press'
          ? new T.Vector3(0, 0, -7)
          : new T.Vector3(0, 0, -6);
    animate(
      0.55,
      (q) => {
        cam.position.lerpVectors(start, pos, smooth(q));
        cameras.face(cam.position.clone().add(dir));
      },
      () => {
        cameras.suspended = false;cameras.seated=true;
      },
    );
  }
  function stand() {
    if (!restore || !heading) return;
    let start = cam.position.clone(),
      end = restore.clone(),
      aim = heading.clone();
    animate(
      0.45,
      (q) => cam.position.lerpVectors(start, end, smooth(q)),
      () => {
        seatBase = 0;cameras.seated=false;
        cameras.place(end, aim);
        cameras.suspended = false;
      },
    );
  }
  function customise() {
    modal(
      'personal',
      '我的参观球衣',
      '<label>昵称<input id="visitor" maxlength="18" value="' +
        safe(pass.name) +
        '"></label><label>球衣号码<input id="jerseyNo" type="number" min="0" max="99" value="' +
        safe(pass.number) +
        '"></label><label>配色<select id="kitColor"><option value="white">皇家白</option><option value="violet">紫罗兰</option></select></label>' +
        btn('personalSave', '预览并保存'),
    );
    $('#kitColor').setAttribute('aria-label', '球衣配色');
    ($('#kitColor') as HTMLSelectElement).value = pass.tone;
  }
  function interact(a?: Action) {
    if (!a || motion) return;
    audio.cue(a.id === 'door' ? 'door' : 'tap');
    switch (a.id) {
      case 'sunset':case 'museum':hooks.moment(a.id);break;
      case 'engineering':hooks.engineer();break;
      case 'map':
        map();
        break;
      case 'balconyDoor':
        if (a.object)
          doorTargets.set(a.object, (doorTargets.get(a.object) ?? a.object.rotation.y) < 0.7 ? 1.45 : 0);
        break;
      case 'ticket':
        ticket();
        break;
      case 'lift':
        lift.position.y = cabinFloor();
        detail.gates.forEach((pair, i) =>
          pair.forEach(
            (d, j) =>
              (d.position.x =
                (j ? 1 : -1) * (0.84 + (Math.abs(floors[i] - lift.position.y) < 0.1 ? 1.58 : 0))),
          ),
        );
        doors.forEach((d, j) => (d.position.x = (j ? 1 : -1) * 2.42));
        modal(
          'lift',
          '电梯 · 选择楼层',
          levelNames.map((s, i) => btn('ride-' + i, 'L' + i + '　' + s)).join(''),
        );
        break;
      case 'cup':
      case 'edition':
      case 'kit':
      case 'boot':
      case 'model':
        examine(a);
        break;
      case 'archive':
        modal('archive', a.label, '<p>' + safe(a.detail || '') + '</p>' + btn('archiveCard', '收藏历史卡'));
        break;
      case 'terraceSeat':case 'seat':
        sit(a);
        break;
      case 'door':
        if (a.object)
          doorTargets.set(a.object, (doorTargets.get(a.object) ?? a.object.rotation.y) < -0.7 ? 0 : -1.37);
        break;
      case 'formation':
        formation = 1 - formation;
        board();
        hooks.toast(formation ? '阵型已调整为 4-4-2' : '阵型已调整为 4-3-3');
        break;
      case 'personal':
      case 'custom':
        customise();
        break;
      case 'light':
        light = light === 1 ? 0.32 : 1;
        break;
      case 'photo':
        hooks.photo();
        break;
      case 'cinema':
        enterField();
        break;
      case 'scarf':
      case 'ball':
        collect(a.id === 'scarf' ? '参观围巾' : '纪念足球');
        break;
      case 'suiteView': {
        suiteView = 1 - suiteView;
        const pos = suiteView
          ? new T.Vector3(-77.45, 26.9, 1.65)
          : v(stops.find((s) => s.id === 'suite')!.pos);
        cameras.place(pos, new T.Vector3(-10, 4, -3));
        break;
      }
      case 'menu':
        modal(
          'menu',
          '包厢吧台',
          '<p>当日供应</p>' + btn('drink', '气泡矿泉水') + btn('drink', '西班牙橙汁'),
        );
        break;
      case 'interview': {
        remember();
        const pos = new T.Vector3(-82, 2.13, 15.48);
        seatBase = cam.position.y;
        cameras.place(pos, new T.Vector3(-82, 2.2, 24));
        modal(
          'interview',
          '赛后发布会 · 虚构互动',
          btn('answer0', '今天的防守有什么调整？') + btn('answer1', '如何评价球队的配合？'),
        );
        break;
      }
    }
  }
  function dispatch(action: string) {
    if (!active) go('gate');
    if (action === 'close') {
      close();
      return;
    }
    if (action === 'map') {
      mapLevel = currentStop()?.level ?? mapLevel;
      map();
      return;
    }
    if (action === 'ticket') {
      ticket();
      return;
    }
    if (action.startsWith('floor-')) {
      mapLevel = +action.slice(6);
      map();
      return;
    }
    if (action.startsWith('select-')) {
      selected = action.slice(7);
      map();
      return;
    }
    if (action.startsWith('go-')) {
      go(action.slice(3));
      return;
    }
    if (action.startsWith('ride-')) {
      ride(+action.slice(5));
      return;
    }
    switch (action) {
      case 'guide':
        guided = !guided;
        updateHUD();
        map();
        break;
      case 'cinema':
        enterField();
        break;
      case 'use':
        if (seatBase) stand();
        else interact(nearest);
        break;
      case 'spin':
        angle += Math.PI / 4;
        inspectFrame();
        break;
      case 'speak': {
        if (!window.speechSynthesis) {
          hooks.toast('此浏览器仅支持文字讲解');
          break;
        }
        const voice = new SpeechSynthesisUtterance(
          inspect?.detail || '这是一件以伯纳乌建筑为灵感制作的原创微缩模型。',
        );
        voice.lang = 'zh-CN';
        window.speechSynthesis?.cancel();
        speechSynthesis.speak(voice);
        break;
      }
      case 'card':
        collect(inspect?.label.replace('查看 ', '') || '参观卡');
        break;
      case 'archiveCard':
        collect(panel.querySelector('h3')?.textContent || '历史卡');
        break;
      case 'name':
      case 'personalSave': {
        pass.name = approvedCaption($<HTMLInputElement>('#visitor').value.trim().slice(0, 18) || 'VISITANTE');
        if (action === 'personalSave') {
          const n = Number(($('#jerseyNo') as HTMLInputElement).value);
          pass.number = String(Math.min(99, Math.max(0, Math.trunc(n) || 0)));
          pass.tone = ($('#kitColor') as HTMLSelectElement).value;
          setPersonal();
          const custom = personalShirt();
          close();
          examine({
            id: 'kit',
            label: '个人球衣',
            object: custom,
            p: new T.Vector3(),
            detail: pass.name + ' · ' + pass.number + ' 号参观球衣。',
          });
        } else {
          setPersonal();
          ticket();
        }
        savePass(pass);
        break;
      }
      case 'drink':
        held.visible = true;
        collect('包厢饮品');
        close();
        break;
      case 'answer0':
      case 'answer1':
        audio.cue('shutter');
        spot.intensity = 230;
        modal(
          'interview',
          '虚构赛后采访',
          '<p>' +
            (action === 'answer0'
              ? '“我们在边线附近收紧了阵型，让相邻两人的距离更短。”'
              : '“当队友提前拉开宽度，中路的传递就有了更多选择。”') +
            '</p>' +
            btn('close', '结束采访'),
        );
        break;
      case 'album':{
        const photos=readPhotos();modal('album','私人相册',photos.length?photos.map((src,i)=>'<a class="savedPhoto" download="Bernabeu-'+(i+1)+'.jpg" href="'+src+'"><img alt="赛场照片 '+(i+1)+'" src="'+src+'"></a>').join(''):'<p>比赛日控制台中的“拍照收藏”可在这里留下最近六张照片。</p>');break;
      }
      case 'letter': {
        const c=document.createElement('canvas');c.width=1180;c.height=1540;
        const ink=c.getContext('2d')!;
        ink.fillStyle='#ece6d8';ink.fillRect(0,0,c.width,c.height);
        ink.fillStyle='#22303b';ink.fillRect(0,0,c.width,22);
        ink.font='24px Georgia';ink.fillText('C O R R E S P O N D E N C I A    /    M A D R I D',90,125);
        ink.font='86px Georgia';ink.fillText('Desde el Bernabéu',85,320);
        ink.strokeStyle='#a6916c';ink.beginPath();ink.moveTo(90,382);ink.lineTo(1090,382);ink.stroke();
        ink.font='34px sans-serif';ink.fillText(pass.name+'，',90,560,990);
        ink.font='30px sans-serif';
        const lines=['把今天留在这里吧。','沿着通道往前走，眼睛还没有适应灯光，','脚下的草地已经铺开了。','希望有一天，你会想再回来坐一会儿。'];
        lines.forEach((line,i)=>ink.fillText(line,90,675+74*i));
        ink.font='italic 43px Georgia';ink.fillText('Hasta la próxima,',90,1110);
        ink.font='24px sans-serif';ink.fillText('白色殿堂  ·  '+pass.date,90,1190);
        ink.font='20px monospace';ink.fillText('VISITOR  /  '+pass.serial,90,1430);
        const link=document.createElement('a');link.href=c.toDataURL();link.download='Madrid-letter-'+pass.serial+'.png';link.click();collect('数字纪念信');break;
      }
      case 'certificate': {
        if (pass.seen.length !== 12) return;
        const c = document.createElement('canvas');
        drawPass(c, pass, true);
        const a = document.createElement('a');
        a.download = 'Bernabeu-' + pass.serial + '.png';
        a.href = c.toDataURL();
        a.click();
        break;
      }
    }
  }
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-tour],[data-floor]');
    if (!el) return;
    dispatch(el.dataset.tour || 'floor-' + el.dataset.floor);
  });
  window.addEventListener('keydown', (e) => {
    if ((document.body.classList.contains('ingame')&&!document.body.classList.contains('gameWalk')) || !active || e.repeat || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') {
      if (motion) {
        if (!seatBase && Math.abs(cam.position.x + 90) > 2) motion = undefined;
        else return;
      }
      close();
      if (seatBase) stand();
      return;
    }
    if ((e.target as Element).matches('input,select,textarea')) return;
    if (e.code === 'KeyM') {
      open === 'map' ? close() : dispatch('map');
    }
    if (e.code === 'KeyE' && !open && !motion) dispatch('use');
  });
  stage.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
    if (inspect) {
      orbit = true;
      lastX = e.clientX;
      stage.setPointerCapture(e.pointerId);
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (orbit && inspect) {
      angle += (e.clientX - lastX) * 0.013;
      lastX = e.clientX;
      inspectFrame();
    }
  });
  stage.addEventListener('pointerup', (e) => {
    orbit = false;
    if (!active || open || motion || seatBase || Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
    const rect = stage.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      document.pointerLockElement
        ? new T.Vector2()
        : new T.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            (-(e.clientY - rect.top) / rect.height) * 2 + 1,
          ),
      cam,
    );
    const hits = l.actions
      .filter(
        (a) =>
          a.p.distanceTo(cam.position) < 4.25 &&
          ray.ray.distanceToPoint(a.p) < 0.85 &&
          a.p.clone().sub(cam.position).dot(ray.ray.direction) > 0,
      )
      .sort((a, b) => ray.ray.distanceToPoint(a.p) - ray.ray.distanceToPoint(b.p));
    if (hits.length) interact(hits[0]);
  });
  cameras.ground = (x, z, y) => {
    if (
      Math.abs(y - 25.22) < 0.7 &&
      Math.abs(x + 76) < 0.21 &&
      z > 5.58 &&
      z < 7.19 &&
      detail.door.rotation.y < 1.2
    )
      return;
    if (y < 2 && x > -88 && x < -76 && Math.abs(z) > 4.58 && Math.abs(z) < 6.2) {
      const player = new T.Vector3(x, y + 1.22, z);
      for (const a of l.actions.filter((a) => a.id === 'door')) {
        const local = a.object!.worldToLocal(player.clone());
        if (local.x > -0.17 && local.x < 1.49 && Math.abs(local.z) < 0.19) return;
      }
    }
    return l.height(x, z, y);
  };
  let escalatorTime = 0;
  function update(dt: number, night: number, wet:number) {
    windowWeather(wet,dt);
    if (!active) {
      l.root.visible = true;
      if (!sectioned) {
        for (const { id, g } of l.areas)
          g.visible =
            id === 'sky' ||
            id === 'approach' ||
            id === 'gate' ||
            id === 'shaft' ||
            id === 'station4' ||
            id === 'portal4' ||
            (id === 'passage' && cam.position.x < 0 && cam.position.y < 9);
      }
      return;
    }
    if (cameras.key !== 'tour') {
      leave();
      return;
    }
    escalatorTime += (dt * 0.9 * 40) / 19.6;
    detail.steps.forEach((step, i) => {
      const f = ((i + escalatorTime) % 40) / 40;
      step.position.set(0, 7.04 * f - 0.11, -9.8 + 19.6 * f);
    });
    if (
      !open &&
      !motion &&
      cam.position.x < -95.65 &&
      cam.position.x > -96.85 &&
      cam.position.z >= -30 &&
      cam.position.z < -10.4 &&
      cam.position.y < 10
    ) {
      cam.position.z = Math.min(-10.4, cam.position.z + dt * 0.9);
      cam.position.y = 2.64 + (7.04 * (cam.position.z + 30)) / 19.6;
    }
    if (motion && motion(dt)) motion = undefined;
    for (const [door, to] of doorTargets) {
      door.rotation.y = T.MathUtils.damp(door.rotation.y, to, 7, dt);
      if (Math.abs(to - door.rotation.y) < 0.001) doorTargets.delete(door);
    }
    const eye = cam.position,
      loc = inspect && restore ? restore : eye,
      id = l.zone(loc);
    guidanceTick += dt;
    if (guidanceTick > 0.3) {
      guideText();
      guidanceTick = 0;
    }
    if (id !== zone) {
      zone = id;
      if (id !== 'suite') held.visible = false;
      if (!motion || id === 'passage' || id === 'touch') unlocked(id);
      updateHUD();
    }
    for (const { g, id: key } of l.areas) {
      const dy = Math.abs(g.position.y - eye.y);
      g.visible =
        key === 'shaft' ||
        (key === 'ring' && eye.y < 6) ||
        key === 'lift' ||
        (key === 'ramp' && dy < 11) ||
        (dy < 7 && Math.abs(g.position.z - eye.z) < (key.startsWith('hall') ? 90 : 42)) ||
        (key === 'sky' && eye.y > 47);
    }
    const inner = ['cups', 'history', 'shirts', 'press', 'shop', 'locker'];
    if (
      inner.includes(zone) &&
      Math.abs(eye.x + 82) < 4.5 &&
      Math.abs(eye.z - (currentStop()?.pos[2] ?? 0)) < 20
    )
      for (const { g, id } of l.areas)
        if (inner.includes(id) && id !== (inspect ? l.zone(eye) : zone)) g.visible = false;
    const indoors = !['sky', 'touch', 'stands'].includes(zone),
      zbase = currentStop()?.level ?? (loc.y > 23 ? 2 : loc.y > 8.8 ? 1 : 0),
      fy = floors[zbase];
    const brightness = zone === 'suite' ? light : 1;
    exhibitSpot.intensity = T.MathUtils.damp(
      exhibitSpot.intensity,
      zone === 'cups' ? 52 - night * 6 : 0,
      5,
      dt,
    );
    spot.position.set(
      zone === 'cups' ? -82 : eye.x + 1.15,
      zone === 'passage' ? eye.y + 0.54 : fy + 3.24,
      zone === 'cups' ? -3.3 : eye.z - 1.2,
    );
    spot.intensity = T.MathUtils.damp(
      spot.intensity,
      indoors ? (zone === 'cups' ? 4 : 31) * brightness : 0,
      5,
      dt,
    );
    fill.position.set(eye.x - 1, eye.y + 1.1, eye.z + 1);
    fill.intensity = indoors ? (zone === 'cups' ? 9 - night * 3 : 12) * brightness : 0;
    const closest = l.actions
      .filter((a) => a.id === 'edition')
      .reduce((best, a) => (best.p.distanceToSquared(eye) < a.p.distanceToSquared(eye) ? best : a));
    caseLamp.position.copy(closest.p).y += 0.56;
    caseLamp.intensity = T.MathUtils.damp(
      caseLamp.intensity,
      zone === 'cups' ? Math.max(0, 1 - closest.p.distanceTo(eye) / 4) * 14 : 0,
      3,
      dt,
    );
    if (!inspect && !motion) {
      const dir = cam.getWorldDirection(new T.Vector3());
      let score = Infinity;
      nearest = undefined;
      for (const a of l.actions) {
        const delta = a.p.clone().sub(eye),
          dist = delta.length(),
          dot = delta.normalize().dot(dir);
        if (dist > 3.05 || (dot < -0.1 && dist > 1.4)) continue;
        let rank = dist - 0.9 * dot;
        if (rank < score) {
          score = rank;
          nearest = a;
        }
      }
    }
    prompt.hidden = !!open || !!motion || (!seatBase && !nearest);
    prompt.textContent = 'E　' + (seatBase ? '起身' : nearest?.label || '');
    const forward = cam.getWorldDirection(new T.Vector3());
    if(!document.body.classList.contains('ingame'))audio.tourSound(zone, eye.x, eye.z, forward.x, forward.z);
    const moved = eye.distanceTo(lastPos);
    if (!inspect && moved < 1) stepDistance += moved;
    if (stepDistance > 0.83) {
      audio.cue(zone === 'passage' ? 'echo' : 'step');
      stepDistance = 0;
    }
    lastPos.copy(eye);
    noteTime += dt;
    if (zone === 'cups' && audio.residentMusic===null && noteTime > 3.4) {
      audio.cue('music');
      noteTime = 0;
    }
  }
  return {
    kitStudio(){go('shop');customise();},
    cupStudy(){go('cups');const item=l.actions.find(a=>a.id==='cup');if(item)examine(item);},
    get suiteDoorOpen() { return Math.min(1, Math.abs(detail.door.rotation.y) / 1.45); },
    section(on: boolean) {
      sectioned = on;
      if (active) return;
      l.root.visible = on;
      if (on) for (const { g } of l.areas) g.visible = true;
    },
    get active() {
      return active;
    },
    get zone() {
      return zone;
    },
    get enclosed() {
      return (
        active &&
        ['cups', 'history', 'shirts', 'press', 'shop', 'locker'].includes(zone) &&
        cam.position.x > -86.5 &&
        !(zone === 'locker' && Math.abs(cam.position.z) < 2.15)
      );
    },
    go,
    leave,
    update,
    map,
    ticket,
    enterField,
    dispatch,
    layout: l,
    pass,
  };
}

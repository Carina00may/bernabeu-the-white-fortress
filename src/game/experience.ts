import {readPhotos} from '../tour/pass';
import {instepContact} from './contact';
import roster from '../data/matchday-roster.json';
import * as T from 'three';
import { Cameras, views } from '../camera';
import type { createTour } from '../tour/tour';
import type { buildBowl } from '../bowl';
import { Ambience } from '../audio';
import { stadiumArt } from '../tour/objects';
import { savePass } from '../tour/pass';
import { approvedCaption } from '../integration';
import { matchday } from '../matchday';
import { matchWorld, type Shot, type GameMode } from './world';
import { phases, starts, total, clockState, scenarios, type Routine } from './program';
import { fanProp } from './support';
import './game.css';
type Tour = Pick<ReturnType<typeof createTour>,'pass'|'leave'|'go'|'zone'|'suiteDoorOpen'>;
type Hooks = {
  enter: () => void;
  exit: () => void;
  light: (v: string) => void;
  quality: (q: string) => void;
  roof: (n: number) => void;
  rain: (v: boolean) => void;
  photo: () => void;
  save: () => string;
  toast: (s: string) => void;
};
const cams: Record<string, string> = {
  director: '自动导演',
  tv: '转播主机位',
  goal: '球门后方',
  net: '球门内部',
  front: '第一排',
  mid: '中线看台',
  upper: '高层看台',
  suite: 'VIP 包厢',
  bench: '替补席',
  roof: '屋顶俯瞰',
  locker: '更衣室',
  hall: '公共走廊',
  gate: '检票大厅',
  plaza: '外部广场',
  visit: '随比赛自由参观',
};
const labels: Record<GameMode, string> = {
  day: '完整比赛日',
  free: '自由观赛',
  last: '补时绝杀',
  training: '自由训练',
  penalty: '点球挑战',
  cup: '冠军庆典',
  replay: '精彩片段演示',
};
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const opt = (pairs: [string, string][], selected: string) =>
  pairs
    .map(
      ([k, v]) => '<option value="' + k + '" ' + (selected === k ? 'selected' : '') + '>' + v + '</option>',
    )
    .join('');
const btn = (key: string, label: string) => '<button data-game="' + key + '">' + label + '</button>';
const sel = (id: string, label: string, pairs: [string, string][], val: string) =>
  '<label>' + label + '<select id="' + id + '">' + opt(pairs, val) + '</select></label>';
const numPairs = (a: readonly string[]): [string, string][] => a.map((v, i) => [String(i), v]);
const cameraPos: Record<string, number[]> = {
  tv: [58, 19, -4],
  goal: [1, 4, 62],
  net: [-2, 1.1, 54],
  front: [44.45, 2.31, -2.4],
  mid: [54, 8, 2],
  upper: [91, 44, -4],
  bench: [-38.6, 1.85, -9],
  roof: [8, 72, -5],
  plaza: [-119, 3.05, -38],
};
export function experience(
  scene: T.Scene,
  cameras: Cameras,
  tour: Tour,
  bowl: ReturnType<typeof buildBowl>,
  audio: Ambience,
  h: Hooks,
) {
  const ui = document.createElement('section');
  ui.id = 'gameUI';
  ui.hidden = true;
  document.querySelector('main')!.append(ui);
  let world: ReturnType<typeof matchWorld> | undefined,
    active = false,
    menu = false,
    drawer = false,
    paused = false,
    time = 0,
    age = 0,
    rate = 1,
    scenario = 1,
    density = 1,
    theme = 0,
    special = true;
  let mode: GameMode = 'day',
    cam = 'director',
    effective = '',
    priorPhase = -1,
    score = '',
    leg = -1,
    snapCam = true,
    standing = false,
    boost = 0,
    weather = 'auto',
    quality = 'high';
  let shot: Shot | null = null,
    streak = 0,
    attempts = 0,
    points = 0,
    keeperLevel = 1,
    result = '',
    power = 0,
    primed = false,
    holding = 0;
  let lightLevel = 1,
    card = '首次主场比赛纪念票';
  let highlight: Routine = 'open',
    yawOffset = 0,
    tiltOffset = 0,
    dragging = false;
  const handheld = fanProp(cameras.camera);
  const pass = tour.pass,
    aim = new T.Vector3(),
    eye = new T.Vector3(),
    target = new T.Vector3(),
    place = new T.Vector3(),
    forward = new T.Vector3();
  const outfit = ['白色围巾', '比赛日限定球衣'],
    souvenir = (s: string) => {
      if (!pass.cards.includes(s)) {
        pass.cards.push(s);
        savePass(pass);
      }
    };
  views.match = { label: '比赛日', pos: [55, 19, 0], aim: [0, 3, 0], inside: true };
  function open() {
    if (!active) {
      h.enter();
      world ??= matchWorld(bowl.seats);
      scene.add(world.group);
      active = true;
      ui.hidden = false;
      document.body.classList.add('ingame');
      void audio.set(audio.selectedVolume?audio.volume:audio.volume || 0.46);
      mode = 'free';
      time = starts[9] + 12;
      age = 0;
      priorPhase = -1;
      leg = -1;
      cam = 'director';
      effective = '';
      snapCam = true;
      world.snap();
    }
    menu = true;
    drawer = false;
    ui.innerHTML =
      '<article id="program"><div class="folio">MATCHDAY EXPERIENCE ' +
      btn('exit', '×') +
      '</div><h2>Matchday.</h2><h3>伯纳乌比赛日</h3>' +
      sel('scenario', '虚构演示赛事', numPairs(scenarios), String(scenario)) +
      sel(
        'mdExcerpt',
        '精彩片段',
        [
          ['open', '边路推进与远射'],
          ['corner', '角球与头球'],
          ['freeKick', '禁区前任意球'],
        ],
        highlight,
      ) +
      sel('mdSeat', '观赛位置', Object.entries(cams).slice(0, 13), cam) +
      '<button class="start" data-game="day">进入比赛日 <span>↗</span></button><div class="plays">' +
      [
        ['entry', '球员入场'],
        ['free', '自由观赛'],
        ['last', '补时绝杀 · 艺术化模拟'],
        ['penalty', '点球挑战'],
        ['training', '自由训练'],
        ['cup', '冠军庆典'],
        ['replay', '精彩片段演示'],
        ['timeline', '比赛日时间轴'],
      ]
        .map(([k, l]) => btn(k, l))
        .join('') +
      '</div><p class="byline">SANTIAGO BERNABÉU　·　MADRID</p></article>';
  }
  function exit() {
    if (!active) return;
    active = false;
    menu = false;
    drawer = false;
    holding = 0;
    primed = false;
    shot = null;
    ui.hidden = true;
    ui.replaceChildren();
    world!.group.removeFromParent();
    handheld.show('');
    bowl.ripple(0, 0, 1, 0);
    matchday.emit('score', { home: 0, away: 0 });
    audio.matchMix(0, 0, 0, 0);
    tour.leave();
    cameras.suspended = false;
    document.body.classList.remove('ingame', 'gameWalk');
    h.exit();
  }
  function panel() {
    const s = clockState(time, scenario);
    $('controls').innerHTML =
      '<h3>观赛控制</h3>' +
      sel('mdCam', '机位', Object.entries(cams), cam) +
      sel('mdPhase', '比赛日时间轴', numPairs(phases.map((p) => p[1])), String(s.i)) +
      '<label>时间节点<input id="scrub" aria-label="比赛日时间节点" type="range" min="0" max="' +
      (total - 0.1) +
      '" value="' +
      time +
      '"></label>' +
      sel(
        'mdSpeed',
        '体验速度',
        [
          ['.5', '慢动作'],
          ['1', '正常'],
          ['2', '2 倍'],
          ['4', '4 倍'],
          ['8', '8 倍'],
        ],
        String(rate),
      ) +
      sel(
        'mdCrowd',
        '观众数量',
        [
          ['0', '空场'],
          ['.18', '少量'],
          ['.5', '半场'],
          ['1', '满场'],
        ],
        String(density).replace(/^0\./, '.'),
      ) +
      sel(
        'mdTheme',
        '看台 TIFO',
        numPairs(['The White Fortress', 'Kings of Europe', 'Madrid, Our Home']),
        String(theme),
      ) +
      sel(
        'mdWeather',
        '环境',
        [
          ['auto', '随比赛日'],
          ['day', '晴天'],
          ['dusk', '黄昏'],
          ['match', '夜场'],
          ['rain', '小雨'],
          ['closed', '闭顶比赛'],
        ],
        weather,
      ) +
      sel(
        'mdQuality',
        '画质',
        [
          ['high', '高'],
          ['medium', '中'],
          ['low', '低'],
        ],
        quality,
      ) +
      '<label>音量<input id="mdVolume" type="range" min="0" max="1" step=".01" value="' +
      audio.volume +
      '"></label><label>赛事灯效<input type="checkbox" id="mdFX" ' +
      (special ? 'checked' : '') +
      '></label>' +
      '<label>球迷昵称<input id="mdName" maxlength="18"></label><div class="buttons">' +
      [
        ['stand', standing ? '坐下' : '站起'],
        ['scarf', '举围巾'],
        ['flag', '挥旗'],
        ['clap', '鼓掌'],
        ['phone', '手机灯'],
        ['ticket', '保存纪念票'],
        ['collection', '纪念收藏'],
        ['photo', '无 UI 摄影'],
        ['save', '拍照收藏'],
        ['exit', '返回自由参观'],
      ]
        .map(([k, l]) => btn(k, l))
        .join('') +
      '</div>';
    $<HTMLInputElement>('mdName').value = pass.name;
    $('controls').hidden = !drawer;
  }
  function hud() {
    ui.innerHTML =
      '<div id="score"><small id="clock">00:00</small><b>MAD</b><strong id="digits"></strong><b>ATL</b></div><div class="matchBar"><div><small>MATCHDAY　/　MADRID</small><strong id="phaseName"></strong></div>' +
      btn('pause', paused ? '继续' : '暂停') +
      btn('controls', '观赛控制') +
      btn('menu', '节目单') +
      btn('exit', '退出') +
      '</div><aside id="controls" hidden></aside>';
    if (mode === 'penalty')
      ui.insertAdjacentHTML(
        'beforeend',
        '<div class="pk"><h3>点球挑战</h3>' +
          sel(
            'difficulty',
            '难度',
            numPairs(['自由练习', '普通', '困难', '万人看台压力']),
            String(keeperLevel),
          ) +
          '<label>左右<input id="aimX" type="range" min="-4.2" max="4.2" step=".05" value="-1.9"></label><label>高度<input id="aimY" type="range" min=".2" max="3" step=".05" value="1.5"></label>' +
          btn('shoot', '开始蓄力') +
          ' <meter id="gauge" min="0" max="1"></meter><output id="pkResult">选择落点，点击蓄力，再点击射门</output></div>',
      );
    panel();
  }
  function begin(key: string) {
    if (!active) open();
    mode = key === 'timeline' || key === 'entry' ? 'day' : (key as GameMode);
    if (key === 'day' && scenario === 4) mode = 'training';
    menu = false;
    drawer = key === 'timeline';
    paused = false;
    rate = key === 'replay' ? 0.5 : 1;
    time =
      starts[
        key === 'entry'
          ? 7
          : mode === 'last' || mode === 'replay'
            ? 12
            : mode === 'training'
              ? 4
              : mode === 'day'
                ? 0
                : 9
      ];
    age = 0;
    shot = null;
    points = attempts = streak = 0;
    result = '';
    primed = false;
    holding = 0;
    priorPhase = -1;
    effective = '';
    leg = -1;
    score = '';
    snapCam = true;
    boost = 0;
    world!.snap();
    yawOffset = tiltOffset = 0;
    cam =
      key === 'entry'
        ? 'director'
        : mode === 'penalty' || mode === 'cup' || mode === 'last' || mode === 'replay'
          ? 'director'
          : cam;
    souvenir('首次主场比赛纪念票');
    if (scenario === 2) souvenir('欧战主题之夜纪念卡');
    if (mode === 'cup') souvenir('冠军庆典纪念卡');
    hud();
  }
  function seek(t: number) {
    mode = 'day';
    time = T.MathUtils.clamp(t, 0, total - 0.01);
    priorPhase = -1;
    leg = -1;
    effective = '';
    snapCam = true;
    world!.snap();
    hud();
  }
  function collection() {
    const all = [
      '首次主场比赛纪念票',
      '欧战主题之夜纪念卡',
      '点球挑战纪念卡',
      '补时绝杀纪念票',
      '冠军庆典纪念卡',
      ...outfit,
      '球场摄影作品',
    ];
    const owned = all.filter((v) => pass.cards.includes(v));
    card = owned.includes(card) ? card : owned[0];
    const photos = readPhotos();
    $('controls').innerHTML =
      '<h3>比赛日收藏</h3>' +
      sel(
        'mdCard',
        '已收藏',
        owned.map((v) => [v, v]),
        card,
      ) +
      '<div class="buttons">' +
      btn('cardPNG', '导出纪念卡 PNG') +
      btn('backControls', '返回控制') +
      '</div>' +
      photos
        .map(
          (src, i) =>
            '<a class="savedPhoto" download="Bernabeu-photo-' +
            (i + 1) +
            '.jpg" href="' +
            src +
            '"><img alt="球场摄影作品 ' +
            (i + 1) +
            '" src="' +
            src +
            '"></a>',
        )
        .join('');
  }
  function ticket(isCard = false) {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 520;
    const p = c.getContext('2d')!;
    p.fillStyle = '#efe8d7';
    p.fillRect(0, 0, 1200, 520);
    p.fillStyle = '#16263f';
    p.fillRect(0, 0, 870, 225);
    stadiumArt(p, 482, 15, 340, 176);
    p.fillStyle = '#c7af7e';
    p.font = '19px monospace';
    p.fillText('MADRID   /   MATCHDAY SERIES', 36, 45);
    p.fillStyle = '#faf3df';
    p.font = '68px Georgia';
    p.fillText(isCard ? 'Colección' : 'Bernabéu', 34, 143);
    p.font = '20px sans-serif';
    p.fillText(scenarios[scenario] + '   ·   虚构演示赛事', 40, 197);
    p.fillStyle = '#1c2d42';
    p.font = '32px Georgia';
    p.fillText(pass.name, 38, 306);
    p.font = '21px sans-serif';
    p.fillText(
      (cams[cam] || '主看台') +
        '　/　第 ' +
        (1 + Object.keys(cams).indexOf(cam) * 2) +
        ' 排　/　座位 ' +
        pass.number,
      38,
      375,
    );
    p.font = '16px sans-serif';
    p.fillText('非官方虚拟纪念品　·　' + pass.date, 38, 470);
    p.strokeStyle = '#ab9c80';
    p.setLineDash([6, 5]);
    p.beginPath();
    p.moveTo(870, 0);
    p.lineTo(870, 520);
    p.stroke();
    p.font = '24px monospace';
    p.fillText(isCard ? 'EDICIÓN LOCAL' : 'ADMIT ONE', 911, 75);
    if (isCard) {
      p.font = '23px sans-serif';
      p.fillText(card, 910, 162, 255);
    }
    p.font = '46px Georgia';
    p.fillText('B / ' + pass.serial, 903, 274, 258);
    p.font = '18px monospace';
    p.fillText('WHITE FORTRESS', 911, 465);
    const a = document.createElement('a');
    a.download = 'Bernabeu-' + (isCard ? card : 'MD') + '-' + pass.serial + '.png';
    a.href = c.toDataURL();
    a.click();
  }
  function shoot() {
    if (paused || (shot && shot.age < 1.30)) return;
    if (!primed) {
      primed = true;
      holding = 0;
      shot = null;
      $('pkResult').textContent = '再次点击确认力度';
      return;
    }
    primed = false;
    const speed = 13 + power * 17,
      x = +$<HTMLInputElement>('aimX').value,
      y = +$<HTMLInputElement>('aimY').value;
    const read = Math.random() < [0.12, 0.37, 0.62, 0.74][keeperLevel];
    const predicted = read ? x * 0.82 : (Math.random() - 0.5) * 5.6;
    const k = T.MathUtils.clamp(predicted + (Math.random() - 0.5) * (0.88 - 0.16 * keeperLevel), -2.85, 2.85);
    const onTarget = Math.abs(x) < 3.53 && y < 2.48;
    shot = { age: -instepContact, x, y, speed, keeper: k, saved: false, onTarget };
    result = '';
    attempts++;
    leg = -1;
  }
  function interact(k: string) {
    if (k === 'menu') {
      open();
      return;
    }
    if (k === 'exit') {
      exit();
      return;
    }
    if (k in labels || k === 'entry' || k === 'timeline') {
      begin(k);
      return;
    }
    if (k === 'controls') {
      drawer = !drawer;
      panel();
      if (mode === 'penalty') ui.querySelector<HTMLElement>('.pk')!.hidden = drawer;
    }
    if (k === 'pause') {
      paused = !paused;
      ui.querySelector('[data-game=pause]')!.textContent = paused ? '继续' : '暂停';
    }
    if (k === 'backControls') panel();
    if (k === 'collection') collection();
    if (k === 'cardPNG') ticket(true);
    if (k === 'shoot') shoot();
    if (k === 'ticket') ticket();
    if (k === 'photo') h.photo();
    if (k === 'save') {
      const thumbnail=h.save();if(!thumbnail)return;
      try {
        localStorage.setItem(
          'bernabeu.match.photos',
          JSON.stringify([thumbnail, ...readPhotos()].slice(0, 6)),
        );
        souvenir('球场摄影作品');
      } catch {
        h.toast('照片已导出，本地收藏空间不足');
      }
    }
    if (k === 'stand') {
      standing = !standing;
      panel();
    }
    if (['scarf', 'flag', 'clap', 'phone'].includes(k)) {
      boost = 1;
      audio.matchCue('clap');
      handheld.show(k);
      if (k === 'scarf') souvenir(outfit[0]);
    }
  }
  ui.onclick = (e) => {
    e.stopPropagation();
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-game]');
    if (el) interact(el.dataset.game!);
  };
  ui.onchange = (e) => {
    const el = e.target as HTMLInputElement,
      v = el.value;
    switch (el.id) {
      case 'mdCard':
        card = v;
        break;
      case 'mdExcerpt':
        highlight = v as Routine;
        break;
      case 'scenario':
        scenario = +v;
        theme = scenario === 2 ? 1 : scenario === 3 ? 2 : 0;
        break;
      case 'mdSeat':
      case 'mdCam':
        cam = v;
        effective = '';
        snapCam = true;
        yawOffset = tiltOffset = 0;
        break;
      case 'mdPhase':
        seek(starts[+v]);
        break;
      case 'scrub':
        seek(+v);
        break;
      case 'mdSpeed':
        rate = +v;
        break;
      case 'mdCrowd':
        density = +v;
        break;
      case 'mdTheme':
        theme = +v;
        break;
      case 'mdWeather':
        weather = v;
        h.rain(v === 'rain');
        h.roof(v === 'closed' ? 1 : 0);
        break;
      case 'mdQuality':
        quality = v;
        h.quality(v);
        break;
      case 'mdFX':
        special = el.checked;
        break;
      case 'mdName':
        pass.name = approvedCaption(v.trim() || 'VISITANTE');
        el.value = pass.name;
        savePass(pass);
        break;
      case 'difficulty':
        keeperLevel = +v;
        break;
    }
  };
  ui.oninput = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'mdVolume') void audio.set(+el.value);
  };
  const canvas = document.querySelector<HTMLCanvasElement>('#stage canvas')!;
  canvas.addEventListener('pointerdown', (e) => {
    if (active && !menu && cam !== 'visit') {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (active && dragging) {
      yawOffset -= e.movementX * 0.0027;
      tiltOffset = T.MathUtils.clamp(tiltOffset - e.movementY * 0.0027, -0.9, 0.9);
    }
  });
  canvas.addEventListener('pointerup', () => (dragging = false));
  canvas.addEventListener('pointercancel', () => (dragging = false));
  function tick(dt: number) {
    if (!active) return;
    const delta = paused || menu ? 0 : dt * rate;
    if (mode === 'day' || mode === 'last' || mode === 'replay') time = Math.min(time + delta, total - 0.001);
    if (mode === 'free') {
      time += delta;
      if (time >= starts[10]) {
        time = starts[9];
        world!.snap();
      }
    }
    if (mode === 'training') time = starts[4] + (age % phases[4][2]);
    handheld.tick(dt);
    age += delta;
    if(shot){const previous=shot.age;shot.age+=delta;if(previous<0 && shot.age>=0)audio.matchCue('kick');}
    if (primed) {
      holding += delta;
      power = 0.13 + (0.87 * (1 - Math.cos(holding * 3.7))) / 2;
    }
    const endTime=mode==='last'?starts[14]-.001:total-.001;
    if(time>endTime)time=endTime;
    const s=clockState(time,scenario);
    if (time >= endTime-.001 && !paused) {
      paused = true;
      if (!menu) ui.querySelector('[data-game=pause]')!.textContent = '继续';
    }
    const routine: Routine =
      mode === 'replay'
        ? highlight
        : s.id === 'first' && s.local >= 38 && s.local < 76
          ? 'corner'
          : s.id === 'second' && s.local < 38
            ? 'freeKick'
            : 'open';
    const w = world!.update(
      s,
      mode,
      age,
      delta,
      density,
      theme,
      special,
      shot,
      boost,
      cameras.camera.position,
      routine,
      cam==='visit',
    );
    boost = Math.max(0, boost - delta * 0.43);
    bowl.ripple(w.impact, age, w.side, shot?.x ?? 2.5);
    if (mode === 'penalty' && shot && shot.age >= 11 / shot.speed && !result) {
      result = shot.saved ? '门将扑救' : shot.frame ? '击中门框' : shot.onTarget ? '进球' : '偏出球门';
      if (shot.onTarget && !shot.saved) {
        points++;
        streak++;
        boost = 1;
        audio.matchCue('net');
      } else streak = 0;
      if (streak >= 3) {
        souvenir('点球挑战纪念卡');
        result += ' · 纪念卡已收藏';
      }
    }
    const pk = mode === 'penalty',
      cup = mode === 'cup';
    const showScore = pk ? points + ' / ' + attempts : s.home + ' – ' + s.away;
    const title = pk || cup || mode === 'training' || mode === 'replay' ? labels[mode] : s.label;
    if (!menu) {
      $('score').hidden = cup;
      const teams = $('score').querySelectorAll('b');
      teams[0].textContent = pk ? '进球' : 'MAD';
      teams[1].textContent = pk ? '尝试' : 'ATL';
      $('digits').textContent = showScore;
      $('clock').textContent = pk ? 'PK' : cup ? 'FT' : s.clock;
      $('phaseName').textContent = title;
      ui.querySelector('.matchBar small')!.textContent =
        s.id === 'last' ? 'ONE LAST CHANCE' : 'MATCHDAY　/　MADRID';
      if (pk) {
        $<HTMLMeterElement>('gauge').value = power;
        ui.querySelector('[data-game=shoot]')!.textContent = primed
          ? '确认射门'
          : shot
            ? '再次挑战'
            : '开始蓄力';
        if (result) $('pkResult').textContent = result;
      }
    }
    if (score !== showScore) {
      if (!pk && !cup && score && s.goal && s.playtime >= 24.75 && s.playtime < 26) {
        audio.matchCue('net');
        matchday.emit('goal', { side: s.attack ? 'away' : 'home' });
        if (s.id === 'last') souvenir('补时绝杀纪念票');
      }
      matchday.emit('score', { home: s.home, away: s.away });
      score = showScore;
    }
    if (priorPhase !== s.i) {
      if (s.id === 'warm') matchday.emit('warmup', {});
      if (s.id === 'entry') matchday.emit('entry', {});
      if (s.id === 'lights') matchday.emit('tifo', { sector: 1 });
      if (s.id === 'kick' || s.id === 'end') audio.matchCue('whistle');
      if (s.id === 'end') {
        matchday.emit('fulltime', {});
        souvenir(outfit[1]);
      }
      if (s.id === 'kick') matchday.emit('kickoff', {});
      if (s.id === 'half') matchday.emit('halftime', {});
      priorPhase = s.i;
    }
    const goalFlash = w.impact > 0 || s.id === 'goal' || (pk && result.startsWith('进球'));
    const caption = cup
      ? 'CAMPEONES   ✦   MADRID'
      : goalFlash
        ? 'GOOOL   /   ' + showScore
        : pk
          ? 'PENALTIS    ' + showScore
          : s.i < 7
            ? 'BIENVENIDOS   /   ' + Math.ceil(starts[8] - time) + ' s'
            : s.id === 'entry'
              ? 'XI   /   ' +
                roster.numbers[Math.floor(s.local / 3) % 11] +
                '   ' +
                approvedCaption(roster.home[Math.floor(s.local / 3) % 11]).toUpperCase()
              : s.id === 'half'
                ? 'DESCANSO    ' + showScore
                : s.i >= 14
                  ? 'FINAL    ' + showScore
                  : 'MAD   ' + showScore + '   ATL     ' + s.clock;
    bowl.caption(mode === 'replay' ? 'HIGHLIGHT DEMO    ' + caption : caption);
    if (!menu && w.leg !== leg && s.i >= 9 && s.i <= 12 && !pk && !cup && leg >= 0)
      audio.matchCue('kick', clampPan(w.ball.x / 38));
    leg = w.leg;
    const sceneLight =
      weather === 'auto'
        ? cup || pk || mode === 'last' || mode === 'replay'
          ? 'match'
          : s.i === 0 ? 'dawn' : s.i < 3
            ? 'day'
            : s.i < 6
              ? 'dusk'
              : s.i === 17
                ? 'night'
                : scenario === 0
                  ? 'day'
                  : 'match'
        : weather === 'closed' || weather === 'rain'
          ? 'match'
          : weather;
    h.light(sceneLight);
    lightLevel = T.MathUtils.damp(
      lightLevel,
      !special
        ? 1
        : cup
          ? 1.08 + 0.11 * Math.sin(age * 0.85)
          : s.id === 'lights'
            ? 0.35 + 0.65 * s.progress
            : goalFlash
              ? 1.26
              : s.id === 'night'
                ? 0.3
                : 1,
      2,
      dt,
    );
    let view = cam;
    if (view === 'director')
      view = pk
        ? 'penalty'
        : cup
          ? 'trophy'
          : s.i === 1
            ? 'plaza'
            : s.i === 2
              ? 'gate'
              : s.id === 'locker'
                ? 'locker'
                : s.id === 'entry'
                  ? 'walkIn'
                  : s.id === 'warm'
                    ? 'practice'
                    : s.id === 'last' || s.id === 'goal'
                      ? 'attack'
                      : s.id === 'lights'
                        ? 'tifo'
                        : 'tv';
    const roaming = view === 'visit';
    const indoor = ['visit', 'suite', 'gate', 'hall', 'locker', 'walkIn'].includes(view);
    if (view !== effective) {
      document.body.classList.toggle('gameWalk', roaming);
      if (roaming) {
        tour.go('gate');
        cameras.suspended = false;
        h.toast('WASD 行走 · M 楼层地图 · E 互动');
      } else if (indoor) {
        tour.go(view === 'walkIn' ? 'passage' : view === 'hall' ? 'gate' : view);
        cameras.suspended = true;
      } else {
        tour.leave();
        cameras.place(cameras.camera.position.clone(), w.ball);
        cameras.key = 'match';
        cameras.walk = false;
        cameras.suspended = false;
      }
      effective = view;
      snapCam = true;
    }
    const c = cameras.camera;
    if (roaming) {
      cameras.update(dt, true);
      eye.copy(c.position);
    } else {
      target.copy(w.ball);
      target.y += 1.4;
      if (view === 'suite') {
        place.set(-77.5, 26.88, 2.55);
        target.set(0, 3, 6);
      } else if (view === 'locker') {
        place.set(-85.7, 2.68, 3.4);
        target.set(-81.5, 2.15, -2.8);
      } else if (view === 'gate' || view === 'hall') {
        place.set(view === 'gate' ? -100 : -90, 2.65, -31.7);
        target.set(-89.7, 2.24, view === 'gate' ? -32 : -19);
       } else if (view === 'walkIn') {
        const u=T.MathUtils.smoothstep(s.progress,0,1);
        place.set(-72+34*u,2.57,0);
        target.set(-25,3.4+u*2,0);
      } else if (view === 'trophy') {
        place.set(4.5,4.6,12);
        target.set(0, 2.42, 0);
      } else if (view === 'penalty') {
        place.set(-4.8, 2.9, 35.7);
        target.set(0, 1.65, 52.6);
      } else if (view === 'tifo') {
        place.set(-9, 6.8, -26);
        target.set(0, 22, 87);
      } else if (view === 'attack') {
        const opening=s.id==='last'?1-T.MathUtils.smoothstep(s.local,0,6):0;
        const panorama=s.id==='goal'?T.MathUtils.smoothstep(s.local,3,14):0;
        place.set(-42-opening*6,16+opening*19+panorama*12,9+w.ball.z*.31);
        target.copy(w.ball);target.y+=1.2+opening*10;
        if(s.id==='goal')target.set(2.55,2,52.6).lerp(new T.Vector3(0,24,70),panorama);
      } else if(view==='entryWide'){place.set(-27,3.4,9);target.set(-43,1.5,0);
      } else if (view === 'practice') {
        place.set(-19, 2.7, -12);
        target.set(1, 1.4, 4);
      } else if (view === 'side' || view === 'low' || view === 'ball') {
        place
          .copy(w.ball)
          .add(
            view === 'side'
              ? new T.Vector3(-35 - w.ball.x, 3, -4)
              : view === 'low'
                ? new T.Vector3(-7, 2.8, -8)
                : new T.Vector3(-4, 2.8, -7),
          );
      } else {
        place.fromArray(cameraPos[view] || cameraPos.tv);
        if (view === 'tv') {
          place.z = w.ball.z * 0.3;
          target.lerp(new T.Vector3(0, 1.1, 0), 0.16);
        }
        if (view === 'plaza') target.set(-99, 5, -32);
        if (s.i < 4 && view === 'tv') target.set(0, 8, 0);
      }
      place.y += standing ? 0.45 : 0;
      const blend = snapCam ? 1 : 1 - Math.exp(-dt * 3.6);
      eye.lerp(place, blend);
      aim.lerp(target, blend);
      snapCam = false;
      c.position.copy(eye);
      cameras.face(aim);
      c.rotateY(yawOffset);
      c.rotateX(tiltOffset);
      c.fov = view === 'tv' ? 50 : view === 'attack' ? 57 : view === 'trophy' ? 46 : 68;
      c.updateProjectionMatrix();
    }
    c.getWorldDirection(forward);
    const dx = w.ball.x - eye.x,
      dz = w.ball.z - eye.z,
      d = Math.max(1, Math.hypot(dx, dz));
    audio.matchMix(
      w.fill * (0.46 + w.cheer * 1.8) * (s.id === 'last' && s.local > 21 && s.local < 24.7 ? 0.55 : 1),
      d,
      clampPan((-forward.z * dx + forward.x * dz) / d),
      tour.zone === 'suite'
        ? 0.86 - 0.6 * tour.suiteDoorOpen
        : indoor
          ? T.MathUtils.clamp((-eye.x - 38) / 43, 0, 1)
          : view === 'plaza'
            ? 0.83
            : 0,
    );
  }
  const clampPan = (p: number) => T.MathUtils.clamp(p, -1, 1);
  return {
    open,
    begin,
    exit,
    tick,
    resetView(){yawOffset=tiltOffset=0;snapCam=true;},
    get active() {
      return active;
    },
    get lighting() {
      return active ? lightLevel : 1;
    },
    get metrics() {
      return active
        ? {
            phase: clockState(time, scenario).id,
            time,
            mode,
            score,
            camera: effective,
            density,
            shot: result,
          }
        : null;
    },
  };
}

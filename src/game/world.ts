import { scarf } from './support';
import * as T from 'three';
import {instepContact,kickSample} from './contact';
import {gaits,gaitFor,type Gait} from './locomotion';
import { athlete, type Move } from './athlete';
import { stands } from './stands';
import { play, type State, type Routine } from './program';
import { football, cup } from '../tour/objects';
import roster from '../data/matchday-roster.json';
import { approvedCaption } from '../integration';
export type GameMode = 'day' | 'free' | 'last' | 'penalty' | 'training' | 'cup' | 'replay';
export type Shot = {
  age: number;
  x: number;
  y: number;
  speed: number;
  contact?: { position: T.Vector3; age: number };
  frame?: {x:number;y:number;age:number};
  keeper: number;
  saved: boolean;
  onTarget: boolean;
};
const clamp = T.MathUtils.clamp;
function numberPatch(n: number, dark: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const p = c.getContext('2d')!;
  p.fillStyle = dark ? '#f8ebcb' : '#263047';
  p.textAlign = 'center';
  p.font = 'bold 53px Arial';
  p.fillText(String(n), 32, 52);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(0.215, 0.21),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
}
export function matchWorld(seats: number[]) {
  const group = new T.Group(),
    audience = stands(seats);
  group.add(audience.group);
  const players = Array.from({ length: 31 }, (_, i) => {
    const a = athlete(
      i < 22
        ? i % 11 === 0
          ? 'keeper'
          : i < 11
            ? 'home'
            : 'away'
        : i < 25
          ? 'official'
          : i < 27
            ? 'staff'
            : i % 2
              ? 'home'
              : 'away',
      i,
    );
    if (i < 22) {
      a.root.name = approvedCaption((i < 11 ? roster.home : roster.away)[i % 11]);
      const patch = numberPatch(roster.numbers[i % 11], i >= 11 || i === 0);
      a.bones[a.names.spine].add(patch);
      patch.position.set(0, 0.27, -0.117);
      patch.rotation.y = Math.PI;
    }
    group.add(a.root);
    return a;
  });
  const fans = Array.from({ length: 24 }, (_, i) => {
    const a = athlete('fan', i);
    group.add(a.root);
    return a;
  });
  const scarves = fans.map(() => {
    const m = scarf();
    group.add(m);
    m.visible = false;
    return m;
  });
  const ball = football(group, 0, 0.28, 0),
    training = new T.Group();
  group.add(training);
  const balls = Array.from({ length: 5 }, () => football(training, 0, 0.28, 0));
  const cone = new T.MeshStandardMaterial({ color: '#df8547' });
  for (let i = 0; i < 18; i++) {
    const c = new T.Mesh(new T.ConeGeometry(0.18, 0.36, 10), cone);
    c.position.set(((i % 3) - 1) * 13, 0.34, Math.floor(i / 3) * 5 - 14);
    training.add(c);
  }
  const podium = new T.Group();
  group.add(podium);
  const step = new T.Mesh(
    new T.BoxGeometry(14, 0.55, 4.5),
    new T.MeshStandardMaterial({ color: '#152642', roughness: 0.55 }),
  );
  step.position.y = 0.435;
  podium.add(step);
  const lip = new T.Mesh(
    new T.BoxGeometry(14.03, 0.035, 4.53),
    new T.MeshStandardMaterial({ color: '#c4ab77', metalness: 0.65, roughness: 0.28 }),
  );
  lip.position.y = 0.65;
  podium.add(lip);
  const pedestal = new T.Mesh(new T.CylinderGeometry(.60,.68,1.12,48),step.material);
  pedestal.position.set(0,1.27,0);podium.add(pedestal);cup(podium,0,1.83,0,1.12);
  const
    paper = new T.InstancedMesh(
      new T.PlaneGeometry(0.075, 0.19),
      new T.MeshStandardMaterial({ side: T.DoubleSide, metalness: 0.57, roughness: 0.24 }),
      640,
    );
  const obj = new T.Object3D();
  for (let i = 0; i < paper.count; i++)
    paper.setColorAt(i, new T.Color(['#fff5d7', '#c7ac69', '#d9e2ed'][i % 3]));
  paper.frustumCulled = false;
  podium.add(paper);
  const shade = document.createElement('canvas');
  shade.width = shade.height = 64;
  const ctx = shade.getContext('2d')!,
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(10,18,19,.66)');
  grad.addColorStop(0.55, 'rgba(12,17,20,.28)');
  grad.addColorStop(1, 'rgba(10,18,19,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.InstancedMesh(
    new T.CircleGeometry(1, 16),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      opacity: 0.78,
      transparent: true,
      depthWrite: false,
    }),
    players.length,
  );
  shadow.frustumCulled = false;
  group.add(shadow);
  const left = new T.Vector3(),
    right = new T.Vector3();
  let snap = true,
    lastStage = '',
    impact = 0,
    prevBall = new T.Vector3();
  function update(
    s: State,
    mode: GameMode,
    t: number,
    dt: number,
    density: number,
    theme: number,
    special: boolean,
    shot: Shot | null,
    fanBoost: number,
    eye: T.Vector3,
    routine: Routine,
    roaming=false,
  ) {
    const isCup = mode === 'cup',
      pk = mode === 'penalty',
      warm = mode === 'training' || s.id === 'warm',
      entry = s.id === 'entry',
      locker = s.id === 'locker',
      post = s.id === 'goal' || s.id === 'salute' || s.id === 'end';
    const last = s.id === 'last',
      session = mode + ':' + s.id;
    const field = play(post ? 24.99 : s.id === 'kick' ? 0 : s.playtime, post ? 0 : s.attack, s.goal, routine);
    const fill =
      (isCup || pk
        ? 1
        : s.i <= 1
          ? 0
          : s.i === 2
            ? s.progress * 0.28
            : s.i === 3
              ? 0.28 + 0.72 * s.progress
              : s.id === 'exit'
                ? 1 - s.progress
                : s.id === 'night'
                  ? 0
                  : 1) * density;
    const goalCelebration =
      !warm &&
      !pk &&
      !isCup &&
      (last || s.id === 'first' || s.id === 'second') &&
      field.leg >= 12 &&
      s.goal &&
      s.playtime < 29;
    const cheer =
      goalCelebration || isCup || s.id === 'goal' || (pk && shot?.onTarget && !shot.saved && shot.age > 1)
        ? 1
        : s.id === 'lights' || entry
          ? 0.77
          : last
            ? 0.42
            : s.id === 'salute'
              ? 0.8
              : 0.14;
    const unfurl = isCup
      ? 1
      : s.id === 'lights'
        ? clamp(s.local / 5, 0, 1)
        : entry
          ? clamp((s.duration - s.local) / 7, 0, 1)
          : s.id === 'goal'
            ? Math.sin(Math.PI * s.progress) ** 0.5
            : 0;
    audience.update(t, fill, Math.max(fanBoost, cheer), unfurl, theme, special);
    training.visible = warm;
    podium.visible = isCup;
    if (isCup) {
      for (let i = 0; i < paper.count; i++) {
        const u = (t * 0.12 + i * 0.61803) % 1,
          w = i * 84.379;
        obj.position.set(
          Math.sin(w) * 12 + Math.sin(7 * u + w) * 0.8,
          1 + 14 * (1 - u ** 1.25),
          Math.cos(w * 4.25) * 6 + u * 1.6,
        );
        obj.rotation.set(w + u * 8, u * 14 + w, u * 6 + w);
        obj.scale.setScalar(1);
        obj.updateMatrix();
        paper.setMatrixAt(i, obj.matrix);
      }
      paper.instanceMatrix.needsUpdate = true;
    }
    impact = goalCelebration ? Math.max(0, 1 - (s.playtime - 24.8) / 1.4) : 0;
    let bx = field.ball.x,
      by = field.ball.y,
      bz = field.ball.z;
    ball.visible = !isCup && (pk || (s.i >= 8 && s.i <= 14 && !warm && s.id !== 'half'));
    if (pk) {
      bx = 0;
      by = 0.28;
      bz = 41.5;
      if (shot && shot.age >= 0) {
        const flight = 11 / shot.speed,
          u = Math.min(shot.age / flight, 1),
          after = Math.max(0, shot.age - flight);
        bx = shot.x * u;
        bz += 11 * u;
        by += (shot.y - 0.28) * u + 4 * (1.23 * flight * flight) * u * (1 - u);
        const stop = shot.saved ? 0.06 : shot.onTarget ? 2.05 : 4.5;
        bz += Math.min(stop, after * shot.speed * 0.64);
        by = Math.max(0.28, by - after * after * 4.9);
        // Sweep the ball centre to the goal plane to resolve grazing posts
        // and crossbar strikes even when playback advances by multiple frames.
        if(!shot.saved&&!shot.frame&&shot.age>=flight){
          const nearPost=Math.abs(Math.abs(shot.x)-3.66)<.18&&shot.y<2.84;
          const nearBar=Math.abs(shot.y-2.66)<.18&&Math.abs(shot.x)<3.84;
          if(nearPost||nearBar){shot.frame={x:shot.x,y:shot.y,age:flight};shot.onTarget=false}
        }
        if(shot.frame){
          const u=shot.age-shot.frame.age;bx=shot.frame.x+Math.sign(shot.x)*Math.min(1.6,u*1.8);
          bz=52.42-Math.min(6,u*shot.speed*.42);by=Math.max(.28,shot.frame.y+.6*u-4.9*u*u);
        }
        if (shot.contact) {
          const rebound = shot.age - shot.contact.age,
            p = shot.contact.position,
            roll = 1 - Math.exp(-rebound * 1.9);
          bx = p.x + Math.sign(p.x || 1) * roll * 1.16;
          bz = p.z - roll * 4.2;
          by = Math.max(0.28, p.y + rebound * 0.86 - rebound * rebound * 4.9);
        }
        if (!shot.saved && shot.onTarget && after > 0.12) impact = Math.max(0, 1 - (after - 0.12) / 1.2);
      }
    }
    if (post) {
      const finish=play(Math.min(26.4,25+(s.id==='goal'?s.local:2)),0,true,routine);
      bx=finish.ball.x;bz=finish.ball.z;by=finish.ball.y;
    }
    ball.position.set(bx, by, bz);
    if (!snap) {
      ball.rotation.x += (bz - prevBall.z) / 0.12;
      ball.rotation.z -= (bx - prevBall.x) / 0.12;
    }

    // Four passing lanes and one finishing drill share a clock with the actors' clips.
    const lanes = [
      [-18, -9],
      [-4, -15],
      [9, 1],
      [17, 16],
    ];
    balls.forEach((b, i) => {
      if (i === 4) {
        const age=t%4,flight=clamp((age-.55)/.73,0,1),returning=clamp((age-1.85)/1.75,0,1);
        b.position.set(1.9*flight*(1-returning),.28+1.7*4*flight*(1-flight),41+11.3*flight*(1-returning));
      } else {
        const [x,z]=lanes[i],clock=(t+i*.47)%4.4,reverse=clock>=2.2;
        const u=clamp(((clock%2.2)-.55)/1.39,0,1);
        b.position.set(x+6*(reverse?1-u:u),.28+.046*4*u*(1-u),z);
      }
    });
    players.forEach((a, i) => {
      const r = i % 11,
        side = i < 11 ? -1 : 1,
        base = field.player(Math.min(i, 21));
      let x = base.x,
        z = base.z,
        y = 0.16 + base.jump,
        yaw = base.yaw,
        action: Move = base.action,
        visible = true, warmKick:number|undefined;
      if (i >= 22) {
        x = i === 22 ? 4 + bx * 0.19 : i < 25 ? (i === 23 ? -35 : 35) : -40.7;
        z =
          i === 22
            ? bz * 0.52 - 5
            : i < 25
              ? bz * 0.5 + (i === 23 ? -10 : 10)
              : (i % 2 ? 12 : -12) + (i - 27) * 1.22;
        yaw = i === 24 ? -Math.PI / 2 : Math.PI / 2;
        action = i >= 27 ? 'sit' : 'idle';
        if (i >= 27) y = -0.20;
      }
      if (isCup && i < 22) {
        visible = i < 11;
        x = i === 9 ? 0 : ((i % 5) - 2) * 2.45 + 0.4;
        z = i === 9 ? 0.55 : -0.6 - Math.floor(i / 5) * 0.95;
        const enter = clamp((t - i * 0.13) / 3.6, 0, 1);
        z -= (1 - enter) * 2.65;
        y = 0.16 + 0.55 * clamp((z + 3.55) / 1.25, 0, 1);
        action = i === 9 ? (t > 5.4 ? 'lift' : 'carry') : enter < 1 ? 'walk' : i % 2 ? 'clap' : 'cheer';
        yaw = 0;
      } else if (pk) {
        visible = i === 8 || i === 11 || i === 22;
        if(i===8){yaw=Math.atan2(shot?.x||0,11);x=.11-.44*Math.sin(yaw);z=41.5-.44*Math.cos(yaw);action=shot && shot.age<.41?'pass':'idle';}
        if (i === 11) {
          x = shot && shot.age>=0
            ? T.MathUtils.lerp(shot.keeper * 0.16, shot.keeper, clamp(shot.age * 2.7, 0, 1))
            : Math.sin(t * 1.6) * 0.65;
          z = 52.05;
          y += shot && shot.age>0 ? Math.sin(Math.PI * clamp(shot.age / 0.85, 0, 1)) * 0.37 : 0;
          yaw = Math.PI;
          action = shot && shot.age >= .08 && shot.age < 1.23 ? (shot.keeper < 0 ? 'save' : 'saveRight') : 'defend';
        }
      } else if (s.i < 4 || s.i >= 16) {
        visible = false;
      } else if (i < 22) {
        if (warm) {
          if (i > 0 && i <= 8) {
            const j = Math.floor((i - 1) / 2),
              right = i % 2 === 0,
              [lx, lz] = lanes[j];
            x=lx+(right?6.44:-.44);z=lz+(right?.11:-.11);
            yaw=right?-Math.PI/2:Math.PI/2;
            const clock=(t+j*.47)%4.4,local=clock-(right?2.2:0)-.55;
            warmKick=kickSample(local,0);action=warmKick===undefined?'defend':'pass';
          } else if (i === 0 || i === 11) {
            x = i === 0 ? 2 * Math.sin(Math.PI * clamp((t % 4) / 2, 0, 1) * 0.5) : 0;
            z = i === 0 ? 51.5 : -50;
            yaw = i === 0 ? Math.PI : 0;
            action = i === 0 && t % 4 > .63 && t % 4 < 1.86 ? 'save' : 'defend';
          } else if (i === 9) {
            x=.04;z=40.54;yaw=.16;warmKick=t%4-.14;action=warmKick>=0 && warmKick<=.82?'pass':'idle';
          } else if (i % 3 === 0) {
            x = -14 + (i - 12) * 1.5;
            z = -23;
            yaw = i * 0.62;
            action = 'stretch';
          } else {
            const ang = t * 0.35 + i;
            x = 11 * Math.cos(ang);
            z = -26 + 4.6 * Math.sin(ang);
            yaw = Math.atan2(-11 * Math.sin(ang), 4.6 * Math.cos(ang));
            action = 'run';
          }
          if (s.id === 'warm' && s.local < 12 && mode !== 'training') {
            const q = clamp((s.local - r * 0.19) / 9, 0, 1);
            x = T.MathUtils.lerp(-43 - r * 0.55, x, q);
            z = T.MathUtils.lerp(side * 0.8, z, q);
            if (q < 1) action = 'run';
          }
        } else if (locker || s.id === 'lights') {
          visible = i < 11;
          x = -84 + (r % 4) * 1.68;
          z = -4.8 + Math.floor(r / 4) * 2.5;
          y = 0.96;
          yaw = r * 0.9;
          action = r % 3 ? 'idle' : 'stretch';
        } else if (entry) {
          const startX = -76.5 - r * 0.96;
          const walk = clamp((s.local * 1.85) / (-20 - startX), 0, 1);
          x = T.MathUtils.lerp(startX, -20, walk);
          z = side * 0.67 + clamp((walk - 0.75) / 0.25, 0, 1) * ((r - 5) * 1.12 + side * 6.35);
          y = 0.16 + 0.8 * clamp((-x - 38) / 40, 0, 1);
          yaw = Math.PI / 2;
          action = walk > 0.99 ? 'idle' : 'walk';
        } else if (s.id === 'half') {
          x = r%3 ? -40.94 : -38.4;
          z = side*(7.55+r*.87);
          if(r%3)y=-.20;
          yaw = Math.PI / 2;
          action = r % 3 ? 'sit' : 'stretch';
        } else if (post || goalCelebration) {
          const q = post
            ? clamp((s.local + (s.id === 'goal' ? 0 : 15)) / 10, 0, 1)
            : clamp((s.playtime - 24.8) / 6, 0, 1);
          if ((post ? i < 11 : Math.floor(i / 11) === s.attack) && r !== 0) {
            x = T.MathUtils.lerp(base.x, (post || s.attack === 0 ? 26 : -26) + (r % 4) * 1.05, q);
            z = T.MathUtils.lerp(base.z, (post || s.attack === 0 ? 45 : -45) + Math.floor(r / 4) * 1.1, q);
            action = q > .85 ? (r%3?'clap':'cheer') : r===8?'cheer':'run';
            yaw = 0.6;
          }
        }
      }
      if(isCup || locker || entry || s.id==="goal" || s.id==="salute" || ((!pk || i!==11) && (eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2<144))visible=false;
      a.root.visible = visible;
      const p = a.root.position;
      const dx = x - p.x,
        dz = z - p.z,
        dist = Math.hypot(dx, dz);
      const cut =
        snap ||
        !lastStage ||
        !a.root.userData.shown ||
        (lastStage !== session && (entry || locker || warm || pk || isCup || s.id === 'half'));
      const moving=action==='idle'||action==='cheer'||action in gaits;
      const desiredYaw=moving&&dist>.04?Math.atan2(dx,dz):yaw;
      const angle=Math.atan2(Math.sin(desiredYaw-a.root.rotation.y),Math.cos(desiredYaw-a.root.rotation.y));
      const cap=entry?2.2:7.2;
      const limit=Math.min(cap,Math.sqrt(16*dist))*(moving?Math.max(.08,Math.cos(angle*.68)):1);
      const velocity=Math.min(limit,(a.root.userData.speed??0)+dt*6.5);
      const step=cut?1:Math.min(1,velocity*dt/Math.max(.0001,dist));
      const speed = cut || dt === 0 ? 0 : (step * dist) / dt;
      a.root.userData.speed=speed;
      if(!cut && moving){
        if(speed>.14){action=action==='cheer'&&speed>2?'celebrateRun':gaitFor(speed);yaw=desiredYaw;}
        else if(action in gaits)action='idle';
        if(dist>.045)yaw=desiredYaw;
      }

      const yawDelta=Math.atan2(Math.sin(yaw-a.root.rotation.y),Math.cos(yaw-a.root.rotation.y));
      a.root.rotation.y+=cut?yawDelta:clamp(yawDelta,-dt*4.8,dt*4.8);
      if(!cut&&moving&&dist>.045){
        const travel=step*dist;
        p.set(p.x+Math.sin(a.root.rotation.y)*travel,y,p.z+Math.cos(a.root.rotation.y)*travel);
      }else p.set(p.x+dx*step,y,p.z+dz*step);
      a.root.userData.shown=visible;
      if(visible){
        const playback=action in gaits?Math.max(.08,speed/(gaits[action as Gait][0]*a.root.scale.x)):1;
        const contact=action==='pass'?(pk&&shot?shot.age+instepContact:warm?warmKick:base.kickTime):undefined;
        const elapsed=(a.root.userData.accumulated||0)+dt;
        if(cut||contact!==undefined||elapsed>(eye.distanceToSquared(p)>75**2?1/30:0)){
          a.pose(action,elapsed,playback,contact,action in gaits?clamp(yawDelta,-.75,.75):0);
          a.root.userData.accumulated=0;
        }else a.root.userData.accumulated=elapsed;
      }
      obj.position.set(p.x, y + 0.012, p.z);
      obj.rotation.set(-Math.PI / 2, 0, 0);
      obj.scale.set(visible ? 0.45 : 0, visible ? 0.51 : 0, 1);
      obj.updateMatrix();
      shadow.setMatrixAt(i, obj.matrix);
    });
    if (pk && shot && !shot.saved && prevBall.z < 52.52 && ball.position.z >= 51.1) {
      // Sweep this frame's ball segment against the keeper's animated body,
      // including fast shots that cross the goal plane between two frames.
      const goalie = players[11];
      goalie.root.updateMatrixWorld(true);
      const sweep = new T.Line3(prevBall, ball.position),
        closest = new T.Vector3(),
        joint = new T.Vector3();
      for (const [name, radius] of [
        ['head', 0.22],
        ['spine', 0.31],
        ['pelvis', 0.29],
        ['armL', 0.2],
        ['armR', 0.2],
        ['elbowL', 0.18],
        ['elbowR', 0.18],
        ['handL', 0.19],
        ['handR', 0.19],
        ['kneeL', 0.2],
        ['kneeR', 0.2],
        ['ankleL', 0.17],
        ['ankleR', 0.17],
      ] as const) {
        goalie.bones[goalie.names[name]].getWorldPosition(joint);
        sweep.closestPointToPoint(joint, true, closest);
        if (closest.distanceToSquared(joint) <= radius * radius && closest.z < 52.5) {
          shot.saved = true;
          shot.contact = { position: closest.clone(), age: shot.age };
          ball.position.copy(closest);
          break;
        }
      }
    }
    prevBall.copy(ball.position);
    shadow.instanceMatrix.needsUpdate = true;
    const closeSeats = audience.near(eye, fill);
    fans.forEach((a, i) => {
      const circulation = i >= 20 && fill > 0.2 && eye.x < -87 && eye.y < 5;
      const walking = (s.i >= 1 && s.i <= 3) || s.id === 'exit' || circulation;
      scarves[i].visible = false;
      a.root.visible = !roaming && !walking && i < closeSeats.length;
      if (!a.root.visible) return;
      {
        const s = closeSeats[i];
        const seatOffset=cheer>.5?0:-.5;
        a.root.userData.offset=T.MathUtils.damp(a.root.userData.offset??seatOffset,seatOffset,6,dt);
        a.root.position.set(s.x,s.y+a.root.userData.offset,s.z);
        if(a.root.position.distanceToSquared(eye)<144){a.root.visible=false;return;}
        a.root.rotation.y = Math.atan2(-s.x, -s.z);
        a.pose(cheer > 0.5 ? 'scarf' : 'sit', dt);
        if (cheer > 0.5) {
          a.root.updateMatrixWorld(true);
          a.bones[a.names.handL].getWorldPosition(left);
          a.bones[a.names.handR].getWorldPosition(right);
          const m = scarves[i];
          m.visible = true;
          m.position.copy(left).lerp(right, 0.5);
          m.position.y += 0.045;
          m.rotation.y = a.root.rotation.y;
          m.scale.x = left.distanceTo(right) + 0.12;
        }
      }
    });
    snap = false;
    lastStage = session;
    return { ball: ball.position, fill, cheer, impact, leg: field.leg, side: s.attack ? -1 : 1 };
  }
  return {
    group,
    update,
    snap() {
      snap = true;
    },
    players,
  };
}

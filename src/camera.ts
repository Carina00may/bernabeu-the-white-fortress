import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
type Triple=[number,number,number];
type View={label:string,pos:Triple,aim:Triple,fov?:number,inside?:boolean};
export const views:Record<string,View>={
  overview:{label:'建筑全景',pos:[252,111,208],aim:[0,27,0],fov:36},
  facade:{label:'银色立面',pos:[133,26,113],aim:[98,24,-24],fov:49},
  aerial:{label:'屋顶鸟瞰',pos:[64,321,42],aim:[0,23,0],fov:47},
  pitch:{label:'草坪中央',pos:[0,1.85,1],aim:[-30,17,-61],inside:true,fov:81},
  upper:{label:'顶层看台',pos:[95.6,46.85,8],aim:[-13,9,-5],inside:true,fov:78},
  goal:{label:'球门后方',pos:[2,2.3,57.2],aim:[0,7,-27],inside:true,fov:80},
  front:{label:'首排看台',pos:[44.7,3,0],aim:[0,10,-15],inside:true,fov:79},
  vip:{label:'贵宾包厢',pos:[-78,32,4],aim:[0,6,-4],inside:true,fov:74},
  bench:{label:'场边替补席',pos:[-38,2,-8],aim:[15,8,4],inside:true,fov:80},
  tunnel:{label:'球员通道出口',pos:[-42,2,0],aim:[18,6,0],inside:true,fov:80},
  roof:{label:'屋顶俯瞰',pos:[20,75,4],aim:[0,1,0],inside:true,fov:78},
  plaza:{label:'入口广场',pos:[-121,1.68,-32],aim:[-96,3.5,-32],fov:80},
};
export type WalkZone='plaza'|'pitch'|'upper';
const v=(a:Triple)=>new T.Vector3(...a);
export class Cameras{
  camera=new T.PerspectiveCamera(36,1,.15,3000);
  controls:OrbitControls;key='overview';walk=false;zone:WalkZone='pitch';auto=false;
  private progress=1;private route:T.Vector3[]=[];private aims:T.Vector3[]=[];private fovStart=36;private offset=1;private duration=1.4;
  private yaw=0;private pitchAngle=0;private keys=new Set<string>();private drag=false;private lastX=0;private lastY=0;private width=1;private height=1;
  constructor(private canvas:HTMLCanvasElement){
    this.controls=new OrbitControls(this.camera,canvas);Object.assign(this.controls,{enableDamping:true,dampingFactor:.085,rotateSpeed:.56,zoomSpeed:.8,minDistance:1.3,maxDistance:690,maxPolarAngle:Math.PI*.495,autoRotateSpeed:.7});
    this.controls.addEventListener('start',()=>{if(!this.walk)this.progress=1;});
    this.camera.position.copy(v(views.overview.pos));this.controls.target.copy(v(views.overview.aim));this.controls.update();
    const look=(x:number,y:number)=>{this.yaw-=x*.0021*this.sensitivity;this.pitchAngle=T.MathUtils.clamp(this.pitchAngle-y*.0021*this.sensitivity,-1.38,1.38);};
    canvas.addEventListener('pointerdown',e=>{if(this.suspended||!this.lookMode()||this.progress<1)return;this.drag=true;this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);if(this.walk && e.pointerType==='mouse')canvas.requestPointerLock()?.catch(()=>{});});
    canvas.addEventListener('pointermove',e=>{if(this.suspended||!this.lookMode() || this.progress<1)return;if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);else if(this.drag)look(e.clientX-this.lastX,e.clientY-this.lastY);this.lastX=e.clientX;this.lastY=e.clientY;});
    canvas.addEventListener('pointerup',()=>this.drag=false);canvas.addEventListener('pointercancel',()=>this.drag=false);
    window.addEventListener('keydown',e=>{if((e.target as HTMLElement).matches('input,select,textarea'))return;if(!this.suspended && this.walk && /^(Key[WASD]|Shift(Left|Right)|Arrow(Up|Down|Left|Right))$/.test(e.code)){e.preventDefault();this.keys.add(e.code);}});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.keys.clear());
  }
  ground?: (x:number,z:number,y:number)=>number|undefined;
  seated=false;
  sensitivity=1;
  private forwardSpeed=0;private sideSpeed=0;
  suspended=false;
  eyeHeight=1.68;
  place(pos:T.Vector3,aim:T.Vector3){
    if(document.pointerLockElement)document.exitPointerLock();
    this.keys.clear();this.forwardSpeed=this.sideSpeed=0;this.drag=false;this.key='tour';this.walk=true;this.auto=false;this.progress=1;this.offset=0;this.controls.enabled=false;
    this.camera.position.copy(pos);this.camera.fov=72;this.face(aim);this.projection();
  }
  face(aim:T.Vector3){this.camera.lookAt(aim);const d=this.camera.getWorldDirection(new T.Vector3());this.yaw=Math.atan2(-d.x,-d.z);this.pitchAngle=Math.asin(d.y);}
  private lookMode(){return this.walk||!!views[this.key].inside}
  resize(w:number,h:number){this.width=w;this.height=h;this.camera.aspect=w/h;this.projection();}
  private projection(){const w=this.width,h=this.height;
    const interior=this.walk || views[this.key]?.inside;
    const radius=this.camera.position.length();
    this.camera.near=interior?.12:T.MathUtils.clamp((radius-138)*.017,.22,3);
    this.camera.far=this.key==='tour' && radius<120 ? 1600 : 3600;
    this.camera.zoom=this.key==='overview'||this.key==='aerial'?Math.min(1,Math.max(.37,w/h/1.38)):1;this.camera.setViewOffset(w,h,-w*(w<700?0:.105)*this.offset,(w<700?h*.1:h*.015)*this.offset,w,h);}
  go(key:string,walking=false){
    const dest=views[key];if(!dest)return;
    if(document.pointerLockElement)document.exitPointerLock();this.keys.clear();this.forwardSpeed=this.sideSpeed=0;this.drag=false;
    const previous=this.key,oldInside=views[previous].inside;this.key=key;this.walk=walking;if(walking)this.zone=key as WalkZone;this.auto=false;
    this.controls.enabled=false;this.fovStart=this.camera.fov;
    const start=this.camera.position.clone(),heading=this.camera.getWorldDirection(new T.Vector3()),target=v(dest.pos),aim=v(dest.aim);
    // Use a cut for a preset flight whose segment would enter the stadium envelope.
    // The actual walk-in route and the authored prologue are driven separately.
    const crossesShell=!dest.inside && !oldInside && Array.from({length:15},(_,i)=>
      start.clone().lerp(target,(i+1)/16)).some(p=>p.y<66 &&
        (Math.abs(p.x)/113)**3.45+(Math.abs(p.z)/125)**3.45<1);
    if(previous==='tour'||previous==='match'||!!oldInside!==!!dest.inside||crossesShell){
      this.camera.position.copy(target);this.controls.target.copy(aim);
      this.camera.fov=dest.fov||36;this.progress=1;this.offset=key==='overview'?1:0;
      this.controls.enabled=!this.lookMode();this.face(aim);this.projection();return;
    }
    const oldTarget=this.controls.target.clone();if(oldInside || previous==='plaza')oldTarget.copy(start).addScaledVector(heading,30);
    this.route=[start];this.aims=[oldTarget];this.duration=1.25;
    this.route.push(target);this.aims.push(aim);this.progress=0;
  }
  private legal(x:number,z:number){
    if(this.zone==='upper')return x>=94.8 && x<=96.5 && Math.abs(z)<=41;
    if(this.zone==='plaza')return x>=-130 && x<=-115 && Math.abs(z)<=45;
    const withinBoardCorner=Math.hypot(Math.max(0,Math.abs(x)-34.5),Math.max(0,Math.abs(z)-51.9))<5.7;
    const clearOfFlags=Math.hypot(Math.abs(x)-34,Math.abs(z)-52.5)>.33;
    return withinBoardCorner && clearOfFlags && Math.abs(x)<=39 && Math.abs(z)<=56 && !(Math.abs(x)<4.2 && Math.abs(z)>52.1);
  }
  update(dt:number,clean:boolean){
    const dest=views[this.key],cam=this.camera,offsetGoal=this.key==='overview'&&!clean?1:0;
    this.offset=T.MathUtils.lerp(this.offset,offsetGoal,1-Math.exp(-dt*5));
    if(this.progress<1){
      this.progress=Math.min(1,this.progress+dt/this.duration);const t=this.progress*this.progress*(3-2*this.progress),n=this.route.length-1,q=t*n,i=Math.min(n-1,Math.floor(q));
      cam.position.lerpVectors(this.route[i],this.route[i+1],q-i);this.controls.target.lerpVectors(this.aims[i],this.aims[i+1],q-i);
      cam.fov=T.MathUtils.lerp(this.fovStart,dest.fov||36,t);cam.lookAt(this.controls.target);
      if(this.progress===1){const d=cam.getWorldDirection(new T.Vector3());this.yaw=Math.atan2(-d.x,-d.z);this.pitchAngle=Math.asin(d.y);this.controls.enabled=!this.lookMode();}
    }else if(this.lookMode()){
      cam.rotation.order='YXZ';cam.rotation.set(this.pitchAngle,this.yaw,0,'YXZ');
      if(this.walk&&!this.suspended&&!this.seated){
        let f=Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))-Number(this.keys.has('KeyS')||this.keys.has('ArrowDown')),s=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'));
        const mag=Math.max(1,Math.hypot(f,s));const speed=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')?6.2:3.6;this.forwardSpeed=T.MathUtils.damp(this.forwardSpeed,f*speed/mag,14,dt);
        this.sideSpeed=T.MathUtils.damp(this.sideSpeed,s*speed/mag,14,dt);f=this.forwardSpeed*dt;s=this.sideSpeed*dt;
        const dx=s*Math.cos(this.yaw)-f*Math.sin(this.yaw),dz=-s*Math.sin(this.yaw)-f*Math.cos(this.yaw);
        if(this.key==='tour'&&this.ground){
          for(const [x,z] of [[cam.position.x+dx,cam.position.z],[NaN,cam.position.z+dz]]){
            const nx=Number.isNaN(x)?cam.position.x:x,ground=this.ground(nx,z,cam.position.y-this.eyeHeight);
            if(ground!==undefined)cam.position.set(nx,ground+this.eyeHeight,z);
          }
        }else {if(this.legal(cam.position.x+dx,cam.position.z))cam.position.x+=dx;if(this.legal(cam.position.x,cam.position.z+dz))cam.position.z+=dz;}
      }
    }else{this.controls.autoRotate=this.auto;this.controls.update(dt);}
    this.projection();
  }
}

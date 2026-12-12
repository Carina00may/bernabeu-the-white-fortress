import {captureMode,captureDimensions,installCapture,type Pose} from './capture';
import {progress} from './boot';
import {loadPass} from './tour/pass';
import {chamartin} from './history';
import * as T from 'three';
import {buildAmenities} from './amenities';
import {buildShell} from './shell';
import {buildCity} from './city';
import {buildBowl} from './bowl';
import {Cameras,views,type WalkZone} from './camera';
import {atmosphere,type LightMode} from './atmosphere';
import {Ambience} from './audio';
import {createExpansionAnchors} from './integration';
import './style.css';
import {engineering} from './engineering/experience';
import {experience} from './game/experience';
import {openLiftShaft} from './tour/shaft';
import {createTour} from './tour/tour';
const $=<E extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<E>(q)!;
const icons:Record<string,string>={
  sound:'<path d="M4 9h4l5-4v14l-5-4H4z M16 8q5 4 0 8 M19 5q8 7 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3z M16 9l5 6m0-6-5 6"/>',
  full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  roof:'<path d="m2 11 7-6 3 2 3-2 7 6-7 4-3-2-3 2z M4 14v4l8 3 8-3v-4"/>',
  section:'<path d="m3 8 9-5 9 5-9 5z M3 12l9 5 9-5m-18 4 9 5 9-5"/>',
  photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(-26 12 12)"/><circle cx="12" cy="12" r="4"/>',
  tune:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-1 .7-2 1.2-2 3m0 2v.3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  dusk:'<path d="M2 17h20M5 20h14M7 16a5 5 0 1 1 10 0M12 3v3M3 10l3 1m15-1-3 1"/>',
  night:'<path d="M19 15A8 8 0 0 1 9 4a9 9 0 1 0 10 11z"/>',
  rain:'<path d="M6 15a4 4 0 1 1 .8-7.8A5 5 0 0 1 16 7a4 4 0 0 1 1 8 M8 17l-1 3m6-3-1 3m6-3-1 3"/>',
  arrow:'<path d="m7 10 5 5 5-5"/>'
};
const icon=(k:string)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>';
const rail=[['roof','屋顶控制'],['section','建筑剖面'],['orbit','自动环绕'],['photo','摄影模式'],['tune','展示设置'],['help','操作指引']];
$('.rail').innerHTML=rail.map(([k,name])=>'<button id="'+k+'" title="'+name+'" aria-label="'+name+'">'+icon(k)+'</button>').join('');
$('#full').innerHTML=icon('full');$('#environment').innerHTML='环境设置 '+icon('arrow');
const stage=$('#stage'),pop=$('#popover'),scene=new T.Scene();
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;stage.append(renderer.domElement);
let contextLost=false;
renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();contextLost=true;
  $('#loading').hidden=false;$('#loadStatus').textContent='图形上下文已中断，正在等待浏览器恢复';$('#retry').hidden=false;
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
  contextLost=false;$('#loading').hidden=true;$('#retry').hidden=true;resize();
});
const cameras=new Cameras(renderer.domElement),env=atmosphere(scene,renderer),audio=new Ambience();
await progress('正在构建街区与广场');
const amenities=buildAmenities(),city=buildCity();
await progress('正在安装看台与草坪');
const bowl=buildBowl();
await progress('正在组装金属外壳与活动屋盖');
const shell=buildShell();scene.add(amenities.group,city.group,bowl.group,shell.group,createExpansionAnchors());
openLiftShaft(shell.group,bowl.group);
const times:Record<LightMode,string>={dawn:'日出',day:'晴朗白天',dusk:'黄昏',night:'夜晚',match:'欧冠之夜'};
let mode:LightMode='dusk',rain=false,roof=0,roofTarget=0,cut=false,quality='high',screen=0,panel='',photo=false,cleanUI=false,nav='overview',elapsed=0,frames=0;
const visitor=loadPass();
let rooms:ReturnType<typeof createTour>|undefined;
function interiors(){
  return rooms??=createTour(renderer,scene,cameras,audio,{sync:()=>{nav='tour';sync();},toast,photo:()=>togglePhoto(),time:s=>{mode=s as LightMode;sync();},moment:enterMoment,engineer:()=>$('#engineeringEntry').click()},visitor,bowl.seats);
}
const tour={
  get active(){return rooms?.active??false;},get enclosed(){return rooms?.enclosed??false;},
  get zone(){return rooms?.zone??'';},get suiteDoorOpen(){return rooms?.suiteDoorOpen??0;},pass:visitor,
  go:(id:string)=>interiors().go(id),map:()=>interiors().map(),ticket:()=>interiors().ticket(),
  cupStudy:()=>interiors().cupStudy(),kitStudio:()=>interiors().kitStudio(),leave:()=>rooms?.leave(),
  section:(on:boolean)=>{if(on)interiors().section(true);else rooms?.section(false);},
  update:(dt:number,night:number,wet:number)=>rooms?.update(dt,night,wet)
};
let saved={mode:mode as LightMode,rain,roof:roofTarget,screen,volume:audio.volume,quality};
const game=experience(scene,cameras,tour,bowl,audio,{
  enter(){saved={mode,rain,roof:roofTarget,screen,volume:audio.volume,quality};chooseView('upper');screen=1;roofTarget=0;rain=false;},
  exit(){mode=saved.mode;rain=saved.rain;screen=saved.screen;quality=saved.quality;renderer.shadowMap.enabled=quality!=='low';resize();void audio.set(saved.volume).then(sync);chooseView('overview');roofTarget=saved.roof;},
  light(v){mode=v as LightMode;},quality(v){if(captureMode)return;quality=v;renderer.shadowMap.enabled=v!=='low';resize();},
  roof(v){roofTarget=v;},rain(v){rain=v;},photo:()=>togglePhoto(),save:()=>save(true),toast
});
let previousMoment:{mode:LightMode,rain:boolean,roof:number}|undefined;
let historic:T.Group|undefined;
let pendingMatch=false;
let engineer:ReturnType<typeof engineering>|undefined;
$('#engineeringEntry').onclick=e=>{
  e.stopPropagation();if(engineer?.active)return;
  if(game.active)game.exit();chooseView('overview');close();cameras.controls.enabled=false;cameras.suspended=true;
  engineer??=engineering(scene,renderer,bowl,shell,{
    section:v=>tour.section(v),photo:()=>togglePhoto(),roof:()=>roof,
    setRoof:v=>{if(roof!==v)renderer.shadowMap.needsUpdate=true;roof=roofTarget=v;shell.setRoof(v*v*(3-2*v));},
    leave:()=>{pendingMatch=false;cameras.suspended=false;chooseView('overview');}
  });engineer.enter();$('#engineeringEntry').classList.add('sel');
};
document.addEventListener('click',e=>{
  if(!engineer?.active)return;
  const el=(e.target as Element).closest('button,a');
  if(el?.id==='matchEntry'&&!engineer.ready){
    e.preventDefault();e.stopImmediatePropagation();pendingMatch=true;engineer.prepareMatch();toast('正在恢复足球场地，就位后进入比赛日');return;
  }
  if(el?.matches('[data-nav],[data-view],#matchEntry,.brand,#startTour,#enter'))engineer.leave();
},true);
$('#matchEntry').onclick=e=>{e.stopPropagation();close();game.open();};
document.addEventListener('keydown',e=>{if(!engineer?.active&&!game.active&&e.code==='KeyE'&&cameras.walk&&cameras.camera.position.distanceTo(new T.Vector3(0,1.84,41.5))<3)game.begin('penalty');});
let last=performance.now(),toastTimer=0;
function toast(msg:string){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>$('#toast').classList.remove('show'),2100);}
function resize(){const [w,h]=captureMode?captureDimensions():[stage.clientWidth,stage.clientHeight];renderer.setPixelRatio(captureMode?1:Math.min(devicePixelRatio,quality==='high'?1.65:quality==='medium'?1.12:.75));renderer.setSize(w,h,false);cameras.resize(w,h);renderer.shadowMap.needsUpdate=true;}
new ResizeObserver(resize).observe(stage);resize();
const thumbs=['overview','facade','aerial','pitch','upper'];
$('#gallery').innerHTML=thumbs.map((k)=>'<button class="thumb" data-view="'+k+'"><img src="./views/'+k+'.jpg" alt=""><span>'+views[k].label+'</span></button>').join('');
function sync(){
  $('#engineeringEntry').classList.toggle('sel',!!engineer?.active);
  document.body.classList.toggle('sub',cameras.key!=='overview'||cut);document.body.classList.toggle('photo',photo);
  $('#photoTools').hidden=!photo||cleanUI||hideToolbar;$('#restorePhoto').hidden=!photo||!(cleanUI||hideToolbar);
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach(b=>b.classList.toggle('sel',b.dataset.nav===nav));
  document.querySelectorAll<HTMLElement>('[data-view]').forEach(b=>b.classList.toggle('sel',b.dataset.view===cameras.key));
  $('#shotLabel').textContent=cut?'建筑剖面':views[cameras.key].label;$('.hint').innerHTML=cameras.walk?'WASD 行走<span>·</span>拖动环顾':views[cameras.key].inside?'拖动环顾':'拖动旋转<span>·</span>滚轮缩放';
  $('#envLabel').innerHTML=icon(rain?'rain':mode==='match'?'night':(mode==='day'||mode==='dawn')?'sun':mode)+' '+times[mode]+(rain?' · 雨':'');
  $('#sound').innerHTML=icon(audio.volume?'sound':'mute');$('#roof').classList.toggle('active',!!roofTarget);$('#section').classList.toggle('active',cut);$('#orbit').classList.toggle('active',cameras.auto);
}
function close(){panel='';pop.hidden=true}
function chooseView(key:string,walk=false){
  if(!views[key])return;if(previousMoment){mode=previousMoment.mode;rain=previousMoment.rain;roofTarget=previousMoment.roof;previousMoment=undefined;}if(historic)historic.visible=false;amenities.group.visible=true;tour.leave();tour.section(false);cut=false;shell.setSection(false);bowl.setSection(false);amenities.setSection(false);if(views[key].inside || key==='aerial')roofTarget=0;
  if(key==='plaza'||key==='tunnel')interiors();
  if(key==='vip'){tour.go('suite');close();return;}
  cameras.go(key,walk);nav=walk?'walk':views[key].inside?'inside':'overview';close();sync();renderer.shadowMap.needsUpdate=true;
}
function enterMoment(value:string){
  chooseView(value==='empty'?'upper':'overview');
  if(value==='europe'){
    game.open();const scenario=$<HTMLSelectElement>('#scenario');scenario.value='2';
    scenario.dispatchEvent(new Event('change',{bubbles:true}));game.begin('last');return;
  }
  previousMoment={mode,rain,roof:roofTarget};rain=value==='rain';mode=value==='sunset'?'dusk':'night';
  if(value!=='empty')tour.go(value==='sunset'?'sky':value==='museum'?'cups':'suite');
  sync();
}
type Option=[string,string];
const options=(cmd:string,items:Option[],active:string)=>'<div class="choices">'+items.map(([k,label])=>'<button data-cmd="'+cmd+'" data-val="'+k+'" class="'+(active===k?'sel':'')+'">'+label+'</button>').join('')+'</div>';
function drawPanel(){
  let title='',body='';
  if(panel==='stay'){title='STAY A LITTLE LONGER';body=stayForm();}
  if(panel==='explore'){title='EXPLORE · 探索伯纳乌';body=options('destination',[['overview','建筑全景'],['upper','看台'],['walk','步行起点'],['gate','检票大厅'],['map','楼层地图']],'')+options('curate',[['architecture','建筑之旅'],['glory','荣耀之旅'],['quiet','静谧之旅'],['stay','再待一会儿']],'');}
  if(panel==='heritage'){title='HERITAGE · 历史与荣誉';body=options('destination',[['1947','1947 新查马丁 · 体量示意'],['modern','现代球场 · 同机位'],['history','历史长廊'],['cups','荣誉博物馆'],['silverware','观察双耳杯'],['shirts','球衣展厅']],'');}
  if(panel==='moments'){title='SPECIAL MOMENTS · 特殊时刻';body=options('moment',[['europe','欧洲之夜'],['empty','凌晨三点'],['museum','午夜博物馆'],['sunset','屋顶日落'],['rain','雨夜包厢']],'');}
  if(panel==='madrid'){title='MY MADRID · 我的马德里';body=options('destination',[['ticket','参观档案与收藏'],['locker','私人储物柜'],['kitStudio','定制球衣'],['shop','球迷商店']],'');}
  if(panel==='settings'){title='SETTINGS · 设置';body=options('settings',[['environment','时间与天气'],['tune','画质与环屏'],['sound','声音'],['help','操作指引']],'')+'<p class="credit">本项目为非官方球迷创作及 AI 辅助开发的数字交互艺术作品，与皇家马德里足球俱乐部及相关赛事组织不存在官方合作或授权关系。</p>';}
  if(panel==='environment'){title='光照与天气';body='<label>时间</label>'+options('time',Object.entries(times),mode)+'<label>天气</label>'+options('weather',[['dry','晴朗'],['rain','雨天']],rain?'rain':'dry');}
  if(panel==='tune'){title='展示设置';body='<label>画质</label>'+options('quality',[['low','低'],['medium','中'],['high','高']],quality)+'<label>环形大屏</label>'+options('screen',[['0','欢迎信息'],['1','比分'],['2','文字'],['3','赛事动画']],String(screen))+'<label for="sensitivity">环顾灵敏度</label><input id="sensitivity" type="range" min="0.4" max="1.8" step="0.1" value="'+cameras.sensitivity+'">';}
  if(panel==='sound'){title='环境音量';body='<label for="volume">城市、风与场内回响</label><input id="volume" type="range" min="0" max="100" value="'+Math.round(audio.volume*100)+'">';}
  if(panel==='help'){title='操作指引';body='<div class="help">拖动旋转，滚轮缩放，右键拖动平移。<br>场内机位可拖动环顾。自由探索时使用 WASD 或方向键移动，点击画面锁定鼠标，Esc 释放。参观时用 E 互动、Shift 快走、M 查看楼层。入座后按 E 起身。<br>H 隐藏界面，再按一次恢复。R 返回建筑全景，P 保存当前画面。</div>';}
  if(panel==='views'){title='选择机位';body=options('view',Object.entries(views).filter(([v])=>v!=='plaza'&&v!=='tour'&&v!=='match').map(([v,x])=>[v,x.label]),cameras.key);}
  if(panel==='walk'){title='自由探索';body='<label>选择步行起点</label>'+options('walk',[['plaza','入口广场'],['pitch','草坪与场边'],['upper','上层通道']],cameras.walk?cameras.key:'');}
  if(panel==='roof'){title='可开合屋顶';body=options('roof',[['0','开启屋顶'],['1','关闭屋顶']],String(roofTarget));}
  pop.innerHTML='<h3>'+title+'<button id="close" aria-label="关闭">×</button></h3>'+body;pop.hidden=false;$('#close').onclick=close;
  if(panel==='tune')$('#sensitivity').oninput=e=>{cameras.sensitivity=Number((e.target as HTMLInputElement).value);};
  if(panel==='sound')$('#volume').oninput=e=>{audio.selectedVolume=true;void audio.set(Number((e.target as HTMLInputElement).value)/100).then(sync);};
}
let guideStep=0;
const guide=['拖动旋转，滚轮缩放。触屏可双指缩放。','探索 → 步行起点。WASD 移动，E 互动，M 打开参观地图。','特殊时刻可直达夜场；设置中可调整天气与时间。','相机按钮可调焦、选画幅与导出。H 净屏，R 返回总览。'];
function guidePanel(){panel='guide';pop.hidden=false;pop.innerHTML='<h3>参观指引 · '+(guideStep+1)+' / 4</h3><p class="help">'+guide[guideStep]+'</p><div class="choices"><button id="guideNext">'+(guideStep===3?'完成':'下一步')+'</button><button id="guideSkip">跳过</button></div>';}
function openPanel(id:string){if(id==='help'){guideStep=0;guidePanel();return;}if(panel===id){close();return;}panel=id;drawPanel();}
let frozen=false,hideToolbar=false;
function togglePhoto(clean=false){hideToolbar=false;driftStart=0;$('#drift').setAttribute('aria-pressed','false');frozen=false;$('#freeze').setAttribute('aria-pressed','false');$('#freeze').textContent='暂停时间';photo=!photo;cleanUI=photo&&clean;close();sync();framePhoto();}
function section(){if(!cut){chooseView('overview');cut=true;}else cut=false;shell.setSection(cut);bowl.setSection(cut);amenities.setSection(cut);tour.section(cut);renderer.shadowMap.needsUpdate=true;sync();}
const format=$<HTMLSelectElement>('#format'), lens=$<HTMLInputElement>('#lens');
function framePhoto(){
  stage.style.removeProperty('width');stage.style.removeProperty('height');
  if(photo&&!cleanUI){
    const [a,b]=format.value.split(':').map(Number);
    const parent=stage.parentElement!,w=Math.min(parent.clientWidth,parent.clientHeight*a/b);
    stage.style.width=w+'px';stage.style.height=(w*b/a)+'px';
  }
  resize();
}
const preset=$<HTMLSelectElement>('#photoPreset');
preset.onchange=()=>{
  const key=preset.value;
  if(frozen)$('#freeze').click();
  if(key==='europe'&&engineer?.active&&!engineer.ready){toast('请先恢复足球场地');preset.value='';return;}
  if(game.active)game.exit();if(engineer?.active)engineer.leave();
  if(key==='plant'){$('#engineeringEntry').click();document.querySelector<HTMLButtonElement>('[data-eng="down"]')?.click();}
  else if(['europe','empty','sunset','rain'].includes(key))enterMoment(key);
  else if(['passage','cups','suite'].includes(key)){chooseView('overview');tour.go(key);}
  else if(key==='storm'){chooseView('overview');previousMoment={mode,rain,roof:roofTarget};mode='night';rain=true;}
  else chooseView(key);
  preset.value='';sync();
};
format.onchange=framePhoto;window.addEventListener('resize',framePhoto);
$('#freeze').onclick=()=>{frozen=!frozen;$('#freeze').textContent=frozen?'继续时间':'暂停时间';$('#freeze').setAttribute('aria-pressed',String(frozen));};
$('#resetPhoto').onclick=()=>{lens.value='1';format.value='16:9';if(engineer?.active){engineer.resetView();}else if(game.active){game.resetView();}else{if(tour.active)tour.go(tour.zone);else chooseView(cameras.key);}framePhoto();};
function renderCamera(active:T.PerspectiveCamera){
  if(!photo||cleanUI)return active;
  photoCamera.copy(active,false);photoCamera.zoom*=Number(lens.value);
  if(driftStart){const t=Math.min((performance.now()-driftStart)/18000,1),u=t*t*(3-2*t);photoCamera.rotateY((u-.5)*.085);photoCamera.zoom*=1+u*.045;}photoCamera.updateProjectionMatrix();return photoCamera;
}
let driftStart=0;
$('#drift').onclick=()=>{driftStart=driftStart?0:performance.now();$('#drift').setAttribute('aria-pressed',String(!!driftStart));};
const photoCamera=new T.PerspectiveCamera();
function save(makeThumbnail=false){
  let thumbnail='';
  const camera=renderCamera(session||introActive?artCamera:engineer?.active?engineer.camera:cameras.camera).clone();
  const aspect=photo&&!cleanUI?stage.clientWidth/stage.clientHeight:camera.aspect;
  const [w,h]=photo&&!cleanUI?(format.value==='1:1'?[3840,3840]:format.value==='9:16'?[2160,3840]:[3840,2160]):[Math.round(2160*aspect),2160];
  let result:Promise<Blob|null>;
  try{
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);if(photo&&!cleanUI)camera.clearViewOffset();camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    if(makeThumbnail){const small=document.createElement('canvas');small.width=800;small.height=Math.round(800*h/w);small.getContext('2d')!.drawImage(renderer.domElement,0,0,small.width,small.height);thumbnail=small.toDataURL('image/jpeg',.82);}
    result=new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/png'));
  }finally{resize();}
  const filename='Bernabeu-'+(tour.active?tour.zone:cameras.key)+'-'+mode+'.png';
  void result.then(blob=>{if(!blob){toast('图像导出失败');return;}
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('照片已导出');});
  return thumbnail;
}
document.addEventListener('click',e=>{
  const el=(e.target as HTMLElement).closest<HTMLElement>('button,a.brand');if(!el){if(!pop.contains(e.target as Node))close();return}
  if(game.active&&(el.dataset.nav||el.dataset.view||el.classList.contains('brand')))game.exit();
  const value=el.dataset.val||'';if(el.dataset.cmd){
    switch(el.dataset.cmd){
      case 'curate':if(value==='stay')openPanel('stay');else beginSession(value);return;
      case 'settings':openPanel(value);return;
      case 'destination':case 'moment':{
        if(game.active)game.exit();
        if(engineer?.active){if(value==='europe'&&!engineer.ready){toast('请先恢复足球场地');return;}engineer.leave();}
        if(value==='1947'||value==='modern'){
          if(cameras.key!=='aerial')chooseView('aerial');
          historic??=chamartin(bowl.grass);if(!historic.parent)scene.add(historic);
          historic.visible=value==='1947';amenities.group.visible=!historic.visible;
          close();toast(value==='1947'?'1947 · 新查马丁球场体量示意':'现代伯纳乌');sync();return;
        }
        if(el.dataset.cmd==='moment'){
          enterMoment(value);
        }else if(value==='walk'){openPanel('walk');return;}
        else if(value==='overview'||value==='upper')chooseView(value);
        else if(value==='kitStudio'){chooseView('overview');tour.kitStudio();}
        else if(value==='silverware'){chooseView('overview');tour.cupStudy();}
        else{chooseView('overview');tour.go(['ticket','map'].includes(value)?'gate':value);if(value==='ticket')tour.ticket();if(value==='map')tour.map();}
        sync();return;
      }
      case 'time':mode=value as LightMode;break;case 'weather':rain=value==='rain';break;
      case 'quality':quality=value;renderer.shadowMap.enabled=quality!=='low';resize();break;
      case 'screen':screen=Number(value);break;case 'view':chooseView(value);return;case 'walk':chooseView(value as WalkZone,true);toast('WASD 移动 · 拖动环顾');return;
      case 'roof':roofTarget=Number(value);break;
    }sync();drawPanel();return;
  }
  if(el.id==='introGuide'){openPanel('help');return;}if(el.id==='guideNext'){if(++guideStep<4)guidePanel();else close();return;}if(el.id==='guideSkip'){close();return;}
  if(el.dataset.view){chooseView(el.dataset.view);return}
  if(el.dataset.tour||el.closest('#tourPanel'))return;
  if(el.dataset.nav==='tour'||el.id==='startTour'){close();if(!tour.active){if(historic)historic.visible=false;amenities.group.visible=true;cut=false;shell.setSection(false);bowl.setSection(false);amenities.setSection(false);tour.go('gate');toast('向前走近检票口，按 E 互动');}else tour.map();return;}
  if(el.dataset.nav==='walk'){openPanel('walk');return}
  if(el.dataset.nav || el.classList.contains('brand')){e.preventDefault();chooseView(el.dataset.nav==='inside'?'upper':'overview');return;}
  if(['stay','explore','heritage','moments','madrid','settings','environment','help','roof','tune','sound'].includes(el.id)){openPanel(el.id);return;}
  switch(el.id){case 'enter':chooseView('pitch');break;case 'more':openPanel('views');break;case 'section':close();section();break;
    case 'orbit':close();if(cameras.walk||views[cameras.key].inside)chooseView('overview');cameras.auto=!cameras.auto;sync();break;
    case 'restorePhoto':if(cleanUI)togglePhoto();else{hideToolbar=false;sync();}break;
    case 'photo':case 'back':togglePhoto();break;case 'save':void save();break;
    case 'full':if(document.fullscreenElement)void document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('浏览器未开放全屏'));break;}
});
document.addEventListener('keydown',e=>{if(e.repeat || (e.target as HTMLElement).matches('input,textarea,select') || e.metaKey||e.ctrlKey||e.altKey)return;switch(e.key.toLowerCase()){case 'h':if(photo&&!cleanUI){hideToolbar=!hideToolbar;sync();}else togglePhoto(true);break;case 'p':void save();break;case 'r':if(photo)togglePhoto();if(engineer?.active)engineer.leave();else if(game.active)game.exit();else chooseView('overview');break;case 'escape':close();if(photo)togglePhoto();break;}});
sync();
window.addEventListener('stadium-audio-blocked',()=>toast('浏览器尚未允许声音，可在声音设置中重试'));
window.addEventListener('visitor-storage-unavailable',()=>setTimeout(()=>toast('本次参观仍可继续；浏览器未能保存档案'),0));
function atWestGate(){
  const p=cameras.camera.position;
  return !tour.active&&!game.active&&!engineer?.active&&cameras.walk&&cameras.key==='plaza'&&Math.abs(p.z+32)<3&&p.x>-119;
}
function enterWestGate(){if(atWestGate()){tour.go('gate');toast('检票大厅 · 向前进入公共走廊');}}
$('#westGate').onclick=enterWestGate;
window.addEventListener('keydown',e=>{if(e.code==='KeyE'&&atWestGate()){e.stopImmediatePropagation();enterWestGate();}},true);
const artCamera=new T.PerspectiveCamera();
const openingPath=new T.CatmullRomCurve3([[135,24,113],[146,41,98],[175,109,131],[103,172,68],[15,156,16],[2,82,9],[4,30,12]].map(p=>new T.Vector3(...p)));
const openingAim=new T.CatmullRomCurve3([[96,22,45],[86,26,32],[0,23,0],[0,23,0],[0,20,0],[0,8,0],[-25,10,-47]].map(p=>new T.Vector3(...p)));
let introActive=false,introTime=0;
function startPrologue(){
  try{if(localStorage.getItem('bernabeu.prologue')==='1')return;}catch{}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  introActive=true;document.body.classList.add('cinematic');$('#prologue').hidden=false;$('#skipIntro').focus();
}
function finishPrologue(){
  introActive=false;$('#prologue').hidden=true;document.body.classList.remove('cinematic');
  try{localStorage.setItem('bernabeu.prologue','1');}catch{}
  $('#startTour').focus({preventScroll:true});
}
$('#skipIntro').onclick=finishPrologue;
$('#introAudio').onclick=()=>{void audio.set(audio.volume?0:.32);$('#introAudio').textContent=audio.volume?'关闭环境声':'开启环境声';};
const places:Record<string,string>={upper:'顶层看台',touch:'草坪边缘',suite:'VIP 包厢',museum:'午夜博物馆',sunset:'屋顶观景台',rain:'雨夜玻璃窗旁',tunnel:'球员通道出口',facade:'银色外立面',aerial:'屋面与开口',section:'看台剖面',plant:'地下养护层',history:'历史长廊',shirts:'球衣陈列',passage:'球员通道',europe:'欧洲之夜',empty:'凌晨看台'};
const routes:Record<string,string[]>={architecture:['facade','aerial','upper','section','plant'],glory:['museum','history','shirts','passage','europe'],quiet:['sunset','rain','museum','empty']};
type Residence={stops:string[],index:number,age:number,drift:boolean,eco:boolean,paused:boolean,hidden:boolean,guided:boolean,music:boolean,note:number};
let session:Residence|undefined;
let beforeStay:{mode:LightMode,rain:boolean,volume:number,quality:string}|undefined;
function stayForm(){
  const select=(id:string,label:string,entries:[string,string][])=>'<label>'+label+'<select id="'+id+'">'+entries.map(([val,text])=>'<option value="'+val+'">'+text+'</option>').join('')+'</select></label>';
  return select('stayPlace','停留位置',Object.entries(places).slice(0,7))+select('stayTime','时间',[['place','场景原定光线'],...Object.entries(times)])+select('stayWeather','天气',[['place','场景原定天气'],['rain','雨天'],['dry','晴朗']])+
  '<div class="stayChecks"><label><input type="checkbox" id="stayAudio" checked> 环境声</label><label><input type="checkbox" id="stayMusic"> 轻音乐</label><label><input type="checkbox" id="stayDrift" checked> 缓慢运镜</label><label><input type="checkbox" id="stayEco"> 低功耗</label><label><input type="checkbox" id="stayHide"> 隐藏界面</label></div><button id="beginStay">在此停留 ↗</button>';
}
function showStop(){
  const s=session!;const key=s.stops[s.index];
  if(game.active)game.exit();if(engineer?.active)engineer.leave();
  if(['museum','sunset','rain','empty','europe'].includes(key))enterMoment(key);
  else if(key==='plant'){$('#engineeringEntry').click();document.querySelector<HTMLButtonElement>('[data-eng="down"]')?.click();}
  else if(key==='section'){if(!cut)section();}
  else if(views[key])chooseView(key);
  else{chooseView('overview');tour.go(key);}
  if(key==='rain'){
    cameras.place(new T.Vector3(-77.45,26.90,1.65),new T.Vector3(0,7,-8));
  }
  $('#residence span').textContent=places[key];s.age=0;
}
function stayHidden(hidden:boolean){
  if(!session)return;session.hidden=hidden;$('#residence').hidden=hidden;$('#restoreStay').hidden=!hidden;
}
function beginSession(route:string){
  const isStay=route==='stay';
  const field=(id:string)=>$<HTMLInputElement>('#stay'+id);
  const place=isStay?field('Place').value:'',time=isStay?field('Time').value:'place',weather=isStay?field('Weather').value:'place';
  const quiet=isStay&&!field('Audio').checked,hide=isStay&&field('Hide').checked;
  const settings={music:isStay&&field('Music').checked,eco:isStay&&field('Eco').checked,drift:isStay?field('Drift').checked:true};
  if(game.active)game.exit();if(engineer?.active)engineer.leave();chooseView('overview');
  beforeStay={mode,rain,volume:audio.volume,quality};session={stops:isStay?[place]:routes[route],index:0,age:0,...settings,paused:false,hidden:false,guided:!isStay,note:3};
  if(settings.eco){quality='low';renderer.shadowMap.enabled=false;resize();}
  audio.ambientEnabled=!quiet;audio.residentMusic=settings.music;void audio.set(quiet&&!settings.music?0:audio.volume||.36);
  document.body.classList.add('cinematic');showStop();
  if(time!=='place')mode=time as LightMode;if(weather!=='place')rain=weather==='rain';
  $('#pauseRoute').hidden=isStay;$('#pauseRoute').textContent='暂停';stayHidden(hide);close();
}
function endSession(){
  if(!session)return;session=undefined;
  document.body.classList.remove('cinematic');$('#residence').hidden=$('#restoreStay').hidden=true;
  if(game.active)game.exit();if(engineer?.active)engineer.leave();chooseView('overview');
  if(beforeStay){({mode,rain,quality}=beforeStay);audio.ambientEnabled=true;audio.residentMusic=null;void audio.set(beforeStay.volume);renderer.shadowMap.enabled=quality!=='low';resize();beforeStay=undefined;}sync();
}
$('#endStay').onclick=endSession;$('#hideStay').onclick=()=>stayHidden(true);$('#restoreStay').onclick=()=>stayHidden(false);
$('#pauseRoute').onclick=()=>{if(session){session.paused=!session.paused;$('#pauseRoute').textContent=session.paused?'继续':'暂停';}};
pop.addEventListener('click',e=>{if((e.target as HTMLElement).id==='beginStay')beginSession('stay');});
window.addEventListener('keydown',e=>{
  if(introActive){if(e.key==='Escape')finishPrologue();if(!['Tab','Enter',' '].includes(e.key))e.stopImmediatePropagation();return;}
  if(!session)return;
  if(e.code==='KeyH')stayHidden(!session.hidden);
  else if(e.code==='Escape'||e.code==='KeyR')endSession();
  else if(e.code==='KeyP')save();
  else if(['Enter','Tab','Space'].includes(e.code))return;
  e.stopImmediatePropagation();
},true);
function presentationCamera(active:T.PerspectiveCamera,dt:number){
  if(introActive){
    introTime+=dt;const u=Math.min(introTime/15,1);
    artCamera.copy(active,false);artCamera.clearViewOffset();artCamera.zoom=1;artCamera.fov=50;
    artCamera.position.copy(openingPath.getPoint(u));artCamera.lookAt(openingAim.getPoint(u));artCamera.updateProjectionMatrix();
    $('#prologue').classList.toggle('titled',u>.72);
    $('#prologue').style.setProperty('--fade',String(Math.max(0,(u-.96)/.04)));
    if(u===1){finishPrologue();stage.animate([{opacity:0},{opacity:1}],{duration:500});}return artCamera;
  }
  if(!session)return active;
  const s=session;if(!s.paused){
    s.age+=dt;s.note+=dt;
    if(s.music&&s.note>=4){audio.cue('music');s.note=0;}
    if(s.guided && s.age>(s.stops[s.index]==='europe'?43:12)){
      if(s.index+1<s.stops.length){s.index++;showStop();}else{endSession();return active;}
    }
  }
  artCamera.copy(active,false);artCamera.clearViewOffset();artCamera.zoom=1;
  if(s.drift)artCamera.rotateY(.055*Math.sin(s.age*.12));
  artCamera.updateProjectionMatrix();return artCamera;
}

const captureCamera=new T.PerspectiveCamera();
function frame(now:number,pose?:Pose){
  if(!captureMode && (contextLost || document.hidden || (session?.eco && now-last<1000/24-1))){requestAnimationFrame(frame);return;}

  const realDt=captureMode?1/30:Math.min((now-last)/1000,.09),dt=(photo&&frozen)||session?.paused?0:realDt;last=now;elapsed+=dt;frames++;
  if(roofTarget!==roof){roof=T.MathUtils.clamp(roof+Math.sign(roofTarget-roof)*Math.min(Math.abs(roofTarget-roof),dt/5.2),0,1);shell.setRoof(roof*roof*(3-2*roof));renderer.shadowMap.needsUpdate=true;}
  if(engineer?.active){engineer.tick(dt);if(pendingMatch&&engineer.ready){engineer.leave();game.open()}}else if(game.active)game.tick(dt);else cameras.update(session?.paused?0:realDt,photo||cut||!!session);const activeCamera=engineer?.active?engineer.camera:cameras.camera;
  const lensCamera=presentationCamera(activeCamera,realDt);
  let shot=lensCamera;
  if(game.active){
    shot.near=.12;shot.far=2800;shot.updateProjectionMatrix();
  }
  if(captureMode){
    captureCamera.copy(lensCamera,false);
    captureCamera.clearViewOffset();captureCamera.zoom=1;
    if(pose){
      captureCamera.position.fromArray(pose.position);
      captureCamera.lookAt(...pose.aim);captureCamera.fov=pose.fov;
      captureCamera.near=T.MathUtils.clamp((captureCamera.position.length()-138)*.017,.12,3);
    }
    const [w,h]=captureDimensions();captureCamera.aspect=w/h;captureCamera.updateProjectionMatrix();shot=captureCamera;
  }
  const eye=shot.position;
  city.group.visible=!engineer?.active && !tour.enclosed && (!game.active || eye.y>55);
  $('#westGate').hidden=!atWestGate();shell.nearby(eye,captureMode);
  bowl.setDistance(eye.length(),captureMode);const {night,wet}=env(mode,rain,dt,shot,roof,cut,tour.active&&!['sky','stands','touch','suite'].includes(tour.zone),game.lighting);tour.update(dt,night,wet);shell.group.visible=bowl.group.visible= !tour.enclosed && !historic?.visible;shell.setNight(night);city.update(night,wet);bowl.update(elapsed,screen,night);
  const p=eye;audio.update(wet*(Math.abs(p.x)<38&&Math.abs(p.z)<55&&p.y<55?1-roof:1),night,tour.active?(tour.zone==='passage'?'tunnel':tour.zone==='sky'?'city':tour.zone==='touch'?'pitch':'stands'):Math.abs(p.x)<99 && Math.abs(p.z)<102 && p.y<55?(cameras.key==='tunnel'?'tunnel':Math.abs(p.x)>43?'stands':'pitch'):'city',roof,engineer?.active && engineer.metrics.lens==='underground');
  renderer.render(scene,renderCamera(shot));
  if(frames===1){$('#loading').hidden=true;if(!captureMode)startPrologue();}
  if(!captureMode)requestAnimationFrame(frame);
}
if(captureMode){
  frame(0);
  installCapture(pose=>{if(contextLost)throw new Error('WebGL context lost');frame(last+1000/30,pose);},
    ()=>renderer.compileAsync(scene,engineer?.active?engineer.camera:cameras.camera),(id,pose)=>{
      tour.go(id);
      if(pose)cameras.place(new T.Vector3(...pose.position),new T.Vector3(...pose.aim));
    },()=>interiors().enterField());
}else requestAnimationFrame(frame);
// Read-only rendering counters support repeatable local GPU measurements.
Object.defineProperty(window,'stadiumMetrics',{get:()=>({frames,engineering:engineer?.active?engineer.metrics:null,matchday:game.metrics,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,position:cameras.camera.position.toArray(),zone:tour.active?tour.zone:'',direction:cameras.camera.getWorldDirection(new T.Vector3()).toArray(),memory:{...renderer.info.memory},roof,quality,view:cameras.key,mode,rain})});

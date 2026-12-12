import * as T from 'three'
import {matchday} from './matchday';
import {approvedCaption} from './integration'

type V = [number, number, number]
type Outline = { x: number, z: number, tx: number, tz: number }
const corners = 2 * Math.PI
const length = (x:number,z:number,r:number) => 4*(x+z-2*r)+corners*r

// Walk the rounded rectangle at uniform arc length. Tangents orient the seats and railings.
function outline(x:number,z:number,r:number,u:number):Outline {
  let d = ((u%1)+1)%1*length(x,z,r)
  const w=2*(x-r), h=2*(z-r), a=Math.PI*r/2
  const corner=(cx:number,cz:number,start:number):Outline=>{
    const angle=start+d/r
    return {x:cx+r*Math.cos(angle),z:cz+r*Math.sin(angle),tx:-Math.sin(angle),tz:Math.cos(angle)}
  }
  if(d<w)return {x:-x+r+d,z:-z,tx:1,tz:0}
  d-=w
  if(d<a)return corner(x-r,-z+r,-Math.PI/2)
  d-=a
  if(d<h)return {x,z:-z+r+d,tx:0,tz:1}
  d-=h
  if(d<a)return corner(x-r,z-r,0)
  d-=a
  if(d<w)return {x:x-r-d,z,tx:-1,tz:0}
  d-=w
  if(d<a)return corner(-x+r,z-r,Math.PI/2)
  d-=a
  if(d<h)return {x:-x,z:z-r-d,tx:0,tz:-1}
  d-=h
  return corner(-x+r,-z+r,Math.PI)
}

class Surfaces {
  p:number[]=[]; uv:number[]=[]; idx:number[]=[]
  quad(a:V,b:V,c:V,d:V,u0=0,u1=1) {
    const i=this.p.length/3
    this.p.push(...a,...b,...c,...d)
    this.uv.push(u0,0,u1,0,u1,1,u0,1)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  mesh(material:T.Material) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.idx);g.computeVertexNormals()
    return new T.Mesh(g,material)
  }
}
type Rim=[number,number,number,number] // half-width, half-length, corner radius, elevation
function ring(f:Surfaces,inside:Rim,outside:Rim,repeats=1) {
  const p=(q:Rim,i:number):V=>{const t=outline(q[0],q[1],q[2],i/256);return [t.x,q[3],t.z]}
  for(let i=0;i<256;i++){
    const a=p(inside,i),b=p(inside,i+1),c=p(outside,i+1),d=p(outside,i);
    // Cut the player portal through the lower terrace and its pitch-side LED board.
    const tunnel=a[0]<-39 && a[0]>-49 && inside[3]<3.55;
    const suite=a[0]<-74 && a[0]>-78 && Math.min(inside[3],outside[3])<28.45 && Math.max(inside[3],outside[3])>24.75;
    const limit=tunnel?2.06:suite?8:0;
    if(limit && Math.abs(a[0]-b[0])<.01 && Math.min(a[2],b[2])<limit && Math.max(a[2],b[2])>-limit){
      const left=T.MathUtils.clamp((limit-a[2])/(b[2]-a[2]),0,1),right=T.MathUtils.clamp((-limit-a[2])/(b[2]-a[2]),0,1);
      const lerp=(u:V,v:V,t:number)=>u.map((n,k)=>T.MathUtils.lerp(n,v[k],t)) as V;
      for(const [lo,hi] of [[0,Math.min(left,right)],[Math.max(left,right),1]])if(hi>lo)f.quad(lerp(a,b,lo),lerp(a,b,hi),lerp(d,c,hi),lerp(d,c,lo),(i+lo)/256*repeats,(i+hi)/256*repeats);
    }else f.quad(a,b,c,d,i/256*repeats,(i+1)/256*repeats);
  }
}
function canvasTexture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')!;paint(ctx)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return texture
}
const pbr=(color:T.ColorRepresentation,roughness=.75,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const seatGlyphs:Record<string,string[]> = {
  R:['1110','1001','1001','1110','1010','1001','1001'],
  E:['1111','1000','1000','1110','1000','1000','1111'],
  A:['0110','1001','1001','1111','1001','1001','1001'],
  L:['1000','1000','1000','1000','1000','1000','1111'],
  M:['10001','11011','10101','10101','10001','10001','10001'],
  D:['1110','1001','1001','1001','1001','1001','1110'],
  I:['111','010','010','010','010','010','111'],
  ' ':['00','00','00','00','00','00','00']
}
export function buildBowl(){
  const group=new T.Group();group.name='Graderío · interior'
  const add=(m:T.Object3D)=>{group.add(m);return m}
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>{
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);add(o);return o
  }
  let seed=1947
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pitch=canvasTexture(1536,2304,c=>{
    const W=1536,H=2304,sx=W/82,sz=H/118
    c.fillStyle='#245b39';c.fillRect(0,0,W,H)
    c.save();c.translate(W/2,H/2);c.scale(sx,sz)
    for(let i=0;i<18;i++) {
      const blade=c.createLinearGradient(-35.5,0,35.5,0);
      blade.addColorStop(0,i%2?'#496e46':'#416640');
      blade.addColorStop(.57,i%2?'#477547':'#426c41');
      blade.addColorStop(1,i%2?'#4c7246':'#446941');
      c.fillStyle=blade
      c.fillRect(-35.5,-52.5+i*105/18,71,105/18+.015)
    }
    c.restore()
    c.translate(W/2,H/2);c.scale(sx,sz);c.strokeStyle='#edf1da';c.fillStyle='#edf1da';c.lineWidth=.13
    c.strokeRect(-34,-52.5,68,105)
    const line=(x:number,z:number,X:number,Z:number)=>{c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.stroke()}
    const arc=(x:number,z:number,r:number,a:number,b:number)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()}
    line(-34,0,34,0);arc(0,0,9.15,0,corners)
    for(const side of [-1,1]){
      c.save();c.scale(1,side)
      for(const [w,d] of [[40.32,16.5],[18.32,5.5]])c.strokeRect(-w/2,52.5-d,w,d)
      arc(0,41.5,9.15,Math.PI+Math.asin(5.5/9.15),corners-Math.asin(5.5/9.15))
      arc(-34,52.5,1,-Math.PI/2,0);arc(34,52.5,1,Math.PI,1.5*Math.PI)
      c.beginPath();c.arc(0,41.5,.14,0,corners);c.fill();c.restore()
    }
    c.beginPath();c.arc(0,0,.16,0,corners);c.fill()
  })
  // Separate centimetre-scale texture keeps the markings sharp and grass fine from eye level.
  const fibres=canvasTexture(256,256,c=>{
    c.fillStyle='#b3bab0';c.fillRect(0,0,256,256)
    for(let n=0;n<24000;n++){
      const x=rand()*256,y=rand()*256
      c.strokeStyle=rand()>.48?'rgba(43,67,46,.27)':'rgba(235,244,225,.34)'
      c.lineWidth=.6+rand()*.6;c.beginPath();c.moveTo(x,y)
      c.lineTo(x+(rand()-.5)*2.5,y-rand()*4.2);c.stroke()
    }
  })
  fibres.wrapS=fibres.wrapT=T.RepeatWrapping;fibres.colorSpace=T.NoColorSpace
  fibres.anisotropy=8
  const turf=new T.MeshStandardMaterial({map:pitch,roughness:1,metalness:0})
  turf.onBeforeCompile=shader=>{
    shader.uniforms.grassDetail={value:fibres}
    shader.fragmentShader='uniform sampler2D grassDetail;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb *= .32 + texture2D(grassDetail, vMapUv * vec2(47.0,68.0)).rgb;'
    )
  }
  const grass=new T.Mesh(new T.PlaneGeometry(82,118),turf);grass.rotation.x=-Math.PI/2;grass.position.y=.16;grass.receiveShadow=true;add(grass)
  const concrete=pbr('#464b50'), slate=pbr('#354352'), glass=pbr('#294352',.19,.34),steel=pbr('#9ca5ac',.4,.52)
  const slab=box(0,.005,0,90,.1,123,slate),kitStart=group.children.length
  const wire:number[]=[],rails:number[]=[]
  function segment(arr:number[],a:V,b:V){arr.push(...a,...b)}
  const white=pbr('#fafbf5')
  for(const side of [-1,1]){
    box(0,2.66,side*52.5,7.44,.12,.12,white)
    for(const x of [-3.66,3.66]){
      box(x,1.41,side*52.5,.12,2.5,.12,white)
      for(let j=0;j<=16;j++){
        const q=j/16
        segment(wire,[x,.18+q*2.48,52.5*side],[x,.18+q*2.48,(55.1-q*.65)*side])
      }
      for(let j=1;j<=13;j++)segment(wire,[x,.18,(52.5+2.6*j/13)*side],[x,2.66,(52.5+1.95*j/13)*side])
    }
    for(let j=0;j<=46;j++){
      const x=-3.66+7.32*j/46
      segment(wire,[x,.18,55.1*side],[x,2.66,54.45*side])
      segment(wire,[x,2.66,54.45*side],[x,2.66,52.5*side])
    }
    for(let j=0;j<=16;j++){
      const y=.18+2.48*j/16,z=(55.1-.65*j/16)*side
      segment(wire,[-3.66,y,z],[3.66,y,z])
    }
    for(let j=0;j<13;j++)segment(wire,[-3.66,2.66,(52.5+1.95*j/12)*side],[3.66,2.66,(52.5+1.95*j/12)*side])
    for(const x of [-34,34]){
      box(x,.94,52.5*side,.045,1.56,.045,white)
      const flag=new Surfaces();flag.quad([x,1.71,52.5*side],[x+.38,1.67,52.5*side+.08],[x+.45,1.38,52.5*side+.1],[x,1.42,52.5*side]);add(flag.mesh(pbr('#efe3a3')))
    }
  }
  function lines(points:number[],color:T.ColorRepresentation,opacity=1){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    return add(new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:opacity<1,opacity})))
  }
  const net=lines(wire,'#d6d8d4',.63) as T.LineSegments;
  const pitchKit=group.children.slice(kitStart);
  const netPosition=net.geometry.attributes.position;
  let netActive=false;
  function ripple(amplitude:number,t:number,side:number,x:number){
    if(!netActive&&!amplitude)return;
    for(let i=0;i<netPosition.count;i++){
      const z=wire[i*3+2],d=Math.abs(wire[i*3]-x),depth=Math.max(0,side*z-52.56);
      netPosition.setZ(i,z+side*amplitude*depth*.28*Math.exp(-d*.65)*Math.sin(t*22-d*1.7));
    }
    netPosition.needsUpdate=true;netActive=amplitude>0;
  }
  const terraceGroups:T.Group[]=[],seatEnds:number[]=[];
  const ribbon=new T.MeshBasicMaterial({color:'#a9bfd1',side:T.DoubleSide});
  // A radial concrete frame carries each tier. The cutaway exposes the intermediate concourses.
  const frameMatrices:T.Matrix4[]=[]
  const up=new T.Vector3(0,1,0)
  function member(a:T.Vector3,b:T.Vector3,width:number,depth:number){
    const dir=b.clone().sub(a),height=dir.length()
    if(height<.05)return
    const mid=a.clone().lerp(b,.5),rotation=new T.Quaternion().setFromUnitVectors(up,dir.normalize())
    frameMatrices.push(new T.Matrix4().compose(mid,rotation,new T.Vector3(width,height,depth)))
  }
  const seats:number[]=[]
  const lettering=Array.from({length:7},(_,row)=>[...'REAL MADRID'].map(ch=>seatGlyphs[ch][row]).join('0'))
  const decks=[
    {x:43.3,z:60.8,r:13,y:.85,n:21,dx:.77,dz:.71,dy:.43},
    {x:60.7,z:76.9,r:23,y:13.4,n:19,dx:.76,dz:.68,dy:.52},
    {x:76.8,z:91,r:30,y:28.1,n:24,dx:.72,dz:.65,dy:.72}
  ]
  decks.forEach((deck,k)=>{
  const tiers=new Surfaces(),balconies=new Surfaces(),boxes=new Surfaces(),balusters=new Surfaces()
  const portals=new Surfaces(),portalTrim=new Surfaces(),lightBands=new Surfaces()
    const deckRails:number[]=[],deckGroup=new T.Group();group.add(deckGroup);terraceGroups.push(deckGroup);
    const {x,z,r,y,n,dx,dz,dy}=deck
    for(let row=0;row<n;row++){
      const X=x+row*dx,Z=z+row*dz,R=r+row*.33,Y=y+row*dy
      ring(tiers,[X,Z,R,Y],[X+dx,Z+dz,R+.33,Y])
      ring(tiers,[X,Z,R,Y-dy],[X,Z,R,Y])
      const total=Math.floor(length(X+.4,Z+.35,R)/.53)
      for(let j=0;j<total;j++){
        const u=(j+.5)/total,t=outline(X+.34,Z+.32,R,u),sector=u*40
        const aisle=Math.abs(sector-Math.round(sector))
        if(aisle<.047 || (row<4 && aisle<.134))continue
        if(k===0 && t.x< -42 && Math.abs(t.z)<2.3 && row<6)continue
        const txtRow=15-row,txtCol=Math.floor((t.z+25)/1.03)
        const pattern=k===1 && Math.abs(t.tx)<.02 && txtRow>=0 && txtRow<7 &&
          lettering[txtRow][t.x>0?txtCol:lettering[txtRow].length-1-txtCol]==='1'
        seats.push(t.x,Y,t.z,Math.atan2(-t.tz,t.tx),pattern?1:rand()*.95)
      }
    }
    const X=x+n*dx,Z=z+n*dz,R=r+n*.33,Y=y+n*dy
    const foot=(u:number,row:number,level:number)=>{
      const o=outline(x+row*dx,z+row*dz,r+row*.33,u)
      const inset=k===2 && row===n-1 && level<1?.924:1;
      return new T.Vector3(o.x*inset,level,o.z*inset)
    }
    for(let j=0;j<80;j++){
      const u=j/80
      member(foot(u,0,Math.max(.1,y-1.3)),foot(u,n,Y-1.25),.8,1.05)
      for(const row of [3,n-1]){
        member(foot(u,row,.1),foot(u,row,y+dy*row-1.15),.8,.95)
      }
      if(k>0)member(foot(u,3,y-3.2),foot(u,n-1,y-3.2),.65,.72)
    }
    if(k>0){
      const concourse=y-3.0
      ring(balconies,[x+2,z+2,r+1,concourse],[X-.2,Z-.2,R,concourse])
      ring(balconies,[X-.2,Z-.2,R,concourse-.55],[X-.2,Z-.2,R,concourse])
    }
    if(k<2)ring(balconies,[X,Z,R,Y-.6],[X+2,Z+2,R,Y-.6])
    ring(balconies,[X+2,Z+2,R,Y-.6],[X+2,Z+2,R,Y-2.4])
    ring(balconies,[x,z,r,y],[x,z,r,Math.max(.18,y-1.7)])
    for(let i=0;i<320;i++){
      const a=outline(x-.2,z-.2,r,i/320),b=outline(x-.2,z-.2,r,(i+1)/320)
      if(k===0 && a.x<0 && Math.abs(a.z)<4.4)continue
      segment(deckRails,[a.x,y+.95,a.z],[b.x,y+.95,b.z])
      segment(deckRails,[a.x,y+.46,a.z],[b.x,y+.46,b.z])
      segment(deckRails,[a.x,y,a.z],[a.x,y+.95,a.z])
    }
    // Vomitories occupy the seat-free bay at each aisle. A dark recess is set behind the lintel.
    for(let i=0;i<40;i++){
      const a=outline(x+dx*3.5,z+dz*3.5,r+1.15,i/40)
      if(k===0 && a.x<0 && Math.abs(a.z)<3.4)continue
      const iy=y+dy*3.6
      const P=(side:number,depth:number,elev:number):V=>[a.x+side*a.tx+depth*a.tz,iy+elev,a.z+side*a.tz-depth*a.tx]
      portals.quad(P(-1.12,0,0),P(1.12,0,0),P(1.12,0,1.96),P(-1.12,0,1.96))
      portalTrim.quad(P(-1.23,-.08,1.96),P(1.23,-.08,1.96),P(1.23,-.08,2.15),P(-1.23,-.08,2.15))
      for(const side of [-1,1]){
        segment(deckRails,P(side*1.24,-1.8,-.17),P(side*1.24,-.1,.9))
        segment(deckRails,P(side*1.24,-.1,.9),P(side*1.24,-.1,0))
      }
    }
    if(k>0)ring(lightBands,[x-.05,z-.05,r,y-.58],[x-.05,z-.05,r,y-.48])
    if(k<2) {
      const winY=k===0?11.0:24.9
      ring(boxes,[X+1,Z+1,R,winY],[X+1,Z+1,R,winY+2.2])
      for(let j=0;j<200;j++){
        const a=outline(X+.95,Z+.95,R,j/200),b=outline(X+.95,Z+.95,R,(j+.1)/200)
        balusters.quad([a.x,winY,a.z],[b.x,winY,b.z],[b.x,winY+2.2,b.z],[a.x,winY+2.2,a.z])
      }
    }
    if(k===2)ring(balconies,[94.08,106.6,37.92,45.2],[97.5,110.5,40,45.2]);
    for(const [f,m] of [[portals,pbr('#111a21')],[portalTrim,steel],[lightBands,ribbon],[tiers,concrete],[balconies,slate],[boxes,glass],[balusters,steel]] as const){
      if(f.idx.length)deckGroup.add(f.mesh(m));
    }
    deckGroup.add(lines(deckRails,'#aebac2'));deckGroup.name=['下层看台','中层看台','上层看台'][k];
    seatEnds.push(seats.length/5);
  })
  const frame=new T.InstancedMesh(new T.BoxGeometry(),pbr('#a6a39b',.91),frameMatrices.length)
  frameMatrices.forEach((m,i)=>frame.setMatrixAt(i,m))
  frame.name='Pórticos radiales de hormigón';frame.visible=false;add(frame)
  const seat=new Surfaces()
  // Slim continuous moulded shell with splayed backrest and an undercut lip.
  const contour=[[-.252,.84,.228],[-.19,.39,.236],[-.12,.31,.235],[.15,.33,.231],[.21,.30,.21]]
  for(let i=0;i<contour.length-1;i++){
    const [z,y,w]=contour[i],[Z,Y,W]=contour[i+1]
    seat.quad([-w,y,z],[w,y,z],[W,Y,Z],[-W,Y,Z])
  }
  const seatModel=seat.mesh(pbr('#ffffff',.78))
  const instance=new T.InstancedMesh(seatModel.geometry,seatModel.material,seats.length/5)
  const obj=new T.Object3D(),color=new T.Color()
  for(let i=0;i<instance.count;i++){
    const j=i*5
    obj.position.set(seats[j],seats[j+1],seats[j+2]);obj.rotation.y=seats[j+3];obj.updateMatrix()
    instance.setMatrixAt(i,obj.matrix)
    const shade=seats[j+4]
    color.set(shade===1?'#e7e8de':(shade<.14?'#163961':shade<.43?'#173a63':shade<.79?'#193d68':'#1b416f'))
    instance.setColorAt(i,color)
  }
  const seatBlocks=seatEnds.map((end,j)=>{
    const start=j?seatEnds[j-1]:0, block=new T.InstancedMesh(instance.geometry,instance.material,end-start);
    block.instanceMatrix=new T.InstancedBufferAttribute(instance.instanceMatrix.array.subarray(start*16,end*16),16);
    block.instanceColor=new T.InstancedBufferAttribute(instance.instanceColor!.array.subarray(start*3,end*3),3);
    block.name='Moulded seats';terraceGroups[j].add(block);return block;
  });
  const adArt=canvasTexture(1536,96,c=>{
    c.fillStyle='#152543';c.fillRect(0,0,1536,96)
    c.fillStyle='#e6e9ed';c.font='500 45px Arial';c.textAlign='center'
    c.fillText('REAL MADRID      ✦      SANTIAGO BERNABÉU',768,65)
  })
  adArt.wrapS=T.RepeatWrapping
  const adGeo=new Surfaces();ring(adGeo,[40.5,57.9,6,.2],[40.5,57.9,6,1.13],13)
  const admat=new T.MeshBasicMaterial({map:adArt,side:T.DoubleSide})
  add(adGeo.mesh(admat))
  const adHousing=new Surfaces()
  ring(adHousing,[40.62,58.02,6.12,.18],[40.62,58.02,6.12,1.15])
  ring(adHousing,[40.5,57.9,6,1.13],[40.62,58.02,6.12,1.15])
  add(adHousing.mesh(slate))
  const technical:number[]=[],drain:number[]=[]
  for(const z of [-12,12]) {
    for(let x=-40.8;x<=-37.6;x+=.65)for(const end of [-1,1])
      segment(technical,[x,.177,z+end*7.2],[x+.32,.177,z+end*7.2])
    for(let dz=-7.2;dz<7.2;dz+=.65)segment(technical,[-37.6,.177,z+dz],[-37.6,.177,z+dz+.32])
  }
  for(const x of [-39.6,39.6]){
    for(let z=-55;z<=55;z+=.34)segment(drain,[x-.075,.174,z],[x+.075,.174,z])
  }
  lines(technical,'#e3e6cf');lines(drain,'#394845')
  const desk=pbr('#172b49')
  for(const z of [-12,12]){
    box(-41,1.95,z,1.95,.12,12,glass)
    box(-41.85,1.1,z,.1,1.8,12,glass)
    box(-41,.56,z,.68,.28,11,desk)
    for(const dz of [-5.9,0,5.9])box(-41.8,1.03,z+dz,.09,1.8,.09,steel)
  }
  box(-44.7,2.7,0,5,.24,4.4,desk)
  for(const z of [-2.2,2.2])box(-44.7,1.34,z,5,2.55,.12,desk)
  // Continuous four-sided display with a separate casing and suspension rods.
  const display=new Surfaces(),casing=new Surfaces()
  const rearScreens=new Surfaces()
  const panel=(u:number,vertical:number,back:number,lip=0):V=>{
    const t=outline(44.1,61.3,10,u)
    const endHeight=Math.abs(t.z)>60 ? T.MathUtils.smoothstep(34-Math.abs(t.x),0,5)*4.5:0
    const height=6.5+endHeight
    const depth=back+(1-vertical)*height*Math.tan(8*Math.PI/180)
    return [t.x+t.tz*depth,53.1-height*(1-vertical)+lip,t.z-t.tx*depth]
  }
  for(let i=0;i<256;i++){
    const a=i/256,b=(i+1)/256
    display.quad(panel(a,0,0),panel(b,0,0),panel(b,1,0),panel(a,1,0),a*7,b*7)
    casing.quad(panel(a,0,0,-.16),panel(b,0,0,-.16),panel(b,0,1,-.16),panel(a,0,1,-.16))
    casing.quad(panel(a,0,1,-.16),panel(b,0,1,-.16),panel(b,1,1,.21),panel(a,1,1,.21))
    casing.quad(panel(a,1,1,.21),panel(b,1,1,.21),panel(b,1,0,.21),panel(a,1,0,.21))
    casing.quad(panel(a,0,0,-.16),panel(b,0,0,-.16),panel(b,0,0),panel(a,0,0))
    casing.quad(panel(a,1,0),panel(b,1,0),panel(b,1,0,.21),panel(a,1,0,.21))
  }
  for(let j=0;j<10;j++)for(let k=0;k<12;k++){
    const a=(j+.22+.56*k/12)/10,b=(j+.22+.56*(k+1)/12)/10
    rearScreens.quad(panel(b,.16,1.02),panel(a,.16,1.02),panel(a,.91,1.02),panel(b,.91,1.02),1-(k+1)/12,1-k/12)
  }
  const screenAssembly=new T.Group();add(screenAssembly);screenAssembly.add(casing.mesh(desk))
  const modes=['BIENVENIDOS AL BERNABÉU','LOCAL    0  :  0    VISITANTE','¡HALA MADRID!','NOCHE EUROPEA']
  const screenTexture=canvasTexture(2048,192,()=>{})
  screenTexture.wrapS=T.RepeatWrapping
  const screenMaterial=new T.MeshBasicMaterial({map:screenTexture,side:T.DoubleSide,toneMapped:false})
  screenAssembly.add(display.mesh(screenMaterial),rearScreens.mesh(screenMaterial))
  const hangers:number[]=[]
  for(let i=0;i<64;i++){
    const t=outline(44.8,62,10.6,i/64)
    segment(hangers,[t.x,53.2,t.z],[t.x,56.7,t.z])
  }
  screenAssembly.add(lines(hangers,'#86909c'))
  function setSection(enabled:boolean){screenAssembly.visible=!enabled;frame.visible=enabled}
  let previous=-1
  matchday.on('score',({home,away})=>{if([home,away].every(v=>Number.isSafeInteger(v)&&v>=0)){modes[1]='LOCAL   '+home+'  :  '+away+'   VISITANTE';previous=-1;}})
  function update(timeSeconds:number,screenMode:number,night:number){
    const mode=((Math.floor(screenMode)%4)+4)%4
    if(mode!==previous) {
      previous=mode
      const c=screenTexture.image.getContext('2d') as CanvasRenderingContext2D
      c.setTransform(2,0,0,2,0,0);c.fillStyle='#122646';c.fillRect(0,0,1024,96)
      for(let j=-2;j<20;j++){
        const x=j*75;c.fillStyle=mode===3?'#314873':'#1c3355'
        c.beginPath();c.moveTo(x,0);c.lineTo(x+30,0);c.lineTo(x-37,96);c.lineTo(x-67,96);c.fill()
      }
      c.textAlign='center';c.fillStyle='#f6f7fa';c.font='bold 42px Arial';c.fillText(approvedCaption(modes[mode]),512,59,980)
      c.font='13px Arial';c.fillStyle='#b8c9dd';c.fillText('REAL MADRID C. F.',512,83)
      screenTexture.needsUpdate=true
    }
    screenTexture.offset.x=timeSeconds*(mode===3?.042:.006)
    ribbon.color.setRGB(.37+night*.38,.49+night*.31,.65+night*.23)
    screenMaterial.color.setScalar(.8+Math.min(1,night)*.2)
  }
  const distantSeat=new Surfaces()
  for(const [lo,hi] of [[0,2],[2,4]]){
    const [z,y,w]=contour[lo],[Z,Y,W]=contour[hi]
    distantSeat.quad([-w,y,z],[w,y,z],[W,Y,Z],[-W,Y,Z])
  }
  const farGeometry=distantSeat.mesh(seatModel.material).geometry
  let farSeats:boolean|undefined;
  function setDistance(distance:number, fullDetail=false){
    const next=!fullDetail && distance>(farSeats?195:215);
    if(farSeats===next)return;
    farSeats=next;
    seatBlocks.forEach(block=>block.geometry=next?farGeometry:seatModel.geometry)
  }
  update(0,0,0)
  return {group,terraceGroups,grass,slab,pitchKit,screenAssembly,seats,ripple,caption(value:string){if(modes[1]!==value){modes[1]=approvedCaption(value);previous=-1;}},update,setDistance,setSection,seatPosition(index:number){if(!Number.isInteger(index)||index<0||index>=instance.count)return;return new T.Vector3(seats[index*5],seats[index*5+1],seats[index*5+2]);}}
}

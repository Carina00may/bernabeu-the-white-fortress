import * as T from 'three';

// One metre per unit. The context is a designed neighbourhood around the stadium.
export function buildCity() {
  const group = new T.Group();
  group.name = 'Chamartín · city and promenade';
  let seed = 1974;
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const range = (min: number, max: number) => min + (max - min) * rand();
  const choose = <V>(items: V[]) => items[Math.floor(rand() * items.length)];
  const mat = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness });
  const solid = mat('#ffffff'), road = mat('#6a6e71'), pavement = mat('#c4bfb6');
  const bulb = mat('#fff3d9'), glass = mat('#647d86', .24);
  glass.metalness = .4;
  bulb.emissive.set('#ffe6c4');
  const unit = new T.BoxGeometry();
  const stick = new T.CylinderGeometry(1, 1, 1, 7);
  const leaf = new T.IcosahedronGeometry(1, 1);
  const dummy = new T.Object3D();
  type Instance = { matrix: T.Matrix4; color: T.Color };
  const batches = new Map<T.BufferGeometry, Map<T.Material, Instance[]>>();
  function add(x:number,y:number,z:number,w:number,h:number,d:number,color:string,material:T.Material=solid,geometry:T.BufferGeometry=unit,angle=0,tilt=0) {
    let byMaterial = batches.get(geometry);
    if (!byMaterial) batches.set(geometry, byMaterial = new Map());
    let items = byMaterial.get(material);
    if (!items) byMaterial.set(material, items = []);
    dummy.position.set(x,y,z); dummy.scale.set(w,h,d); dummy.rotation.set(0,angle,tilt);
    dummy.updateMatrix();
    items.push({ matrix: dummy.matrix.clone(), color: new T.Color(color) });
  }
  const groundStamp = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const falloff = document.createElement('canvas');
  falloff.width=falloff.height=64;
  const ctx=falloff.getContext('2d')!;
  const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,.72)');
  gradient.addColorStop(.45,'rgba(255,255,255,.35)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const stampTexture=new T.CanvasTexture(falloff);
  const shade=new T.MeshBasicMaterial({map:stampTexture,color:'#2c2e2c',transparent:true,opacity:.38,depthWrite:false});
  const lightPool=new T.MeshBasicMaterial({map:stampTexture,color:'#ffdfac',transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  // Painted paving with stretcher-bond joints and fine stone grain at walking distance.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const tx = tile.getContext('2d')!;
  tx.fillStyle = '#aea9a0'; tx.fillRect(0,0,256,256);
  for(let r=0;r<8;r++) for(let c=-1;c<4;c++) {
    const light = Math.round(range(80,85));
    tx.fillStyle = 'hsl(38 8% '+light+'%)';
    tx.fillRect(c*64+(r%2)*32,r*32,63.4,31.4);
  }
  for(let i=0;i<8500;i++) { tx.fillStyle=rand()>.5?'#ffffff10':'#1518180b'; tx.fillRect(rand()*256,rand()*256,1,1); }
  const tiled = new T.CanvasTexture(tile);
  tiled.anisotropy=8;tiled.wrapS=tiled.wrapT=T.RepeatWrapping; tiled.repeat.set(36,39); tiled.colorSpace=T.SRGBColorSpace;
  const plazaMaterial = mat('#e6e3dc'); plazaMaterial.map=tiled;
  const plaza = new T.Mesh(new T.PlaneGeometry(280,306),plazaMaterial);
  plaza.rotation.x=-Math.PI/2; plaza.position.y=-.085; plaza.receiveShadow=true; group.add(plaza);
  add(0,-.63,0,6800,.8,6800,'#ffffff',road);
  // Weathered rooftop surfaces, with ballast seams and widely spaced service ducts.
  const roofing = document.createElement('canvas'); roofing.width=roofing.height=256;
  const roofPaint=roofing.getContext('2d')!;
  roofPaint.fillStyle='#bcb8af';roofPaint.fillRect(0,0,256,256);
  for(let i=0;i<9;i++){
    roofPaint.fillStyle=i%2?'#adaaa4':'#b4afa4';
    roofPaint.fillRect(i*32,0,31,256);
    for(let j=-1;j<5;j++){
      roofPaint.fillStyle='#92908b';roofPaint.fillRect(i*32,j*59+(i%2)*27,32,1.4);
    }
  }
  for(let i=0;i<5000;i++){roofPaint.fillStyle=rand()>.5?'#ffffff24':'#211f1a21';roofPaint.fillRect(range(0,256),range(0,256),range(.5,2),1);}
  const roofTex=new T.CanvasTexture(roofing);roofTex.colorSpace=T.SRGBColorSpace;
  const roofMat=mat('#ffffff');roofMat.map=roofTex;
  const tileRoof=new T.BufferGeometry();
  tileRoof.setAttribute('position', new T.Float32BufferAttribute([
    -.5,0,.5,.5,0,.5,.31,1,0, -.5,0,.5,.31,1,0,-.31,1,0,
    .5,0,-.5,-.5,0,-.5,-.31,1,0, .5,0,-.5,-.31,1,0,.31,1,0,
    -.5,0,-.5,-.5,0,.5,-.31,1,0, .5,0,.5,.5,0,-.5,.31,1,0],3));
  tileRoof.computeVertexNormals();
  const avenuesX=[-783,-654,-525,-396,-267,-148,148,267,396,525,654,783];
  const avenuesZ=[-799,-670,-541,-412,-283,-161,161,283,412,541,670,799];

  // The facade map repeats once per four bays and four storeys. Mullions, reveals and
  // awnings are drawn in the tile; roof setbacks and the projecting cornices are solids.
  const wallCanvas=document.createElement('canvas'); wallCanvas.width=wallCanvas.height=256;
  const nightCanvas=wallCanvas.cloneNode() as HTMLCanvasElement;
  const fac=wallCanvas.getContext('2d')!, glow=nightCanvas.getContext('2d')!;
  fac.fillStyle='#e2dfd5'; fac.fillRect(0,0,256,256);
  glow.fillStyle='black'; glow.fillRect(0,0,256,256);
  for(let row=0;row<4;row++) for(let col=0;col<4;col++){
    const x=col*64,y=row*64;
    fac.fillStyle='#cfcabf';fac.fillRect(x,y,64,2);
    fac.fillStyle='#757775';fac.fillRect(x+11,y+9,42,36);
    fac.fillStyle=choose(['#848e90','#97a2a2','#909695','#9da19e']);fac.fillRect(x+13,y+11,38,32);
    fac.fillStyle='#d3cfc3';fac.fillRect(x+32,y+10,2.5,34);fac.fillRect(x+11,y+45,44,3);
    fac.fillStyle='#bfc1b9';fac.fillRect(x+12,y+10,40,range(2,13));
    if(rand()>.56){glow.fillStyle=choose(['#d7b68d','#9b886e','#e0cbb1']);glow.fillRect(x+13,y+16,18,27);}
  }
  function facadeTexture(canvas:HTMLCanvasElement) { const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex; }
  const walls=mat('#ffffff');walls.map=facadeTexture(wallCanvas);walls.emissiveMap=facadeTexture(nightCanvas);walls.emissive.set('#ffe8bc');walls.vertexColors=true;
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  function facade(x:number,z:number,w:number,d:number,h:number,color:string) {
    const pts=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
    const col=new T.Color(color);const floors=Math.max(2,Math.round(h/3.25));
    for(let i=0;i<4;i++) {
      const a=pts[i],b=pts[(i+1)%4],start=positions.length/3;
      positions.push(a[0],0,a[1],b[0],0,b[1],b[0],h,b[1],a[0],h,a[1]);
      const bays=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3.25));
      uv.push(0,0,bays/4,0,bays/4,floors/4,0,floors/4);
      for(let k=0;k<4;k++) colors.push(col.r,col.g,col.b);
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    // Alternating loggias and verandas break up continuous masonry frontages.
    const traditional = rand()<.28;
    if (!traditional && h>14 && Math.hypot(x,z)<650){
      const side=rand()>.5?1:-1;
      const bay=w*range(.36,.8);
      for(let y=4.1;y<h-1;y+=3.3){
        add(x,y,z+side*(d*.5+.5),bay,.28,1.4,'#a69d92');
        add(x,y+.55,z+side*(d*.5+1.08),bay,.8,.16,choose(['#8f9691','#bbb5aa','#999a90']));
      }
    }
    add(x,h+.12,z,w+.5,.35,d+.5,'#a19b8e');
    add(x,h+.34,z,w-1,.16,d-1,choose(['#91877c','#7a736c','#adb1a9','#a68a78']),roofMat);
    if(traditional){
      add(x,h+.38,z,w+.42,Math.min(4,d*.12),d+.4,choose(['#925d49','#9d6c57','#ab7964','#855f50']),solid,tileRoof);
      for(let j=0;j<3;j++)add(x+w*(j*.19-.25),h+2.1,z-d*.2,.72,3.4,.84,'#927f70');
      return;
    }
    const panel=choose(['#4c595d','#646f70','#565e5b']);
    for(let i=0;i<3;i++)add(x-w*.33,h+.7,z+d*(i*.18-.24),w*.16,.56,d*.13,panel);
    for(const side of [-1,1]){
      add(x+side*w*.49,h+.58,z,.28,.65,d,'#a9a296');
      add(x,h+.58,z+side*d*.49,w,.65,.28,'#a9a296');
    }
    add(x+w*.13,h+1.2,z+d*.15,w*.38,1.85,d*.32,'#c7c2b7');
    add(x+w*.13,h+2.18,z+d*.15,w*.38+.3,.2,d*.32+.3,'#afada7');
    if(h>16){add(x-w*.19,h+.85,z-d*.2,w*.12,1,d*.24,'#a1a4a1');}
  }
  const palette=['#c5b7a2','#ac8b77','#d2cbb9','#a6a39b','#96786a','#cbc5b7','#b39b84','#c2af94','#a18a7c'];
  for(let i=0;i<avenuesX.length-1;i++) for(let j=0;j<avenuesZ.length-1;j++){
    const x=(avenuesX[i]+avenuesX[i+1])/2,z=(avenuesZ[j]+avenuesZ[j+1])/2;
    if(Math.abs(x)<1 && Math.abs(z)<1) continue;
    const w=avenuesX[i+1]-avenuesX[i]-13,d=avenuesZ[j+1]-avenuesZ[j]-13;
    add(x,-.14,z,w,.25,d,'#ffffff',pavement);
    const near=Math.abs(x)<280&&Math.abs(z)<300;
    const fore=x>=0&&z>=0&&x<280&&z<300;
    const cols=w>155?4:2, rows=d>155?5:2;
    for(let a=0;a<cols;a++) for(let b=0;b<rows;b++) {
      if(fore && ((x===0 && b===0)||(z===0 && a===0)))continue;
      let xx=x-w/2+(a+.5)*w/cols,zz=z-d/2+(b+.5)*d/rows;
      const bw=w/cols*range(.67,.9),bd=d/rows*range(.57,.83);
      const h=fore?range(8,17):near?range(11,37):range(9,48);
      if((a+b+i+j)%4===0 && !fore){
        // A corner block and lower attached wing read as one asymmetrical street frontage.
        facade(xx-bw*.17,zz,bw*.66,bd,h,choose(palette));
        facade(xx+bw*.33,zz+bd*.05,bw*.34,bd*.9,Math.max(7,h-range(5,11)),choose(palette));
        continue;
      }
      facade(xx,zz,bw,bd,h,choose(palette));
    }
  }
  // Hazy outer neighbourhood fills the skyline beyond the detailed blocks.
  const skyline:{x:number,z:number,w:number,d:number}[]=[];
  for(let i=0;i<1250;i++){
    const x=range(-2350,2350),z=range(-2350,2350);
    if(Math.abs(x)<821&&Math.abs(z)<838)continue;
    const h=range(11,59),w=range(26,65),d=range(19,53);
    const color=choose(palette);
    if(skyline.some(b=>Math.abs(b.x-x)<(b.w+w)/2+1 && Math.abs(b.z-z)<(b.d+d)/2+1))continue;
    skyline.push({x,z,w,d});
    add(x,h/2-.16,z,w,h,d,color);
    add(x,h+.35,z,w+.4,.75,d+.4,'#a79d91');
  }
  const cityFacades=new T.BufferGeometry();
  cityFacades.setAttribute('position',new T.Float32BufferAttribute(positions,3));cityFacades.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  cityFacades.setAttribute('color',new T.Float32BufferAttribute(colors,3));cityFacades.setIndex(indices);cityFacades.computeVertexNormals();
  const buildings=new T.Mesh(cityFacades,walls);buildings.receiveShadow=true;group.add(buildings);

  const crownCanvas=document.createElement('canvas');crownCanvas.width=crownCanvas.height=256;
  const brush=crownCanvas.getContext('2d')!;
  // Each leaf spray has an irregular edge and internal gaps; clusters sit on
  // separate 3-D branches, so the silhouette changes around the promenade.
  for(let j=0;j<65;j++){
    const ang=j*2.39996,rad=94*Math.sqrt(rand()),cx=127+Math.cos(ang)*rad,cy=127+Math.sin(ang)*rad*.85;
    for(let k=0;k<100;k++){
      const a=range(0,Math.PI*2),r=24*Math.sqrt(rand());
      const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;
      const light=range(30,49)+(180-cy)*.14-r*.12;
      brush.fillStyle='hsl('+Math.round(range(67,88))+' 17% '+Math.round(light)+'%)';
      brush.beginPath();brush.ellipse(px,py,range(1,3.8),range(1,3.4),a,0,Math.PI*2);brush.fill();
    }
  }
  const leafTex=new T.CanvasTexture(crownCanvas);leafTex.colorSpace=T.SRGBColorSpace;
  const leaves=new T.MeshBasicMaterial({map:leafTex,side:T.DoubleSide,alphaTest:.31,alphaToCoverage:true});
  const crownPlane=new T.PlaneGeometry(1,1);
  function tree(x:number,z:number,scale:number) {
    const h=range(5.5,8.8)*scale;
    add(x,.008,z,h*.98,1,h*1.1,'#ffffff',shade,groundStamp);
    add(x,h*.28,z,.17*scale,h*.56,.17*scale,'#695c4c',solid,stick);
    const crown=choose(['#b9be9d','#d1c098','#a6b29d','#c2c5a4','#a4b6a1']);
    const a=range(0,Math.PI*2);
    for(let j=0;j<7;j++){
      const dir=a+j*2.4,mid=j===0,reach=mid?0:h*range(.13,.27);
      const cx=x+Math.cos(dir)*reach,cz=z+Math.sin(dir)*reach;
      const cy=h*(mid?.87:range(.56,.79)),w=h*range(.39,.63);
      for(let k=0;k<2;k++)add(cx,cy,cz,w,w*range(.87,1.15),1,crown,leaves,crownPlane,dir+k*Math.PI/2);
    }
  }
  // Broken green courtyards and small sidewalk groups soften the urban grain.
  for(const x of [-401,-272,-162,162,272,401])for(let j=-20;j<=20;j++){
    if(rand()>.26)tree(x+range(-1.6,1.6),j*21,range(.83,1.22));
  }
  for (const sign of [-1,1]) {
    for(let n=-8;n<=8;n++){tree(sign*134,n*16,range(.83,1.12));}
    for(let n=-7;n<=7;n++){tree(n*18,sign*148,range(.85,1.12));}
    for(let n=-12;n<13;n++){
      tree(sign*158,n*22,1); if(Math.abs(n*22)>165||Math.abs(n*22)<130)tree(n*22,sign*172,1);
    }
    for(let n=-95;n<=95;n+=10) {
      add(sign*148,-.214,n,.13,.025,4,'#c5c2ad');add(n,-.214,sign*161,4,.025,.13,'#c5c2ad');
    }
    for(const side of [-1,1])for(let i=-4;i<=4;i++){
      add(side*148+i*1.05,-.209,sign*141,.55,.029,3.3,'#dfded3');
      add(sign*128,-.209,side*161+i*1.05,3.3,.029,.55,'#dfded3');
    }
    for(let n=-4;n<=4;n++){
      const x=sign*138,z=n*31+3;
      add(x,3.6,z,.12,7.3,.12,'#606769',solid,stick);add(x+sign*.8,7.2,z,1.8,.11,.15,'#555d60');
      add(x+sign*1.54,7.12,z,.72,.11,.35,'#ffffff',bulb);
      add(x+sign*2,.015,z,10,1,13,'#ffffff',lightPool,groundStamp);
      if(n%2===0){add(x,5.4,z+.48,.055,2.4,.82,'#354561');add(x,6.18,z+.48,.06,.11,.82,'#dfd5be');}
      add(sign*132, .46,z+3, .65,.14,2.4,'#947c63');for(const dz of [-.85,.85])add(sign*132,.18,z+3+dz,.5,.36,.12,'#757774');
    }
    for(const z of [-67,59]){
      add(sign*138.4,2.8,z,2.7,.16,6.8,'#a5a9a4');add(sign*137.4,1.4,z,.08,2.8,6.5,'#bac7ca',glass);
      for(const dz of [-2.95,2.95])add(sign*138.7,1.39,z+dz,.09,2.8,.09,'#686e70');
      add(sign*137.9,.48,z,.6,.13,4.8,'#9b8e7b');
    }
  }
  // Vehicles use a single rotated local frame for body, cabin, wheels and lamps.
  function car(x:number,z:number,yaw:number) {
    const paint=choose(['#c6c4ba','#5d6b73','#bcbfc0','#e1ded6','#726f68','#783f36']);
    function part(dx:number,y:number,dz:number,w:number,h:number,d:number,c:string,m=solid){
      add(x+dx*Math.cos(yaw)+dz*Math.sin(yaw),y,z-dx*Math.sin(yaw)+dz*Math.cos(yaw),w,h,d,c,m,unit,yaw);
    }
    part(0,.57,0,1.79,.64,4.26,paint);part(0,1.08,-.13,1.52,.48,2.37,'#81898d',glass);
    part(0,1.35,-.18,1.4,.09,1.58,paint);
    for (const sign of [-1,1]) {
      for (const dz of [-1.27,1.28])part(sign*.87,.36,dz,.19,.53,.57,'#383b3c');
      part(sign*.57,.61,2.14,.38,.14,.05,'#ffffff',bulb);
    }
  }
  for(const side of [-1,1])for(let i=0;i<14;i++){
    const p=-128+i*19+range(-2,2);
    car(side*148+choose([-3.2,3.2]),p,side>0?0:Math.PI);
    car(p,side*161+choose([-3.2,3.2]),side*Math.PI/2);
  }
  for(let n=0;n<70;n++){
    const s=rand()>.5?1:-1, along=rand()>.5;
    const x=along?s*range(130,138):range(-118,118);
    const z=along?range(-142,142):s*range(138,144);
    const h=range(1.53,1.9), a=range(0,6);
    add(x,h*.63,z,.2,h*.23,.15,choose(['#8b837b','#7f8992','#d1c9ba','#3b4852']),solid,leaf,a);
    add(x,h*.92,z,.12,.15,.12,'#bb9c83',solid,leaf);
    for(const s of [-1,1])add(x+s*.082,h*.24,z,.10,h*.46,.14,'#53575b',solid,unit,a);
  }
  for(const [geo,materials] of batches) for(const [material,items] of materials){
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,v.color);});
    mesh.receiveShadow=material!==leaves;mesh.castShadow=(material===solid && geo!==unit)||material===leaves;
    mesh.computeBoundingSphere();group.add(mesh);
  }
  function update(night:number,wet:number) {
    road.roughness=.91-.74*wet;road.metalness=.04+.38*wet;
    road.color.setRGB(.145-.063*wet,.156-.06*wet,.163-.057*wet);
    plazaMaterial.roughness=.86-.51*wet;
    leaves.color.setScalar(1-.76*night);lightPool.opacity=night*(.26+.18*wet);bulb.emissiveIntensity=.05+night*2;walls.emissiveIntensity=night*.92;
  }
  update(0,0);
  return {group,update};
}

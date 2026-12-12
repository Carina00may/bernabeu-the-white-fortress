import * as T from 'three';

type P = T.Vector3;
const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
const TAU = Math.PI*2;
const clamp = (n:number) => Math.max(0,Math.min(1,n));
const steel = (color:number, metalness:number, roughness:number) =>
  new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});

function outline(t:number,rx:number,rz:number,power:number):P {
  const c=Math.cos(t),s=Math.sin(t);
  const d=Math.pow(Math.abs(c)**power+Math.abs(s)**power,-1/power);
  return v(rx*c*d,0,rz*s*d);
}
function envelope(t:number,h:number,offset=0):P {
  const c=Math.cos(t),s=Math.sin(t);
  const bottom=5.8+7*Math.max(0,c)**5+2.5*Math.cos(t*2-.7);
  const crown=55.6+5.2*Math.cos(2*t+.23)+3.9*Math.sin(t-.35)+1.8*Math.sin(3*t+.35);
  const rim=49.8+Math.log1p(Math.exp(crown-49.8));
  const belly=7.3*Math.sin(Math.PI*h*.9)+1.5*Math.sin(3*t+1.5);
  const point=outline(t,99.6+belly+h*4+offset,112.2+belly*.64+h*2.9+offset,3.45);
  point.x+=2.9*(h-.5)*Math.sin(t+.35);
  point.z+=1.6*(h-.5)*Math.cos(2*t);
  point.y=bottom+(rim-bottom)*h+3.4*Math.sin(Math.PI*h)*Math.sin(t*2-.6);
  return point;
}
function aperture(t:number):P {
  const c=Math.cos(t),s=Math.sin(t),m=Math.max(Math.abs(c),Math.abs(s));
  return v(37.5*c/m,55.3,55*s/m);
}
function roof(t:number,r:number):P {
  const a=envelope(t,1),b=aperture(t);
  const p=a.clone().lerp(b,r);
  p.y+=4.6*Math.sin(Math.PI*r)**.85;
  return p;
}

class Surface {
  vertices:number[]=[]; indices:number[]=[]; uv:number[]=[];
  strip(count:number, edge:(i:number)=>[P,P]){
    const start=this.vertices.length/3;
    for(let i=0;i<=count;i++){
      const pair=edge(i);
      this.vertices.push(...pair[0].toArray(),...pair[1].toArray());
      this.uv.push(i/count,0,i/count,1);
      if(i<count){ const a=start+i*2; this.indices.push(a,a+1,a+2,a+2,a+1,a+3); }
    }
  }
  addTo(group:T.Group,mat:T.Material){
    if(!this.indices.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;group.add(mesh);
    return mesh;
  }
}

function printSign(text:string) {
  const canvas=document.createElement('canvas');
  canvas.width=2048; canvas.height=144;
  const ctx=canvas.getContext('2d')!;
  ctx.font='600 102px "Helvetica Neue", Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor='#273039';ctx.shadowBlur=4;ctx.shadowOffsetY=4;ctx.fillStyle='#fffdf3';
  ctx.fillText(text,1024,74,1990);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide, polygonOffset:true,polygonOffsetFactor:-2});
}

export function buildShell() {
  const group=new T.Group();group.name='Envolvente de acero · cubierta móvil';
  const fixings:T.InstancedMesh[]=[];
  const cutParts:T.Object3D[]=[];
  const satin=steel(0xb5c2ce,.78,.30), edge=steel(0xcbd2d5,.58,.42), soffit=steel(0x727f88,.48,.51);
  const panel=steel(0x9ca8b3,.64,.38), seam=steel(0x95a1aa,.55,.46);
  // Mipmapped standing seams retain their density at street scale without shimmering in aerial views.
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=64;
  const paint=sheet.getContext('2d')!;
  paint.fillStyle='#fff';paint.fillRect(0,0,1024,64);
  for(let i=0;i<32;i++){
    paint.fillStyle=i%4===0?'#b4bdc5':'#cbd0d5';paint.fillRect(i*32,0,2,64);
    paint.fillStyle=i%3===0?'#f1f2f2':'#f8f9fa';paint.fillRect(i*32+3,0,18,64);
  }
  const seamsTexture=new T.CanvasTexture(sheet);seamsTexture.colorSpace=T.SRGBColorSpace;
  seamsTexture.anisotropy=4;panel.map=seamsTexture;
  // Fine horizontal brushing varies roughness across the height of each blade.
  const brush=new Uint8Array(128*4);
  for(let y=0;y<128;y++){const n=206+Math.round(20*Math.sin(y*1.61)+15*Math.cos(y*.43));brush.set([n,n,n,255],y*4);}
  const grain=new T.DataTexture(brush,1,128);grain.generateMipmaps=true;grain.minFilter=T.LinearMipMapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
  satin.roughness=.43;satin.roughnessMap=grain;
  const glass=steel(0x384d58,.48,.18), frame=steel(0x303942,.57,.39);
  const concrete=steel(0xaba9a4,.08,.78), handrail=steel(0xbac2c4,.66,.35);
  const lamp=steel(0xf1ecdf,.18,.35);lamp.emissive.setHex(0xffe9bd);
  const windowLight=steel(0x6f858b,.48,.28);windowLight.emissive.setHex(0xffca8a);
  const unit=new T.BoxGeometry(),up=v(0,1,0),identity=new T.Quaternion();
  const signMaterial=printSign('ESTADIO  SANTIAGO  BERNABÉU');
  for(let sector=0;sector<8;sector++){
    const g=new T.Group(), roofGroup=new T.Group();g.name='Fachada';roofGroup.name='Cubierta fija';group.add(g,roofGroup);
    const start=sector*TAU/8,end=(sector+1)*TAU/8;
    if(sector<=2 || sector===7)cutParts.push(g);
    cutParts.push(roofGroup);
    const count=32;
    const angle=(i:number)=>start+(end-start)*i/count;
    const batches=new Map<T.Material,T.Matrix4[]>();
    function box(pos:P,dimensions:P,mat:T.Material,q=identity){
      let batch=batches.get(mat);if(!batch){batch=[];batches.set(mat,batch);}
      batch.push(new T.Matrix4().compose(pos,q,dimensions));
    }
    function rod(a:P,b:P,width:number,mat:T.Material,depth=width){
      const d=b.clone().sub(a),l=d.length();if(l<.001)return;
      box(a.clone().lerp(b,.5),v(width,l,depth),mat,new T.Quaternion().setFromUnitVectors(up,d.normalize()));
    }
    function flush(parent:T.Group){
      for(const [mat,matrices] of batches){
        const m=new T.InstancedMesh(unit,mat,matrices.length);
        matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.receiveShadow=true;parent.add(m);
      }
      batches.clear();
    }
    const faces=new Surface(),lips=new Surface(),undersides=new Surface(),stack=new Surface(),glazing=new Surface(),floors=new Surface(),windows=new Surface();
    // A curved, recessed sky gallery interrupts the ribbons on the Castellana elevation.
    function blade(t:number,h:number,offset:number,rowHeight=h){
      const pt=envelope(t,h,offset);
      const swell=Math.max(0,Math.cos(t+.02))**4;
      pt.y+=swell*(rowHeight<.73?-1.9*(h/.73)**4:1.1*((1-h)/.27)**2);
      return pt;
    }
    const rows=41;
    for(let row=0;row<rows;row++){
      const h=row/rows;
      const section=(t:number)=>[
        blade(t,h,-.40),blade(t,h+.19/rows,.29,h),blade(t,h+.64/rows,.19,h),blade(t,h+.72/rows,.07,h)
      ];
      const profiles=Array.from({length:count+1},(_,i)=>section(angle(i)));
      for(const [surf,a,b] of [[undersides,0,1],[faces,1,2],[lips,2,3]] as const)
        surf.strip(count,i=>{const p=profiles[i];return [p[a],p[b]];});
      if(row%4===0){
        for(let j=0;j<12;j++){
          const t=start+(end-start)*(j+.45*(row%8===0?1:0))/12;
          rod(blade(t,h+.06/rows,-.17),blade(t,h+.59/rows,.11,h),.045,frame);
        }
      }
    }
    faces.addTo(g,satin);lips.addTo(g,edge);undersides.addTo(g,soffit);
    for(let band=0;band<12;band++)stack.strip(count,i=>[envelope(angle(i),band/12,-2.2),envelope(angle(i),(band+1)/12,-2.2)]);stack.addTo(g,frame);
    function base(t:number,y:number,dr=0){
      const p=outline(t,97+dr,109.7+dr,3.45);p.y=y;return p;
    }
    const atGate=(t:number)=>{const p=base(t,0);return p.x<0&&Math.abs(p.z+32)<3.7;};
    for(let j=0;j<count;j++)glazing.strip(1,i=>[base(angle(j+i),atGate(angle(j+.5))?3.7:.8),base(angle(j+i),18)]);

    glazing.addTo(g,glass);
    for(let level=0;level<8;level++){
      const h=.04+level*.128;
      floors.strip(count,i=>[envelope(angle(i),h,-1.7),envelope(angle(i),h+.012,-1.7)]);
      floors.strip(count,i=>[envelope(angle(i),h,-1.7),envelope(angle(i),h,-6)]);
    }
    floors.addTo(g,concrete);
    for(let j=0;j<27;j++){
      const t=start+(end-start)*j/27;
      if(atGate(t))continue;
      rod(base(t,.2,.24),base(t,16,.24),j%3===0?.21:.105,frame);
      for(const y of [1.2,3.9,7.7,11.7]){
        const b=start+(end-start)*(j+1)/27;
        rod(base(t,y,.18),base(b,y,.18),.16,handrail);
      }
      if(j%5===1 || j%5===2){
        const b=start+(end-start)*(j+.92)/27;
        windows.strip(1,i=>[base(i?b:t,1.45,.11),base(i?b:t,3.75,.11)]);
      }
      if(j%3===0){rod(base(t,4.7,.4),base(t+.014,4.7,.4),.13,lamp);}
    }
    windows.addTo(g,windowLight);
    for(let k=0;k<5;k++){
      const step=new Surface(),rise=.18,dist=(4-k)*.45;
      step.strip(count,i=>[base(angle(i),k*rise,dist+1.8),base(angle(i),(k+1)*rise,dist+1.8)]);
      step.strip(count,i=>[base(angle(i),(k+1)*rise,dist+1.8),base(angle(i),(k+1)*rise,dist+1.35)]);
      step.addTo(g,concrete);
    }
    // Recessed gallery glass and vertical mullions sit behind the rising upper lip.
    const gallery=new Surface();
    gallery.strip(count,i=>[envelope(angle(i),.665,-1.52),envelope(angle(i),.80,-1.52)]);
    gallery.addTo(g,glass);
    for(let j=0;j<30;j++){
      const t=start+(end-start)*j/30;
      rod(envelope(t,.665,-1.4),envelope(t,.8,-1.4),.115,handrail);
    }
    for(let j=0;j<9;j++){
      const t=start+(end-start)*(j+.5)/9;
      if(atGate(t))continue;
      const foot=base(t,.95,1.05);
      rod(foot,base(t-.012,7.4,1.1),.39,soffit);
      rod(foot,base(t+.012,7.4,1.1),.39,soffit);
      if(j%3===0) {
        const head=base(t,1.94,1.45),toe=base(t,1.03,4.35);
        rod(head,toe,.074,handrail);
        rod(head,head.clone().add(v(0,-1,0)),.07,handrail);
        rod(toe,toe.clone().add(v(0,-1,0)),.07,handrail);
      }
    }
    flush(g);
    // Pairs of pressure-plate fasteners along the street-level glazing mullions.
    const bolts:T.Matrix4[]=[];
    for(let bay=0;bay<27;bay++){
      const t=start+(end-start)*bay/27;
      if(atGate(t))continue;
      for(const y of [1.2,3.9,7.7]){
        for(const dy of [-.12,.12]){
          bolts.push(new T.Matrix4().compose(base(t,y+dy,.34),identity,v(.075,.075,.075)));
        }
      }
    }
    const plates=new T.InstancedMesh(unit,handrail,bolts.length);
    bolts.forEach((matrix,i)=>plates.setMatrixAt(i,matrix));
    plates.computeBoundingSphere();g.add(plates);fixings.push(plates);
    const top=new Surface(),joints=new Surface(),innerEdge=new Surface();
    for(let j=0;j<16;j++){
      top.strip(count,i=>[roof(angle(i),(j+1)/16),roof(angle(i),j/16)]);
    }
    for(const r of [0,.22,.46,.70,.92]){
      joints.strip(count,i=>{
        const a=roof(angle(i),r),b=roof(angle(i),r+.0035);
        a.y+=.11;b.y+=.045;return [a,b];
      });
    }
    const drip=new Surface();
    drip.strip(count,i=>{
      const a=envelope(angle(i),1,.18);
      return [a.clone().add(v(0,-.55,0)),a];
    });
    drip.addTo(roofGroup,soffit);
    const canopy=top.addTo(roofGroup,panel);if(canopy)canopy.castShadow=true;
    joints.addTo(roofGroup,seam);
    innerEdge.strip(count,i=>{const a=aperture(angle(i));return [a.clone().add(v(0,-2.2,0)),a];});
    innerEdge.addTo(roofGroup,soffit);
    for(let j=0;j<12;j++){
      const t=start+(end-start)*j/12;
      // Articulated primary ribs and cross-bracing beneath the weather skin.
      const point=(r:number,offset:number)=>roof(t,r).add(v(0,-offset,0));
      for(let k=0;k<6;k++){
        const r=k/6,r2=(k+1)/6;
        rod(point(r,1),point(r2,1),.42,handrail);
        rod(point(r,2.9),point(r2,2.9),.34,handrail);
        rod(point(r,1),point(r,2.9),.18,soffit);
        rod(point(r,2.9),point(r2,1),.21,soffit);
      }
      const light=aperture(t).multiply(new T.Vector3(1.018,1,1.018));light.y-=2.45;
      box(light,v(1.2,.24,.7),lamp);
    }
    flush(roofGroup);
  }
  // Wrap graphic across the curved fascia. Each slice follows the actual local normal.
  function addSign(mid:number,span:number){
    const banner=new Surface();
    banner.strip(64,i=>{
      const t=mid+span*(.5-i/64);
      const p=envelope(t,.49,.94);
      return [p.clone().add(v(0,-1.65,0)),p.clone().add(v(0,1.65,0))];
    });
    const mesh=banner.addTo(group,signMaterial);if(mesh)cutParts.push(mesh);
  }
  addSign(0,.49);addSign(Math.PI/2,.49);
  // Two trains stow at opposite ends of the fixed roof. The girders ride
  // horizontally on bogies; only the pairs of membrane panels fold.
  const mover=new T.Group();mover.name='Cubierta retráctil';group.add(mover);cutParts.push(mover);
  const surface=steel(0xe8e7e0,.08,.69),halfBay=5.5;
  const membrane=new T.BoxGeometry(75,.07,halfBay,32,1,1);
  const arch=(x:number)=>.78*(1-(x/37.5)**2);
  const verts=membrane.attributes.position;
  for(let j=0;j<verts.count;j++)verts.setY(j,verts.getY(j)+arch(verts.getX(j)));
  membrane.computeVertexNormals();
  for(const x of [-37.72,37.72]){
    const rail=new T.Mesh(new T.BoxGeometry(.5,.48,127),frame);rail.position.set(x,55.62,0);mover.add(rail);
  }
  const trains=[-1,1].map(sign=>{
    const g=new T.Group();if(sign===1)g.rotation.y=Math.PI;mover.add(g);
    const panels=Array.from({length:10},()=>{
      const hinge=new T.Group(),leaf=new T.Mesh(membrane,surface);
      leaf.position.z=halfBay/2;leaf.castShadow=true;hinge.add(leaf);g.add(hinge);return hinge;
    });
    const trusses=Array.from({length:6},()=>{
      const carriage=new T.Group();g.add(carriage);
      const struts=new T.InstancedMesh(unit,frame,92),bar=new T.Object3D();let count=0;
      function member(a:T.Vector3,b:T.Vector3,r:number){
        const d=b.clone().sub(a);bar.position.copy(a).lerp(b,.5);bar.scale.set(r,d.length(),r);
        bar.quaternion.setFromUnitVectors(up,d.normalize());bar.updateMatrix();struts.setMatrixAt(count++,bar.matrix)
      }
      for(let j=0;j<30;j++){
        const x=-37.5+j*2.5,ax=arch(x),bx=arch(x+2.5);
        for(const h of [-.71,-.08])member(v(x,ax+h,0),v(x+2.5,bx+h,0),.14);
        member(v(x,ax-(j%2?.71:.08),0),v(x+2.5,bx-(j%2?.08:.71),0),.085);
      }
      for(const x of [-37.72,37.72]){
        bar.position.set(x,-.27,0);bar.quaternion.identity();bar.scale.set(.7,.42,.57);bar.updateMatrix();struts.setMatrixAt(count++,bar.matrix)
      }
      carriage.add(struts);return carriage;
    });
    return {panels,trusses};
  });
  function setRoof(fraction:number){
    const angle=(1-clamp(fraction))*1.47,spacing=halfBay*Math.cos(angle),rise=halfBay*Math.sin(angle);
    const start=-55-6*(1-fraction);
    for(const {panels,trusses} of trains){
      panels.forEach((h,i)=>{h.position.set(0,56.18+(i%2)*rise,start+i*spacing);h.rotation.x=(i%2?1:-1)*angle});
      trusses.forEach((g,i)=>g.position.set(0,56.18,start+2*i*spacing-(i===5?.34:0)));
    }
  }
  function setNight(level:number){
    const n=clamp(level);
    lamp.emissiveIntensity=.12+n*2.8;
    windowLight.emissiveIntensity=.02+n*.74;
    satin.emissive.setHex(0xb7cee5);satin.emissiveIntensity=.005+n*.14;
    edge.emissive.setHex(0xceebff);edge.emissiveIntensity=.012+n*.32;
  }
  setRoof(0);setNight(0);
  return {group,setRoof,setNight,nearby(eye:T.Vector3, fullDetail=false){
    for(const plate of fixings){const bounds=plate.boundingSphere!;plate.visible=fullDetail || bounds.center.distanceTo(eye)<bounds.radius+(plate.visible?40:32);}
  },setSection:(enabled:boolean)=>cutParts.forEach(o=>o.visible=!enabled)};
}

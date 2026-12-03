import * as T from 'three';

const matte=(color:number)=>new T.MeshStandardMaterial({color,roughness:.68});
function lettering(words:string,background:string){
  const c=document.createElement('canvas');c.width=768;c.height=112;
  const p=c.getContext('2d')!;p.fillStyle=background;p.fillRect(0,0,768,112);
  p.font='500 54px Arial';p.textAlign='center';p.textBaseline='middle';
  p.fillStyle='#e9e4d6';p.fillText(words,384,57,714);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
}
export function buildAmenities(){
  const group=new T.Group(),entrance=new T.Group();group.add(entrance);
  const concrete=matte(0xa6a49d),metal=matte(0x676d72),blue=matte(0x142948);
  const unit=new T.BoxGeometry(),items=new Map<T.Material,T.Matrix4[]>();
  function block(x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material,tilt=0){
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),tilt),new T.Vector3(w,h,d));
    const list=items.get(material)||[];list.push(matrix);items.set(material,list);
  }
  function flush(parent:T.Group){for(const [material,list] of items){
    const mesh=new T.InstancedMesh(unit,material,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;parent.add(mesh);
  }items.clear();}
  for(const [z,caption] of [[-24,'TAQUILLAS'],[24,'BERNABÉU · TIENDA']] as const){
    // The upper landing overlaps the entrance step. The lower end meets the plaza.
    block(103,.385,z,11.25,.16,3.1,concrete,-.083);
    for(const side of [-1,1]){
      block(103,1.4,z+side*1.5,11.2,.065,.065,metal,-.083);
      for(const x of [98,101.3,104.7,108])block(x,(108.5-x)*.083+.48,z+side*1.5,.06,1,.06,metal);
    }
    block(97.8,3.95,z,1.9,.22,11,metal);
    const sign=new T.Mesh(new T.PlaneGeometry(8.6,.96),lettering(caption,'#192934'));
    sign.rotation.y=Math.PI/2;sign.position.set(98.77,3.38,z);entrance.add(sign);
    for(const dz of [-2.6,0,2.6]){
      block(97.75,1.59,z+dz,1.2,.16,2.25,concrete);
      block(97.21,2.3,z+dz-.99,.12,1.35,.12,metal);
    }
  }
  flush(entrance);
  // A press bench is set on the west gallery, clear of the east walking route.
  for(let z=-14;z<=14;z+=2){
    block(-94.45,46.12,z,.68,.09,1.92,metal);block(-94.55,45.67,z,.14,.90,.43,metal);
    block(-94.48,46.37,z,.13,.41,.68,blue);
  }
  // Cloth banners outside the plaza are formed from corrugated surface strips.
  const cloth=new T.BufferGeometry(),pos:number[]=[],idx:number[]=[],uv:number[]=[];
  for(let i=0;i<=14;i++){
    const z=i/14*2.5,fold=.13*Math.sin(i*.6);
    pos.push(fold,1.1,z,fold,5.4,z);uv.push(i/14,0,i/14,1);
    if(i<14){const j=i*2;idx.push(j,j+1,j+2,j+2,j+1,j+3);}
  }
  cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cloth.setIndex(idx);cloth.computeVertexNormals();
  const art=lettering('MADRID','#203552');
  for(const sign of [-1,1])for(const z of [-81,-73,73,81]){
    block(sign*124,2.8,z,.095,5.7,.095,metal);
    const flag=new T.Mesh(cloth,art);flag.position.set(sign*124,0,z);group.add(flag);
  }
  flush(group);
  return {group,setSection:(active:boolean)=>{entrance.visible=!active;}};
}

import * as T from 'three';

// Massing study of Nuevo Chamartín. The lower east terrace, uncovered ends,
// west canopy and freestanding scoreboard describe the early stadium.
export function chamartin(field:T.Mesh){
  const group=new T.Group(),stone=new T.MeshStandardMaterial({color:0xb6aa94,roughness:.89}),
    shade=new T.MeshStandardMaterial({color:0x827b6c,roughness:.68}),unit=new T.BoxGeometry();
  const pieces=new Map<T.Material,T.Matrix4[]>();
  function block(x:number,y:number,z:number,w:number,h:number,d:number,m=stone,angle=0){
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(w,h,d));
    const list=pieces.get(m)||[];list.push(matrix);pieces.set(m,list);
  }
  for(const side of [-1,1]){
    const rows=side<0?44:17;
    for(let i=0;i<rows;i++){const h=.46*(i+1);block(side*(40+i*.82),h/2,0,.84,h,110);}
    for(let j=-6;j<=6;j++)block(side*(41+rows*.82),rows*.23,j*8,1.15,rows*.46,1.1,shade);
    for(let i=0;i<34;i++){
      const r=40+i*.82,h=(i+1)*.46;
      for(let j=0;j<56;j++){
        const a=(j+.5)*Math.PI/56;
        block(r*Math.cos(a),h/2,side*(55+r*.54*Math.sin(a)),.84,h,Math.PI*r/56*1.03,stone,-side*Math.atan2(Math.sin(a),.54*Math.cos(a)));
      }
    }
  }
  block(-71,22,0,13,.48,102,shade);
  for(let z=-48;z<=48;z+=8)block(-74,18,z,.33,8,.33,shade);
  block(57,10,0,3.6,20,5);block(57,21,0,4,3.4,7.4,shade);
  for(const [material,matrices] of pieces){const mesh=new T.InstancedMesh(unit,material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));group.add(mesh);}
  group.add(field.clone());return group;
}

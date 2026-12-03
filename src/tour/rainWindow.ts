import * as T from 'three';

// A separate transparent surface lets droplets move down the fixed window
// without displacing the glass, its frame or the view into the bowl.
export function rainWindow(room:T.Group){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{age:{value:0},wet:{value:0}},
    vertexShader:'varying vec2 point;void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 point;uniform float age,wet;
      float random(vec2 p){return fract(sin(dot(p,vec2(37.1,91.7)))*43758.53);}
      void main(){
        vec2 grid=point*vec2(123.,25.);float column=floor(grid.x);
        grid.y+=age*(.10+.27*random(vec2(column,1.)));
        vec2 id=floor(grid),p=fract(grid)-.5;
        float seed=random(id);p.x-=(seed-.5)*.62;p.y-=(random(id+3.)-.5)*.53;
        float drop=length(p*vec2(1.,.72))/(.035+.105*seed);
        float body=1.-smoothstep(.55,1.,drop);float glint=1.-smoothstep(.20,.85,length((p+vec2(.025,.014))*10.));
        gl_FragColor=vec4(mix(vec3(.19,.25,.30),vec3(.84,.89,.92),glint),body*wet*.55);
      }`
  });
  const pane=new T.Mesh(new T.PlaneGeometry(13.64,2.75),mat);
  pane.position.set(5.969,1.38,-1.18);pane.rotation.y=-Math.PI/2;pane.renderOrder=4;room.add(pane);
  return (wet:number,dt:number)=>{pane.visible=wet>.015;mat.uniforms.wet.value=wet;mat.uniforms.age.value+=dt;};
}

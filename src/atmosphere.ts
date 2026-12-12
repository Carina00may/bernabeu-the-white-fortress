import * as T from 'three';

export type LightMode = 'day'|'dawn'|'dusk'|'night'|'match';
const settings={
  dawn:{sky:0x839db7,haze:0xefbd9f,light:0xffcba1,strength:1.72,fill:.74,env:.81,night:.12},
  day:{sky:0x689dcb,haze:0xb4c9d5,light:0xfff3dc,strength:3.2,fill:1.45,env:1.05,night:0},
  dusk:{sky:0x526a88,haze:0xc79778,light:0xffc18b,strength:1.95,fill:.48,env:.70,night:.22},
  night:{sky:0x071329,haze:0x283950,light:0xc3d7ff,strength:.16,fill:.065,env:.085,night:1},
  match:{sky:0x0b172f,haze:0x344b6a,light:0xd7e7ff,strength:.22,fill:.085,env:.13,night:1},
};
export function atmosphere(scene:T.Scene,renderer:T.WebGLRenderer){
  const dome=new T.Mesh(new T.SphereGeometry(2400,40,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{windTime:{value:0},zenith:{value:new T.Color(settings.dusk.sky)},horizon:{value:new T.Color(settings.dusk.haze)}},
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`varying vec3 dir;uniform vec3 zenith,horizon;uniform float windTime;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
    float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.07)+.13*noise(p*4.17)+.05*noise(p*8.5);}
    void main(){
    vec3 d=normalize(dir);float v=smoothstep(-.045,.32,d.y);
    vec3 c=mix(horizon,zenith,v);
    vec2 plane=d.xz/max(d.y+.19,.06);
    float cloud=smoothstep(.39,.72,fbm(plane*vec2(2.1,4.2)+vec2(windTime*.009,windTime*.003)));
    c=mix(c,mix(horizon,zenith,.48)*1.14,cloud*smoothstep(-.04,.085,d.y)*.74);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
  }));dome.renderOrder=-10;dome.frustumCulled=false;dome.name='Atmosphere';scene.add(dome);
  // A generated latitude-longitude environment gives the brushed steel broad sky and ground reflections.
  const w=512,h=256,pixels=new Float32Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=(j/h-.5)*Math.PI,a=i/w*Math.PI*2,k=(j*w+i)*4;
    const horizon=Math.exp(-Math.pow((y-.035)/.16,2)), ridge=.04+.045*Math.sin(a*7)+.02*Math.cos(a*29);
    const ground=y<ridge;
    const sun= Math.exp(-Math.pow((a-1.4)/.38,2)-Math.pow((y-.27)/.17,2))*6;
    const l=ground?.065+.08*(.5+.5*Math.sin(a*42)):.64+.24*Math.sin(a*2)+horizon*1.2;
    pixels.set([l*.95+sun,l+sun*.87,l*1.12+sun*.67,1],k);
  }
  const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  const gen=new T.PMREMGenerator(renderer);scene.environment=gen.fromEquirectangular(tex).texture;gen.dispose();tex.dispose();
  const hemi=new T.HemisphereLight(0xe5ecff,0x8c7e71,1),sun=new T.DirectionalLight(0xffd0ab,3);scene.add(hemi,sun);sun.position.set(-120,100,210);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-195,right:195,top:195,bottom:-195,near:10,far:700});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.14;sun.shadow.bias=-.00015;
  const floods:T.SpotLight[]=[];
  const emitterPositions:number[]=[];
  for(const side of [-1,1])for(const end of [-1,1]){
    const flood=new T.SpotLight(0xe8f2ff,0,145,Math.PI*.39,.45,2);
    flood.position.set(side*39,53,end*48);flood.target.position.set(-side*6,2,end*14);
    scene.add(flood,flood.target);floods.push(flood);
  }
  for(const side of [-1,1])for(let n=0;n<=14;n++){
    emitterPositions.push(side*38.4,53.1,-53+n*106/14);
    emitterPositions.push(-36+n*72/14,53.1,side*55.4);
  }
  const spark=document.createElement('canvas');spark.width=spark.height=64;
  const sx=spark.getContext('2d')!,glow=sx.createRadialGradient(32,32,0,32,32,31);
  glow.addColorStop(0,'white');glow.addColorStop(.09,'rgba(247,251,255,.98)');glow.addColorStop(.24,'rgba(199,225,255,.4)');glow.addColorStop(1,'transparent');sx.fillStyle=glow;sx.fillRect(0,0,64,64);
  const bulbs=new T.BufferGeometry();bulbs.setAttribute('position',new T.Float32BufferAttribute(emitterPositions,3));
  const flares=new T.PointsMaterial({map:new T.CanvasTexture(spark),size:3.4,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const lamps=new T.Points(bulbs,flares);scene.add(lamps);
  const sunGoal=new T.Vector3();

  const fog=new T.FogExp2(settings.dusk.haze,.0017);scene.fog=fog;
  const count=2200,rainData=new Float32Array(count*6);
  for(let n=0;n<count;n++){const k=n*6;rainData[k]=(Math.random()-.5)*290;rainData[k+1]=Math.random()*130;rainData[k+2]=(Math.random()-.5)*290;rainData[k+3]=rainData[k]+.14;rainData[k+4]=rainData[k+1]-1.5;rainData[k+5]=rainData[k+2];}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(rainData,3));const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc2d4e1,transparent:true,opacity:0,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
  const shelter={value:-64};
  rain.material.onBeforeCompile=shader=>{
    shader.uniforms.shelterEnd=shelter;
    shader.vertexShader='varying vec3 rainWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nrainWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 rainWorld; uniform float shelterEnd;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 p=abs(rainWorld.xz);bool withinShell=pow(p.x/101.,3.45)+pow(p.y/115.,3.45)<1.;bool aperture=p.x<37.5 && p.y<55.;if(withinShell && rainWorld.y<55.3 && (!aperture || p.y>shelterEnd))discard;');
  };
  let night=.26,wet=0; const color=new T.Color(),tint=new T.Color(0x8795a2);
  return (mode:LightMode,raining:boolean,dt:number,camera:T.Camera,closed:number,section:boolean,sheltered=false,matchLight=1)=>{
    const s=settings[mode],f=1-Math.exp(-dt*2.4),u=dome.material.uniforms;
    u.windTime.value+=dt;wet=T.MathUtils.lerp(wet,+raining,f);night=T.MathUtils.lerp(night,s.night,f);
    u.zenith.value.lerp(color.set(s.sky).lerp(tint,wet*.65),f);u.horizon.value.lerp(color.set(s.haze).lerp(tint,wet*.7),f);dome.position.copy(camera.position);
    sun.color.lerp(color.set(s.light),f);sun.intensity=T.MathUtils.lerp(sun.intensity,s.strength*(1-.66*wet),f);
    hemi.intensity=T.MathUtils.lerp(hemi.intensity,s.fill,f);flares.opacity=night*.93;lamps.visible=!section;
    for(const flood of floods)flood.intensity=section?0:(night*(mode==='match'?6500:3200)+closed*1700)*matchLight;
    const angle=mode==='dawn'?[185,48,-100]:mode==='day'?[144,240,110]:mode==='dusk'?[-120,91,210]:[-100,130,190];
    sunGoal.set(angle[0],angle[1],angle[2]);
    if(sun.position.distanceToSquared(sunGoal)>.02){sun.position.lerp(sunGoal,f);renderer.shadowMap.needsUpdate=true;}

    scene.environmentIntensity=T.MathUtils.lerp(scene.environmentIntensity,s.env,f);fog.color.copy(u.horizon.value);fog.density=.00105+wet*.00155;
    const roofPhase=closed*closed*(3-2*closed);
    shelter.value=55+6*(1-roofPhase)-55*Math.cos((1-roofPhase)*1.47);
    rain.visible=!sheltered && wet>.015 && !(closed>.96 && Math.abs(camera.position.x)<38 && Math.abs(camera.position.z)<55 && camera.position.y<55);
    if(rain.visible){rain.material.opacity=wet*.29;rain.position.set(camera.position.x,Math.max(0,camera.position.y-65),camera.position.z);for(let k=0;k<rainData.length;k+=6){rainData[k+1]-=dt*29;if(rainData[k+1]<0)rainData[k+1]+=130;rainData[k+4]=rainData[k+1]-1.5;}geo.attributes.position.needsUpdate=true;}
    return {night,wet};
  };
}

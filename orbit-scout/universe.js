/* Orbit Scout • all rendering assets are local. Orthographic observation camera. */
(() => {
'use strict';
const $=s=>document.getElementById(s), TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const colors=['#ff982c','#ddd3c9','#ffd39b','#53bfff','#dce1f1','#ff9262','#ffe2c0','#ffe2ad','#abf7ff','#6694ff'];
const images=[],pixels=[],thumbs=window.thumbs=[],textures=[],special={};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,X,Y,R,scale=1,target=1,mobile,short,zoom=1,idx=3,spinning=!reduced,angle=2.76,pitch=.28,gl,scene,camera,system,axis,orb,halo,moon,saturn,probe,loop,mat,stopped=false;
let flying=0,land=0,last=0,previous=0,signals=[],scanning=false,piloting=false,hold=0,moved=0,vel=0,time=0;
const pts=new Map(),canvas=$('space'),bg=$('stars'),g=bg.getContext('2d'),soft=$('soft'),sc=soft.getContext('2d');
let lastDraw='';let seed=8310;const random=()=>((seed=seed*16807%2147483647)/2147483647);
let sky=Array.from({length:1450},()=>[random(),random(),Math.pow(random(),5)*1.15+.28,random()*6.28]);
const px=Math.min(devicePixelRatio||1,1.8);
const model=new THREE.Group(), spinGroup=new THREE.Group();model.add(spinGroup);
function layout(){
 W=innerWidth;H=innerHeight;mobile=W<=740&&H>W*.96;short=H<=550&&!mobile;
 X=W*(mobile?.5:short?.687:.647);Y=H*(mobile?.352:short?.46:.447);
 R=mobile?Math.min(W*.39,Math.max(80,(H-415)*.437),H*.207):Math.min(H*.313,W*.222);
 if(mobile&&H<715){Y=H*.344;R=Math.min(W*.34,H*.169)}
 if(short)R=Math.min(H*.303,W*.204);
 let rect=$('arena')?.getBoundingClientRect?.();
 if(rect?.width&&rect?.height&&Number.isFinite(rect.left)){
   X=rect.left+rect.width/2;Y=rect.top+rect.height/2;
   R=Math.min(rect.width*.415,rect.height*.465);
   mobile=H>=W*1.09||W<=600&&H>W*.96;
 }
 if(piloting){X=W*.5;Y=H*.42;R=Math.min(W,H)*.21}
 if(gl){gl.setSize(W,H,false);Object.assign(camera,{left:0,right:W,top:H,bottom:0});camera.updateProjectionMatrix()}
 bg.width=Math.round(W*px);bg.height=Math.round(H*px);g.setTransform(px,0,0,px,0,0);
 soft.width=W;soft.height=H;
 document.documentElement.style.setProperty('--cx',X+'px');
 document.documentElement.style.setProperty('--cy',Y+'px');
 document.documentElement.style.setProperty('--radius',R+'px');
 stars(0);previous=-1e5;lastDraw='';
}
function stars(t){
 g.clearRect(0,0,W,H);
 let warp=flying?Math.sin(Math.PI*clamp((t-flying)/1020,0,1)):0;
 for(let i=0;i<sky.length;i++){
  let [u,v,s,p]=sky[i],x=u*W,y=v*H;if(mobile&&i>690)break;
  g.globalAlpha=(.38+.28*Math.sin(p+t*.0009)+.26*(s>1))*(x<W*.34&&!mobile?.65:1);g.fillStyle=i%5?'#e3f3ff':'#9ebeff';
  if(warp>.03){g.beginPath();g.moveTo(x,y);g.lineTo(x+(x-X)*warp*.23,y+(y-Y)*warp*.23);g.strokeStyle='rgba(163,221,255,.7)';g.lineWidth=s;g.stroke()}
  else {g.beginPath();g.arc(x,y,s*.78,0,TAU);g.fill()}
  if(s>1.3&&i%7===0){let glow=g.createRadialGradient(x,y,0,x,y,9);glow.addColorStop(0,'#b1ebff');glow.addColorStop(1,'rgba(65,158,255,0)');g.fillStyle=glow;g.fillRect(x-9,y-9,18,18);g.fillStyle='#c1ddff';g.fillRect(x-.38,y-5,.76,10);g.fillRect(x-4,y-.38,8,.76)}
 }g.globalAlpha=1;
}
const vertex=`varying vec2 U; varying vec3 N;void main(){U=uv;N=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`varying vec2 U; varying vec3 N;
uniform sampler2D surface,lights,clouds,water; uniform vec3 air;uniform float id,tm;
void main(){
 vec3 n=normalize(N);vec3 l=normalize(vec3(-.81,.43,.48));
 float a=dot(n,l);float v=max(n.z,0.);float edge=1.-v;
 float day=smoothstep(-.14,.18,a);float diff=pow(max(.0,a),.57);
 vec3 c=texture2D(surface,U).rgb;vec3 col;
 if(id==3.){
  float sea=texture2D(water,U).r;
  vec2 cuv=vec2(fract(U.x-tm*.00047),U.y);
  vec4 cl=texture2D(clouds,cuv);
  float cloud=cl.a*cl.r;
  vec4 sh=texture2D(clouds,vec2(fract(cuv.x-.0023),cuv.y+.0012));
  vec3 city=texture2D(lights,U).rgb;
  vec3 land=c*vec3(1.28,1.28,1.25);
  vec3 surf=mix(land,c*vec3(.51,1.27,2.17)+vec3(.0,.045,.106),sea);
  surf*=1.-.25*sh.r*sh.a;
  float glint=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),55.);
  surf+=sea*(.52*glint)*vec3(.99,.95,.86);
  surf=mix(surf,vec3(1.22,1.26,1.32),min(1.,1.22*cloud));
  col=surf*(.032+.175*day+1.01*diff);
  col+=vec3(.012,.033,.084)*(1.-day);
  col+=vec3(1.68,1.12,.54)*max(0.,city.r-.058)*(1.-day)*(1.-cloud*.6);
  col+=vec3(.02,.13,.32)*pow(edge,1.8)*(.3+day);
  col+=vec3(.2,.6,1.)*pow(edge,4.)*(.3+.98*day);
  col+=vec3(.64,.91,1.)*pow(edge,13.)*(.2+.9*day);
 }else if(id==0.){
  vec3 detail=texture2D(surface,vec2(fract(U.x*3.+tm*.001),fract(U.y*3.))).rgb;
  col=vec3(1.27,.93,.57)*c*1.18+vec3(.4,.12,.01)*(detail.r-.38);
  col+=vec3(.99,.55,.08)*pow(edge,2.);
 }else{
  float gas=step(5.5,id);
  col=c*(.063+.16*day+.99*diff+gas*.055);
  col+=vec3(.006,.013,.028)*(1.-day);
  col+=air*pow(edge,3.85)*(.09+day*.43)*((id==4.||id==1.)?.3:1.);
 }
 gl_FragColor=vec4(col,1.);
}`;
function makeProbe(){
 let p=new THREE.Group();
 const material=(color,light=0x000000)=>new THREE.MeshPhongMaterial({color,emissive:light,shininess:48,specular:0x555577,side:THREE.DoubleSide});
 const block=(geo,m,x,y,z)=>{let mesh=new THREE.Mesh(geo,m);mesh.position.set(x,y,z);p.add(mesh);return mesh};
 const box=(w,h,d,m,...xyz)=>block(new THREE.BoxGeometry(w,h,d),m,...xyz);
 const silver=material(0xd7e3f1), foil=material(0xf6ad36),ink=material(0x313951),cell=material(0x254989,0x071535);
 box(.6,.6,.57,foil,0,0,0);box(2.4,.066,.083,silver,0,0,0);box(.66,.07,.63,silver,0,.26,0);box(.66,.06,.64,ink,0,-.27,0);
 for(let s of [-1,1]){
  box(1.22,.73,.046,silver,1.14*s,0,.0);
  for(let a=0;a<6;a++)for(let b=0;b<3;b++)box(.183,.218,.066,cell,(.643+a*.199)*s,(b-1)*.232,0);
 }
 block(new THREE.CylinderGeometry(.12,.22,.2,10),ink,0,.39,0);
 const dish=block(new THREE.SphereGeometry(.46,24,12,0,TAU,2.13,1.012),silver,0,.86,0);
 dish.rotation.x=-.39;box(.027,.45,.027,ink,0,.71,.12);block(new THREE.SphereGeometry(.062,10,10),foil,0,.92,.12);
 box(.38,.26,.06,ink,0,0,.29);box(.22,.15,.02,silver,0,0,.33);
 return p;
}
function initialize(){
 let options={alpha:true,antialias:true,powerPreference:'high-performance'};
 const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
 if(!context)throw Error('WebGL unavailable');
 gl=new THREE.WebGLRenderer({...options,canvas,context});
 gl.setPixelRatio(px);gl.setClearColor(0,0);
 scene=new THREE.Scene();scene.add(model);system=model;axis=spinGroup;
 camera=new THREE.OrthographicCamera(0,1,1,0,.1,12000);camera.position.z=5200;
 let normal=new THREE.DataTexture(new Uint8Array([32,44,58,255]),1,1);normal.needsUpdate=true;
 mat=new THREE.ShaderMaterial({uniforms:{surface:{value:normal},water:{value:normal},lights:{value:normal},clouds:{value:normal},air:{value:new THREE.Color()},tm:{value:0},id:{value:idx}},vertexShader:vertex,fragmentShader:fragment});
 const sphere=new THREE.SphereGeometry(1,128,88);
 orb=new THREE.Mesh(sphere,mat);axis.add(orb);
 const glow=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{color:{value:new THREE.Color()},strength:{value:1},solar:{value:0}},
 vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 color;uniform float strength,solar;varying vec2 U;void main(){
  vec2 p=(U-.5)*3.9;float d=length(p)-1.;if(d<-.005)discard;
  float lit=.28+max(0.,dot(normalize(p),normalize(vec2(-.9,.5))))*.83;
  float a=(exp(-d*50.)*.67+exp(-d*11.)*.19+exp(-d*4.5)*.08)*lit;
  if(solar>.5)a=exp(-d*11.)*.8+exp(-d*4.)*.3;
  gl_FragColor=vec4(color,a*strength);}`});
 halo=new THREE.Mesh(new THREE.PlaneGeometry(3.9,3.9),glow);scene.add(halo);
 const ringMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,
 vertexShader:`varying vec3 P;varying vec3 V;void main(){P=position;V=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 P;varying vec3 V;uniform float rad;void main(){float r=length(P.xy);float u=(r-1.18)/1.11;
 float bands=.45+.18*sin(u*145.)+.11*sin(u*321.)+.1*cos(u*542.)+.09*sin(u*52.);
 float alpha=(.17+.55*smoothstep(.26,.31,u)+.19*bands);
 if(u>.735)alpha*=.7;if(u>.678&&u<.738)alpha*=.075;if(abs(u-.943)<.006)alpha*=.23;
 vec3 col=mix(vec3(.51,.46,.4),vec3(1.,.92,.79),.21+bands*.8);
 vec3 l=normalize(vec3(-.81,.43,.48));vec3 v=V/rad;
 if(dot(v,l)<0.&&length(cross(v,l))<.99)col*=.23;
 gl_FragColor=vec4(col,alpha);}`,uniforms:{rad:{value:1}}});
 saturn=new THREE.Mesh(new THREE.RingGeometry(1.18,2.29,256),ringMat);saturn.rotation.x=-Math.PI/2;system.add(saturn);
 let mmat=mat.clone();mmat.uniforms.id.value=4;mmat.uniforms.air.value.setRGB(.7,.76,.9);
 moon=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),mmat);scene.add(moon);
 let sun=new THREE.DirectionalLight(0xfff2dc,3.2);sun.position.set(-3,4,2);scene.add(sun,new THREE.AmbientLight(0xcadaff,1.25));
 probe=makeProbe();scene.add(probe);
 let points=[];for(let i=0;i<=240;i++){let a=i/240*TAU;points.push(new THREE.Vector3(Math.cos(a)*1.57,Math.sin(a)*.48,Math.sin(a)*1.41))}
 loop=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineDashedMaterial({color:0xb4ddff,transparent:true,opacity:.32,dashSize:.026,gapSize:.023,depthWrite:false}));loop.computeLineDistances();loop.rotation.z=.29;scene.add(loop);
}
// Texture-based software sphere renderer for thumbnails and devices without WebGL.
function drawDisc(ctx,i,x,y,r,yaw,tilt,roll,large=false){
 if(!pixels[i])return;
 ctx.save();ctx.translate(x,y);ctx.rotate(-roll);
 const ring=(front)=>{
  if(i!==7)return;ctx.save();ctx.scale(1,Math.sin(tilt)||.006);
  for(let j=0;j<112;j++){
   ctx.strokeStyle='rgba(235,212,175,'+((j>=76&&j<82)?.05:(j<28?.18:.68)+Math.sin(j*7.7)*.14)+')';ctx.lineWidth=r*.012;
   ctx.beginPath();ctx.arc(0,0,r*(1.18+j*.01),front?0:Math.PI,front?Math.PI:TAU);ctx.stroke()
  }ctx.restore()
 };ring(false);
 const n=large?Math.min(640,Math.max(100,Math.round(r*1.7))):Math.ceil(2*r),h=n*.5;
 let tmp=document.createElement('canvas');tmp.width=tmp.height=n;let c=tmp.getContext('2d'),out=c.createImageData(n,n),a=out.data;
 let [data,w,height]=pixels[i],co=Math.cos(tilt),si=Math.sin(tilt);
 for(let yy=0;yy<n;yy++){
  let v=(h-yy-.5)/h;
  for(let xx=0;xx<n;xx++){
   let u=(xx+.5-h)/h,s=1-u*u-v*v;if(s<0)continue;let z=Math.sqrt(s);
   let U=.25+(Math.atan2(u,z*co-v*si)-yaw)/TAU;U-=Math.floor(U);
   let V=.5-Math.asin(clamp(v*co+z*si,-1,1))/Math.PI;
   let k=4*((Math.min(height-1,Math.floor(V*height))*w)+Math.floor(U*w)),p=4*(yy*n+xx);
   let dot=-.70*u+.4*v+.57*z,br=i===0?1.3:.12+.16*clamp(dot*7+.8,0,1)+.99*Math.sqrt(Math.max(dot,0));
   for(let j=0;j<3;j++){
    let rgb=data[k+j];if(i===3){
     let clouds=pixels.clouds,night=pixels.lights,water=pixels.water;
     let at=(e,jj)=>e[0][4*(Math.floor(U*e[1])+Math.min(e[2]-1,Math.floor(V*e[2]))*e[1])+jj];
  let cl=clouds?at(clouds,3)*at(clouds,0)/65025*.97:0;
     rgb=(1-cl)*rgb*(water&&at(water,0)>100?[.67,1.48,2.35][j]:1.3)+cl*276;
     if(dot<0&&night)rgb+=Math.max(0,at(night,0)-13)*[1,.7,.25][j]/br;
    }
    a[p+j]=rgb*br+(i===3?[45,150,246][j]*Math.pow(1-z,2.6):0)
   }a[p+3]=255;
  }
 }
 c.putImageData(out,0,0);ctx.drawImage(tmp,-r,-r,r*2,r*2);ring(true);ctx.restore()
}
function thumb(i){
 let el=thumbs[i],ct=el.getContext('2d');ct.clearRect(0,0,144,144);
 drawDisc(ct,i,72,72,i===7?33:65,i===3?2.78:i===6?2.95:1.6,i===7?.4:.23,i===7?.38:0);
}
function loadImage(key,url,cb){
 let x=new Image();images[key]=x;
 x.onload=()=>{
  let c=document.createElement('canvas');c.width=x.width;c.height=x.height;
  let a=c.getContext('2d');a.drawImage(x,0,0);pixels[key]=[a.getImageData(0,0,x.width,x.height).data,x.width,x.height];
  let tex=new THREE.Texture(x);tex.wrapS=THREE.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true;textures[key]=tex;
  if(typeof key==='number')thumb(key);else{special[key]=tex;if(pixels[3])thumb(3)}
  if(gl){
   if(typeof key==='string')mat.uniforms[key].value=tex;
   if(key===4)moon.material.uniforms.surface.value=tex;
   if(key===idx)mat.uniforms.surface.value=tex;
  }
  previous=-10000;lastDraw='';cb?.();
 };x.src=window.assetURL?window.assetURL(url):url;
}
function reset(){
 pitch=idx===7?.38:idx===3?.28:.145;
 angle=[0,2.2,2.2,2.74,4.71,1.9,2.85,.8,2,2][idx];target=1;vel=0;hold=performance.now()+2800;
}
function select(i){
 idx=i;reset();zoom=1;
 if(gl){
  if(textures[idx])mat.uniforms.surface.value=textures[idx];
  mat.uniforms.id.value=idx;mat.uniforms.air.value.set(colors[idx]);
  let h=halo.material.uniforms;h.color.value.set(colors[idx]);h.solar.value=idx===0?1:0;h.strength.value=[1.15,.13,.66,1.35,.13,.39,.45,.44,.5,.86][i];
  saturn.visible=idx===7;
 }
}
function fly(i,fn){
 if(flying)return;
 setScan(false);let t=performance.now();flying=t;land=i;
 let jump=()=>{select(i);fn();};
 if(reduced){flying=0;jump();return}
 setTimeout(jump,490);
}
function setScan(on){
 scanning=on;
 signals=[];
 if(on){
  target=1;vel=0;
  model.updateMatrixWorld(true);let q=spinGroup.getWorldQuaternion(new THREE.Quaternion()).invert();
  for(let [x,y] of [[-.48,.25],[.37,.44],[.08,-.52]])signals.push(new THREE.Vector3(x,y,Math.sqrt(1-x*x-y*y)).applyQuaternion(q));
 }
}
function project(z){
 let q=spinGroup.getWorldQuaternion(new THREE.Quaternion());
 if(scanning)signals.forEach((v,i)=>{
  let a=v.clone().applyQuaternion(q),el=$('signals').children[i];if(!el)return;
  el.style.left=(X+z*a.x)+'px';el.style.top=(Y-z*a.y)+'px';el.hidden=a.z<.02||el.dataset.done==='yes';
 });
}
function update(t){
 requestAnimationFrame(update);
 if(document.hidden||document.body?.classList?.contains('deep-open')){last=t;return}
 if(stopped||($('panel').open&&!flying)) {last=t;return}
 if(t-last<(gl?15:50)&&!flying)return;
 const dt=Math.min(.055,(t-last)/1000);last=t;time+=dt;
 let flight=flying?clamp((t-flying)/1020,0,1):0;
 scale=flying?.065+.935*Math.pow(Math.abs(Math.cos(Math.PI*flight)),3):1;
 if(flight===1)flying=0;
 if(t-previous>(reduced?1200:145)||flying){stars(t);previous=t}
 if(!pts.size&&spinning&&t>hold&&!scanning)angle+=dt*(idx===2?-.045:.03);
 if(!pts.size){angle+=vel*dt;vel*=Math.exp(-dt*5.9)}
 zoom+=(target-zoom)*Math.min(1,dt*10);
 let r=R*zoom*scale*(idx===7?.675:1),roll=[-.08,0,-.05,-.25,-.05,-.23,-.056,.35,1.704,-.38][idx];
 model.rotation.set(0,0,roll);spinGroup.rotation.set(pitch,angle,0,'XYZ');
 let mx=X+R*1.205,my=Y-R*.819,mr=R*.133,showMoon=idx===3&&zoom<1.22&&!scanning&&!flying&&mx+mr<W-6;
 if(mobile){mx=X+R*.938;my=Y-R*.825;mr=R*.122;showMoon=idx===3&&!flying&&zoom<1.07&&!scanning&&mx+mr<W}
 if(piloting)showMoon=false;
 if(!piloting&&mobile){mx=X+Math.min(R*1.04,W*.35);my=Y-R*.67;mr=Math.min(R*.125,W*.045);showMoon=idx===3&&!flying&&zoom<1.08&&!scanning&&mx+mr<W-4&&R>=94}

 let link=$('moonLink');link.hidden=!showMoon;
 if(showMoon){link.style.left=mx+'px';link.style.top=my+'px';link.style.setProperty('--mr',mr+'px')}
 if(gl){
  system.position.set(X,H-Y,0);system.scale.setScalar(r);
  halo.position.set(X,H-Y,-.03);halo.scale.setScalar(r);
  saturn.rotation.x=pitch-Math.PI/2; saturn.material.uniforms.rad.value=r;
  mat.uniforms.tm.value=reduced?0:time;
  moon.visible=showMoon&&!!textures[4];moon.position.set(mx,H-my,0);moon.scale.setScalar(mr);moon.rotation.y=4.71;
  loop.visible=probe.visible=!mobile&&!piloting&&!flying&&!scanning&&idx!==7&&idx!==0&&zoom<1.34;
  let a=(reduced?0:time*.024)+2.35;loop.position.set(X,H-Y,0);loop.scale.setScalar(r);
  let vx=Math.cos(a)*1.57,vy=Math.sin(a)*.48;
  probe.position.set(X+r*(vx*Math.cos(.29)-vy*Math.sin(.29)),H-Y+r*(vx*Math.sin(.29)+vy*Math.cos(.29)),r*(1.41*Math.sin(a)));
  probe.rotation.set(.46,-.5,.36+Math.sin(a)*.13);probe.scale.setScalar(r*.108);
  if(probe.position.x-r*.2<W*.405&&!mobile)probe.visible=false;
  gl.render(scene,camera)
 }else{
  let key=[idx,Math.round(r*10),angle.toFixed(4),pitch.toFixed(4),showMoon].join('/');if(key===lastDraw){project(r);return}lastDraw=key;sc.clearRect(0,0,W,H);sc.save();
  let corona=sc.createRadialGradient(X,Y,r*.97,X,Y,r*1.22);corona.addColorStop(0,colors[idx]+(idx===0?'ee':idx===3?'99':'33'));corona.addColorStop(.35,colors[idx]+(idx===0?'44':'11'));corona.addColorStop(1,colors[idx]+'00');sc.fillStyle=corona;sc.fillRect(X-1.23*r,Y-1.23*r,r*2.46,r*2.46);
  if(showMoon)sc.drawImage(thumbs[4],mx-mr,my-mr,mr*2,mr*2);
  drawDisc(sc,idx,X,Y,r,angle,pitch,roll,true);sc.restore()
 }
 project(r);
}
function adjust(z){target=clamp(z,.55,2.5)}
let stage=$('world'),dist=0;
stage.addEventListener('wheel',e=>{e.preventDefault();adjust(target*Math.exp(-e.deltaY*.00135))},{passive:false});
function pinch(){let [a,b]=[...pts.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
stage.onpointerdown=e=>{
 if(flying)return;stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2)dist=pinch();
 moved=0;vel=0;stage.classList.add('held');
};
stage.onpointermove=e=>{
 let pos=pts.get(e.pointerId);if(!pos)return;
 let dx=e.clientX-pos[0],dy=e.clientY-pos[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
 moved+=Math.abs(dx)+Math.abs(dy);
 if(pts.size>1){let d=pinch();if(dist>4)adjust(target*d/dist);dist=d;return}
 let k=1.18/(R*zoom);angle+=dx*k;vel=clamp(dx*k*33,-2,2);
 pitch=clamp(pitch+dy*k,-1.55,1.55);hold=performance.now()+3800;
};
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{pts.delete(e.pointerId);if(!pts.size){stage.classList.remove('held');hold=performance.now()+3000}};
function useSoftware(){gl=null;canvas.hidden=true;soft.hidden=false}
try{initialize()}catch(error){console.info('Software globe mode',error);useSoftware()}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();useSoftware()});
for(let i=0;i<bodies.length;i++){let el=document.createElement('canvas');el.width=el.height=144;thumbs.push(el)}
layout();select(3);addEventListener('resize',layout);
if(typeof ResizeObserver!=='undefined'&&$('arena')?.nodeType){new ResizeObserver(()=>{if(!document.body.classList.contains('deep-open'))layout()}).observe($('arena'))}
for(const i of [3,4,0,1,2,5,6,7,8,9])loadImage(i,'img/'+bodies[i].id+'.jpg');
loadImage('clouds','img/clouds.png');loadImage('water','img/water.jpg');loadImage('lights','img/night.png');
window.spaceGame={fly,reset,setScan,adjust:z=>adjust(target*z),pilot:on=>{piloting=on;zoom=target=1;vel=0;layout()},get spinning(){return spinning},get flying(){return !!flying},toggle:()=>spinning=!spinning,
 nudge:(x,y)=>{angle+=x;pitch=clamp(pitch+y,-1.55,1.55);hold=performance.now()+3000},resetPins:()=>{reset();spinGroup.rotation.set(pitch,angle,0,'XYZ');setScan(true)}};
requestAnimationFrame(update);
})();

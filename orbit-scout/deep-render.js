/* Original procedural explanatory 3D scenes. Sizes, time and color are illustrative. */
(() => {
 'use strict';
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // The gas density map and independent 3D star populations share the same
 // logarithmic spiral. The projected disk's major axis is the model X axis.
 const shape=kind=>kind==='whirlpool'?[2,3.35,0,-.17,.80,1]:
   kind==='spiral'?[2,3.83,.54,0,1,.91]:[4,2.93,.37,0,.98,1];
 const winding=(r,s)=>s[1]*Math.log(r+.17)+s[2];
 const field=new Float32Array(65536);
 for(let i=0,seed=1209;i<field.length;i++)field[i]=(seed=seed*16807%2147483647)/2147483647;
 function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),k=(i+256*j)&65535;
   return (1-b)*((1-a)*field[k]+a*field[(k+1)&65535])+b*((1-a)*field[(k+256)&65535]+a*field[(k+257)&65535]);
 }
 const maps=new Map();
 const diskWidth=2.50;
 function nebula(kind){
   if(maps.has(kind))return maps.get(kind);
   const s=shape(kind),bar=kind==='barred',m31=kind==='spiral',m51=kind==='whirlpool',ball=kind==='elliptical';
   const map=document.createElement('canvas'),size=ball?300:452;
   map.width=map.height=size;
   const ctx=map.getContext('2d'),im=ctx.createImageData(size,size),pixels=im.data;
   const exp=Math.exp,sq=t=>t*t;
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const u=((i+.5)/size-.5)*diskWidth,v=((j+.5)/size-.5)*diskWidth;
     const x=(u-s[3])/s[4],z=v/(s[4]*s[5]),r=Math.sqrt(x*x+z*z),k=(j*size+i)*4;
     let R,G,B;
     if(ball){
       const rr=Math.sqrt(u*u+v*v*1.49);
       const haze=exp(-rr*3.7),nuc=exp(-rr*14.4),kernel=exp(-rr*37);
       R=1.05*haze+2*nuc+2*kernel;G=.70*haze+1.58*nuc+1.5*kernel;B=.50*haze+1*nuc+1.4*kernel;
     }else{
       const fb=.55*noise(x*10,z*10)+.25*noise(x*24,z*24)+.14*noise(x*58,z*58)+.06*noise(x*117,z*117);
       const theta=Math.atan2(z,x),phase=theta-winding(r,s);
       const w=s[0]*phase+(fb-.5)*1.26;
       const spread=Math.cos(w)-1,cloud=exp(spread*1.86),ridge=exp(spread*7);
       const lanelight=exp((Math.cos(w+.6)-1)*13),peaks=noise(x*209,z*209);
       const flakes=.7*noise(x*48+2*fb,z*48+fb)+.3*peaks;
       const edge=clamp((1.18-r)*4,0,1),outer=exp(-1.76*r)*edge,inner=clamp((r-.11)*4.6,0,1);
       const dust=clamp(1-inner*.86*lanelight*(.35+1.12*flakes),.15,1);
       const blue=outer*inner*(.16+cloud*.84+ridge*.99+flakes*.35)*(.22+1.11*fb+.82*flakes);
       const old=outer*(.16+.32*fb+.19*flakes)*(m31?1.5:.96),bulge=exp(-r*(m31?7.8:10.2))*2.45+exp(-r*33)*2.55;
       const streak=bar?1.12*exp(-sq(x/.37)-sq(z/.09)):0;
       const rings=m31?exp(-sq((r-.70+.013*(fb-.5))/.033))*.24*fb:0;
       const warm=(bulge+streak)*(.78+.36*fb);
       const high=inner*edge*cloud*sq(Math.max(0,flakes-.60))*(m51?10:3.7);
       R=dust*(1.13*old+.48*blue+1.24*warm+.40*rings)+high;
       G=dust*(.85*old+.82*blue+.84*warm+.78*rings)+high*.25;
       B=dust*(.85*old+1.41*blue+.5*warm+1.2*rings)+high*.42;
       if(m51){
         const rr=Math.hypot(u-.84,(v-.45)*1.33);
         const sat=exp(-rr*11.8)*1.33+exp(-rr*31)*2.81;
         R+=sat*1.3;G+=sat*.84;B+=sat*.49;
       }
     }
     const a=Math.min(1,Math.max(0,1-Math.exp(-Math.max(R,G,B)*3.9)))*
       clamp((1.25-Math.max(Math.abs(u),Math.abs(v)))*9,0,1);
     pixels[k]=249*(1-exp(-R));pixels[k+1]=249*(1-exp(-G));pixels[k+2]=255*(1-exp(-B));pixels[k+3]=255*a;
   }
   ctx.putImageData(im,0,0);maps.set(kind,map);return map;
 }
 function generate(kind,n){
   let seed=kind==='elliptical'?17489:kind==='whirlpool'?12991:kind==='spiral'?5828:9891;
   const rnd=()=>((seed=seed*16807%2147483647)/2147483647),gauss=()=>((rnd()+rnd()+rnd()+rnd()-2)*1.28);
   const p=[],c=[],s=[],a=[];
   const put=(x,y,z,r,g,b,size,opacity)=>{p.push(x,y,z);c.push(r,g,b);s.push(size);a.push(opacity)};
   const star=(x,y,z,w,young=false,neb=false)=>{
     const t=rnd(),hot=young||t<.25;
     let color=neb?[1,.31,.55]:hot?[.44+.2*rnd(),.65+.2*rnd(),1]:[1,.72+.26*rnd(),.48+.32*rnd()];
     if(w>.8&&!neb)color=[1,.86,.66];
     const giant=rnd()<.023,fade=1-.72*Math.pow(clamp(w,0,1),2);
     put(x,y,z,...color,giant?2.3+rnd()*1.7:.70+rnd()*.89,(giant?.82:.24+.46*rnd())*fade);
     if(giant||neb)put(x,y,z,...color,neb?5+rnd()*6:6+rnd()*7,(neb?.13:.07)*fade);
   };
   if(kind==='elliptical'){
     for(let i=0;i<n;i++){
       const r=Math.pow(rnd(),.78)*1.12,th=rnd()*TAU,v=rnd()*2-1,q=Math.sqrt(1-v*v);
       const x=r*q*Math.cos(th),y=r*v*.64,z=r*q*Math.sin(th)*.76;
       star(x,y,z,1-r*.58,false,false)
     }
     // Jet is a luminous particle stream external to the event horizon.
     for(let i=0;i<n*.042;i++){
       const t=.03+rnd()*1.20,side=rnd()<.05?-1:1,w=.005+t*.028,knot=.5+.5*Math.cos(t*31+Math.sin(t*14)*2);
       put(side*t*.78+gauss()*w,side*t*.55+gauss()*w,side*t*.16+gauss()*w,.43+.3*knot,.68+.25*knot,1,1+rnd()*1.92,.37+.48*knot);
       if(i%4===0)put(side*t*.78,side*t*.55,side*t*.16,.32,.54,1,6+9*rnd(),.06+.08*knot);
     }
   }else{
     const bar=kind==='barred',m51=kind==='whirlpool',m31=kind==='spiral',sh=shape(kind),arms=sh[0],offset=sh[3],extent=sh[4];
     for(let i=0;i<n;i++){
       const u=rnd(),core=u<.13;
       let x,y,z,r;
       if(core){
         const sig= m31?.195:m51?.13:.15;
         x=gauss()*sig*(bar?1.8:1);z=gauss()*sig*(bar?.45:1);y=gauss()*sig*.56;r=Math.hypot(x,z);
       }else if(bar&&u<.18){x=gauss()*.32;z=gauss()*.065;y=gauss()*.05;r=Math.hypot(x,z)}
       else{
         r=(.095+Math.pow(rnd(),1.1)*1.02);
         const diffuse=rnd()<.22,arm=(Math.floor(rnd()*arms)/arms)*TAU;
         let th=diffuse?rnd()*TAU:arm+winding(r,sh)+gauss()*(.12+.12*r);
         x=Math.cos(th)*r;z=Math.sin(th)*r*sh[5];y=gauss()*(.024+.036*r);
       }
       const w=Math.exp(-r*1.7);
       star(x*extent+offset,y,z*extent,w,!core&&rnd()<.52,!core&&m51&&rnd()<.05);
     }
     if(m51){
       for(let i=0;i<n*.046;i++){
         const r=Math.pow(rnd(),.92)*.27,th=rnd()*TAU,v=gauss()*.055;
         star(.84+Math.cos(th)*r,v+.02,.45+Math.sin(th)*r*.76,1-r,false,false)
       }
     }
   }
   return {p,c,s,a};
 }
 const pointVert=`
 attribute float sz,opacity;attribute vec3 tint;varying vec3 vColor;varying float vA;uniform float scale;
 void main(){vColor=tint;vA=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(sz*scale,1.,28.);}
 `;
 const pointFrag=`
 varying vec3 vColor;varying float vA;
 void main(){float d=length(gl_PointCoord-vec2(.5))*2.;if(d>1.)discard;
 float core=exp(-d*d*6.2);float halo=pow(max(0.,1.-d),1.9);
 gl_FragColor=vec4(vColor,(.72*core+.28*halo)*vA);}
 `;
 const holeVertex=`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const diskFrag=`varying vec2 v;uniform sampler2D density;void main(){gl_FragColor=texture2D(density,v);}`;
 // Inclined disk plus analytic lensing arcs; not numerical general relativity.
 const holeFragment=`
 varying vec2 v;uniform float time,inc,roll;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 vec3 disk(float r,float phi,float power){
  float inner=smoothstep(.305,.39,r),outer=1.-smoothstep(.68,1.18,r);
  float th=phi+time*.38/(r+.26);
  vec2 flow=vec2(cos(th),sin(th));
  float broad=noise(flow*3.+vec2(r*12.,r*4.));
  float lanes=noise(vec2(48.*r+broad*2.,flow.x*4.+flow.y*7.+r*6.));
  float turbulence=.44+.27*broad+.25*lanes+.10*noise(flow*27.+r*80.);
  float flux=power*inner*outer*exp(-r*1.92)*turbulence;
  float h=(r-.40)*4.;float heat=exp(-h*h);
  vec3 temp=mix(vec3(1.,.155,.018),vec3(1.,.88,.55),heat);
  float beam=.62+.82*smoothstep(-.9,.9,-cos(phi));
  return temp*flux*beam*4.6;
 }
 void main(){
  vec2 p=(v-.5)*2.62;
  p=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
  float b=max(.085,inc),r=length(p),phi=atan(p.y,p.x);
  float rd=length(vec2(p.x,p.y/b));float ad=atan(p.y/b,p.x);
  vec3 direct=disk(rd,ad,1.);float diskMask=clamp(max(direct.r,max(direct.g,direct.b)),0.,1.);
  float q=length(vec2(p.x,p.y/(.93+.07*b)));
  float w=.037+.12*(1.-b);float lensed=.334+.112*(1.-b);
  float path=(q-lensed)/w;
  float arc=exp(-path*path)*(.34+.66*smoothstep(-.4,.45,p.y));
  vec2 angle=vec2(cos(phi+time*.16),sin(phi+time*.16));
  float filaments=.47+.25*noise(vec2(q*30.,5.*angle.x+angle.y))+.28*noise(vec2(q*86.,9.*angle.x+angle.y*5.));
  float upperFade=smoothstep(-.035,.12,p.y);
  float beaming=.76+.45*smoothstep(-1.,1.,-p.x);
  vec3 lens=vec3(1.,.49,.145)*arc*filaments*beaming*(.49+.86*upperFade)*(1.-b*.90);
  float dr=(r-.306)/.009;
  float ring=exp(-dr*dr)*.88;
  vec3 glow=vec3(1.,.29,.042)*exp(-max(0.,r-.32)*7.)*.21;
  glow+=vec3(.8,.27,.07)*exp(-abs(p.y)*15.)*exp(-abs(p.x)*1.9)*.08;
  float shadow=1.-smoothstep(.282,.307,r);
  vec3 col=(glow+lens+ring*vec3(1.,.68,.27))*(1.-shadow);
  // The front half of the accretion disk can cross the shadow; the far half is hidden.
  float visible=1.-shadow*smoothstep(-.025,.027,p.y);
  col+=direct*visible;
  float light=max(col.r,max(col.g,col.b));
  vec3 mapped=1.-exp(-col*1.46);
  float alpha=clamp(max(shadow, max(sqrt(light)*1.85,diskMask*visible*.75)),0.,1.);
  gl_FragColor=vec4(mapped,alpha);
 }
 `;
 function createDeepRenderer(host,labels,onMode){
   const mobile=()=>host.clientWidth<580;
   let view=.90,yaw=.25,roll=-.18,zoom=1,spinning=!matchMedia('(prefers-reduced-motion: reduce)').matches;
   let dest,group,pointMaterial,planeMaterial,disk,diskMesh,gl,scene,camera,raf=0,prev=0,lastUser=0,time=0,dirty=true,cloud,soft,ctx,scale=1,W=1,H=1;
   let stopped=false,visibleLabels=false,dragging=new Map(),pinch=0;
   const surface=document.createElement('canvas');surface.setAttribute('aria-label','可拖曳旋轉的宇宙立體模型');surface.setAttribute('role','img');surface.className='deepCanvas';
   host.prepend(surface);
   const canvasFallback=()=>{
     if(gl){try{gl.dispose()}catch{}gl=null}
     surface.hidden=true;
     if(dest&&dest.kind!=='hole')cloud=generate(dest.kind,6900);
     if(!soft){soft=document.createElement('canvas');soft.className='deepCanvas';soft.setAttribute('aria-label','可旋轉的宇宙模型（相容模式）');soft.setAttribute('role','img');host.prepend(soft);ctx=soft.getContext('2d')}
     onMode?.(true);resize();
   };
   try{
     gl=new THREE.WebGLRenderer({canvas:surface,alpha:true,antialias:false,powerPreference:'low-power'});
     gl.setClearColor(0x000000,0);
     scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,30);camera.position.z=8;
   }catch(e){canvasFallback()}
   surface.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!stopped){canvasFallback();dirty=true}});
   function resize(){
     W=Math.max(1,host.clientWidth);H=Math.max(1,host.clientHeight);
     const ratio=Math.min(1.65,devicePixelRatio||1,1000/Math.max(W,H));
     scale=Math.min(W*.409,H*.419);
     if(gl){
       gl.setPixelRatio(ratio);gl.setSize(W,H,false);
       camera.left=-W/(2*scale);camera.right=W/(2*scale);camera.top=H/(2*scale);camera.bottom=-H/(2*scale);camera.updateProjectionMatrix();
     }else if(soft){soft.width=W;soft.height=H}
     dirty=true;
   }
   function clearGroup(){if(!group)return;
     if(scene)scene.remove(group);
     diskMesh?.material?.uniforms?.density?.value?.dispose();
     diskMesh=null;
     group.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose()});
     group=null;
   }
   function reset(){
     if(!dest)return;
     const kind=dest.kind;
     view=kind==='hole'?.215:kind==='spiral'?.53:kind==='elliptical'?.58:kind==='whirlpool'?1.18:.93;
     yaw=kind==='whirlpool'?-.48:.22;
     roll=kind==='hole'?.095:kind==='spiral'?.30:kind==='elliptical'?.20:-.15;
     zoom=1;lastUser=performance.now()+1300;dirty=true;
   }
   function select(d){
     dest=d;reset();time=0;
     clearGroup();disk=d.kind==='hole'?null:nebula(d.kind);
     cloud=d.kind==='hole'?null:generate(d.kind,gl?(mobile()?20200:33800):6900);
     if(gl){
       group=new THREE.Group();scene.add(group);
       if(d.kind==='hole'){
         planeMaterial=new THREE.ShaderMaterial({vertexShader:holeVertex,fragmentShader:holeFragment,uniforms:{inc:{value:.27},roll:{value:0},time:{value:0}},transparent:true,depthWrite:false});
         group.add(new THREE.Mesh(new THREE.PlaneGeometry(2.62,2.62),planeMaterial));
       }else{
         const texture=new THREE.CanvasTexture(disk);
         const diffuse=new THREE.ShaderMaterial({vertexShader:holeVertex,fragmentShader:diskFrag,uniforms:{density:{value:texture}},transparent:true,depthWrite:false,side:THREE.DoubleSide});
         diffuse.forceSinglePass=true;
         diskMesh=new THREE.Mesh(new THREE.PlaneGeometry(diskWidth,diskWidth),diffuse);
         diskMesh.renderOrder=-1;
         if(d.kind!=='elliptical')diskMesh.rotation.x=-Math.PI/2;
         group.add(diskMesh);
         const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(cloud.p,3));geom.setAttribute('tint',new THREE.Float32BufferAttribute(cloud.c,3));geom.setAttribute('sz',new THREE.Float32BufferAttribute(cloud.s,1));geom.setAttribute('opacity',new THREE.Float32BufferAttribute(cloud.a,1));
         pointMaterial=new THREE.ShaderMaterial({vertexShader:pointVert,fragmentShader:pointFrag,uniforms:{scale:{value:1}},transparent:true,depthWrite:false});
         const stars=new THREE.Points(geom,pointMaterial);stars.frustumCulled=false;group.add(stars);
       }
     }
     resize();
   }
   function transform(x,y,z){
     let a=x*Math.cos(yaw)+z*Math.sin(yaw),c=-x*Math.sin(yaw)+z*Math.cos(yaw);
     let b=y*Math.cos(view)-c*Math.sin(view);
     return [a*Math.cos(roll)-b*Math.sin(roll),a*Math.sin(roll)+b*Math.cos(roll)];
   }
   function drawSoft(){
     if(!ctx)return;ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);const k=scale*zoom;
     if(dest.kind==='hole'){
       ctx.rotate(-roll);let r=k*.31,gr=ctx.createRadialGradient(0,0,r*.7,0,0,k*1.1);
       gr.addColorStop(0,'#0000');gr.addColorStop(.25,'#eb6a2466');gr.addColorStop(.55,'#aa421822');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.fillRect(-k*1.2,-k*1.2,k*2.4,k*2.4);
       const tilt=Math.max(.09,Math.abs(Math.sin(view)));ctx.lineWidth=k*.018;
       for(let j=0;j<58;j++){let u=.34+j*.76/58;ctx.strokeStyle='rgba(255,'+Math.round(174-j*1.7)+',45,'+(.48*(1-j/59))+')';ctx.beginPath();ctx.ellipse(0,0,k*u,k*u*tilt,0,0,TAU);ctx.stroke()}
       ctx.fillStyle='#010104';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
       for(let j=0;j<22;j++){let u=r*(1.02+j*.023);ctx.lineWidth=1.4;ctx.strokeStyle='rgba(255,'+(214-j*4)+',72,'+(.65*(1-j/24))+')';ctx.beginPath();ctx.arc(0,0,u,Math.PI,TAU);ctx.stroke()}
       for(let j=0;j<46;j++){let u=.34+j*.76/46;ctx.strokeStyle='rgba(255,'+Math.round(202-j*3)+',52,'+(.63*(1-j/48))+')';ctx.beginPath();ctx.ellipse(0,0,k*u,k*u*tilt,0,0,Math.PI);ctx.stroke()}
     }else{
       if(!cloud){ctx.restore();return}
       ctx.save();
       if(dest.kind==='elliptical')ctx.rotate(-roll);
       else{const v=transform(1,0,0),w=transform(0,0,1);ctx.transform(v[0],-v[1],w[0],-w[1],0,0)}
       ctx.drawImage(disk,-k*diskWidth/2,-k*diskWidth/2,k*diskWidth,k*diskWidth);ctx.restore();
       const {p,c,s,a}=cloud;for(let j=0;j<s.length;j++){let l=j*3,[x,y]=transform(p[l],p[l+1],p[l+2]);
         const size=clamp(s[j]*Math.max(.67,k/290),.88,4);
         ctx.fillStyle='rgba('+Math.floor(c[l]*255)+','+Math.floor(c[l+1]*255)+','+Math.floor(c[l+2]*255)+','+a[j]*(s[j]>4?.35:.73)+')';
         ctx.fillRect(x*k-size*.45,-y*k-size*.45,size,size);
       }
     }
     ctx.restore();
   }
   function projectMarkers(){
     if(!visibleLabels)return;
     labels.querySelectorAll('[data-m]').forEach((el,i)=>{
       const m=dest.markers[i];if(!m)return;
       let p=transform(m[1],m[2],m[3]);
       if(dest.kind==='hole'){
         const a=Math.abs(Math.sin(view)),x=i===1?.68:i===2?-.20:0,y=i===2?.347-.10*a:0;
         p=[x*Math.cos(roll)-y*Math.sin(roll),x*Math.sin(roll)+y*Math.cos(roll)];
       }
       el.style.left=clamp(W/2+p[0]*scale*zoom,49,W-49)+'px';el.style.top=clamp(H/2-p[1]*scale*zoom,25,H-34)+'px';
     });
   }
   function frame(now){
     if(stopped)return;raf=requestAnimationFrame(frame);
     if(document.hidden||!dest||!W||!H||(!dirty&&(!spinning||now<lastUser))||now-prev<(gl?32:75))return;
     let dt=Math.min(.1,(now-prev)/1000);prev=now;
     if(spinning&&now>=lastUser){time+=dt;if(dest.kind!=='hole')yaw+=dt*.075}
     if(gl&&group){
       group.scale.setScalar(zoom);
       if(dest.kind==='hole'){planeMaterial.uniforms.time.value=time;planeMaterial.uniforms.inc.value=Math.max(.085,Math.abs(Math.sin(view)));planeMaterial.uniforms.roll.value=roll}
       else{
         group.rotation.set(view,yaw,roll,'ZXY');
         if(dest.kind==='elliptical'){diskMesh.quaternion.copy(group.quaternion).invert();diskMesh.rotateZ(roll)}
         pointMaterial.uniforms.scale.value=Math.max(.94,scale/234)*zoom*gl.getPixelRatio();
       }
       gl.render(scene,camera)
     }else drawSoft();
     projectMarkers();dirty=false;
   }
   const move=(x,y)=>{lastUser=performance.now()+1800;view=clamp(view+y,-1.54,1.54);if(dest?.kind==='hole')roll+=x*.45;else yaw+=x;dirty=true};
   const adjust=f=>{zoom=clamp(zoom*f,.58,2.1);lastUser=performance.now()+900;dirty=true};
   const distance=()=>{const [a,b]=[...dragging.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
   host.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;try{host.setPointerCapture(e.pointerId)}catch{}dragging.set(e.pointerId,[e.clientX,e.clientY]);if(dragging.size===2)pinch=distance();lastUser=performance.now()+1800});
   host.addEventListener('pointermove',e=>{let old=dragging.get(e.pointerId);if(!old)return;dragging.set(e.pointerId,[e.clientX,e.clientY]);if(dragging.size===2){let d=distance();if(pinch>0)adjust(d/pinch);pinch=d}else move((e.clientX-old[0])*.008,(e.clientY-old[1])*.008)});
   ['pointercancel','pointerup','lostpointercapture'].forEach(n=>host.addEventListener(n,e=>dragging.delete(e.pointerId)));
   host.addEventListener('wheel',e=>{e.preventDefault();adjust(Math.exp(-e.deltaY*.001))},{passive:false});
   const ro=new ResizeObserver(resize);ro.observe(host);resize();raf=requestAnimationFrame(frame);
   return {select,move,adjust,reset,labels:on=>{visibleLabels=on;dirty=true},toggle:()=>{spinning=!spinning;dirty=true;return spinning},get spinning(){return spinning},dispose:()=>{stopped=true;cancelAnimationFrame(raf);ro.disconnect();clearGroup();gl?.dispose();gl?.forceContextLoss();host.replaceChildren()}};
 }
 window.createDeepRenderer=createDeepRenderer;
})();

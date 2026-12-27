/* Original procedural explanatory 3D scenes. Sizes, time and color are illustrative. */
(() => {
 'use strict';
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function generate(kind,n){
   let seed=kind==='elliptical'?17489:kind==='whirlpool'?12991:kind==='spiral'?5828:9891;
   const rnd=()=>((seed=seed*16807%2147483647)/2147483647),gauss=()=>((rnd()+rnd()+rnd()+rnd()-2)*1.28);
   const p=[],c=[],s=[],a=[];
   const put=(x,y,z,r,g,b,size,opacity)=>{p.push(x,y,z);c.push(r,g,b);s.push(size);a.push(opacity)};
   const star=(x,y,z,w,young=false,neb=false)=>{
     const t=rnd(),hot=young||t<.25;
     let color=neb?[1,.31,.55]:hot?[.44+.2*rnd(),.65+.2*rnd(),1]:[1,.72+.26*rnd(),.48+.32*rnd()];
     if(w>.8&&!neb)color=[1,.86,.66];
     const giant=rnd()<.040;
     put(x,y,z,...color,giant?3.1+rnd()*2.2:.85+rnd()*1.14,(giant?.79:.36+.44*rnd())*(.68+.32*w));
     // Soft emission from dense unresolved stars and ionized gas in the arms.
     if(rnd()<.26||neb)put(x,y,z,...color,neb?6+rnd()*7:7+rnd()*12,neb?.14:.056+.102*w);
   };
   if(kind==='elliptical'){
     for(let i=0;i<n;i++){
       const r=Math.pow(rnd(),2.05)*1.12,th=rnd()*TAU,v=rnd()*2-1,q=Math.sqrt(1-v*v);
       const x=r*q*Math.cos(th),y=r*v*.64,z=r*q*Math.sin(th)*.76;
       star(x,y,z,1-r*.58,false,false)
     }
     // Jet is a luminous particle stream external to the event horizon.
     for(let i=0;i<n*.065;i++){
       const t=Math.pow(rnd(),1.55)*1.3,side=rnd()<.065?-1:1,w=.012+t*.043;
       put(side*t*.78+gauss()*w,side*t*.55+gauss()*w,side*t*.16+gauss()*w,.38+.35*rnd(),.64+.25*rnd(),1,1+rnd()*2.6,.35+rnd()*.5);
       if(i%7===0)put(side*t*.78,side*t*.55,side*t*.16,.36,.54,1,6+8*rnd(),.045);
     }
   }else{
     const bar=kind==='barred',m51=kind==='whirlpool',m31=kind==='spiral',arms=bar?4:2,offset=m51?-.17:0,extent=m51?.83:1.12;
     for(let i=0;i<n;i++){
       const u=rnd(),core=u<.24;
       let x,y,z,r;
       if(core){
         const sig= m31?.195:m51?.13:.15;
         x=gauss()*sig*(bar?1.8:1);z=gauss()*sig*(bar?.45:1);y=gauss()*sig*.56;r=Math.hypot(x,z);
       }else if(bar&&u<.35){x=gauss()*.38;z=gauss()*.065;y=gauss()*.05;r=Math.hypot(x,z)}
       else{
         r=(.095+Math.pow(rnd(),1.1)*1.02);
         const diffuse=rnd()<.22,arm=(Math.floor(rnd()*arms)/arms)*TAU;
         let th=diffuse?rnd()*TAU:arm+(bar?2.9:3.38)*Math.log(r+.16)+gauss()*(.12+.12*r);
         if(m31){th+=.5;r=.12+r*.97}
         x=Math.cos(th)*r;z=Math.sin(th)*r*(m31?.84:1);y=gauss()*(.024+.036*r);
       }
       const w=Math.exp(-r*1.7);
       star(x*extent+offset,y,z*extent,w,!core&&rnd()<.52,!core&&m51&&rnd()<.05);
     }
     if(m51){
       for(let i=0;i<n*.13;i++){
         const r=Math.pow(rnd(),1.5)*.27,th=rnd()*TAU,v=gauss()*.085;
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
 // Inclined disk plus analytic lensing arcs; not numerical general relativity.
 const holeFragment=`
 varying vec2 v;uniform float time,inc,roll;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 vec3 disk(float r,float phi,float power){
  float inner=smoothstep(.305,.39,r),outer=1.-smoothstep(.68,1.18,r);
  float th=phi+time*.38/(r+.26);
  float turbulence=.52+.48*noise(vec2(r*53.,th*11.));
  float bands=.81+.19*sin(r*118.+sin(th*3.+r*19.)*5.+noise(vec2(r*16.,th*7.))*8.);
  float flux=power*inner*outer*exp(-r*1.65)*bands*turbulence;
  float heat=exp(-pow((r-.40)*4.,2.));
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
  float q=length(vec2(p.x,p.y/(.84+.16*b)));
  float w=.037+.12*(1.-b);float lensed=.315+.2*(1.-b);
  float arc=exp(-pow((q-lensed)/w,2.))*(.48+.52*smoothstep(-.4,.45,p.y));
  float filaments=.70+.16*sin(q*117.+noise(vec2(phi*11.,q*23.))*7.)+.14*noise(vec2(phi*24.,time*.8));
  float upperFade=smoothstep(-.035,.12,p.y);
  float beaming=.76+.45*smoothstep(-1.,1.,-p.x);
  vec3 lens=vec3(1.,.52,.155)*arc*filaments*beaming*(.55+.65*upperFade)*(1.1-b*.32);
  float ring=exp(-pow((r-.305)/.011,2.))*.85;
  vec3 glow=vec3(1.,.26,.035)*exp(-max(0.,r-.32)*8.)*.19;
  glow+=vec3(.8,.27,.07)*exp(-abs(p.y)*15.)*exp(-abs(p.x)*1.9)*.08;
  float shadow=1.-smoothstep(.282,.307,r);
  vec3 col=(glow+lens+ring*vec3(1.,.68,.27))*(1.-shadow);
  // The front half of the accretion disk can cross the shadow; the far half is hidden.
  float visible=1.-shadow*smoothstep(-.025,.027,p.y);
  col+=direct*visible;
  float light=max(col.r,max(col.g,col.b));
  vec3 mapped=1.-exp(-col*1.65);
  float alpha=clamp(max(shadow, max(light*1.8,diskMask*visible*.75)),0.,1.);
  gl_FragColor=vec4(mapped,alpha);
 }
 `;
 function createDeepRenderer(host,labels,onMode){
   const mobile=()=>host.clientWidth<580;
   let view=.90,yaw=.25,roll=-.18,zoom=1,spinning=!matchMedia('(prefers-reduced-motion: reduce)').matches;
   let dest,group,pointMaterial,planeMaterial,gl,scene,camera,raf=0,prev=0,lastUser=0,time=0,dirty=true,cloud,soft,ctx,scale=1,W=1,H=1;
   let stopped=false,visibleLabels=false,dragging=new Map(),pinch=0;
   const surface=document.createElement('canvas');surface.setAttribute('aria-label','可拖曳旋轉的宇宙立體模型');surface.setAttribute('role','img');surface.className='deepCanvas';
   host.prepend(surface);
   const canvasFallback=()=>{
     if(gl){try{gl.dispose()}catch{}gl=null}
     surface.hidden=true;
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
     scale=Math.min(W*.42,H*.43);
     if(gl){
       gl.setPixelRatio(ratio);gl.setSize(W,H,false);
       camera.left=-W/(2*scale);camera.right=W/(2*scale);camera.top=H/(2*scale);camera.bottom=-H/(2*scale);camera.updateProjectionMatrix();
     }else if(soft){soft.width=W;soft.height=H}
     dirty=true;
   }
   function clearGroup(){if(!group)return;
     if(scene)scene.remove(group);
     group.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose()});
     group=null;
   }
   function select(d){
     dest=d;view=d.kind==='hole'?.27:d.kind==='spiral'?.58:d.kind==='elliptical'?1.05:.99;
     yaw=d.kind==='whirlpool'?-.48:.22;roll=d.kind==='hole'?-.12:d.kind==='spiral'?-.24:-.15;zoom=1;time=0;lastUser=performance.now()+1200;dirty=true;
     clearGroup();cloud=d.kind==='hole'?null:generate(d.kind,gl?(mobile()?31000:49000):6900);
     if(gl){
       group=new THREE.Group();scene.add(group);
       if(d.kind==='hole'){
         planeMaterial=new THREE.ShaderMaterial({vertexShader:holeVertex,fragmentShader:holeFragment,uniforms:{inc:{value:.27},roll:{value:0},time:{value:0}},transparent:true,depthWrite:false});
         group.add(new THREE.Mesh(new THREE.PlaneGeometry(2.62,2.62),planeMaterial));
       }else{
         const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(cloud.p,3));geom.setAttribute('tint',new THREE.Float32BufferAttribute(cloud.c,3));geom.setAttribute('sz',new THREE.Float32BufferAttribute(cloud.s,1));geom.setAttribute('opacity',new THREE.Float32BufferAttribute(cloud.a,1));
         pointMaterial=new THREE.ShaderMaterial({vertexShader:pointVert,fragmentShader:pointFrag,uniforms:{scale:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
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
       ctx.globalCompositeOperation='lighter';
       const {p,c,s,a}=cloud;for(let j=0;j<s.length;j++){let l=j*3,[x,y]=transform(p[l],p[l+1],p[l+2]);let size=s[j]*Math.max(.65,k/260);
         ctx.fillStyle='rgba('+Math.floor(c[l]*255)+','+Math.floor(c[l+1]*255)+','+Math.floor(c[l+2]*255)+','+a[j]+')';
         ctx.fillRect(x*k-size*.45,-y*k-size*.45,Math.max(1,size*.9),Math.max(1,size*.9));
       }
     }
     ctx.restore();
   }
   function projectMarkers(){
     if(!visibleLabels)return;
     labels.querySelectorAll('[data-m]').forEach((el,i)=>{
       let m=dest.markers[i],p=dest.kind==='hole'?[m[1],m[2]]:transform(m[1],m[2],m[3]);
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
       else{group.rotation.set(view,yaw,roll,'XYZ');pointMaterial.uniforms.scale.value=Math.max(1.02,scale/246)*zoom*gl.getPixelRatio()}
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
   return {select,move,adjust,reset:()=>{if(dest){let d=dest;view=d.kind==='hole'?.27:d.kind==='spiral'?.58:d.kind==='elliptical'?1.05:.99;yaw=d.kind==='whirlpool'?-.48:.22;roll=d.kind==='hole'?-.12:-.18;zoom=1;dirty=true}},labels:on=>{visibleLabels=on;dirty=true},toggle:()=>{spinning=!spinning;dirty=true;return spinning},get spinning(){return spinning},dispose:()=>{stopped=true;cancelAnimationFrame(raf);ro.disconnect();clearGroup();gl?.dispose();gl?.forceContextLoss();host.replaceChildren()}};
 }
 window.createDeepRenderer=createDeepRenderer;
})();

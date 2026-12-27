/* Orbit Scout | perspective approach course. All distances in camera space. */
(()=>{
'use strict';
window.flyMission=function(el,body,index,onWin,onClose,speak){
 const gold='#ffda68',mint='#6af2ca',white='#f5fbff',tau=2*Math.PI;
 const limit=(v,a,b)=>Math.max(a,Math.min(v,b)), rnd=Math.random;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const title=body.name+'飛行任務',instructions='拖曳飛船，或按方向鍵，讓船身中心對準金色準星，等光環靠近。穿過五道光環就能完成任務！';
 el.innerHTML=`<style>
 .fl-zone{position:absolute;inset:0;overflow:hidden;color:#f5fbff;background:linear-gradient(#030814cc,transparent 24%,transparent 63%,#050b1ab5);font:600 16px/1.5 "Segoe UI","Microsoft JhengHei",sans-serif;touch-action:none;user-select:none}
 .fl-zone canvas{display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
 .fl-zone button{font-weight:700;line-height:1.3;font-family:inherit;font-size:16px;color:white;min-height:44px;border-radius:15px;padding:8px 16px;background:#0e2036e8;border:1px solid #a7d4ff52;touch-action:none;cursor:pointer}
 .fl-zone button:hover,.fl-zone button:focus-visible{background:#20405c;outline:2px solid #83f2d5;outline-offset:2px}
 .fl-zone .fl-gold{color:#181d26;background:#ffda68;border-color:#ffe38b;box-shadow:0 4px 26px #ffda6836}
 .fl-zone .fl-gold:hover{color:#141923;background:#ffe691}
 .fl-head,.fl-foot{position:absolute;display:flex;align-items:center;justify-content:space-between;gap:12px;left:4%;right:4%;pointer-events:none}
 .fl-head{top:max(14px,env(safe-area-inset-top));text-shadow:0 1px 5px #030712}
 .fl-head button,.fl-foot button{pointer-events:auto}
 .fl-score{display:flex;align-items:center;flex-direction:column;gap:6px;font-size:16px}
 .fl-score b{color:#ffda68}.fl-track{display:flex;gap:5px}
 .fl-track span{background:#8eb5d74a;height:5px;width:clamp(21px,4vw,44px);border-radius:3px}
 .fl-track span.lit{background:#6af2ca;box-shadow:0 0 10px #6af2ca70}
 .fl-foot{bottom:max(15px,env(safe-area-inset-bottom));justify-content:center;flex-direction:column;gap:8px}
 .fl-foot output{padding:5px 16px;border-radius:20px;background:#081425db;color:#ffda68;font-size:16px;text-align:center}
 .fl-row{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap}
 .fl-pad button{font-size:24px;min-width:54px;padding:5px;line-height:1.1}
 .fl-pad button:active{background:#6af2ca;color:#091c2f}
 .fl-card{position:absolute;left:50%;bottom:max(4vh,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(480px,93%);max-height:76%;overflow:auto;border-radius:24px;padding:20px 24px;text-align:center;background:linear-gradient(155deg,#152c47f5,#081322f7);border:1px solid #b1d8ff47;box-shadow:0 14px 75px #0006;touch-action:pan-y}
 .fl-card h2{font-size:clamp(21px,3.3vh,30px);color:#ffda68;margin:0}
 .fl-card p{font-weight:500;font-size:16px;line-height:1.65;margin:9px 0 16px;color:#e0edff}
 .fl-zone [hidden]{display:none!important}
 @media(max-width:500px),(max-height:520px){.fl-card{padding:14px}.fl-head{gap:5px}.fl-head button{padding:7px 10px;font-size:14px;min-height:38px}.fl-score{font-size:14px}.fl-card p{font-size:15px;margin:6px 0 12px}.fl-foot{gap:4px}.fl-pad button{min-width:46px}.fl-foot output{font-size:14px}}
 @media(max-height:520px){.fl-foot{flex-direction:row;justify-content:space-between;bottom:5px}.fl-head{top:5px}.fl-pad button{min-width:39px;min-height:38px}.fl-row{gap:5px}.fl-card{bottom:2vh}}
 </style>
 <section class="fl-zone" aria-label="飛船駕駛">
 <canvas aria-label="拖曳或按方向鍵，駕駛飛船穿越光環"></canvas>
 <div class="fl-head"><button data-back>‹ 返回星球</button><div class="fl-score"><div>${body.name}　<b>0 / 5</b></div><div class="fl-track">${'<span></span>'.repeat(5)}</div></div><button data-pause>暫停</button></div>
 <div class="fl-foot" hidden><output role="status"></output><div class="fl-row fl-pad">${['左','上','下','右'].map((s,i)=>'<button data-arrow="'+i+'" aria-label="向'+s+'">'+['←','↑','↓','→'][i]+'</button>').join('')}</div></div>
 <div class="fl-card"><h2></h2><p></p><div class="fl-row"><button class="fl-gold"></button><button data-say>朗讀</button><button data-exit>返回星球</button></div></div>
 </section>`;
 const $=s=>el.querySelector(s),cv=$('canvas'),ctx=cv.getContext('2d'),card=$('.fl-card'),foot=$('.fl-foot'),output=$('output'),pause=$('[data-pause]'),main=$('.fl-gold');
 const track=[...el.querySelectorAll('.fl-track span')],keys=new Set(),pointers=new Map();
 const dirs=[[-1,0],[0,-1],[0,1],[1,0]],arrows=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'];
 const route=[[-.54,.28],[.52,-.35],[.45,.61],[-.56,-.42],[0,0]];
 const stars=Array.from({length:reduced?36:165},()=>[rnd()*2-1,rnd()*2-1,.12+rnd()*3,rnd()]);
 let w,h,u,cx,cy,s,mode='ready',step=0,x=0,y=.74,tx=0,ty=.74,roll=0,progress=0,t=0,frame,last=0,drag=null,wait=0,dead=false,attempt=0;
 function size(){
  w=cv.clientWidth||innerWidth;h=cv.clientHeight||innerHeight;
  const d=Math.min(devicePixelRatio||1,2);cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  cx=w*.5;cy=h*.42;u=Math.min(w*.435,h*.313);s=limit(u*.34,31,81)
 }
 function score(){
  $('.fl-score b').textContent=step+' / 5';track.forEach((v,i)=>v.classList.toggle('lit',i<step))
 }
 function show(m){
  mode=m;keys.clear();pointers.clear();drag=null;
  const ready=m==='ready',won=m==='won',running=m==='run';
  card.hidden=running;foot.hidden=!running;pause.disabled=ready||won;pause.style.visibility=pause.disabled?'hidden':'';
  pause.textContent=m==='pause'?'繼續':'暫停';
  if(running){last=performance.now();return}
  $('h2').textContent=ready?title:won?'✦ '+body.name+'飛行員徽章':'飛行暫停';
  $('p').textContent=won?'成功穿過五道光環！'+body.name+'的平均直徑約為 '+body.diameter.toLocaleString('en-US')+' 公里。'+body.intro:instructions;
  main.textContent=ready?'開始飛行':won?'再飛一次':'繼續飛行';
  $('[data-exit]').hidden=ready;$('[data-say]').hidden=typeof speak!=='function';
  main.focus({preventScroll:true})
 }
 function start(){
  window.orbitVoice?.stop();
  if(mode!=='pause'){step=progress=wait=attempt=0;x=tx=0;y=ty=.74;score();output.textContent='拖曳或按方向鍵，對準金色光環'}
  show('run')
 }
 function toggle(){if(mode==='pause')start();else if(mode==='run')show('pause')}
 main.onclick=start;pause.onclick=toggle;$('[data-say]').onclick=()=>speak?.($('p').textContent,$('[data-say]'));
 $('[data-exit]').onclick=$('[data-back]').onclick=()=>onClose();
 function steer(e){
  const r=cv.getBoundingClientRect();tx=limit((e.clientX-r.left-cx)/u,-1,1);ty=limit((e.clientY-r.top-cy)/u,-.79,.93)
 }
 cv.onpointerdown=e=>{if(mode!=='run')return;drag=e.pointerId;cv.setPointerCapture(drag);steer(e)};
 cv.onpointermove=e=>{if(drag===e.pointerId)steer(e)};
 cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>{if(drag===e.pointerId)drag=null};
 function bump(i,n){tx=limit(tx+dirs[i][0]*n,-1,1);ty=limit(ty+dirs[i][1]*n,-.79,.93)}
 el.querySelectorAll('[data-arrow]').forEach((b,i)=>{
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,i);bump(i,.115)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>pointers.delete(e.pointerId);
  b.onclick=e=>{if(e.detail===0)bump(i,.14)}
 });
 function key(e){
  const i=arrows.indexOf(e.key);
  if(i<0&&!['Escape',' ','p','P'].includes(e.key))return;
  if(e.key===' '&&mode!=='run'&&e.target?.tagName==='BUTTON')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.type==='keyup'){keys.delete(i);return}
  if(e.repeat)return;
  if(i>=0){if(mode==='run'){keys.add(i);bump(i,.1)}}
  else if(e.key==='Escape'&&mode!=='run')onClose();
  else toggle()
 }
 function blur(){if(mode==='run')show('pause')}
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);window.addEventListener('resize',size);window.addEventListener('blur',blur);
 function path(coords,fill,stroke,width=1){
  ctx.beginPath();coords.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function circle(a,b,r,color,width,from=0,to=tau){
  ctx.beginPath();ctx.arc(a,b,r,from,to);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 // Project five hull sections, swept wings, stabilizers and twin ion engines.
 function ship(a,b,scale){
  ctx.save();ctx.translate(a,b);ctx.rotate(roll*.29);ctx.scale(scale,scale);
  function project([l,v,z]){
   let k=4.4/(4.4+.78*z-.46*v);
   return [(l+.12*roll*z)*k,(-v*.78-z*.58+roll*l*.24)*k]
  }
  const face=(color,...v)=>path(v.map(project),color,'#081b37',.019);
  for(let sign of [-1,1]){
   const wing=(color,...v)=>face(color,...v.map(([l,f,z])=>[sign*l,f,z]));
   wing('#5f91bb',[.12,0,.82],[1.08,-.08,-.73],[1.04,-.14,-.86],[.16,-.13,-.6]);
   wing('#d9f2ff',[.14,.03,.84],[1.06,-.06,-.69],[.9,0,-.79],[.15,.1,-.55]);
   wing('#24759e',[.29,.08,.39],[.83,.01,-.73],[.5,.06,-.59]);
   wing(gold,[.68,.02,-.18],[1.05,-.04,-.68],[.94,.01,-.74],[.64,.04,-.31]);
   wing('#66afcb',[.24,0,.16],[.49,.53,-.8],[.44,.1,-.93],[.25,0,-.69]);
   wing('#ffbe47',[.43,.43,-.65],[.49,.53,-.8],[.44,.1,-.93]);
   let [p,q]=project([sign*.36,.02,-.81]);
   ctx.save();ctx.translate(p,q);
   let length=.42+.13*Math.sin(23*t)+(mode==='run'?.26:0);
   let grad=ctx.createLinearGradient(0,0,0,length);grad.addColorStop(0,'#f7ffff');grad.addColorStop(.3,'#53eaff');grad.addColorStop(1,'#317bff00');
   path([[-.11,0],[.11,0],[0,length]],grad);
   ctx.shadowColor='#42cfff';ctx.shadowBlur=12;circle(0,0,.115,'#102439',.085);circle(0,0,.085,mint,.04);circle(0,0,.04,white,.075);ctx.restore()
  }
  let hull=[[1.48,.012,.04],[.72,.17,.19],[.05,.26,.29],[-.66,.24,.21],[-.97,.145,.08]];
  for(let j=1;j<hull.length;j++){
   let [z0,r0,f0]=hull[j-1],[z1,r1,f1]=hull[j];
   for(let sign of [-1,1])face(sign<0?'#ecfaff':'#82a8cc',[0,f0,z0],[r0*sign,0,z0],[r1*sign,0,z1],[0,f1,z1])
  }
  face('#133353',[0,.29,.78],[-.175,.22,.15],[-.14,.24,-.34],[.14,.24,-.34],[.175,.22,.15]);
  face('#5adcff',[0,.32,.67],[-.14,.26,.14],[-.09,.27,-.19],[.1,.27,-.19],[.13,.26,.14]);
  face('#c7fbff',[0,.32,.64],[-.13,.26,.14],[0,.32,.03]);
  face(gold,[-.18,.12,-.62],[.18,.12,-.62],[.12,.11,-.91],[-.12,.11,-.91]);
  ctx.restore()
 }
 function tick(now){
  if(dead)return;
  const dt=limit((now-last)*.001,0,.06);last=now;
  if(mode!=='pause')t+=dt;
  const playing=mode==='run'||mode==='pause';
  let target=route[step]||[0,0],gx=target[0],gy=target[1];
  const reach=.36+Math.min(.16,attempt*.08);
  if(mode==='run'){
   for(let i of new Set([...keys,...pointers.values()]))bump(i,dt*.97);
   let old=x;
   const assist=Math.hypot(tx-gx,ty-gy)<reach*1.16?.74:0;
   x+=(tx+(gx-tx)*assist-x)*Math.min(1,dt*12);
   y+=(ty+(gy-ty)*assist-y)*Math.min(1,dt*12);
   roll+=(limit((x-old)*14,-1,1)-roll)*dt*8;
   wait=Math.max(0,wait-dt);
   let aligned=Math.hypot(x-gx,y-gy)<reach;
   progress=Math.min(1,progress+dt/(reduced?5:4.25));
   if(!wait)output.textContent=aligned?'已對準，保持位置！':'移向金色準星，等光環靠近';
   if(progress===1){
    if(aligned){
     step++;attempt=0;score();
     output.textContent='成功！已穿過 '+step+' 道光環';
     if(step===5){show('won');onWin(index);if(dead)return}
    }else{attempt++;output.textContent='再試一次！對準金色準星，等光環靠近'}
    progress=0;wait=1.2;
    target=route[step]||[0,0];gx=target[0];gy=target[1]
   }
  }
  ctx.clearRect(0,0,w,h);
  for(let star of stars){
   if(mode==='run'&&!reduced){star[2]-=dt*.68;if(star[2]<.12)star[2]+=3}
   let [l,v,z,j]=star;
   const sx=(l*w-x*u*.24),sy=(v*h-y*u*.24),z2=z+(mode==='run'&&!reduced?.03:.004);
   path([[cx+sx/z,cy+sy/z],[cx+sx/z2,cy+sy/z2]],null,j>.7?'#75d8ffa0':'#e1f4ff85',.4+j)
  }
  if(playing&&step<5){
   const a=cx+x*u,b=cy+y*u,l=cx+gx*u,v=cy+gy*u;
   const color=Math.hypot(x-gx,y-gy)<reach?mint:gold;
   ctx.save();ctx.setLineDash([4,6]);path([[a,b],[l,v]],null,color,1.8);ctx.restore();
   for(let j=Math.min(4,step+1);j>=step;j--){
    const active=j===step,z=1+(1-progress+j-step)*3.3;
    const px=cx+u*((route[j][0]+.18*x)/z-.18*x),py=cy+u*((route[j][1]+.18*y)/z-.18*y);
    let r=u*(active?reach:.36)/z;
    ctx.save();ctx.globalAlpha=active?1:.45;
    const c=active?color:'#88dfff';
    if(active){path([[px,py],[l,v]],null,c+'8a',1.5);ctx.shadowBlur=14;ctx.shadowColor=c}
    circle(px,py,r,'#071e36',Math.max(6,r*.095));
    circle(px,py,r,c,Math.max(2,r*.047));
    ctx.shadowBlur=0;
    for(let i=0;i<8;i++){
     const theta=i*tau/8+(reduced?0:t*.34);
     circle(px,py,r*1.12,c,Math.max(2,r*.05),theta,theta+.46)
    }
    ctx.restore()
   }
   const radius=limit(u*.125,15,28);
   circle(l,v,radius,'#071626',6);circle(l,v,radius,color,2.6);
   for(let j=0;j<4;j++){
    let c=Math.cos(j*tau/4),q=Math.sin(j*tau/4);
    path([[l+c*radius*.62,v+q*radius*.62],[l+c*radius*1.42,v+q*radius*1.42]],null,color,3)
   }
   ship(a,b,s*.81)
  }else{roll=0;ship(cx,cy+Math.min(h*.083,u*.32)+(reduced?0:Math.sin(t*2)*3),s*1.04)}
  frame=requestAnimationFrame(tick)
 }
 size();show('ready');frame=requestAnimationFrame(tick);
 return ()=>{dead=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('resize',size);window.removeEventListener('blur',blur);el.replaceChildren()}
}
})();

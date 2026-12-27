(() => {
  'use strict';
  const TAU = 2*Math.PI;
  // JPL sidereal periods (Julian years), https://ssd.jpl.nasa.gov/planets/phys_par.html
  const years = [0,.2408467,.61519726,1.0000174,1.8808476,11.862615,29.447498,84.016846,164.79132];
  const ids = [0,1,2,3,5,6,7,8,9];
  const colors = ['#ffda68','#dcc5ac','#ffda94','#79cbff','#f7a183','#eeb789','#ffe3b0','#99f5ed','#96b0ff'];
  const initial = [0, 154, 251, 28, 98, 208, 332, 59, 135];
  const css=`
    .or-map{color:#f1f6ff;line-height:1.5;font-size:1rem;text-align:left;container-type:inline-size}
    .or-map *{box-sizing:border-box}
    .or-map button{font:inherit;position:static;color:inherit;background:none;display:flex;align-items:center;justify-content:center;line-height:1.3;gap:6px;white-space:nowrap;padding:0;cursor:pointer;touch-action:manipulation;letter-spacing:normal;box-shadow:none}
    .or-map button:focus-visible,.or-map input:focus-visible{outline:2px solid #ffda68;outline-offset:2px}
    .or-map .or-sky{position:relative;min-width:0;flex:1;isolation:isolate;border-radius:16px;background:#030914;overflow:hidden;box-shadow:0 0 0 1px #233852;height:clamp(345px,46dvh,508px)}
    .or-map .or-sky canvas{display:block;width:100%;height:100%;inset:0;position:absolute}
    .or-map .or-sky button{left:0;top:0;position:absolute;min-height:0;height:28px;border-radius:8px;background:#071124d9;border:1px solid #4e708966;color:#f3f9ff;font-size:14px;font-weight:600;transition:color .12s,background .12s;will-change:transform;transform-origin:center center}
    .or-map .or-sky button[data-tag="0"]{color:#ffe492;border-color:#ffda6859}
    .or-map .or-sky button:hover,.or-map .or-sky button:focus-visible,.or-map .or-sky button.or-active{color:#ffda68;background:#231f17;border-color:#fcd676}
    .or-map .or-top,.or-map .or-bottom,.or-map .or-main,.or-map .or-rate{display:flex;align-items:center;gap:12px;min-width:0}
    .or-map .or-bottom,.or-map .or-top{justify-content:space-between;margin:10px 0}
    .or-map .or-top{margin-top:0;gap:7px}
    .or-map .or-top>span{color:#d8e7f8;font-size:.95rem}
    .or-map .or-rate{gap:5px;flex-shrink:0}
    .or-map .or-rate button,.or-map .or-top button,.or-map .or-go{background:#162a43;border:1px solid #34506b;border-radius:10px;padding:7px 10px;font-size:.9rem;min-height:38px}
    .or-map button.or-go{color:#091525;background:#ffda68;border-color:#ffda68;font-weight:700;min-width:79px}
    .or-map .or-rate button[aria-pressed=true],.or-map .or-rate button:hover,.or-map .or-top button:hover{color:#6af2ca;background:#143b3e;border-color:#4daa99}
    .or-map .or-top button{color:#d0e2f4}
    .or-map .or-census{width:208px;align-self:stretch;display:none;flex-direction:column;min-height:0;justify-content:space-around}
    .or-map .or-entry,.or-map .or-guide{display:flex;align-items:center;justify-content:space-between;padding:0 9px;min-height:34px;gap:8px}
    .or-map .or-entry{color:#eff5ff;border:1px solid transparent;border-radius:10px;flex:1;font-size:.95rem}
    .or-map .or-entry span{flex:1;text-align:left}
    .or-map .or-entry i{display:block;width:7px;height:7px;border-radius:50%}
    .or-map .or-entry b,.or-map output{font-variant-numeric:tabular-nums;color:#c1d7eb;font-size:.9rem;font-weight:500}
    .or-map .or-entry.or-active,.or-map .or-entry:hover{background:#ffda6810;border-color:#ffda685c;color:#ffda68}
    .or-map .or-guide,.or-map .or-small{font-size:.85rem;color:#a8bed4}
    .or-map .or-guide{border-bottom:1px solid #354763;padding-bottom:4px}
    .or-map .or-note{font-size:.96rem;color:#caddf0;margin:8px 0 2px}
    .or-map .or-note strong{color:#6af2ca;font-weight:600}
    .or-map .or-track{display:flex;gap:9px;flex:1;align-items:center;min-width:0}
    .or-map input[type=range]{min-width:0;width:100%;display:block;flex:1;appearance:auto;accent-color:#6af2ca;height:33px;background:transparent;cursor:pointer;margin:0;padding:0}
    .or-map .or-track output{display:block;min-width:75px;color:#6af2ca;text-align:right;font-weight:600;white-space:nowrap}
    @container(min-width:680px){.or-map .or-census{display:flex}}
    @container(max-width:650px){.or-map .or-bottom{flex-wrap:wrap;gap:5px 8px}.or-map .or-rate{width:100%;margin-top:4px}.or-map .or-rate button{min-width:0;flex:1;padding:6px 2px}.or-map .or-rate .or-small{margin-right:6px}}
    @container(max-width:450px){.or-map .or-top>span{font-size:.9rem}.or-map .or-sky{height:clamp(340px,44dvh,430px)}.or-map .or-top button{padding:6px 8px}}
  `;
  const icon = playing => '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="'+(playing?'M3 2h4v12H3zM10 2h4v12h-4z':'M3 1l11 7-11 7z')+'"/></svg>'+(playing?'暫停':'播放');
  window.openOrrery = (root,go)=>{
    const el=document.createElement('div');
    const planets=ids.map((id,k)=>({id,k,name:window.bodies[id].name,year:window.bodies[id].year,color:colors[k],period:years[k]*365.25}));
    const rates=[1,10,50,365.25];
    let speed=10,playing=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hover=-1,days=0,W=0,H=0,R=0,frame=0,prev=0,holding=false;
    const end=planets[8].period;
    el.className='or-map';
    el.innerHTML=`<style>${css}</style>
      <div class="or-top"><span>點選天體，飛到它身邊。</span><button type="button" data-moon><svg viewBox="0 0 24 24" width="17" height="17" fill="#dfebff" aria-hidden="true"><path d="M16 3a10 10 0 1 0 5 15A10 10 0 0 1 16 3Z"/></svg>飛往月球</button></div>
      <div class="or-main">
        <div class="or-sky"><canvas aria-hidden="true"></canvas>${planets.map(p=>`<button type="button" data-tag="${p.k}" aria-label="飛往${p.name}">${p.name}</button>`).join('')}</div>
        <div class="or-census"><div class="or-guide"><span>行星</span><span>繞太陽一圈</span></div>
        ${planets.slice(1).map(p=>`<button type="button" class="or-entry" data-entry="${p.k}"><i style="background:${p.color}"></i><span>${p.name}</span><b>${p.year}</b></button>`).join('')}</div>
      </div>
      <div class="or-bottom">
        <button type="button" class="or-go">${icon(playing)}</button>
        <div class="or-track"><input type="range" aria-label="模擬經過的天數" min="0" max="${end}" value="0" step=".01"><output>0 天</output></div>
        <div class="or-rate"><span class="or-small">每秒</span>${rates.map((v,k)=>`<button type="button" data-rate="${k}" aria-pressed="${v===speed}">${k===3?'1 年':v+' 天'}</button>`).join('')}</div>
      </div>
      <p class="or-note"><strong>離太陽越近，繞行越快。</strong>水星約 88 天就繞完一圈，海王星卻要約 165 年。</p>
      <div class="or-small">北側俯視，採平均週期與圓形軌道。起始位置為示意，天體大小與間距分別縮放。</div>`;
    root.replaceChildren(el);
    const $=q=>el.querySelector(q), cv=$('canvas'), c=cv.getContext('2d'), play=$('.or-go'), slider=$('input'), value=$('output');
    const sky=document.createElement('canvas');
    const stars=sky.getContext('2d');
    const setHover=k=>{
      hover=k;
      for(const p of planets){p.tag.classList.toggle('or-active',k===p.k);p.entry?.classList.toggle('or-active',k===p.k)}
      if(!playing)render();
    };
    for(const p of planets){
      p.tag=$('[data-tag="'+p.k+'"]');p.entry=$('[data-entry="'+p.k+'"]');
      p.w=14*p.name.length+16; p.tag.style.width=p.w+'px';
      for(const b of [p.tag,p.entry].filter(Boolean)){
        b.onclick=()=>go(p.id); b.onpointerenter=()=>setHover(p.k); b.onpointerleave=()=>setHover(-1);
        b.onfocus=()=>setHover(p.k); b.onblur=()=>setHover(-1);
      }
    }
    $('[data-moon]').onclick=()=>go(4);
    const point=(e)=>{
      const rect=cv.getBoundingClientRect();
      let best=Infinity, k=-1;
      for(const p of planets){
        const d=Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y);
        if(d<best&&d<Math.max(17,p.r+5)){best=d;k=p.k}
      }
      return k;
    };
    cv.onclick=e=>{const k=point(e);if(k>=0)go(ids[k])};
    cv.onpointermove=e=>{const k=point(e);if(k!==hover)setHover(k);cv.style.cursor=k>=0?'pointer':'default'};
    cv.onpointerleave=()=>setHover(-1);
    $('.or-sky').onpointerdown=()=>holding=true;
    const release=()=>holding=false;
    window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
    const setPlay=b=>{playing=b;play.innerHTML=icon(b)};
    play.onclick=()=>{if(!playing&&days>=end)days=0;setPlay(!playing)};
    slider.oninput=()=>{setPlay(false);days=+slider.value;render()};
    const choices=el.querySelectorAll('[data-rate]');
    choices.forEach((b,i)=>b.onclick=()=>{speed=rates[i];choices.forEach((o,j)=>o.setAttribute('aria-pressed',i===j?'true':'false'))});
    function circle(ctx,x,y,r,fill,stroke,width=1){
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    function halo(ctx,x,y,r,col){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      circle(ctx,x,y,r,g);
    }
    function resize(){
      W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;
      const dpr=Math.min(2.5,window.devicePixelRatio||1);R=Math.min(W,H)*.5-23;
      for(const ctx of [c,stars]){
        ctx.canvas.width=Math.round(W*dpr);ctx.canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      }
      const x=W*.5,y=H*.5;
      stars.fillStyle='#040b1c';stars.fillRect(0,0,W,H);
      halo(stars,W*.14,H*.82,W*.68,'#13396883');halo(stars,W*.85,H*.23,W*.5,'#142b595a');
      let seed=147;
      const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      for(let i=0;i<W*H/263;i++){
        const sx=rand()*W,sy=rand()*H;
        if(i%75===0)halo(stars,sx,sy,6,'#9ccffd99');
        circle(stars,sx,sy,.24+Math.pow(rand(),4)*.72,i%5===0?'#f6fdffd4':'#a8ceed78');
      }
      const rel=[0,.195,.286,.381,.470,.602,.758,.894,1];
      for(const p of planets){
        p.dist=R*rel[p.k];p.r=[18,4.8,6.4,7.1,5.6,11,12,7.9,7.9][p.k]*Math.min(1.36,R/150);
        p.box=null;
        if(p.k)circle(stars,x,y,p.dist,null,p.k===3?'#78b9e381':'#7296bf5e',.95);
      }
      for(let j=0;j<750;j++){
        const a=rand()*TAU,r=R*(.510+rand()*.047);
        circle(stars,x+r*Math.cos(a),y+r*Math.sin(a),.21+rand()*.56,j%4?'#a0aec655':'#ddbd927f');
      }
      halo(stars,x,y,R*.51,'#ea821635');halo(stars,x,y,R*.285,'#ffac3373');
      render();
    }
    // Fit each clickable label outside all bodies, with hysteresis for camera motion.
    function fit(){
      const placed=[];
      for(const p of planets){
        const a=p.w/2,b=14,keep=p.box;
        let best=null,score=Infinity;
        function test(x,y){
          x=Math.max(a+5,Math.min(W-a-5,Math.round(x)));
          y=Math.max(b+5,Math.min(H-b-5,Math.round(y)));
          for(const t of placed)if(Math.abs(t.x-x)<a+t.a+4&&Math.abs(t.y-y)<2*b+4)return;
          for(const q of planets){
            const dx=Math.max(0,Math.abs(q.x-x)-a),dy=Math.max(0,Math.abs(q.y-y)-b);
            if(dx*dx+dy*dy<(q.r+4)**2)return;
          }
          const d=Math.hypot(x-p.x,y-p.y)+(keep?Math.min(28,Math.hypot(x-keep.x,y-keep.y)*.57):0);
          if(d<score){best={x,y,a};score=d}
        }
        if(keep)test(keep.x,keep.y);
        for(let i=0;i<9;i++){
          const dx=a+p.r+6+i*9,dy=b+p.r+6+i*9;
          for(let j=0;j<16;j++){
            const phi=Math.PI*j/8;
            test(p.x+dx*Math.cos(phi),p.y+dy*Math.sin(phi));
          }
          if(best&&dy>score+5)break;
        }
        if(!best)for(let y=20;y<H-18;y+=7)for(let x=a+6;x<W-a-4;x+=7)test(x,y);
        if(best){p.box=best;placed.push(best)}
      }
    }
    function render(){
      if(!W||!H)return;
      const x=W/2,y=H/2;
      c.drawImage(sky,0,0,W,H);
      for(const p of planets){
        const u=p.k?initial[p.k]/360-days/p.period:0;
        p.x=x+p.dist*Math.cos(u*TAU);p.y=y+p.dist*Math.sin(u*TAU);
        if(hover===p.k&&p.k)circle(c,x,y,p.dist,null,'#ffda68be',1.5);
      }
      fit();
      for(const p of planets){
        const t=p.box;if(!t)continue;
        p.tag.style.transform='translate('+(t.x-t.a)+'px,'+(t.y-14)+'px)';
        c.lineWidth=hover===p.k?1.6:1;c.strokeStyle=hover===p.k?'#ffda68':p.color+'ac';
        c.beginPath();c.moveTo(p.x,p.y);c.lineTo(t.x,t.y);c.stroke();
      }
      for(const p of planets){
        const im=window.thumbs?.[p.id],r=p.r,px=p.x,py=p.y;
        halo(c,px,py,r*1.9,p.color+'95');
        if(hover===p.k)circle(c,px,py,r+3,null,'#ffda68',1.5);
        if(im&&im.width&&(!('complete' in im)||im.naturalWidth)){
          const h=r*2*im.height/im.width;
          c.drawImage(im,px-r,py-h/2,2*r,h);
        }else{
          const g=c.createRadialGradient(px-r*.4,py-r*.4,0,px,py,1.12*r);
          g.addColorStop(0,'#fffbdc');g.addColorStop(.4,p.color);g.addColorStop(1,p.k?'#112840':'#ff7417');circle(c,px,py,r,g);
        }
      }
      value.value=Math.floor(days).toLocaleString('en-US')+' 天';slider.value=days;
    }
    function tick(now){
      if(playing&&!holding&&!document.hidden&&now-prev>24){
        days=Math.min(end,days+speed*Math.min(.1,(now-prev)/1000));
        prev=now;
        if(days>=end)setPlay(false);
        render();
      }else if(!playing||holding||document.hidden)prev=now;
      frame=requestAnimationFrame(tick);
    }
    const ro=new ResizeObserver(resize);ro.observe(cv);resize();prev=performance.now();frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);el.remove()};
  };
})();

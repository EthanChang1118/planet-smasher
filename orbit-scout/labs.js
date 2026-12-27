(() => {
  'use strict';
  // NASA / JPL data: ssd.jpl.nasa.gov/astro_par.html, nssdc.gsfc.nasa.gov/planetary/factsheet/
  // science.nasa.gov/moon/moon-phases/ and science.nasa.gov/learn/basics-of-space-flight/chapter3-4/
  const TAU = 2 * Math.PI, mint = '#6af2ca', amber = '#ffc779', white = '#eff7ff', ink = '#a9c0d7';
  const titles = ['重力落球','月相觀測','衛星入軌'];
  const styles = `
    .ex-lab{color:#eff7ff;font:normal 1rem/1.55 system-ui,"Microsoft JhengHei",sans-serif;text-align:left;letter-spacing:normal;box-sizing:border-box}
    .ex-lab *{box-sizing:border-box}
    .ex-lab .ex-row{display:flex;align-items:center;gap:6px;margin:9px 0;min-width:0}
    .ex-lab .ex-row>*{flex:1 1 0;min-width:0}
    .ex-lab .ex-row>.ex-fit{flex:0 0 auto}
    .ex-lab button,.ex-lab select{font:inherit;font-size:.94rem;font-weight:600;display:flex;align-items:center;justify-content:center;text-align:center;position:static;line-height:1.4;letter-spacing:normal;border:1px solid #435971;color:#eaf4ff;background:#192c43;padding:9px 6px;border-radius:11px;min-height:43px;height:auto;cursor:pointer;transition:background .14s;touch-action:manipulation}
    .ex-lab button:hover:not(:disabled){border-color:#6af2ca;background:#1b3945}
    .ex-lab button:disabled,.ex-lab input:disabled{opacity:.65;cursor:default}
    .ex-lab button:focus-visible,.ex-lab input:focus-visible{outline:2px solid #ffc779;outline-offset:2px}
    .ex-lab button.ex-act{color:#04291f;background:#6af2ca;border-color:#6af2ca}
    .ex-lab button.ex-act:hover:not(:disabled){background:#97ffe1}
    .ex-lab button[aria-pressed=true]{background:#183d41;color:#77ffda;border-color:#57bba4}
    .ex-lab .ex-tab{border-radius:0;background:none;padding:9px 0;border-width:0 0 2px;color:#b8ccdd}
    .ex-lab .ex-tab[aria-pressed=true]{background:none;color:#6af2ca;border-color:#6af2ca}
    .ex-lab .ex-heading{font-weight:650;line-height:1.45;font-size:1.07rem}
    .ex-lab .ex-read{border:0;background:transparent;padding:8px;color:#92c9e8}
    .ex-lab canvas{width:100%;height:clamp(180px,28svh,260px);display:block;border-radius:14px;outline:1px solid #2a405b;overflow:hidden}
    .ex-lab .ex-msg{margin:12px 0 6px;min-height:1.55em;color:#ffc779;font-size:1rem}
    .ex-lab .ex-won{color:#6af2ca}
    .ex-lab details{margin-top:12px;border-top:1px solid #2d4057;padding:11px 0 0;color:#c8dae8;line-height:1.65;font-size:.97rem}
    .ex-lab summary{cursor:pointer;color:#c8dae8;font-weight:600;margin-bottom:6px}
    .ex-lab .ex-pad{margin:14px 0}
    .ex-lab input[type=range]{-webkit-appearance:auto;appearance:auto;display:block;min-height:34px;cursor:pointer;accent-color:#6af2ca;padding:0;background:transparent;margin:0}
    .ex-lab output{display:block;font:600 1rem/1.4 system-ui;color:#6af2ca;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
    .ex-lab .ex-muted{font-size:.89rem;color:#b5cade}
    .ex-lab .ex-tick{width:44px;font-size:1.25rem;min-height:40px}
    @media(max-width:440px){.ex-lab button{font-size:.89rem;padding:8px 3px}.ex-lab .ex-row{gap:5px}.ex-lab canvas{height:192px}}
  `;
  window.runLab = (root, initialTab = 0, onEarn = () => {}, speak) => {
    const panel = document.createElement('div');
    panel.className = 'ex-lab';
    root.replaceChildren(panel);
    const earned = new Set(), get = name => panel.querySelector('[data-key="'+name+'"]');
    const btn = (key, text, cls='') => `<button type="button" data-key="${key}" class="${cls}">${text}</button>`;
    const row = (html, cls='') => `<div class="ex-row ${cls}">${html}</div>`;
    const slider = (key, min,max,step,val,label) => `<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`;
    const group = (list, tag) => row(list.map((s,i)=>btn(tag+i,s)).join(''));
    const radio = (list, tag, current, action) => {
      const mark = idx => list.forEach((_,j) => get(tag+j).setAttribute('aria-pressed',String(idx===j)));
      list.forEach((_,i) => get(tag+i).onclick = () => {mark(i); action(i)});
      mark(current);
    };
    let anim=0, draw=()=>{}, tab=0, canvas, ctx, W, H;
    const stop = () => { cancelAnimationFrame(anim); anim = 0 };
    const run = f => {
      stop();
      let last=performance.now(), elapsed=0;
      const tick = t => {
        elapsed += Math.max(0, t-last)/1000; last=t;
        const next = f(elapsed); draw();
        anim = next ? requestAnimationFrame(tick) : 0;
      };
      anim=requestAnimationFrame(tick);
    };
    function resize(){
      const w=canvas.clientWidth, h=canvas.clientHeight;
      if(!w||!h) return;
      W=w; H=h;
      const scale = Math.min(2.5, window.devicePixelRatio||1.5);
      canvas.width = Math.round(W*scale); canvas.height = Math.round(H*scale);
      ctx.setTransform(scale,0,0,scale,0,0); draw();
    }
    const observer = new ResizeObserver(resize);
    function message(text,win=false){
      const el=get('msg');
      el.textContent=text; el.classList.toggle('ex-won',win);
      if(win&&!earned.has(tab)){ earned.add(tab); onEarn(tab); }
    }
    function lock(b){
      panel.querySelectorAll('.ex-controls button,.ex-controls input').forEach(e => e.disabled=b);
    }
    function dot(x,y,r,fill,outline){
      ctx.beginPath(); ctx.arc(x,y,r,0,TAU);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(outline){ctx.lineWidth=1;ctx.strokeStyle=outline;ctx.stroke()}
    }
    function line(x,y,x2,y2,c,w=1){
      ctx.strokeStyle=c; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x2,y2); ctx.stroke();
    }
    function text(s,x,y,col=white,sz=14,align='center'){
      ctx.font='600 '+sz+'px system-ui,"Microsoft JhengHei",sans-serif';
      ctx.fillStyle=col; ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);
    }
    function glow(x,y,r,a,b){
      const grad=ctx.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,a);grad.addColorStop(1,b);return grad;
    }
    function stars(){
      ctx.fillStyle='#050d1c';ctx.fillRect(0,0,W,H);
      ctx.fillStyle=glow(W*.15,H*.6,W*.68,'#102949','#0e254000');ctx.fillRect(0,0,W,H);
      for(let i=1;i<120;i++){
        const x=W*((i*39.1581)%1),y=H*((Math.sin(i*i)*.5+.5)*43.19%1);
        dot(x,y,.36+(i%6)*.099,i%3?'#90c5f15c':'#e6f8ffac');
      }
    }
    function earth(x,y,r,side=false){
      dot(x,y,r*1.28,glow(x,y,r*1.28,'#4594ff', '#328cff00'));
      ctx.save();ctx.translate(x,y);ctx.scale(r,r);
      dot(0,0,1,glow(-.42,-.42,1.5,'#61d0e9','#173d87')); ctx.clip();
      ctx.fillStyle='#68bf96';
      for(const a of [[-1,-.4,-.82,-.62,-.2,-.53,.1,-.14,-.3,.12,-.39,.5,-.68,.82,-.82,.24,-1,.11],[-.47,-.78,.23,-.95,.75,-.64,1,-.23,.53,-.03,.15,-.48,-.23,-.6],[.25,.42,.58,.27,.68,.52,.56,.68,.18,.6]]){
        ctx.beginPath();for(let j=0;j<a.length;j+=2)ctx.lineTo(a[j],a[j+1]);ctx.fill();
      }
      for(let i=0;i<9;i++){
        ctx.beginPath();ctx.ellipse(Math.cos(3*i),.19*i-.76,.81,.033,.22,0,TAU);ctx.fillStyle='#efffff88';ctx.fill();
      }
      if(side){ctx.fillStyle='#010714c7';ctx.fillRect(0,-1,1,2)}
      dot(0,0,1,glow(-.26,-.33,1.4,'#040b2200','#040b2282'));
      ctx.restore();dot(x,y,r,null,'#83dfffad');
    }
    function layout(title,aria,controls,note,detail){
      const speaker=typeof speak==='function'?btn('say','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg>','ex-read ex-fit'):'';
      panel.innerHTML='<style>'+styles+'</style>'+row(titles.map((t,i)=>btn('tab'+i,t,'ex-tab')).join(''))+
        row('<div data-key="task" class="ex-heading">'+title+'</div>'+speaker)+
        `<canvas data-key="cv" class="ex-pad" role="img" aria-label="${aria}"></canvas><div class="ex-controls">${controls}</div><div data-key="msg" aria-live="polite" class="ex-msg">${note}</div><details><summary>原來如此！看實驗原理</summary>${detail}</details>`;
      titles.forEach((t,i)=>{get('tab'+i).onclick=()=>{if(i!==tab){window.orbitVoice?.stop();open(i)}};get('tab'+i).setAttribute('aria-pressed',String(tab===i))});
      if(speaker){ get('say').setAttribute('aria-label','朗讀任務和提示'); get('say').onclick=()=>speak(get('task').textContent+'。'+get('msg').textContent,get('say')); }
      canvas=get('cv');ctx=canvas.getContext('2d');observer.observe(canvas);
    }
    function fall(){
      const bodies=['月球','火星','金星','地球'], g=[1.62,3.71,8.87,9.81];
      let pick=0,h=10,t=0,guess=-1;
      const tip='先猜哪顆球最早落地，點答案就會同時放手。';
      layout('真空中，哪顆球先落地？','兩顆不同質量的球從同樣高度靜止落下',
        group(bodies,'world')+row('<span class="ex-fit ex-muted">高度</span>'+slider('h',1,30,1,h,'放球高度，公尺')+'<output class="ex-fit" data-key="height"></output>')+
        group(['左球先到','同時落地','右球先到'],'guess'),tip,
        '我們抽走空氣，讓兩球從同一高度靜止落下。同個地方的球即使質量不同，重力加速度 g 也一樣。切換到「地球」試一試。<br>靠近地表時，落下距離約為 ½ × g × 時間²。把高度從 5 公尺改成 20 公尺，落下時間就會變成兩倍。');
      draw=()=>{
        stars(); line(W/2,0,W/2,H,'#40577580');
        [9.81,g[pick]].forEach((a,i)=>{
          const x=W*(i?.75:.25),c=i?amber:mint, name=i?bodies[pick]:'地球';
          const end=Math.sqrt(2*h/a),actual=Math.min(t,end),u=actual/end;
          const top=H*.32,bottom=H-45,y=top+(bottom-top)*u*u;
          text(name+' · '+(i?'10':'1')+' kg',x,18,c,15);
          text('g ≈ '+a.toFixed(2)+' m/s²',x,38,ink,13);
          const dx=W*.17;
          for(let j=0;j<=4;j++){
            const v=top+(bottom-top)*j/4;
            line(x-dx,v,x-dx+(j%2?4:8),v,'#517597');
          }
          ctx.setLineDash([2,4]);line(x,top,x,bottom,'#6386a1');ctx.setLineDash([]);
          line(x-dx,bottom+10,x+dx,bottom+10,c,1.6);
          for(let k=1;k<=6;k++){let q=(actual-k*.08)/end;if(q>0&&u<1)dot(x,top+(bottom-top)*q*q,4-k*.45,c+'77')}
          dot(x,y,19,glow(x,y,19,c+'63',c+'00'));
          dot(x,y,9,glow(x-3,y-3,14,white,c),c);
          text(actual.toFixed(2)+' 秒',x,H-17,u===1?c:white,16);
        });
      };
      function reset(){
        t=0;guess=-1;h=+get('h').value;get('height').value=h+' 公尺';
        for(let i=0;i<3;i++)get('guess'+i).removeAttribute('aria-pressed');
        message(tip);draw();
      }
      radio(bodies,'world',pick,i=>{pick=i;reset()});get('h').oninput=reset;
      get('height').value=h+' 公尺';
      for(let i=0;i<3;i++)get('guess'+i).onclick=()=>{
        reset();guess=i;get('guess'+i).setAttribute('aria-pressed','true');lock(true);message('計時中，留意球越落越快！');
        const a=Math.sqrt(2*h/9.81),b=Math.sqrt(2*h/g[pick]);
        run(sec=>{
          t=sec;if(sec<b)return true;
          lock(false);
          const ok=guess===(pick===3?1:0);
          message((ok?'預測成功！':'再試一次！')+(pick===3?'兩球同時落地。質量相差十倍，重力加速度卻相同。':
            '左球早了 '+(b-a).toFixed(2)+' 秒。地球的重力加速度比'+bodies[pick]+'大。'),ok);
        });
      };
    }
    function moon(){
      const names=['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'];
      const targets=[4,2,6,0,1,7,3,5],cycle=29.53;
      let goal=0,phase=.09,playing=false,drag=false,passed=false;
      const tip='拖曳左邊的小月球，或滑動天數，觀察右邊的亮面。';
      layout('找出滿月，拍下觀測照！','左邊從北方俯看月球繞地球，右邊是從地球看見的月亮',
        row('<span class="ex-fit ex-muted">月齡</span>'+slider('phase',0,1000,1,90,'月相週期進度')+'<output class="ex-fit" data-key="age"></output>')+
        row(btn('play','自動演示')+btn('shoot','拍下月相','ex-act')),tip,
        '陽光通常照亮月球的一半。從地球看去，這一半有時朝著我們，有時背對我們，於是月亮有了圓缺。月食才是月球進入地球影子的現象。<br>相對遠方的星星，月球約 27.3 天繞地球一圈。地球同時也繞太陽前進，所以從新月到下次新月約需 29.5 天。<br>示意圖採平均速度，略去軌道傾斜與月食。大小、距離未按比例，右圖為月球北方朝上。');
      // Four primary phases are instants. Use a ± half-day observing window.
      const geom=()=>[W*.29,H*.51,Math.min(W*.181,H*.31)],idx=()=>{
        const q=Math.round(phase*4);
        return Math.abs(phase-q/4)*cycle<=.5?(q*2)%8:2*Math.floor(phase*4)+1;
      };
      draw=()=>{
        stars(); const [x,y,R]=geom(),a=phase*TAU,cos=Math.cos(a),sin=Math.sin(a);
        const u=x-R*cos,v=y+R*sin,m=W*.775,r=Math.min(W*.146,H*.25);
        line(W*.54,0,W*.54,H,'#50648277');text('太空俯視',x,17,ink,13);text('地球上看',m,17,ink,13);
        for(let j=-1;j<=1;j++){
          const sy=y+j*17;
          line(0,sy,x-R*.42,sy,'#e9ba6a66');
          line(W*.079,sy-3,W*.095,sy,amber);line(W*.079,sy+3,W*.095,sy,amber);
        }
        dot(-22,y,55,glow(-22,y,55,'#ffb02caa','#ffbd3500'));
        text('陽光',W*.075,H-17,amber,13);
        dot(x,y,R,null,'#7093be');line(x,y,u,v,'#8abceb77');earth(x,y,R*.32,true);
        dot(u,v,14,null,mint);dot(u,v,9,'#334055');ctx.beginPath();ctx.arc(u,v,9,Math.PI/2,Math.PI*1.5);ctx.fillStyle=white;ctx.fill();
        text((idx()%2===0?'近':'')+names[idx()],x,H-17,mint,15);
        dot(m,y,r,'#212f45','#536580');ctx.save();ctx.clip();
        ctx.fillStyle=glow(m-.2*r,y-.35*r,1.68*r,'#fffff4','#879cb5');
        // Project the lit hemisphere. The terminator is a half ellipse.
        const side=sin>=0?1:-1;ctx.beginPath();
        for(let j=0;j<=120;j++){const angle=Math.PI*(j/120-.5);ctx.lineTo(m+side*r*Math.cos(angle),y+r*Math.sin(angle))}
        for(let j=120;j>=0;j--){const angle=Math.PI*(j/120-.5);ctx.lineTo(m+side*r*cos*Math.cos(angle),y+r*Math.sin(angle))}
        ctx.closePath();ctx.fill();
        for(let j=0;j<78;j++){const d=Math.sqrt(j/78)*r;dot(m+d*Math.cos(2.4*j),y+d*Math.sin(2.4*j),r*(j%9===0?.165:.014+(j%6)*.009),'#14223e20','#607a8d22')}
        ctx.restore();text('亮面 '+Math.round((1-cos)*50)+'%',m,H-17,white,15);
      };
      const update=()=>{get('phase').value=Math.round(phase*1000);get('age').value=(phase*cycle).toFixed(1)+' 天';draw()};
      const pause=()=>{playing=false;stop();get('play').textContent='自動演示'};
      get('play').onclick=()=>{
        if(playing){pause();return}
        const base=phase; playing=true;get('play').textContent='暫停';
        run(t=>{phase=(base+t/18)%1;update();return true});
      };
      get('phase').oninput=()=>{pause();phase=+get('phase').value/1000;update()};
      function move(event){
        const [x,y]=geom(),rect=canvas.getBoundingClientRect();
        const dx=event.clientX-rect.left-x,dy=event.clientY-rect.top-y;
        if(Math.hypot(dx,dy)<10)return;
        phase=(Math.atan2(dy,-dx)/TAU+1)%1; update();
      }
      canvas.style.touchAction='none';canvas.style.cursor='grab';
      canvas.onpointerdown=e=>{if(e.clientX-canvas.getBoundingClientRect().left>W*.54)return;pause();drag=true;canvas.setPointerCapture(e.pointerId);move(e)};
      canvas.onpointermove=e=>{if(drag)move(e)};
      canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>drag=false;
      get('shoot').onclick=()=>{
        pause();
        if(passed){
          goal=(goal+1)%targets.length;passed=false;
          get('task').textContent='找出'+names[targets[goal]]+'，拍下觀測照！';
          get('shoot').textContent='拍下月相';message(tip);return;
        }
        const n=targets[goal];
        if(idx()!==n){message('你拍到'+names[idx()]+'。試試新月後約 '+(cycle*n/8).toFixed(1)+' 天，再拍一次。');return}
        passed=true;get('shoot').textContent='下一個月相';
        message('成功拍到'+names[n]+'！'+['月球朝地球的那面幾乎全暗。','右邊的亮面正一天一天增加。','約走完一次月相週期的四分之一，亮面朝右。','亮面已經超過一半，還在增加。','地球上幾乎能看到整個受光面。','過了滿月，亮面開始縮小。','約走完一次月相週期的四分之三，亮面朝左。','亮面在左邊，正變得越來越細。'][n],true);
      };
      get('age').value=(phase*cycle).toFixed(1)+' 天';
    }
    function orbit(){
      const radius=6371,mu=398600.4355,alts=[800,3000,10000],names=alts.map(v=>v.toLocaleString('en-US')+' km');
      let h=alts[0],v=6,pts=[],frame=0,scale=1,impact=false,escaped=false;
      const speed=()=>Math.sqrt(mu/(radius+h));
      const tip='選擇高度，再調整水平速度。讓衛星沿著虛線繞一圈！';
      layout('怎樣才能飛出接近圓形的軌道？','從地球上方水平釋放衛星，青色虛線是目標圓軌道。',
        row('<span class="ex-muted">離地高度</span><output data-key="speed" class="ex-fit"></output>')+
        group(names,'alt')+row(btn('down','−','ex-tick ex-fit')+slider('v',3,12,.1,6,'水平速度，公里每秒')+btn('up','+','ex-tick ex-fit'))+
        row(btn('help','給我提示')+btn('start','發射衛星','ex-act')),tip,
        '衛星不斷被重力往地球拉，也一直朝前飛。只要水平速度夠快，地面彎下去的幅度就能跟上衛星落下的幅度。<br>圓軌道速度約為 √(398600 ÷ r) 公里／秒。r 是衛星離地心的距離，等於地球平均半徑 6,371 公里加上高度。越高的圓軌道，飛行速度越慢。<br>模擬只計地球引力，忽略空氣阻力與其他天體。動畫加速播放，飛遠時自動縮小視野。');
      get('down').setAttribute('aria-label','減速');get('up').setAttribute('aria-label','加速');
      // Two-body trajectory, velocity Verlet in km and seconds.
      function trace(){
        let x=0,y=-(radius+h),vx=v,vy=0;
        impact=false;escaped=v>=Math.SQRT2*speed();
        const r0=radius+h, q=v*v*r0/mu,period=q>=2?Infinity:TAU*Math.sqrt((r0/(2-q))**3/mu);
        const dt=Math.min(period,56000)/2400;
        let furthest=r0;
        pts=[[x,y,0,r0]];
        for(let i=1;i<=2400;i++){
          let a=-mu*dt*.5/Math.hypot(x,y)**3;
          vx+=a*x;vy+=a*y;x+=vx*dt;y+=vy*dt;
          const r=Math.hypot(x,y);a=-mu*dt*.5/r**3;vx+=a*x;vy+=a*y;
          furthest=Math.max(furthest,r);pts.push([x,y,i*dt,furthest]);
          if(r<=radius){impact=true;break}
          if(r>r0*4)break;
        }
      }
      draw=()=>{
        stars();
        const x=W/2,y=H/2,r0=radius+h,at=pts[frame]||[0,-r0,0];
        scale=Math.min(H*.39,W*.345)/(at[3]||r0);
        earth(x,y,radius*scale);ctx.setLineDash([4,4]);dot(x,y,r0*scale,null,mint+'b0');ctx.setLineDash([]);
        const sx=x+at[0]*scale,sy=y+at[1]*scale;
        if(frame){
          ctx.beginPath();
          for(let j=0;j<=frame;j++)ctx.lineTo(x+pts[j][0]*scale,y+pts[j][1]*scale);
          ctx.lineWidth=2;ctx.strokeStyle=amber;ctx.stroke();
        }else{
          const end=sx+v*5;
          line(sx+10,sy,end,sy,amber,1.5);line(end-6,sy-4,end,sy,amber,1.5);line(end-6,sy+4,end,sy,amber,1.5);
        }
        ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.atan2(at[0],-at[1]));
        dot(0,0,18,glow(0,0,18,'#ffdf8588','#ffdf8500'));
        ctx.fillStyle='#76bdf6';ctx.fillRect(-13,-3,26,6);
        ctx.fillStyle='#355e8a';ctx.fillRect(-9,-3,1,6);ctx.fillRect(8,-3,1,6);
        ctx.fillStyle=white;ctx.fillRect(-4,-5,8,10);ctx.fillStyle=amber;ctx.fillRect(-3,-4,6,3);
        ctx.restore();
        text('模擬時間',11,17,ink,12,'left');text((at[2]/60).toFixed(1)+' 分',11,36,white,13,'left');
        text('高度',W-11,H-35,ink,12,'right');text(Math.max(0,Math.round(Math.hypot(at[0],at[1])-radius))+' km',W-11,H-16,white,13,'right');
      };
      function reset(){
        v=+get('v').value;pts=[];frame=0;get('speed').value='水平 '+v.toFixed(1)+' km/s';
        get('down').disabled=v<=3;get('up').disabled=v>=12;
        message(tip);draw();
      }
      radio(names,'alt',0,i=>{h=alts[i];reset()});
      get('v').oninput=reset;
      get('up').onclick=()=>{get('v').stepUp();reset()};
      get('down').onclick=()=>{get('v').stepDown();reset()};
      get('help').onclick=()=>message('目標速度約 '+speed().toFixed(1)+' 公里／秒。試試用加減按鈕微調！');
      get('start').onclick=()=>{
        trace();lock(true);frame=0;
        message('衛星出發了！看看金色航跡和虛線差多少。');
        const dur=impact?1.45:3.5;
        run(sec=>{
          frame=Math.floor(Math.min(1,sec/dur)*(pts.length-1));
          if(sec<dur)return true;
          lock(false);get('down').disabled=v<=3;get('up').disabled=v>=12;
          const ok=Math.abs(v-speed())<=.051;
          const msg=ok?'成功入軌！繞一圈約需 '+Math.round(pts[frame][2]/60)+' 分鐘。試試更高的軌道，看看速度怎麼變。':
             (impact?'太慢了，衛星碰到地表。':escaped?'太快了，衛星已達逃逸速度。':v>speed()?'飛得太快，另一端的軌道升高了。':'飛得太慢，另一端的軌道降低了。')+
             (v>speed()?'減速':'加速')+'到約 '+speed().toFixed(1)+' 公里／秒再試一次。';
          message(msg,ok);
        });
      };
      get('speed').value='水平 '+v.toFixed(1)+' km/s';
    }
    function open(index){
      stop();observer.disconnect();tab=index;
      [fall,moon,orbit][tab]();resize();
    }
    open([0,1,2].includes(initialTab)?initialTab:0);
    return ()=>{stop();observer.disconnect();panel.remove()};
  };
})();

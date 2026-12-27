(()=>{
'use strict';
const $=id=>document.getElementById(id), game=window.spaceGame, panel=$('panel'),content=$('content');
const icons={
 planet:'<g transform="rotate(-32 12 12)"><circle cx="12" cy="12" r="8"/><path d="M4.8 9C-7 13 9 17 21 13Q26 10 19.2 9"/></g>',
 orbit:'<circle cx="12" cy="12" r="3"/><path d="M14 3a9 9 0 0 1 5 15m-5 3A9 9 0 0 1 5 6"/><circle cx="9" cy="4" r="2"/><circle cx="18" cy="19" r="2"/>',
 lab:'<path d="M9 3h6m-5 0v7L4 19q-.7 2 2 2h12q2.7 0 2-2l-6-9V3M8 14h8"/><path d="M11 17h.4"/>',
 star:'<path d="m12 2 3 6.6 7 1-5.1 5 .9 7-5.8-3.4-5.9 3.4 1-7-5.1-5 7-1Z" fill="currentColor" stroke-width="1.1"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 reset:'<path d="M4 11A8 8 0 1 1 6 17M4 5v6h6"/>',pause:'<path stroke-width="3" d="M8 6v12M16 6v12"/>',play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.5c-1.5.9-1.5 1.7-1.5 2.5m0 3h.01"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',
 scope:'<path d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
 mouse:'<rect x="5.5" y="2" width="13" height="20" rx="6.5"/><path d="M12 6v4"/>',
 rocket:'<path d="M9 17 4 12l4-1C11 5 17 2 22 2c0 6-3 11-9 14l-1 4-3-3Zm-3 0-3 4 4-2"/><circle cx="15.5" cy="8.5" r="2"/>',
 medal:'<circle cx="12" cy="9" r="7"/><path d="m7 14-2 8 7-3 7 3-2-8M9 9l2 2 4-4"/>',
 check:'<path d="M4 12l6 6L20 6"/>',guide:'<path d="M3 3h18v15H3Zm6 19h6M12 18v4"/><path d="M10 7v7l6-3.5z"/>'
};
const icon=k=>'<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg></i>';
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
let cur=3,scan=false,score={},sound=true,ac,cleanup,toastID,speaking=false,dialogMode='',sessionDone=new Set(),reading=0;
const key='orbit-scout.progress.v1';
try{score=JSON.parse(localStorage.getItem(key)||'{}')||{};sound=localStorage.getItem('orbit-sound')!=='off'}catch{}
const route=[3,4,0,1,2,5,6,7,8,9],labnames=['重力落球','月相觀測','衛星入軌'];
const count=i=>[0,1,2].filter(n=>score[i+'-'+n]).length;
const sum=()=>bodies.reduce((v,b,i)=>v+count(i),0)+labnames.filter((b,i)=>score['lab'+i]).length;
const nextBody=()=>{let n=route.indexOf(cur);for(let i=1;i<10;i++){let k=route[(n+i)%10];if(count(k)<3)return k}return route[(n+1)%10]};
function toast(t){clearTimeout(toastID);$('toast').textContent=t;$('toast').classList.add('visible');toastID=setTimeout(()=>$('toast').classList.remove('visible'),2700)}
function effect(type='tap'){
 if(!sound)return;
 try{
 ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
 let osc=ac.createOscillator(),vol=ac.createGain(),a=ac.currentTime,dt=type==='fly'?.82:type==='win'?.38:type==='pin'?.17:.084;
 osc.type=type==='fail'?'triangle':'sine';osc.frequency.value=({fly:91,win:540,fail:265,pin:440,tap:680})[type]||660;osc.frequency.exponentialRampToValueAtTime(({fly:20,win:1420,fail:128,pin:830,tap:470})[type]||420,a+dt);
 vol.gain.setValueAtTime(.0001,a);vol.gain.exponentialRampToValueAtTime(type==='fly'?.16:.048,a+.012);vol.gain.exponentialRampToValueAtTime(.0001,a+dt);
 osc.connect(vol);vol.connect(ac.destination);osc.start(a);osc.stop(a+dt+.01)
 }catch{}
}
function stop(){reading++;speaking=false;try{speechSynthesis.cancel()}catch{}}
function speak(t){
 stop();
 if(!('speechSynthesis'in window)){voiceError();return}
 let s=new SpeechSynthesisUtterance(t.replace(/°C/g,'度C').replace(/～/g,'到')),voices=speechSynthesis.getVoices(),voice=voices.find(v=>/zh[-_]TW/i.test(v.lang))||voices.find(v=>/zh[-_](CN|Hans)|cmn/i.test(v.lang));
 if(voice)s.voice=voice;s.lang=voice?.lang||'zh-TW';s.rate=.92;s.pitch=1.04;let token=reading;
 speaking=true;s.onend=()=>{if(reading===token)speaking=false};s.onerror=e=>{if(reading===token&&!['interrupted','canceled'].includes(e.error)){speaking=false;voiceError()}};
 speechSynthesis.speak(s)
}
function voiceError(){let msg='裝置沒有可用的中文語音，請看文字解說。';if(panel.open){let b=document.createElement('div');b.textContent=msg;b.className='minor';content.prepend(b);setTimeout(()=>b.remove(),3000)}else toast(msg)}
function button(act,label,ico,cls='primary'){return '<button data-act="'+act+'" class="'+cls+'">'+(ico?icon(ico):'')+label+'</button>'}
function tool(act,k,label){return '<button class="round" aria-label="'+label+'" title="'+label+'" data-act="'+act+'">'+icon(k)+'</button>'}
function tiny(i){return '<canvas data-thumb="'+i+'" width="144" height="144"></canvas>'}
function putThumbs(){
 content.querySelectorAll('[data-thumb]').forEach(c=>{let paint=()=>c.getContext('2d').drawImage(thumbs[c.dataset.thumb],0,0);paint();setTimeout(paint,320);setTimeout(paint,1500)})
}
function close(){
 const collected=dialogMode==='solved';
 stop();if(cleanup){cleanup();cleanup=null}if(panel.open)panel.close();
 dialogMode='';document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',!i));
 if(collected){
   if(sessionDone.size===3){endScan();award()}
   else {render();game.resetPins()}
 }
}
function modal(mode,title,ico,html,width=600){
 stop();if(cleanup){cleanup();cleanup=null}content.onclick=null;dialogMode=mode;panel.style.width=width+'px';
 $('dlgtitle').innerHTML=icon(ico)+title;content.innerHTML=html;
 if(!panel.open)panel.showModal();content.scrollTop=0;
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===(mode==='map'?2:mode==='lab'?3:0)));
 putThumbs()
}
panel.addEventListener('cancel',e=>{e.preventDefault();close()});
panel.onclick=e=>{if(e.target===panel)close()};
function refresh(){
 $('points').textContent=sum();let b=document.querySelector('[data-act=log]');b.title='探險紀錄 · '+sum()+' / 33 顆星';b.setAttribute('aria-label',b.title);
 [...$('list').children].forEach((p,i)=>{p.classList.toggle('active',i===cur);p.classList.toggle('done',count(i)===3);p.setAttribute('aria-pressed',i===cur);p.title=bodies[i].name+' · '+count(i)+' / 3'})
}
function earn(id){if(score[id])return false;score[id]=true;try{localStorage.setItem(key,JSON.stringify(score))}catch{}refresh();return true}
function sparkle(el){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let r=el.getBoundingClientRect(),o=panel.open?panel:$('celebrate'),base=o.getBoundingClientRect();
 for(let i=0;i<23;i++){
  let v=document.createElement('span');v.style.cssText='position:absolute;pointer-events:none;z-index:12;left:'+(r.left+r.width/2-base.left)+'px;top:'+(r.top-base.top+12)+'px;font-size:'+(9+Math.random()*15)+'px;color:'+['#ffdb6a','#a9fbec','#fff'][i%3];
  v.textContent='✦';o.append(v);let a=i/23*6.283,k=45+Math.random()*130;
  v.animate([{transform:'scale(.2)'},{opacity:1,offset:.2},{transform:'translate('+k*Math.sin(a)+'px,'+(k*Math.cos(a)-24)+'px) rotate(135deg)',opacity:0}],{duration:600+Math.random()*450,easing:'ease-out'}).onfinish=()=>v.remove()
 }
}
function controls(){
 const spin=document.querySelector('[data-act=spin]');spin.innerHTML=icon(game.spinning?'pause':'play');spin.setAttribute('aria-label',spin.title=game.spinning?'暫停自轉':'繼續自轉');
 const audio=document.querySelector('[data-act=sound]');audio.innerHTML=icon(sound?'sound':'mute');audio.setAttribute('aria-label',audio.title=sound?'關閉遊戲音效':'開啟遊戲音效');
}
bodies.forEach((b,i)=>{let el=document.createElement('button');el.dataset.go=i;el.className='planet';el.innerHTML='<div class="thumb"></div>'+b.name;el.firstChild.append(thumbs[i]);$('list').append(el)});
function center(){
 let l=$('list'),s=l.children[cur];
 l.scrollTo({left:s.offsetLeft-l.offsetLeft+s.offsetWidth/2-l.clientWidth/2,behavior:'instant'})
}
function starRow(i,n=3,mini=false){return '<span class="'+(mini?'starsmall':'scanRow')+'">'+Array.from({length:n},(_,j)=>'<span class="'+(score[i+'-'+j]?'earned':'')+'">'+icon('star')+'</span>').join('')+'</span>'}
function render(animate=false){
 let b=bodies[cur],p=count(cur),next=nextBody();
 $('copy').innerHTML='<div class="'+(animate?'fresh':'')+'"><div class="eyebrow"><span>'+b.en+'</span>'+b.type+'</div><h1>'+b.name+tool('read','sound','朗讀介紹')+'</h1>'+
 (scan?'<p>點選發光的訊號，破解三道科學謎題。找不到訊號時，試著轉動'+b.name+'。</p>'+starRow(cur):
 '<p>'+b.intro+'</p>')+
 '<div class="actions">'+(scan?button('locate','定位訊號','scope')+button('leave','結束探測',null,'secondary'):button('start',p===3?'再次挑戰':p?'繼續探測':'開始探測','scope')+button('book','星球圖鑑','book','secondary'))+'</div></div>';
 $('signals').hidden=!scan;
 if(scan){
  $('signals').innerHTML=b.quiz.map((q,i)=>'<button class="pin" data-pin="'+i+'" data-done="'+(sessionDone.has(i)?'yes':'no')+'" aria-label="探測訊號 '+(i+1)+'" hidden>'+(i+1)+'</button>').join('');
 }
 $('tip').innerHTML=scan?icon('scope')+'<strong>尋找訊號  '+sessionDone.size+' / 3</strong>':icon('mouse')+'拖曳旋轉　·　滾輪縮放';
 refresh();controls()
}
function endScan(){scan=false;game.setScan(false);sessionDone.clear();render()}
function start(){
 if(game.flying)return;close();scan=true;sessionDone.clear();if(count(cur)<3)for(let i=0;i<3;i++)if(score[cur+'-'+i])sessionDone.add(i);
 game.setScan(true);render();effect('pin')
}
function go(k){
 if(game.flying)return;close();k=(k+10)%10;if(k===cur){endScan();game.reset();return}
 scan=false;$('signals').hidden=true;sessionDone.clear();effect('fly');
 game.fly(k,()=>{cur=k;render(true);center()})
}
$('moonJump').onclick=()=>go(4);
function ask(n){
 let b=bodies[cur],q=buildLesson(b).questions[n],fact=b.facts[q.hintIndex];
 modal('quiz',b.name+'探測任務','scope','<div class="hrow"><span class="minor">訊號 '+(n+1)+'　／　3</span>'+tool('readQ','sound','朗讀問題與選項')+'</div><h3>'+q.stem+'</h3><div class="options">'+q.choices.map(c=>'<button data-choice="'+c.id+'" class="secondary choice"><span>'+c.id+'</span>'+c.text+'</button>').join('')+'</div><div id="feedback" aria-live="polite"></div><div id="qa">'+button('hint','查看線索','book','smallbtn')+'</div>');
 let done=false;
 const hint=()=>{$('feedback').innerHTML='<p class="explain no"><strong>'+fact.title+'</strong><br>'+fact.text+'</p>';$('qa').innerHTML='<div style="margin-top:12px">'+button('readHint','朗讀線索','sound','smallbtn')+'</div>';content.scrollTop=content.scrollHeight};
 content.onclick=e=>{
  let a=e.target.closest('button');if(!a)return;let {act,choice}=a.dataset;
  if(act==='hint')hint();
  if(act==='readHint')speak(fact.text);
  if(act==='readQ')speak(q.stem+q.choices.map((v,j)=>'選項'+(j+1)+'，'+v.text+'。').join(''));
  if(act==='explain')speak(q.explanation);
  if(act==='continue'){close();return}
  if(!choice||done)return;stop();
  if(!grade(q,choice)){
   a.classList.add('wrong');a.disabled=true;effect('fail');$('feedback').innerHTML='<p class="explain no"><strong>再想一想！</strong> '+fact.text+'</p>';
   $('qa').innerHTML='<div style="margin-top:12px">'+button('readHint','朗讀提示','sound','smallbtn')+'</div>';return
  }
  done=true;dialogMode='solved';sessionDone.add(n);let fresh=earn(cur+'-'+n);
  a.classList.add('correct');a.append(' ✓');content.querySelectorAll('.choice').forEach(x=>x.disabled=true);effect('win');
  $('feedback').innerHTML='<p class="explain"><strong>'+(fresh?'答對了！獲得 1 顆星。':'答對了！')+'</strong> '+q.explanation+'</p>';
  $('qa').innerHTML='<div class="actions">'+button('continue',sessionDone.size===3?'領取徽章':'繼續探測',sessionDone.size===3?'medal':'scope')+tool('explain','sound','朗讀解說')+'</div>';
  content.scrollTop=content.scrollHeight;sparkle(a)
 };
}
function award(){
 let i=nextBody();modal('badge','探測完成','medal','<div class="center"><div class="bigaward">'+tiny(cur)+'</div><h3 class="gold">'+bodies[cur].name+'探險家</h3><p>'+bodies[cur].tag+'　·　3 / 3 顆星</p><p class="minor">已取得 '+bodies.filter((b,j)=>count(j)===3).length+' / 10 枚天體徽章</p></div><div class="actions" style="justify-content:center">'+(sum()===33?button('log','查看總成績','star'):sum()>=30&&bodies.every((b,j)=>count(j)===3)?button('lab','挑戰實驗室','lab'):'<button class="primary" data-go="'+i+'">'+icon('rocket')+'飛往'+bodies[i].name+'</button>')+button('close','留在這裡',null,'secondary')+'</div>',470);sparkle(content.querySelector('.bigaward'))
}
// Guided chapter playback adapted from VisualLearning.Skill. See CREDITS.txt.
function book(){
 const b=bodies[cur],i=cur;
 const stat=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>';
 modal('book',b.name+'圖鑑','book','<div class="guide">'+tiny(i)+'<div><div class="eyebrow">'+b.type+'</div><h3>'+b.tag+'</h3></div></div><div class="stats">'+
 stat('平均直徑',b.diameter.toLocaleString('en-US')+' 公里')+stat(i===0?'光球溫度':i>5?'氣溫（1 巴）':i===4?'日夜溫差範圍':'平均溫度',b.temp)+stat('重力加速度',b.g+' m/s²')+stat('自轉週期',b.day)+stat('公轉週期',b.year)+stat(i===0?'陽光抵達地球':i===4?'離地球平均距離':'離太陽平均距離',i===0?'約 8 分 20 秒':i===4?'384,400 公里':b.au+' AU')+'</div>'+
 '<div class="chapters">'+b.facts.map((_,j)=>'<button data-chapter="'+j+'">第 '+(j+1)+' 節</button>').join('')+'</div><div class="fact"><div class="hrow"><h3 id="factTitle"></h3>'+tool('listen','sound','朗讀這一節')+'</div><p id="factText"></p></div>'+
 '<div class="bar"><input id="scrub" aria-label="解說進度" type="range" min="0" step=".05"></div><div class="hrow"><button class="smallbtn" id="play" data-act="play"></button><span class="minor" id="time"></span>'+button('nextBeat','下一節',null,'smallbtn')+'</div>'+
 '<div class="note"><p>1 AU 約為 1.496 億公里。'+(i>5?'這顆巨行星沒有可站立的固體表面，溫度及重力取大氣壓約 1 巴處的代表值。':'自轉週期以遠方恆星作為參考。')+'</p><a target="_blank" rel="noopener" href="'+b.source+'">NASA 天體資料</a></div><div class="actions">'+button('start','開始探測','scope')+button('lab','動手實驗','lab','secondary')+'</div>',630);
 const EPS=.001,BEATS=[];let TOTAL=0;
 for(let f of b.facts){const t0=TOTAL;TOTAL+=Math.max(16,Math.ceil(f.text.length/3.6)+2);BEATS.push({...f,t0,t1:TOTAL,pause:true})}
 const beatAt=tt=>{let j=0;while(j<BEATS.length-1&&tt>=BEATS[j].t1)j++;return j};
 let t=0,last=null,playing=false,skipPause=-1,show=-1,frame;
 function setPlaying(p){playing=p;if(p){if(t>=TOTAL-2*EPS)t=0;let j=beatAt(t);if(t>=BEATS[j].t1-2*EPS)skipPause=j} $('play').innerHTML=icon(p?'pause':'play')+(p?'暫停解說':t>=TOTAL-.01?'再聽一次':'播放解說')}
 function seek(tt,p){stop();t=Math.max(0,Math.min(TOTAL-EPS,tt));skipPause=-1;setPlaying(!!p);paint();if(p)speak(BEATS[beatAt(t)].text)}
 function paint(){let j=beatAt(t),b=BEATS[j];if(j!==show){show=j;$('factTitle').textContent=b.title;$('factText').textContent=b.text;[...content.querySelectorAll('[data-chapter]')].forEach((x,k)=>x.classList.toggle('active',j===k));content.querySelector('[data-act=nextBeat]').textContent=j===3?'第一節':'下一節'}
  $('scrub').value=t;const f=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');$('time').textContent=f(t+EPS)+' / '+f(TOTAL)}
 function tick(now){const dt=last==null?0:Math.min(.1,(now-last)/1000);last=now;
  if(playing){const j=beatAt(t),b=BEATS[j];let nt=t+dt;if(j!==skipPause&&b.pause&&nt>=b.t1-EPS){nt=b.t1-EPS;t=nt;setPlaying(false)}
   if(nt>=TOTAL-EPS){nt=TOTAL-EPS;setPlaying(false)}
   if(beatAt(nt)!==j){skipPause=-1;speak(BEATS[beatAt(nt)].text)}t=nt;paint()}
  frame=requestAnimationFrame(tick)}
 $('scrub').max=TOTAL;$('scrub').oninput=e=>seek(+e.target.value,false);seek(0,false);tick(performance.now());
 content.onclick=e=>{let b=e.target.closest('button');if(!b)return;let {act,chapter}=b.dataset;
  if(chapter!=null)seek(BEATS[+chapter].t0,false);
  if(act==='nextBeat')seek(BEATS[(beatAt(t)+1)%4].t0,playing);
  if(act==='listen'){if(playing){stop();setPlaying(false)}else speak(BEATS[show].text)}
  if(act==='play'){if(playing){stop();setPlaying(false)}else{if(t>BEATS[show].t1-.02)seek(BEATS[(show+1)%4].t0,true);else seek(BEATS[show].t0,true)}}
 };
 cleanup=()=>cancelAnimationFrame(frame)
}
function lab(tab=cur===4?1:0){
 modal('lab','太空實驗室','lab','<div id="labRoot"></div><div class="note" id="labstars" role="status"></div>',806);
 let show=(msg='')=>{$('labstars').innerHTML='<div class="minor">'+(msg?'<strong class="gold">'+msg+'</strong>　':'')+'實驗之星　'+labnames.map((n,i)=>'<span class="'+(score['lab'+i]?'earned':'')+'">'+(score['lab'+i]?'★':'☆')+n+'</span>').join('　')+'</div>'};show();
 cleanup=runLab($('labRoot'),tab,i=>{let win=earn('lab'+i);effect('win');show(win?'獲得 1 顆星！':'挑戰成功！');sparkle($('dlgtitle'))},speak)
}
function map(){modal('map','太陽系航行圖','orbit','<div id="mapRoot"></div>',996);cleanup=openOrrery($('mapRoot'),go)}
let pilotCleanup=null,atControls=false;
function pilot(){
 if(game.flying||atControls)return;
 close();endScan();game.pilot(true);
 const el=$('flightRoot');el.hidden=false;$('game').classList.add('inFlight');atControls=true;
 const exit=()=>{
  if(!atControls)return;
  atControls=false;stop();if(pilotCleanup)pilotCleanup();pilotCleanup=null;
  el.hidden=true;el.replaceChildren();$('game').classList.remove('inFlight');game.pilot(false);render();center();
 };
 try{pilotCleanup=window.flyMission(el,bodies[cur],cur,i=>{earn('pilot'+i);effect('win')},exit,speak)}
 catch(e){exit();toast('無法啟動飛行，請先試試實驗室。');console.warn(e)}
}
function log(){
 let total=sum(),badges=bodies.filter((_,i)=>count(i)===3).length;
 modal('log','探險紀錄','medal','<div class="hrow"><h3>'+(total===33?'太陽系探險大師！':badges>=5?'星際領航員':badges?'星球探險家':'見習太空人')+'</h3><span class="gold">'+icon('star')+' '+total+' / 33</span></div><p>已取得 '+badges+' / 10 枚天體徽章。每站找到三個訊號並答對問題，就能獲得徽章。</p>'+
 '<div class="loggrid">'+bodies.map((b,i)=>'<button class="logtile '+(count(i)===3?'done':'')+'" data-go="'+i+'">'+tiny(i)+b.name+starRow(i,3,true)+'<span class="wings '+(score['pilot'+i]?'passed':'')+'">'+(score['pilot'+i]?'✓ 已飛行':'待飛行')+'</span></button>').join('')+'</div><div class="hrow"><span class="minor">飛行徽章　'+bodies.filter((_,j)=>score['pilot'+j]).length+' / 10</span>'+button('pilot','飛向'+bodies[cur].name,'rocket','smallbtn')+'</div><h3>實驗之星</h3><div class="lablinks">'+labnames.map((n,i)=>'<button class="smallbtn" data-lab="'+i+'"><span class="'+(score['lab'+i]?'gold':'minor')+'">'+icon('star')+'</span>'+n+'</button>').join('')+'</div><div class="note"><p>進度儲存在這台裝置的瀏覽器。清除網站資料或結束無痕視窗可能會遺失進度。</p></div><div class="actions">'+button('sources','操作與來源','help','smallbtn')+button('resetProgress','重新開始',null,'smallbtn')+'</div>',660)
}
function sources(){
 modal('info','飛行手冊','help','<h3>先從地球出發</h3><p>拖曳星球改變觀察角度，雙指張合或滾動滑鼠滾輪就能縮放。也能用方向鍵旋轉，按 ＋ 或 － 調整遠近。</p><h3>駕駛探測船</h3><p>選擇想去的天體，按「太空飛行」，操控探測船穿越五道光環。完成旅程可收集該天體的飛行徽章。飛行是操作遊戲，想研究真實的軌道速度可以進入「實驗室」。</p><h3>收集 33 顆星</h3><p>按「開始探測」，點選星球上發光的數字。答錯可以看線索再試。找不到訊號時按「定位訊號」。在每個天體取得 3 顆星，再完成三個實驗，就能成為太陽系探險大師。</p><h3>看懂這個模型</h3><p>這是依天體貼圖製作的 3D 示意。為了容易觀察，天體大小、間距、自轉速度、光照方向和飛行時間皆經調整。畫面中的人造衛星為裝飾，訊號是任務位置。月球與星圖呈現教學位置，沒有對應即時天象。</p><p>點星球名稱旁的喇叭能朗讀文字。語音來自裝置的中文語音服務，右上方音量鍵用來切換遊戲音效。</p><div class="note"><p>科學資料與延伸閱讀</p>'+
 bodies.map(b=>'<a href="'+b.source+'" target="_blank" rel="noopener">NASA '+b.name+'</a>').join('')+
 '<a href="https://ssd.jpl.nasa.gov/planets/phys_par.html" target="_blank" rel="noopener">JPL 行星參數</a><a href="https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/" target="_blank" rel="noopener">NASA 溫度</a><a href="https://science.nasa.gov/moon/moon-phases/" target="_blank" rel="noopener">NASA 月相</a><a href="https://science.nasa.gov/learn/basics-of-space-flight/chapter3-4/" target="_blank" rel="noopener">NASA 軌道力學</a></div>'+
 '<div class="note"><p>地球、雲層、燈光、海陸及月球貼圖取自 <a href="https://github.com/mrdoob/three.js/tree/r160/examples/textures/planets" target="_blank" rel="noopener">Three.js r160</a>。水星 © NASA / Johns Hopkins University Applied Physics Laboratory。太陽、金星、木星、土星、天王星與海王星貼圖由 <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a> 提供，縮圖並調色。銀河背景為 John Colosimo / ESO 的 <a href="https://www.eso.org/public/images/colosimo-130705-012/" target="_blank" rel="noopener">Milky Way</a>，已裁切及調色。以上後兩組採 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>。火星影像源自 ESA/DLR/FU Berlin/G. Michael，已縮圖轉檔，圖像沿用 <a href="https://creativecommons.org/licenses/by-sa/3.0/igo/" target="_blank" rel="noopener">CC BY-SA 3.0 IGO</a>。土星環為程式繪製。</p><p>3D 引擎 <a href="THREE-LICENSE.txt" target="_blank">Three.js</a>，互動導覽與單選評分改編自 <a href="CREDITS.txt" target="_blank">VisualLearning.Skill 及 OpenMAIC</a>。</p></div>',690)
}
const actions={
 deep:()=>{close();if(scan)endScan();window.openDeepSpace?.()},
 home:()=>go(3),explore:()=>{if(scan)endScan();game.reset();toast('拖曳星球旋轉，點下方的天體出發。')},prev:()=>go(cur-1),next:()=>go(cur+1),
 close,start,leave:endScan,book,log,sources,lab:()=>lab(),map,pilot,locate:()=>{game.resetPins();toast('訊號已移到正面，點選發光的數字。')},
 read:()=>speaking?stop():speak(bodies[cur].name+'。'+(scan?'點選發光的數字，破解三道科學謎題。':bodies[cur].intro)),
 in:()=>game.adjust(1.23),out:()=>game.adjust(1/1.23),reset:()=>{game.reset();if(scan)game.resetPins()},
 spin:()=>{game.toggle();controls();if(scan)toast('探測期間自轉暫停，你可以拖曳星球。')},
 sound:()=>{sound=!sound;try{localStorage.setItem('orbit-sound',sound?'on':'off')}catch{}if(!sound)stop();controls();toast(sound?'已開啟音效':'已關閉音效')},
 full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('此瀏覽器不支援全螢幕，可試著橫放手機。')}},
 resetProgress:()=>modal('reset','重新開始','reset','<p>要清除這台裝置上的全部星星和徽章嗎？清除後無法復原。</p><div class="actions">'+button('log','保留紀錄')+button('confirmReset','清除進度',null,'secondary')+'</div>',450),
 confirmReset:()=>{score={};try{localStorage.removeItem(key)}catch{}close();endScan();go(3);toast('從地球重新出發！')}
};
document.addEventListener('click',e=>{
 if(atControls||document.body?.classList?.contains('deep-open'))return;
 const el=e.target.closest('button');if(!el||el.disabled)return;
 const {act,go:to,pin,lab:index}=el.dataset;
 if(game.flying && !['sound','full'].includes(act))return;
 if(to!=null)return go(+to);
 if(pin!=null){effect('pin');return ask(+pin)}
 if(index!=null)return lab(+index);
 if(!Object.hasOwn(actions,act))return;
 if(act!=='sound'&&act!=='start')effect();
 actions[act]()
});
document.addEventListener('keydown',e=>{
 if(atControls||document.body?.classList?.contains('deep-open')||panel.open||game.flying||e.altKey||e.ctrlKey||e.metaKey)return;
 const key=e.key,dirs={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
 if(dirs[key]){e.preventDefault();game.nudge(...dirs[key])}
 if(key==='='||key==='+')actions.in();if(key==='-')actions.out();if(key==='Escape'&&scan)endScan();
 if(scan&&['1','2','3'].includes(key)&&!sessionDone.has(+key-1))ask(+key-1)
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
addEventListener('resize',center);
if('speechSynthesis'in window)speechSynthesis.getVoices();
render();center();
})();

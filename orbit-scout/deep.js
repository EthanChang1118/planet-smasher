(() => {
 'use strict';
 const bodies=window.deepBodies,root=document.getElementById('deepRoot'),key='orbit-scout.deep.v1';
 const total=bodies.reduce((v,d)=>v+d.quiz.length,0);
 let progress={},dest=0,renderer=null,active=false,showLabels=false,chapter=0,quizIndex=0,finished=false,failed=new Set(),speed=1;
 let speaking=false,voiceSerial=0;
 const $=id=>document.getElementById(id),d=()=>bodies[dest],qkey=(i,j)=>bodies[i].id+'-'+j;
 function load(){try{let p=JSON.parse(localStorage.getItem(key)||'{}');progress=p&&typeof p==='object'?p:{}}catch{progress={}}}load();
 const count=i=>bodies[i].quiz.filter((q,j)=>progress[qkey(i,j)]===true).length;
 const score=()=>bodies.reduce((v,b,i)=>v+count(i),0);
 const starRow=i=>'★'.repeat(count(i))+'☆'.repeat(bodies[i].quiz.length-count(i));
 function mark(i,j){progress[qkey(i,j)]=true;try{localStorage.setItem(key,JSON.stringify(progress))}catch{}refresh()}
 function stopVoice(){voiceSerial++;speaking=false;try{speechSynthesis.cancel()}catch{}}
 function say(t){
   if(speaking){stopVoice();return}
   stopVoice();if(!('speechSynthesis'in window)){return}
   try{let u=new SpeechSynthesisUtterance(t.replace(/M87/g,'M 八七').replace(/M51/g,'M 五一').replace(/M31/g,'M 三一').replace(/A\*/g,'A 星'));u.lang='zh-TW';let vs=speechSynthesis.getVoices();let v=vs.find(x=>/zh[-_]TW/i.test(x.lang))||vs.find(x=>/^zh/i.test(x.lang));if(v)u.voice=v;u.rate=.92;let token=voiceSerial;speaking=true;u.onend=u.onerror=()=>{if(token===voiceSerial)speaking=false};speechSynthesis.speak(u)}catch{speaking=false}
 }
 const btn=(act,txt,cls='smallbtn',other='')=>'<button type="button" class="'+cls+'" data-deep="'+act+'" '+other+'>'+txt+'</button>';
 // Small generated previews of the five distinct models.
 function mini(canvas,b){
   let c=canvas.getContext('2d');canvas.width=canvas.height=100;c.fillStyle='#030712';c.fillRect(0,0,100,100);c.save();c.translate(50,50);c.rotate(b.kind==='spiral'?-.42:-.22);
   const glow=c.createRadialGradient(0,0,0,0,0,40);glow.addColorStop(0,b.kind==='hole'?'#ffb15c99':'#fff0c677');glow.addColorStop(.45,'#a4bfef30');glow.addColorStop(1,'#0000');c.fillStyle=glow;c.fillRect(-50,-50,100,100);
   let seed=1873;const r=()=>((seed=seed*16807%2147483647)/2147483647);
   if(b.kind==='hole'){
     for(let i=0;i<18;i++){c.strokeStyle='rgba(255,'+(194-i*5)+',58,'+(.6-i*.028)+')';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,16+i*1.6,6+i*.47,0,0,Math.PI*2);c.stroke()}
     c.fillStyle='#000';c.beginPath();c.arc(0,0,17,0,7);c.fill();c.strokeStyle='#ffc571';c.lineWidth=4;c.beginPath();c.arc(0,0,17,Math.PI,Math.PI*2);c.stroke();c.beginPath();c.ellipse(0,0,40,11,0,0,Math.PI);c.stroke();
   }else{
     for(let i=0;i<1800;i++){let x,y,t=r(),a=r()*Math.PI*2;
       if(b.kind==='elliptical'){let k=Math.pow(t,1.85)*40;x=Math.cos(a)*k;y=Math.sin(a)*k*.72}
       else{let k=Math.pow(t,.8)*40,arms=b.kind==='barred'?4:2;a=(Math.floor(r()*arms)/arms)*6.283+Math.log(.13+k/40)*3.1+(r()-.5)*.64;x=Math.cos(a)*k;y=Math.sin(a)*k*(b.kind==='spiral'?.49:.69)}
       c.fillStyle=t<.27?'rgba(255,225,170,.54)':'rgba(150,190,255,.52)';c.fillRect(x,y,1.2,1.2)
     }
     if(b.kind==='whirlpool'){c.fillStyle='#ffce8c';c.beginPath();c.arc(29,-24,5,0,7);c.fill()}
     if(b.kind==='elliptical'){c.strokeStyle='#9cbcff';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(31,-26);c.stroke()}
   }c.restore()
 }
 function drawSky(){
   let el=$('deepSky');if(!el)return;let w=el.clientWidth,h=el.clientHeight;el.width=w;el.height=h;
   let c=el.getContext('2d'),seed=23881;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let i=0;i<Math.min(800,w*h/950);i++){let x=rnd()*w,y=rnd()*h,r=.32+Math.pow(rnd(),6)*1.4;c.fillStyle='rgba(193,216,251,'+(.23+rnd()*.64)+')';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 }
 function refresh(){
   if(!active)return;
   $('deepScore').textContent='★ '+score()+' / '+total;
   $('deepScore').setAttribute('aria-label','深空探險紀錄 '+score()+' / '+total+' 顆星');
   root.querySelectorAll('[data-dest]').forEach(el=>{let i=Number(el.dataset.dest);el.classList.toggle('active',i===dest);el.classList.toggle('done',count(i)===bodies[i].quiz.length);el.setAttribute('aria-pressed',String(i===dest));el.querySelector('small').textContent=count(i)===bodies[i].quiz.length?'✓ 已完成':count(i)+' / '+bodies[i].quiz.length+' 顆星'});
   $('deepStatus').innerHTML='<b>'+starRow(dest)+'</b>　'+(count(dest)===d().quiz.length?'已獲得深空徽章':'探測任務 '+count(dest)+' / '+d().quiz.length);
 }
 function render(){
   const b=d();
   $('deepCopy').innerHTML='<div class="deepKicker">'+b.en+'　·　'+b.type+'</div><div class="deepTitle"><h1>'+b.name+'</h1>'+btn('read','♪','deepRead','aria-label="朗讀介紹" title="朗讀介紹"')+'</div><p class="deepIntro">'+b.intro+'</p><div class="deepMetrics"><div><small>'+(b.dist?'與地球的距離':'太陽系所在位置')+'</small><strong>'+b.distText+'</strong></div><div><small>'+b.metricLabel+'</small><strong>'+b.metric+'</strong></div></div><div class="deepActions">'+btn('quiz',count(dest)===b.quiz.length?'再次挑戰':count(dest)?'繼續探測':'開始探測','primary')+btn('book','知識圖鑑','secondary')+btn('labels',showLabels?'隱藏標記':'找找看','secondary','id="deepFind"')+'</div><div class="deepStatus" id="deepStatus"></div>';
   $('deepLabels').innerHTML=b.markers.map((m,i)=>'<span class="deepMarker" data-m="'+i+'">'+m[0]+'</span>').join('');
   $('deepLabels').hidden=!showLabels;renderer.labels(showLabels);renderer.select(b);refresh();
   const a=root.querySelector('[data-dest="'+dest+'"]');a?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 }
 function select(i){if(!Number.isInteger(i)||i<0||i>=bodies.length)return;closeDialog();stopVoice();chapter=0;quizIndex=0;finished=false;dest=i;render()}
 function open(){
   if(active)return;
   load();active=true;dest=0;chapter=0;showLabels=false;root.hidden=false;document.body.classList.add('deep-open');$('game').inert=true;
   root.innerHTML='<canvas class="deepSky" id="deepSky" aria-hidden="true"></canvas><div class="deepHeader"><div class="deepBrand"><button class="deepBack" data-deep="back" aria-label="返回太陽系">‹ <span>太陽系</span></button><div><b>深空探索</b><small>ORBIT SCOUT</small></div></div><div class="deepHeaderRight">'+btn('distance','光年地圖','deepTop')+btn('log','★ 0 / '+total,'deepTop deepScore','id="deepScore"')+'</div></div><div class="deepMain"><section class="deepCopy" id="deepCopy"></section><section class="deepStage" id="deepStage" aria-label="拖曳旋轉與雙指縮放深空模型"><div class="deepLabels" id="deepLabels" hidden></div><div id="deepModelLabel" class="deepModelLabel">3D 科學示意模型</div><div class="deepTools">'+btn('zoomIn','＋','','aria-label="放大"')+btn('zoomOut','−','','aria-label="縮小"')+btn('reset','↺','','aria-label="重設視角"')+btn('spin','Ⅱ','','id="deepSpin" aria-label="暫停轉動"')+'</div><span class="deepSceneTip">拖曳旋轉 · 雙指或滾輪縮放</span></section></div><div class="deepDock" id="deepDock" aria-label="選擇深空目的地"></div><dialog class="deepDialog" id="deepDialog" aria-labelledby="deepDlgTitle"><div class="sheet"><div class="hd"><h2 id="deepDlgTitle"></h2>'+btn('close','×','round','aria-label="關閉"')+'</div><div id="deepDialogBody" class="deepDialogBody"></div></div></dialog>';
   $('deepDock').innerHTML=bodies.map((b,i)=>'<button class="deepStop" data-dest="'+i+'"><canvas class="deepMini" aria-hidden="true"></canvas><span>'+b.name+'<small></small></span></button>').join('');
   root.querySelectorAll('.deepMini').forEach((c,i)=>mini(c,bodies[i]));
   $('deepDialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
   $('deepDialog').addEventListener('click',e=>{if(e.target===$('deepDialog'))closeDialog()});
   renderer=createDeepRenderer($('deepStage'),$('deepLabels'),soft=>{$('deepModelLabel').textContent=soft?'相容模式 · 科學示意':'3D 科學示意模型'});
   $('deepSpin').textContent=renderer.spinning?'Ⅱ':'▶';$('deepSpin').setAttribute('aria-label',renderer.spinning?'暫停轉動':'繼續轉動');
   drawSky();render();window.addEventListener('resize',drawSky);
 }
 function close(){
   if(!active)return;closeDialog();stopVoice();renderer?.dispose();renderer=null;window.removeEventListener('resize',drawSky);root.replaceChildren();root.hidden=true;active=false;$('game').inert=false;document.body.classList.remove('deep-open');document.querySelector('#game nav [data-act="deep"]')?.focus({preventScroll:true})
 }
 function closeDialog(){stopVoice();const panel=$('deepDialog');if(panel?.open)panel.close()}
 function modal(title,content){const panel=$('deepDialog');stopVoice();$('deepDlgTitle').textContent=title;$('deepDialogBody').innerHTML=content;if(!panel.open)panel.showModal();$('deepDialogBody').scrollTop=0}
 function book(){
   const b=d(),f=b.facts[chapter];
   modal(b.name+' · 知識圖鑑','<div class="deepKicker">'+b.type+'</div><div class="deepChapters">'+b.facts.map((_,i)=>btn('chapter','第 '+(i+1)+' 節',i===chapter?'active':'','data-ch="'+i+'"')).join('')+'</div><div class="deepFact"><h3>'+f[0]+'</h3><p>'+f[1]+'</p></div><div class="deepActions">'+btn('listen','朗讀這一節','secondary')+btn('nextChapter',chapter===b.facts.length-1?'回到第一節':'下一節','secondary')+btn('quiz','開始探測','primary')+'</div><p class="deepNote">3D 模型用於比較結構，沒有依真實比例呈現。星星、氣體和塵埃的分布、視角、明暗和動畫速度為教學示意；黑洞亮弧是近似的重力透鏡效果。</p><div class="deepSources">'+b.sources.map(s=>'<a href="'+s[1]+'" target="_blank" rel="noopener noreferrer">'+s[0]+' ↗</a>').join('')+'</div>')
 }
 function beginQuiz(){let j=d().quiz.findIndex((q,i)=>!progress[qkey(dest,i)]);quizIndex=j<0?0:j;finished=false;failed=new Set();quiz()}
 function quiz(){
   let b=d(),q=b.quiz[quizIndex];
   modal(b.name+' · 探測任務','<div class="deepQuizProgress">訊號 '+(quizIndex+1)+' / '+b.quiz.length+'　·　'+starRow(dest)+'</div><h3>'+q[0]+'</h3><div class="deepChoices">'+q[1].map((s,i)=>btn('answer','<span>'+String.fromCharCode(65+i)+'</span>'+s,'','data-choice="'+i+'"')).join('')+'</div><div id="deepFeedback" aria-live="polite"></div><div class="deepActions" id="deepQuizActions">'+btn('hint','查看線索','secondary')+btn('readQuiz','朗讀題目','smallbtn')+'</div>');
 }
 function hint(){
   let q=d().quiz[quizIndex],f=d().facts[q[3]];
   $('deepFeedback').innerHTML='<div class="deepFeedback"><strong>'+f[0]+'</strong><p>'+f[1]+'</p></div>'; $('deepDialogBody').scrollTop=$('deepDialogBody').scrollHeight
 }
 function answer(i){
   const q=d().quiz[quizIndex],choices=[...root.querySelectorAll('[data-choice]')];if(finished||failed.has(i)||!choices[i])return;stopVoice();
   if(i!==q[2]){failed.add(i);choices[i].classList.add('wrong');choices[i].disabled=true;hint();return}
   const fresh=!progress[qkey(dest,quizIndex)];finished=true;mark(dest,quizIndex);choices[i].classList.add('correct');choices.forEach(b=>b.disabled=true);
   $('deepFeedback').innerHTML='<div class="deepFeedback win"><strong>'+(fresh?'答對了！獲得一顆星。':'答對了！')+'</strong><p>'+q[4]+'</p></div>';
   $('deepQuizActions').innerHTML=btn('nextQuiz',quizIndex===d().quiz.length-1?'完成探測':'下一個訊號','primary')+btn('readAnswer','朗讀解說','secondary');
   $('deepDialogBody').scrollTop=$('deepDialogBody').scrollHeight
 }
 function nextQuiz(){
   if(!finished)return;
   if(quizIndex+1<d().quiz.length){quizIndex++;finished=false;failed=new Set();quiz();return}
   let next=d().quiz.findIndex((_,i)=>!progress[qkey(dest,i)]);if(next!==-1){quizIndex=next;finished=false;failed=new Set();quiz();return}
   modal('任務完成','<div class="deepQuizFinish"><strong>★★★★</strong><h3>'+d().name+'探險家</h3><p>你已破解四個知識訊號，獲得一枚深空徽章！</p><p>深空發現　'+score()+' / '+total+' 顆星</p></div><div class="deepActions" style="justify-content:center">'+btn('nextDest','飛往 '+bodies[(dest+1)%bodies.length].name,'primary')+btn('close','繼續觀察','secondary')+'</div>')
 }
 function log(){
   modal('深空探險紀錄','<h3>'+score()+' / '+total+' 顆知識之星</h3><p>'+bodies.filter((b,i)=>count(i)===b.quiz.length).length+' / '+bodies.length+' 枚深空徽章</p><div class="deepLog">'+bodies.map((b,i)=>btn('logDest',b.name+'<span>'+starRow(i)+'</span>','','data-to="'+i+'"')).join('')+'</div><p class="deepNote">深空與太陽系的紀錄分開儲存在這台裝置，不需要註冊。</p>')
 }
 function years(v){if(v>=1e8)return '約 '+Number((v/1e8).toFixed(2)).toLocaleString('zh-TW')+' 億年';if(v>=1e4)return '約 '+Number((v/1e4).toFixed(2)).toLocaleString('zh-TW')+' 萬年';return '約 '+Math.round(v).toLocaleString('zh-TW')+' 年'}
 function distance(){
   const list=bodies.filter(b=>b.dist);
   modal('光年地圖','<p>光年是距離單位。光在真空中一年大約跑 9.46 兆公里。選擇速度，看看從地球出發要花多少時間。</p><div class="deepDistanceSelect">'+[[1,'光速'],[.1,'光速的 10%'],[.01,'光速的 1%']].map(pair=>btn('speed',pair[1],pair[0]===speed?'smallbtn active':'smallbtn','data-speed="'+pair[0]+'"')).join('')+'</div><div class="deepDistance">'+list.map(b=>'<div class="deepDistanceItem"><strong>'+b.name+'</strong><strong style="color:#a8d9ff">'+years(b.dist/speed)+'</strong><div class="track"><i style="width:'+((Math.log10(b.dist)/Math.log10(54000000))*100).toFixed(1)+'%"></i></div><small>'+b.distText+'　·　光從那裡到地球約走了 '+years(b.dist).replace('約 ','')+'</small></div>').join('')+'</div><p class="deepNote">長條採對數比例，方便比較差距極大的距離。光速只作為比較基準；有質量的太空船不能達到光速。時間以地球參考系估算，假設全程固定速度，忽略加減速及相對論時間差。</p>')
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.dataset.dest!=null){select(+b.dataset.dest);return}
   switch(b.dataset.deep){
     case 'back':close();break;case 'close':closeDialog();break;
     case 'read':say(d().name+'。'+d().intro);break;
     case 'labels':showLabels=!showLabels;$('deepLabels').hidden=!showLabels;renderer.labels(showLabels);$('deepFind').textContent=showLabels?'隱藏標記':'找找看';break;
     case 'zoomIn':renderer.adjust(1.22);break;case 'zoomOut':renderer.adjust(1/1.22);break;
     case 'reset':renderer.reset();break;case 'spin':{let s=renderer.toggle();$('deepSpin').textContent=s?'Ⅱ':'▶';$('deepSpin').setAttribute('aria-label',s?'暫停轉動':'繼續轉動');break}
     case 'book':chapter=0;book();break;case 'chapter':chapter=+b.dataset.ch;book();break;
     case 'nextChapter':chapter=(chapter+1)%d().facts.length;book();break;case 'listen':say(d().facts[chapter].join('。'));break;
     case 'quiz':beginQuiz();break;case 'hint':hint();break;case 'answer':answer(+b.dataset.choice);break;
     case 'readQuiz':{let q=d().quiz[quizIndex];say(q[0]+q[1].map((s,i)=>'。選項 '+(i+1)+'，'+s).join(''));break}
     case 'readAnswer':say(d().quiz[quizIndex][4]);break;case 'nextQuiz':nextQuiz();break;case 'nextDest':select((dest+1)%bodies.length);break;
     case 'log':log();break;case 'logDest':select(+b.dataset.to);break;case 'distance':distance();break;case 'speed':speed=+b.dataset.speed;distance();break;
   }
 });
 document.addEventListener('keydown',e=>{
   if(!active||$('deepDialog')?.open)return;
   if(e.key==='Escape'){close();return}
   let dirs={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
   if(dirs[e.key]){e.preventDefault();renderer.move(...dirs[e.key])}
   if(e.key==='+'||e.key==='=')renderer.adjust(1.22);
   if(e.key==='-')renderer.adjust(1/1.22)
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stopVoice()});
 window.openDeepSpace=open;window.deepSpaceScore=()=>({score:score(),total});
})();

// Single narrator for both skies, the labs and flight. A session owns its callbacks.
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const synth=window.speechSynthesis;
 const supported=!!synth && typeof window.SpeechSynthesisUtterance==='function';
 function saved(k,fallback){try{return localStorage.getItem('orbit.voice.'+k)||fallback}catch{return fallback}}
 function persist(k,v){try{localStorage.setItem('orbit.voice.'+k,v)}catch{}}
 let rate=Number(saved('speed',1)),choice=saved('voice','auto'),voices=[],session=null,bannerTimer;
 if(![.82,1,1.12].includes(rate))rate=1;
 function score(v){
   const lang=(v.lang||'').toLowerCase().replace(/_/g,'-'),n=v.name||'';
   if(!/^(?:zh|cmn)(?:-|$)/.test(lang)||/yue|cantonese|廣東|粵語|方言|四川|东北|東北|hakka|客語/i.test(n+' '+lang)||/-(hk|mo)\b/.test(lang))return -1;
   let rank=/-tw\b/.test(lang)?100:/hant/.test(lang)?72:/-cn\b|hans/.test(lang)?42:25;
   if(/natural|premium|enhanced|neural|高品質|優質|自然/i.test(n))rank+=11;
   if(v.default)rank+=2;
   if(v.localService)rank+=2;
   return rank;
 }
 const id=v=>(v.voiceURI||v.name)+'|'+v.lang;
 const pick=()=>voices.find(v=>id(v)===choice)||voices[0];
 function refresh(){
   let all=[];try{all=synth?.getVoices?.()||[]}catch{}
   const unique=new Set();
   voices=all.filter(v=>{if(score(v)<0||unique.has(id(v)))return false;unique.add(id(v));return true}).sort((a,b)=>score(b)-score(a));
   const select=$('voiceList');if(!select)return;
   const option=(key,label)=>{const opt=document.createElement('option');opt.value=key;opt.textContent=label;select.append(opt)};
   select.replaceChildren();option('auto','自動選擇 · 優先台灣華語');
   for(const v of voices)option(id(v),v.name+'  ('+v.lang+')');
   select.value=voices.some(v=>id(v)===choice)?choice:'auto';
   const selected=pick();
   $('voiceSource').textContent=selected?'目前使用 '+selected.name+' · '+selected.lang+(selected.localService?'':' · 可能需要網路'):supported?'將請裝置使用台灣華語。若沒有聲音，請在系統設定加入中文語音。':'這個瀏覽器無法朗讀，仍可閱讀所有文字。';
   $('previewVoice').disabled=!supported;
   for(const b of document.querySelectorAll('[data-rate-choice]'))b.setAttribute('aria-pressed',String(+b.dataset.rateChoice===rate));
 }
 function alertVoice(message){
   const alert=$('voiceAlert');if(!alert)return;
   let host=document.querySelector('dialog[open] .sheet')||document.body;
   host.append(alert);alert.textContent=message;alert.hidden=false;
   clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>{alert.hidden=true;document.body.append(alert)},4100)
 }
 function paint(el,on){
   if(!el||!el.setAttribute)return;
   // Keep the icon and replace just the visible label of a text button.
   const label=Array.from(el.childNodes||[]).find(n=>n.nodeType===3&&n.textContent.trim());
   if(on){
     el.dataset.beforeVoice=el.getAttribute('aria-label')||el.textContent.trim()||'朗讀';
     el.setAttribute('aria-label','停止朗讀');el.classList.add('voicing');
     if(label){el.dataset.beforeLabel=label.textContent;label.textContent='停止朗讀'}
     else if(!el.querySelector('svg')){el.dataset.beforeText=el.textContent;el.textContent='停止朗讀'}
     el.title='停止朗讀';
   }else{
     el.classList.remove('voicing');if(el.dataset.beforeVoice){el.setAttribute('aria-label',el.dataset.beforeVoice);el.title=el.dataset.beforeVoice;delete el.dataset.beforeVoice}
     if(el.dataset.beforeLabel){if(label)label.textContent=el.dataset.beforeLabel;delete el.dataset.beforeLabel}
     if(el.dataset.beforeText){el.textContent=el.dataset.beforeText;delete el.dataset.beforeText}
   }
 }
 function finish(run,ok){
   if(!run||session!==run)return;
   session=null;clearTimeout(run.timer);paint(run.button,false);
   if(ok)run.ended?.();
 }
 function stop(){
   let old=session;if(!old)return;
   finish(old,false);try{synth.cancel()}catch{}
 }
 function read(text,button,ended,follow=false){
   if(!button)button=document.activeElement?.tagName==='BUTTON'?document.activeElement:null;
   if(!follow&&session&&((button&&session.button===button)||(!button&&session.text===text))){stop();return false}
   stop();
   if(!supported){alertVoice('瀏覽器不支援朗讀，可以看畫面上的文字。');return false}
   let phrases=window.orbitPhrases?window.orbitPhrases(text):[text];if(!phrases.length)return false;
   const run=session={button,text,phrases,k:0,ended,voice:pick(),timer:0,utterance:null};
   const failure=()=>{if(session!==run)return;stop();alertVoice('中文朗讀暫時無法播放。請到「聲音設定」切換語音或檢查裝置音量。')};
   function next(){
     if(run!==session)return;
     if(run.k>=phrases.length){finish(run,true);return}
     const part=phrases[run.k++];
     try{
       const u=run.utterance=new SpeechSynthesisUtterance(part);
       if(run.voice)u.voice=run.voice;
       u.lang=run.voice?.lang||'zh-TW';u.rate=rate;u.pitch=1;u.volume=1;
       u.onend=()=>{
         if(session!==run||run.utterance!==u)return;
         clearTimeout(run.timer);run.utterance=null;
         if(run.k===phrases.length)finish(run,true);
         else run.timer=setTimeout(next,/[。！？]$/.test(part)?165:65)
       };
       u.onerror=e=>{
         if(session!==run||run.utterance!==u)return;
         if(['canceled','interrupted'].includes(e.error))finish(run,false);else failure()
       };
       if(synth.paused)synth.resume();
       run.timer=setTimeout(failure,Math.max(24000,part.length*900/rate+8000));
       synth.speak(u);
     }catch{failure()}
   }
   paint(button,true);next();return true;
 }
 const panel=$('audioPanel');
 if(panel){
   $('voiceList').onchange=e=>{stop();choice=e.target.value;persist('voice',choice);refresh()};
   for(let btn of panel.querySelectorAll('[data-rate-choice]'))btn.onclick=()=>{stop();rate=+btn.dataset.rateChoice;persist('speed',String(rate));refresh()};
   $('previewVoice').onclick=()=>read('小小探險家，準備好了嗎？我們從地球出發，一起去看看銀河系吧！',$('previewVoice'));
   $('voiceClose').onclick=()=>panel.close();panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});
   panel.addEventListener('close',stop);
 }
 function open(){stop();refresh();if(panel&&!panel.open)panel.showModal()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 synth?.addEventListener?.('voiceschanged',refresh);refresh();
 window.orbitVoice={read,stop,open,get speaking(){return !!session}};
})();

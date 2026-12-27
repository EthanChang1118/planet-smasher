(() => {
 'use strict';
 const paths={
   earth:'<circle cx="12" cy="12" r="9.3"/><path d="M4 9h4l1.5 3L13 13v3l-2 2v3M8 4l3 3-1 2h3l2-2h4M21 13l-3-2-2 1-1.5 2 3 3v2"/>',
   galaxy:'<path d="M4 17C-1 10 7 1 15 3c7 2 5 10-1 11-4 1-6-4-2-5m8-2c5 7-3 16-11 14-7-2-5-10 1-11 4-1 6 4 2 5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
   settings:'<path d="M3 6h8m5 0h5M3 12h2m5 0h11M3 18h10m5 0h3"/><circle cx="13.5" cy="6" r="2.3"/><circle cx="7.5" cy="12" r="2.3"/><circle cx="15.5" cy="18" r="2.3"/>',
   wave:'<path stroke-width="2.1" d="M3 10v4m4.5-8v12M12 3v18m4.5-14v10m4.5-7v4"/>',
   info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.3v.3"/>',
   find:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
   orbit:'<circle cx="12" cy="12" r="9" stroke-dasharray="2 3"/><circle cx="12" cy="12" r="3.4"/><circle cx="18" cy="5.5" r="2.2" fill="currentColor"/>',
   rocket:'<path d="M8 16l-3-3 3-4c4-5 9-7 13-6 1 5-2 11-7 14l-3 2zM8 9l-4 .5L2 14l4-.5M15 16l-.5 4-4 2v-4M6 17l-3 4 4-2"/><circle cx="15" cy="9" r="2.1"/>',
   lab:'<path d="M8 3h8M10 3v7L4 19q-.6 2 2 2h12q2.5 0 2-2l-6-9V3M7 14q2-1 5 0t5 0M11 17h.25"/>',
   close:'<path d="M6 6l12 12M18 6 6 18"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',pause:'<path d="M9 5v14m6-14v14" stroke-width="3.6"/>',play:'<path fill="currentColor" d="M7 4v16l12-8z"/>',
   reset:'<path d="M3 11a9 9 0 1 1 3 7M3 5v6h6"/>',
   book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
   left:'<path d="m14.5 5-7 7 7 7"/>',right:'<path d="m9.5 5 7 7-7 7"/>',
   distance:'<path d="M3 6h18M3 3v6M21 3v6M3 14h18v6H3zM7 14v3m5-3v2m5-2v3"/>',
   clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2"/>',
   spark:'<path d="M11 2q.8 8.8 9 10-8.2 1.2-9 10Q9.8 13 2 12q7.8-1 9-10ZM19 2v5m-2.5-2.5h5"/>',
   star:'<path d="m12 2 3 6.6 7 1-5.1 5 .9 7-5.8-3.4-5.9 3.4 1-7-5.1-5 7-1Z" fill="currentColor" stroke-width="1.1"/>',
   sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
   full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
   hand:'<path d="M8 12V4a1.65 1.65 0 0 1 3.3 0v7-4a1.6 1.6 0 0 1 3.2 0v4-2.3a1.6 1.6 0 0 1 3.2 0V12v-1a1.6 1.6 0 0 1 3.2 0v4q0 7-7 7h-1q-3 0-5-2l-5-6a1.8 1.8 0 0 1 2-2.8L8 14z"/>',
 };
 const icon=key=>'<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg></i>';
 const id=s=>document.getElementById(s),top=document.querySelector('#bridge');
 const deep=()=>document.body.classList.contains('deep-open');
 function highlight(act){
   top.querySelectorAll('nav button').forEach(b=>{
     const selected=b.dataset.act===act;
     b.classList.toggle('active',selected);
     if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   });
 }
 function header(){
   if(!top)return;
   const ds=deep(),b=id('routeScore');
   highlight(ds?'deep':'explore');
   id('baseScore').hidden=ds;b.hidden=!ds;
   if(ds){const {score,total}=window.deepSpaceScore();b.innerHTML=icon('star')+'<b>'+score+'</b><span>/ '+total+'</span>';b.setAttribute('aria-label','深空探險紀錄 '+score+' / '+total+' 顆星')}
 }
 function stats(pairs){
   return '<div class="readings">'+pairs.map(([k,v,p])=>'<div>'+icon(p)+'<div><small>'+k+'</small><b>'+v+'</b></div></div>').join('')+'</div>';
 }
 function heading(b,ds){
   let label=ds?'data-deep="read"':'data-act="read"';
   return '<div class="kicker">'+icon(ds?'galaxy':'orbit')+'<span>'+b.type+'</span><em></em><span lang="en">'+b.en+'</span></div><div class="headline"><h1 class="'+(b.name.length>3?'long':b.name.length>2?'medium':'')+'">'+b.name+'</h1><button class="listen" '+label+' aria-label="朗讀介紹" title="朗讀介紹">'+icon('wave')+'<span>聽介紹</span></button></div>'
 }
 function setup(){
   document.querySelectorAll('[data-glyph]').forEach(e=>e.outerHTML=icon(e.dataset.glyph));
   for(const b of [...window.bodies,...window.deepBodies]){const g=window.guideCopy[b.id];if(g){b.intro=g.intro;b.hook=g.hook}}
   top.addEventListener('click',e=>{
     const btn=e.target.closest('button');if(!btn)return;
     const a=btn.dataset.act;
     if(btn.id==='routeScore'){window.orbitDeep?.log();return}
     if(a==='audio'){window.orbitVoice.open();return}
     if(deep()&&a&&a!=='full'){
       if(a==='deep'){window.orbitDeep.reset();return}
       window.orbitDeep.close();
     }
   });
   id('soundEffects').onclick=()=>document.querySelector('[data-act="sound"]').click();
   id('showInstructions').onclick=()=>{id('audioPanel').close();if(deep())window.orbitDeep.close();id('about').click()};
   document.addEventListener('fullscreenchange',()=>{
     const a=document.querySelector('[data-act="full"]');a.title=document.fullscreenElement?'退出全螢幕':'全螢幕';a.setAttribute('aria-label',a.title)
   });
   window.addEventListener('keydown',e=>{if(id('audioPanel').open&&e.key!=='Escape')e.stopImmediatePropagation()},true);
   header();
 }
 window.orbitUI={icon,heading,stats,header,highlight};setup();
})();

(()=>{
'use strict';
const $=id=>document.getElementById(id), C=window.OLD,L=C.labels,A=C.assets,T=C.timing;
const docs=[...C.documents,...Object.values(C.extra)].filter(x=>x?.image);
const music=new Audio(A.music), steps=new Audio(A.steps),knock=new Audio(A.knock||A.steps);
music.preload=steps.preload='none';music.volume=.36;steps.volume=.3;knock.volume=.6;knock.preload='none';
let state,chosen=null,index=0,letters=0,enabled=Soundscape.enabled(),timer,typing;
const el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n};
document.body.style.setProperty('--fade',T.fade+'ms');
for(const id of ['note','year','headline','discovery','remains','question','disclaimer'])$(id).textContent=C[id];
for(const id of ['view','map','replay','skip'])$(id).textContent=L[id];
$('retry').textContent=OPENING.retry;
$('view').href=C.routes.tour+'?from=story';$('map').href=C.routes.map;
$('home').src=A.home;
for(const id of ['hills','hall'])$(id).querySelector('img').src=A[id];
for(const [label,url] of C.sources){const a=el('a',label,$('sources'));a.href=url;a.target='_blank';a.rel='noopener'}
for(let i=0;i<23;i++){const p=el('i','',$('dust'));p.style.cssText='left:'+Math.random()*94+'%;animation-delay:-'+Math.random()*10+'s'}
function stop(){Soundscape.hush();clearTimeout(timer);clearTimeout(typing);[music,steps,knock].forEach(a=>a?.pause())}
function play(a){if(enabled&&a&&!document.hidden){a.currentTime=0;a.play().catch(()=>{})}}
function scene(name){
  state=name;$('stage').className=name;
  $('dialogue').hidden=!['talk','choose'].includes(name);
  $('choices').hidden=name!=='choose';$('skip').hidden=['choose','archive'].includes(name);
  $('archive').hidden=name!=='archive';$('stage').hidden=name==='archive';
}
function legend(text='',sub=''){
  const n=$('legend');n.hidden=true;void n.offsetWidth;
  n.querySelector('strong').textContent=text;n.querySelector('small').textContent=sub;
  n.hidden=!text;
}
let introRun=0;
function restart(){
  try{history.replaceState(null,'')}catch{}
  stop();chosen=null;scene('intro');legend(C.title,C.time);play(knock||steps);
  const token=++introRun;
  Promise.race([$('home').decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))]).then(()=>{
    if(token===introRun&&state==='intro')timer=setTimeout(()=>talk(0),T.intro);
  });
}
function talk(i){
  stop();index=i;letters=0;scene('talk');legend();const [person,text]=C.lines[i];
  $('speaker').textContent=person;
  function type(){
    $('words').textContent=text.slice(0,++letters);
    if(letters<text.length)typing=setTimeout(type,T.char);
    else if(i===C.lines.length-1)choose();
  }
  type();
}
function advance(){
  if(state!=='talk')return;
  const text=C.lines[index][1];
  if(letters<text.length){
    clearTimeout(typing);$('words').textContent=text;letters=text.length;
    if(index===C.lines.length-1)choose();
  }else{talk(index+1);if(enabled)Soundscape.cue('tool',.15)}
}
function choose(){
  try{history.replaceState(null,'')}catch{}
  stop();chosen=null;scene('choose');legend();
  const [person,line]=C.lines.at(-1);
  $('speaker').textContent=person;$('words').textContent=line;
}
let shotRun=0;
function run(n){
  const shot=chosen.shots[n];
  if(!shot){stop();if(enabled&&chosen===C.paths[1])Soundscape.cue('award',.26);scene('end');legend(chosen.ending);timer=setTimeout(reveal,T.ending);return}
  const [name,ms,words,sub]=shot;
  $('stage').style.setProperty('--shot',ms+'ms');scene(name);legend(words,sub);
  if(name==='shut')play(steps);
  if(name==='hills'){steps.pause();music.volume=0;play(music);Soundscape.fade(music,.36,620)}
  if(name==='dark')Soundscape.fade(music,0,280);
  const image=$(name)?.querySelector('img');
  const token=++shotRun;
  Promise.race([image?.decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))]).then(()=>{
    if(token===shotRun&&state===name&&chosen)timer=setTimeout(()=>run(n+1),ms);
  });
}
function page(i){
  try{history.replaceState({outcome:C.paths.indexOf(chosen),evidence:i},'')}catch{}
  const doc=docs[i];$('full').href=$('evidence').src=doc.image;$('evidence').alt=doc.name;
  $('credit').hidden=!doc.source;$('credit').textContent=doc.source||'';$('credit').href=doc.source||'';
  $('caption').textContent=doc.caption||'';$('detail').textContent='';
  Array.from($('tabs').children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j));
  $('points').replaceChildren();
  if(i===0)for(const [label,x,y,description] of C.spots){
    const b=el('button','',$('points'));b.setAttribute('aria-label',label);b.title=label;
    b.style.left=x+'%';b.style.top=y+'%';
    b.onclick=()=>{$('detail').textContent=label+'　'+description};
  }
  if(i===0)$('detail').textContent=L.hint;
}
function reveal(){
  stop();scene('archive');$('outcome').textContent=chosen.ending;page(0);$('archive').scrollTop=0;
}
docs.forEach((d,i)=>el('button',d.name,$('tabs')).onclick=()=>{if(enabled)Soundscape.cue('paper',.43);page(i)});
['take','refuse'].forEach((id,i)=>{
  $(id).textContent=C.paths[i].choice;
  $(id).onclick=()=>{chosen=C.paths[i];run(0)};
});
$('stage').onclick=e=>{if(!e.target.closest('button'))advance()};
document.addEventListener('keydown',e=>{if(!e.repeat&&['Enter',' '].includes(e.key)&&!e.target.closest('a,button')){e.preventDefault();advance()}});
$('skip').onclick=()=>chosen?reveal():choose();
$('retry').onclick=choose;$('replay').onclick=restart;
$('music').textContent=L.music[+enabled];$('music').setAttribute('aria-pressed',enabled);
document.addEventListener('pointerdown',e=>{
  if(enabled&&state==='intro'&&knock.paused&&!knock.ended&&!e.target.closest('button,a'))play(knock);
},{once:true});
$('music').onclick=()=>{
  enabled=!enabled;Soundscape.remember(enabled);Soundscape.hush();$('music').textContent=L.music[+enabled];$('music').setAttribute('aria-pressed',enabled);
  if(!enabled)[music,steps,knock].forEach(a=>a?.pause());
  else if(state==='intro')play(knock||steps);
  else if(state==='hills'||state==='hall')play(music);
  else if(state==='shut')play(steps);
};
function pauseSounds(){[music,steps,knock].forEach(a=>a?.pause())}
addEventListener('pagehide',pauseSounds);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pauseSounds();
  else if(enabled&&['hills','hall'].includes(state)&&!music.ended)music.play().catch(()=>{});
});
const prior=history.state;
if(prior&&C.paths[prior.outcome]&&docs[prior.evidence]){
  chosen=C.paths[prior.outcome];reveal();page(prior.evidence);
}else restart();
})();

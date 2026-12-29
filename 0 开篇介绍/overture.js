(() => {
  'use strict';
  const C = window.OPENING, T = C.timing;
  const $ = id => document.getElementById(id);
  const shop = $('shop'), scroll = $('scroll'), source = $('source');
  const shopPlate = shop.querySelector('.plate');
  const ready=new Set(), pending=new Map();
  function prepare(id){
    if(!id||pending.has(id))return;
    const pictures=[...$(id).querySelectorAll('[data-art]')].filter(img=>img.dataset.art!=='officer');
    const job=Promise.all(pictures.map(async img=>{
      img.fetchPriority=id==='court'?'high':'auto';
      img.src=displayPhoto(C.assets[img.dataset.art]);
      try{await img.decode()}catch{
        await new Promise(resolve=>setTimeout(resolve,650));
        try{await img.decode()}catch{}
      }
    })).then(()=>ready.add(id));
    pending.set(id,job);
  }
  prepare('court');prepare('road');
  function upcoming(i){
    prepare(C.shots[i+1]?.id||'shop');
    if(i>=2)prepare('shop');
    if(i>=3){warmPhoto(C.assets.officerScene);warmPhoto(C.assets.handScene)}
  }
  const root = document.documentElement.style;
  root.setProperty('--fade', T.fade+'s');
  root.setProperty('--film-rate', T.filmRate);
  $('wipe').style.setProperty('--fade', T.fade/T.filmRate+'s');
  root.setProperty('--unroll', T.unroll+'s');
  const score = new Audio(C.assets.music), steps = new Audio(C.assets.steps);
  score.loop = true;
  steps.volume = .32;
  let sound = false, phase = '', active = null, line = 0, sentence = '', typed = 0;
  let clock = 0, prior = 0, shot = 0, start = 0, frame = 0, typeTimer, actionTimer, stepTimer;
  const choiceLine = C.dialogue.findIndex(d => d[2] === 'choice');
  const entrance = C.dialogue.findIndex(d => d[2] === 'steps');
  const paper = C.dialogue.findIndex(d => d[2] === 'scroll');
  score.preload=steps.preload='none';
  $('accept').href = C.workshop;
  for(const id of ['accept','refuse']) $(id).textContent = C[id];
  $('again').textContent = C.retry;
  const verdict = $('ending').querySelector('h2');
  verdict.setAttribute('aria-label',C.defeat);
  Array.from(C.defeat).forEach((letter,i)=>{
    const glyph=document.createElement('span');
    glyph.textContent=letter;
    glyph.style.setProperty('--i',i);
    verdict.append(glyph);
  });
  source.querySelector('a').href = C.assets.inscription;
  source.querySelector('p').textContent = C.note;
  $('nameplate').querySelector('p').textContent = C.subtitle;
  for(const [i,letter] of Array.from(C.title).entries()){
    const span = document.createElement('span');
    span.style.setProperty('--n',i);
    span.textContent = letter;
    $('nameplate').querySelector('h1').append(span);
  }
  for(const s of C.shots){
    const scene = $(s.id);
    scene.style.setProperty('--time',s.duration/T.filmRate+'s');
    scene.style.setProperty('--fade',T.fade/T.filmRate+'s');
    for(const [,words] of s.lines){
      const p = document.createElement('p');
      p.className = 'line';
      p.textContent = words;
      scene.append(p);
    }
  }
  function ink(id,d){
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    $(id).append(path);
  }
  for(let j=-27;j<=27;j++){
    const x = 530+j*8.63, end = 530+j*14.5;
    ink('tiles','M'+x+' 130Q'+(x+j*.5)+' 175 '+end+' '+(224-18*Math.pow(j/27,6)));
  }
  for(let j=0;j<2;j++){
    for(let i=0;i<12;i++)ink('lattice','M'+(265+427*j+9*i)+' 370v181');
    for(let i=0;i<6;i++)ink('lattice','M'+(261+427*j)+' '+(378+33*i)+'h110');
    for(let i=0;i<5;i++)for(let n=0;n<8;n++)
      ink('lattice','M'+(432+j*112+19*i)+' '+(388+23*n)+'a2 2 0 1 0 4 0a2 2 0 1 0 -4 0');
  }
  for(let i=0;i<35;i++){
    const speck=document.createElement('i');
    speck.style.cssText='left:'+Math.random()*98+'%;animation-duration:'+(5+Math.random()*10)+'s;animation-delay:-'+Math.random()*15+'s;scale:'+(Math.random()*.8+.25);
    $('dust').append(speck);
  }
  function playScore(){
    if(!sound || document.hidden || phase!=='film') return;
    score.play().catch(() => {
      if(score.paused) setSound(false);
    });
  }
  function setSound(on){
    sound=on;
    $('music').textContent=on?'关闭音乐':'开启音乐';
    $('music').setAttribute('aria-pressed',String(on));
    if(on) playScore();
    else { score.pause(); steps.pause(); }
  }
  $('music').onclick=()=>setSound(!sound);
  function show(scene){
    if(active===scene)return;
    if(active)active.classList.remove('live');
    active=scene;
    scene.classList.add('live');
  }
  function clear(){
    $('title').classList.remove('revealed');
    cancelAnimationFrame(frame);
    clearTimeout(typeTimer);
    clearTimeout(actionTimer);
    clearTimeout(stepTimer);
    steps.pause();
    $('wipe').classList.remove('run');
    $('ending').hidden=source.hidden=$('choices').hidden=scroll.hidden=true;
    source.open=false;
    $('dialogue').hidden=false;
    $('road').classList.remove('still');
    shop.classList.remove('focus');
    scroll.classList.remove('open');
    $('man').classList.remove('arrive');
    shopPlate.src=C.assets.shop;
    score.volume=.125;
    $('dust').hidden=false;
  }
  function animate(now){
    if(phase!=='film')return;
    if(prior) clock+=Math.min(now-prior,150)*T.filmRate/1000;
    prior=now;
    let s=C.shots[shot];
    if(!pending.has(C.shots[shot+1]?.id||'shop')||clock===0)upcoming(shot);
    const next=C.shots[shot+1]?.id||'shop';
    if(clock-start>=s.duration&&!ready.has(next)&&clock-start<s.duration+T.filmRate*3){
      frame=requestAnimationFrame(animate);return;
    }
    if(clock-start>=s.duration){
      clock=start+s.duration;
      start+=s.duration;
      s=C.shots[++shot];
      if(!s){begin(false);return;}
      upcoming(shot);show($(s.id));
    }
    const t=clock-start;
    active.querySelectorAll('.line').forEach((p,i)=>{
      if(t>=s.lines[i][0]) p.classList.add('show');
    });
    if(s.id==='court' && t>s.duration-T.fade*.8) $('wipe').classList.add('run');
    if(s.id==='road'){
      const pause=t-s.lines[1][0];
      if(pause>=0){
        active.classList.add('still');
        $('dust').hidden=true;
        score.volume=Math.max(0,.125-pause*.52);
      }
    }
    if(s.id==='mourning')score.volume=.095*Math.min(1,t/1.8);
    if(s.id==='title')$('dust').hidden=false;
    frame=requestAnimationFrame(animate);
  }
  let playToken=0;
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&phase==='leaving'){document.body.classList.remove('leaving');begin(true)}
  });
  function replay(){
    clear();
    if(active) active.classList.remove('live');
    active=null;
    document.querySelectorAll('.line').forEach(p=>p.classList.remove('show'));
    void $('court').offsetWidth;
    phase='film';
    $('skip').hidden=false;
    score.currentTime=clock=prior=shot=start=0;
    show($(C.shots[0].id));
    const token=++playToken;
    Promise.race([pending.get('court'),new Promise(r=>setTimeout(r,3500))]).then(()=>{
      if(token!==playToken||phase!=='film'||shot!==0)return;
      playScore();frame=requestAnimationFrame(animate);
    });
  }
  function begin(skipped){
    prepare('shop');warmPhoto(C.assets.officerScene);warmPhoto(C.assets.handScene);
    clear();
    score.pause();
    show(shop);
    say(skipped?choiceLine:0,skipped);
  }
  function finish(){
    clearTimeout(typeTimer);
    typed=sentence.length;
    $('words').textContent=sentence;
    if(phase==='choice'){
      scroll.hidden=true;
      shop.classList.remove('focus');
      shopPlate.src=C.assets.officerScene;
      $('choices').hidden=source.hidden=false;
    }
    if(phase==='refusal'){
      actionTimer=setTimeout(()=>{
        phase='end';
        $('ending').hidden=false;
        $('again').focus();
      },T.defeat*1000);
    }
  }
  function write(){
    if(++typed>=sentence.length){finish();return;}
    $('words').textContent=sentence.slice(0,typed);
    typeTimer=setTimeout(write,T.character*1000);
  }
  function say(index,instant=false){
    line=index;
    const [role,words,event]=C.dialogue[index];
    phase=event==='choice'?'choice':event==='scroll'?'scroll':'talk';
    $('skip').hidden=phase==='choice';
    shopPlate.src=index>=paper && !instant ? C.assets.handScene : index>=entrance ? C.assets.officerScene : C.assets.shop;
    if(event==='steps' && sound){
      steps.currentTime=0;
      steps.play().catch(()=>{});
      stepTimer=setTimeout(()=>steps.pause(),1750);
    }
    scroll.hidden=index<paper || instant;
    shop.classList.toggle('focus',!scroll.hidden);
    $('speaker').textContent=role;
    sentence=words;
    typed=0;
    if(instant)finish();else write();
  }
  function unfold(){
    if(phase!=='scroll')return;
    finish();
    phase='unrolling';
    scroll.classList.add('open');
    actionTimer=setTimeout(()=>say(line+1),T.unroll*1000);
  }
  function advance(){
    if(phase==='film'||phase==='end'||phase==='unrolling')return;
    if(typed<sentence.length){finish();return;}
    if(phase==='talk')say(line+1);
    else if(phase==='refusal'){
      clearTimeout(actionTimer);
      phase='end';
      $('ending').hidden=false;
      $('again').focus();
    }
  }
  let drag=null;
  scroll.onpointerdown=e=>{
    if(phase!=='scroll')return;
    drag=e.clientX;
    scroll.setPointerCapture(e.pointerId);
  };
  scroll.onpointerup=e=>{
    if(drag!==null && Math.abs(e.clientX-drag)>18)unfold();
    drag=null;
  };
  scroll.onpointercancel=()=>{drag=null;};
  scroll.onclick=()=>phase==='scroll'?unfold():advance();
  shop.onclick=e=>{
    if(!e.target.closest('button,a,details,#ending,#choices'))advance();
  };
  document.addEventListener('keydown',e=>{
    if(e.repeat||!['Enter',' '].includes(e.key)||e.target.closest('button,a,summary'))return;
    e.preventDefault();
    if(phase==='scroll'&&typed===sentence.length) unfold();else advance();
  });
  $('skip').onclick=()=>{
    const titleShot=C.shots.findIndex(s=>s.id==='title');
    if(phase!=='film'||shot>=titleShot){
      begin(true);
      return;
    }
    clear();
    prepare('title');prepare('shop');shot=titleShot;
    clock=start=prior=0;
    $('title').classList.add('revealed');
    show($('title'));
    frame=requestAnimationFrame(animate);
  };
  $('accept').addEventListener('click',e=>{
    if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    phase='leaving';
    score.pause();
    try { sessionStorage.setItem('ming-tomb-enter-fade','1'); } catch {}
    document.body.classList.add('leaving');
    setTimeout(()=>{location.href=C.workshop},900);
  });
  $('replay').onclick=replay;
  $('refuse').onclick=()=>{
    phase='refusal';
    source.open=false;
    source.hidden=$('choices').hidden=true;
    $('speaker').textContent=C.rebukeRole;
    sentence=C.rebuke;
    typed=0;
    write();
  };
  $('again').onclick=()=>begin(true);
  document.addEventListener('visibilitychange',()=>{
    prior=0;
    document.documentElement.classList.toggle('paused',document.hidden);
    if(document.hidden){score.pause();steps.pause();}
    else playScore();
  });
  if(location.hash==='#choice')begin(true);else replay();
})();

window.WorkshopAudio = (() => {
  const $=id=>document.getElementById(id);
  const key='shu-xi.workshop.audio.v1';
  const tracks=Object.fromEntries(Object.entries({
    music:'workshop',place:'place',remove:'remove',tool:'tool',award:'award',card:'paper',submit:'submit'
  }).map(([k,v])=>[k,Soundscape.url(v)]));
  const available=new Set(Object.keys(tracks));
  const defaults={musicOn:true,fxOn:true,musicVolume:.28,fxVolume:.45};
  let prefs;
  function readSettings(){
    prefs={...defaults};try{const s=JSON.parse(localStorage.getItem(key));if(s)for(const k of Object.keys(defaults)){if(typeof s[k]===typeof defaults[k])prefs[k]=typeof defaults[k]==='number'?Math.max(0,Math.min(1,s[k])):s[k]}}catch{}
    if(!Soundscape.enabled()){prefs.musicOn=false;prefs.fxOn=false}
  }
  readSettings();
  let active=false,activated=false,leaving=false,fadeTimer=0,lastTool=0;
  const music=available.has('music')?new Audio(tracks.music):null;
  const effects=new Map();
  if(music){music.loop=true;music.preload='none';music.volume=0}
  function syncMusic(){
    clearInterval(fadeTimer);
    if(!music)return;
    if(document.hidden){music.pause();music.volume=0;return}
    const wants=active&&activated&&prefs.musicOn&&!document.hidden&&!leaving;
    const target=wants?prefs.musicVolume*(document.querySelector('#panel[open] #built') ? .35 : 1):0;
    if(wants&&music.paused){music.volume=0;music.play().catch(()=>{if(music.paused)activated=false})}
    const from=music.volume,start=performance.now(),duration=wants?580:240;
    fadeTimer=setInterval(()=>{
      const t=Math.min(1,(performance.now()-start)/duration);
      music.volume=from+(target-from)*t;
      if(t===1){clearInterval(fadeTimer);if(!wants)music.pause()}
    },25);
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
  function watch(a,name){
    a.addEventListener('error',()=>{available.delete(name);render()});
    a.addEventListener('playing',()=>{if(!available.has(name)){available.add(name);render()}});
  }
  watch(music,'music');
  function render(){
    $('workshop-music-on').checked=prefs.musicOn;$('workshop-fx-on').checked=prefs.fxOn;
    $('workshop-music-volume').value=prefs.musicVolume*100;$('workshop-fx-volume').value=prefs.fxVolume*100;
    $('music-value').textContent=Math.round(prefs.musicVolume*100)+'%';$('fx-value').textContent=Math.round(prefs.fxVolume*100)+'%';
    $('audio-status').hidden=available.size===Object.keys(tracks).length;
    $('audio-open').setAttribute('aria-label','声音设置'+(prefs.musicOn?'，音乐开启':'，音乐关闭'));
  }
  for(const [id,k] of [['workshop-music-on','musicOn'],['workshop-fx-on','fxOn'],['workshop-music-volume','musicVolume'],['workshop-fx-volume','fxVolume']]){
    $(id).addEventListener('input',()=>{prefs[k]=typeof defaults[k]==='boolean'?$(id).checked:Number($(id).value)/100;save();if(k.endsWith("On"))Soundscape.remember(prefs.musicOn||prefs.fxOn);render();syncMusic()});
  }
  $('panel').addEventListener('close',syncMusic);
  function play(name){
    if(name==='submit')queueMicrotask(syncMusic);
    if(!active||!activated||!prefs.fxOn||document.hidden||leaving||!tracks[name])return;
    if(name==='tool'){const now=performance.now();if(now-lastTool<100)return;lastTool=now}
    let sound=effects.get(name);
    if(!sound){sound=new Audio(tracks[name]);watch(sound,name);effects.set(name,sound)}
    sound.volume=prefs.fxVolume*(name==='tool' ? .5 : 1);sound.currentTime=0;sound.play().catch(()=>{});
  }
  function activate(){
    if(!activated){activated=true;syncMusic()}
  }
  document.addEventListener('pointerdown',activate,{capture:true});
  // Touch browsers may only grant playback during the following click.
  document.addEventListener('click',activate,{capture:true});
  document.addEventListener('keydown',activate,{capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const a of effects.values())a.pause();syncMusic()});
  window.addEventListener('workshop-start',()=>{active=true;syncMusic()});
  window.addEventListener('pagehide',()=>{clearInterval(fadeTimer);music?.pause();for(const a of effects.values())a.pause()});
  window.addEventListener('pageshow',e=>{
    leaving=false;
    if(e.persisted){
      readSettings();
      render();
    }
    syncMusic();
  });
  function navigate(path){if(leaving)return;leaving=true;syncMusic();if(music&&!music.paused)setTimeout(()=>location.href=path,260);else location.href=path}
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b&&!b.disabled&&(b.closest('.tools,#options,#filters,#catalog')||['filter','switchMode','collection-open','audio-open'].includes(b.id)))play('tool');
    const a=e.target.closest('header a.back,nav a');
    if(a&&!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(a.href)}
  });
  $('plans').addEventListener('click',()=>play('card'));
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-sheet]'))play('card');
  });
  $('audio-open').onclick=()=>{$('audio-settings').showModal()};
  $('audio-close').onclick=()=>{$('audio-settings').close()};
  render();
  return {play,navigate};
})();

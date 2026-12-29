// Audio filenames are intentionally separate from the opening and branch scores.
// Add the original generated assets here once the transfer is available.
window.WorkshopAudio = (() => {
  const $=id=>document.getElementById(id);
  const key='shu-xi.workshop.audio.v1';
  const tracks={music:'generated-audio/workshop-loop.wav',place:'generated-audio/place.wav',remove:'generated-audio/remove.wav',tool:'generated-audio/tool.wav',award:'generated-audio/award.wav',card:'generated-audio/card.wav',submit:'generated-audio/submit.wav'};
  // The audio transfer failed. No remote or commercial fallback is used.
  const available=new Set([]);
  if(!available.size)$('audio-open').hidden=true;
  const defaults={musicOn:true,fxOn:true,musicVolume:.28,fxVolume:.45};
  let prefs={...defaults};try{const s=JSON.parse(localStorage.getItem(key));if(s)for(const k of Object.keys(defaults)){if(typeof s[k]===typeof defaults[k])prefs[k]=typeof defaults[k]==='number'?Math.max(0,Math.min(1,s[k])):s[k]}}catch{}
  let active=false,activated=false,leaving=false,fadeTimer=0,lastTool=0;
  const music=available.has('music')?new Audio(tracks.music):null;
  const effects=new Map();
  if(music){music.loop=true;music.preload='none';music.volume=0}
  function syncMusic(){
    clearInterval(fadeTimer);
    if(!music)return;
    const wants=active&&activated&&prefs.musicOn&&!document.hidden&&!leaving;
    const target=wants?prefs.musicVolume:0;
    if(wants&&music.paused){music.volume=0;music.play().catch(()=>{})}
    const from=music.volume,start=performance.now(),duration=wants?580:240;
    fadeTimer=setInterval(()=>{
      const t=Math.min(1,(performance.now()-start)/duration);
      music.volume=from+(target-from)*t;
      if(t===1){clearInterval(fadeTimer);if(!wants)music.pause()}
    },25);
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
  function render(){
    $('workshop-music-on').checked=prefs.musicOn;$('workshop-fx-on').checked=prefs.fxOn;
    $('workshop-music-volume').value=prefs.musicVolume*100;$('workshop-fx-volume').value=prefs.fxVolume*100;
    $('music-value').textContent=Math.round(prefs.musicVolume*100)+'%';$('fx-value').textContent=Math.round(prefs.fxVolume*100)+'%';
    $('audio-status').hidden=available.size===Object.keys(tracks).length;
    $('audio-open').setAttribute('aria-label','声音设置'+(prefs.musicOn?'，音乐开启':'，音乐关闭'));
  }
  for(const [id,k] of [['workshop-music-on','musicOn'],['workshop-fx-on','fxOn'],['workshop-music-volume','musicVolume'],['workshop-fx-volume','fxVolume']]){
    $(id).addEventListener('input',()=>{prefs[k]=typeof defaults[k]==='boolean'?$(id).checked:Number($(id).value)/100;save();render();syncMusic()});
  }
  function play(name){
    if(!active||!activated||!prefs.fxOn||document.hidden||leaving||!available.has(name))return;
    if(name==='tool'){const now=performance.now();if(now-lastTool<100)return;lastTool=now}
    let sound=effects.get(name);
    if(!sound){sound=new Audio(tracks[name]);effects.set(name,sound)}
    sound.volume=prefs.fxVolume*(name==='tool'?.5:1);sound.currentTime=0;sound.play().catch(()=>{});
  }
  function activate(){activated=true;syncMusic()}
  document.addEventListener('pointerdown',activate,{once:true,capture:true});
  document.addEventListener('keydown',activate,{once:true,capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const a of effects.values())a.pause();syncMusic()});
  window.addEventListener('workshop-start',()=>{active=true;syncMusic()});
  window.addEventListener('pagehide',()=>{clearInterval(fadeTimer);music?.pause();for(const a of effects.values())a.pause()});
  window.addEventListener('pageshow',()=>{leaving=false;syncMusic()});
  function navigate(path){leaving=true;syncMusic();if(music&&!music.paused)setTimeout(()=>location.href=path,260);else location.href=path}
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b&&!b.disabled&&(b.closest('.tools,#options,#filters,#catalog')||['filter','plans','switchMode','collection-open','audio-open'].includes(b.id)))play('tool');
    const a=e.target.closest('header a.back,nav a');
    if(a&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(a.href)}
  });
  $('audio-open').onclick=()=>{$('audio-settings').showModal()};
  $('audio-close').onclick=()=>{$('audio-settings').close()};
  render();
  return {play,navigate};
})();

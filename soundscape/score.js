// One listening preference follows the visitor. Workshop levels stay independent.
window.Soundscape=(()=>{
  const base=new URL('.',document.currentScript.src);
  const url=name=>new URL(name+'.wav',base).href;
  const key='ming.sound.v1';
  function enabled(fallback=true){
    try{return localStorage.getItem(key)===null?fallback:localStorage.getItem(key)==='on'}catch{return fallback}
  }
  function remember(on){try{localStorage.setItem(key,on?'on':'off')}catch{}}
  const fading=new WeakMap(),fx=new Map();
  function fade(a,target,duration=380){
    cancelAnimationFrame(fading.get(a));
    const start=performance.now(),from=a.volume;
    function frame(now){
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      a.volume=Math.max(0,Math.min(1,from+(target-from)*t));
      if(t<1)fading.set(a,requestAnimationFrame(frame));
      else if(!target)a.pause();
    }
    fading.set(a,requestAnimationFrame(frame));
  }
  function cue(name,gain=.35){
    if(document.hidden)return;
    if(!fx.has(name))fx.set(name,new Audio(url(name)));
    const a=fx.get(name);a.volume=gain;a.currentTime=0;a.play().catch(()=>{});
  }
  function hush(){for(const a of fx.values())a.pause()}
  addEventListener('pagehide',hush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
  return {enabled,remember,url,fade,cue,hush};
})();

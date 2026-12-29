(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shade=document.createElement('div');
  shade.id='map-transition';
  shade.setAttribute('aria-hidden','true');
  shade.style.cssText='position:fixed;inset:0;background:#080807;z-index:2147483646;opacity:0;pointer-events:none;transition:opacity .45s ease';
  const mount=()=>document.body.append(shade);
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});
  let leaving=false;
  function go(url){
    if(leaving)return;
    leaving=true;
    if(reduced){location.href=url;return}
    shade.style.pointerEvents='auto';
    requestAnimationFrame(()=>{shade.style.opacity='1'});
    setTimeout(()=>location.href=url,470);
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest('a[href]');
    if(!a||a.target&&a.target!=='_self')return;
    const u=new URL(a.href,location.href);
    if(!u.pathname.endsWith('/1%20%E5%9C%B0%E5%9B%BE%E9%A1%B5/map.html'))return;
    e.preventDefault();e.stopImmediatePropagation();go(u.href);
  },true);
  window.MapTransition={go};
  window.addEventListener('pageshow',()=>{leaving=false;shade.style.opacity='0';shade.style.pointerEvents='none'});
})();

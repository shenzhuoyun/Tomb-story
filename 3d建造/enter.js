(() => {
  'use strict';
  const $=id=>document.getElementById(id), R=Diorama;
  let P=WorkshopPlan,mode=null,key,variant=0;
  const labels={easy:'简单',medium:'适中',hard:'困难'},modes=$('modes');
  const easy=()=>mode==='easy';
  const previews=greenPreviews();
  const icons={
    mode:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
    filter:'M3 4h18l-7 8v8l-4-2v-6z',back:'M15 4l-8 8 8 8',close:'M5 5l14 14M19 5L5 19',
    rotate:'M20 8a9 9 0 0 0-16 0m0-5v5h5M4 16a9 9 0 0 0 16 0m0 5v-5h-5',
    move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
    remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    undo:'M9 4L3 10l6 6M3 10h11a6 6 0 1 1 0 12',
    book:'M12 5v16M12 5Q7 2 3 4v15q5-2 9 2 4-4 9-2V4q-4-2-9 1M6 8h3m-3 4h3m6-4h3m-3 4h3',
    sound:'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6m2-9q6 6 0 12',
    more:'M4 12h.8m6.8 0h.8m6.8 0h.8',
    plan:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17M16 5v17',
    gate:'M2 9q4 0 6-5h8q2 5 6 5zM5 9v11m14-11v11M2 20h20M9 20v-7h6v7M7 4h10'
  };
  for(const el of document.querySelectorAll('[data-icon]')){
    el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[el.dataset.icon]+'"/></svg>');
  }
  const canvas=$('world'),overlay=$('guide');
  const ctx=canvas.getContext('2d'), g=overlay.getContext('2d');
  const staticScene=P.structure(),roof=SiteModel.build(2,{type:'vault'});
  const undo=[],buttons={},panel=$('panel');
  let pieces=P.start(),selected=-1,placing=null,moving=-1,over=null;
  const home={angle:1.215,tilt:.78};
  let readPlan=false;
  let zoom=1,angle=home.angle,tilt=home.tilt,covered=false,width,height,view,ids,ratio,light,scene,frame;
  let pointer=null,noticeTimer,lastResult=null,unlocked=[],turn=null,animation=0;
  function toast(msg,ms=2400){
    clearTimeout(noticeTimer);$('notice').textContent=msg;
    noticeTimer=setTimeout(()=>$('notice').textContent='',ms);
  }
  const storageKey=m=>'shu-xi.enter-workshop.v3.'+m;
  function readSave(m){
    try{
      const raw=localStorage.getItem(storageKey(m));
      if(raw)return JSON.parse(raw);
      const previous=JSON.parse(localStorage.getItem('shu-xi.enter-workshop.v2.'+m));
      if(Array.isArray(previous?.parts)){
        const parts=createWorkshopPlan(m).fromPrevious(previous.parts);
        return {parts,unlocked:previous.unlocked,omitted:previous.parts.length-parts.length};
      }
      if(m==='easy'){
        const legacy=JSON.parse(localStorage.getItem('shu-xi.enter-workshop.v1'));
        if(Array.isArray(legacy?.parts)){
          const parts=WorkshopPlan.migrate(legacy.parts);
          return {parts,unlocked:legacy.unlocked,legacy:true,omitted:legacy.parts.length-parts.length};
        }
      }
    }catch{toast('无法读取暂存，原记录未修改')}
    return null;
  }
  let changingMode=false;
  function pickMode(){
    pointer=null;carry.hidden=true;$('options').hidden=true;
    for(const m of Object.keys(labels)){
      const saved=readSave(m);
      $(m+'Save').textContent=saved?.parts?.length?'继续建造'+' · '+saved.parts.length+' 件　→':'从荒地开始　→';
      $(m).onclick=()=>{
        if(changingMode)return;
        changingMode=true;
        document.body.classList.add('entering-workshop');
        setTimeout(()=>{
          changingMode=false;
          startMode(m);
          document.body.classList.remove('entering-workshop');
          document.body.classList.add('workshop-ready');
          setTimeout(()=>document.body.classList.remove('workshop-ready'),900);
          window.dispatchEvent(new CustomEvent('workshop-start',{detail:{mode:m,hasProgress:pieces.length>0}}));
        },matchMedia('(prefers-reduced-motion: reduce)').matches?0:700);
      };
    }
    $('resume').hidden=!mode;
    modes.showModal();
  }
  function startMode(m){
    modes.close();
    if(m===mode)return;
    clearTimeout(noticeTimer);$('notice').textContent='';
    // Reloading after a trip to the tomb must reopen the same saved difficulty.
    const here=new URL(location.href);here.searchParams.set('resume',m);
    try{history.replaceState(history.state,'',here.href)}catch{}
    try{localStorage.setItem('ming.lastMode',m)}catch{}
    mode=m;document.querySelector('nav a').href='../2 僖王陵/explore.html?from='+m;readPlan=false;key=storageKey(m);P=createWorkshopPlan(m);
    $('difficulty').textContent=labels[m]+' ▾';
    clear();undo.length=0;ghost=null;
    zoom=1;angle=home.angle;tilt=home.tilt;
    pieces=[];unlocked=[];lastResult=null;
    const saved=readSave(m);
    if(Array.isArray(saved?.parts)){
      if(saved.parts.every((p,i)=>P.valid(p,saved.parts.slice(0,i)))&&
         (P.free||Object.keys(P.names).every(t=>saved.parts.filter(p=>p.type===t).length<=count(t)))){
        pieces=saved.parts;unlocked=Array.isArray(saved.unlocked)?saved.unlocked:[];
        lastResult=saved.result;
        if(saved.omitted)toast('旧布局中有 '+saved.omitted+' 件需要重新放置，原存档已保留',5000);
      }else toast('存档与当前布局不符，请检查进度');
    }
    $('catalog').replaceChildren();$('filters').replaceChildren();
    $('filters').hidden=true;$('filter').setAttribute('aria-expanded','false');
    for(const k in buttons)delete buttons[k];
    catalog();rebuild();refresh();resize();
    WorkshopCollect.restore(pieces,!!lastResult||unlocked.length>0);
  }
  function save(){
    try{
      localStorage.setItem(key,JSON.stringify({parts:pieces,node:lastResult?'assessment':'building',result:lastResult,unlocked}));
      return true;
    }catch{toast('暂存失败，请检查浏览器存储权限');return false}
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact=()=>width<=700;
  function camera(scale){
    const w=Math.round(width*scale),h=Math.round(height*scale);
    const side=Math.abs(Math.cos(angle)),along=Math.abs(Math.sin(angle));
    const spanX=9.6*side+28.8*along,spanY=(9.6*along+28.8*side)*Math.sin(tilt)+6.6*Math.cos(tilt);
    const left=$('shelf').getBoundingClientRect().right,right=compact()?39:82;
    const k=Math.min((width-left-right)*.92/spanX,height*.72/spanY)*zoom*scale;
    return R.camera(w,h,angle,tilt,k,(width+left-right)*scale/2,h*.495+k*(easy()||pieces.length?1.6:-.5)*Math.cos(tilt));
  }
  const cache=new WeakMap();
  let topSection=false;
  function rebuild(){
    topSection=tilt===Math.PI/2;
    scene=[...staticScene,...pieces.map((p,i)=>{
      if(i===moving)return null;
      // A vertical lid leaves both ear rooms visible when looking straight down.
      if(p.type==='lotus')return P.mesh(p,i+3,0,!covered&&(topSection?'vertical':true));
      if(cache.get(p)?.id!==i+3)cache.set(p,{id:i+3,geometry:P.mesh(p,i+3)});
      return cache.get(p).geometry;
    })];
    if(covered)scene.push(roof);
    light=R.sunshine(scene,1100);
  }
  // Keep the last lightweight frame interactive while the larger still is shaded.
  let worker,epoch=0,busy=false,pending;
  function workerMain(){
    const renderer=createDioramaRenderer();
    self.onmessage=({data:{scene,view,light,selection,epoch,density}})=>{
      let image;
      const target={createImageData:(w,h)=>new ImageData(w,h),putImageData:data=>{image=data}};
      const ids=renderer.draw(target,scene,view,light,selection);
      self.postMessage({image,ids,epoch,density},[image.data.buffer,ids.buffer]);
    };
  }
  function requestStill(){
    if(!pending||busy||!worker)return;
    busy=true;
    try{worker.postMessage(pending)}
    catch{worker.terminate();worker=null;busy=false;render()}
    pending=null;
  }
  try{
    const url=URL.createObjectURL(new Blob([createDioramaRenderer.toString(),'\n(',workerMain.toString(),')()'],{type:'text/javascript'}));
    worker=new Worker(url);URL.revokeObjectURL(url);
    worker.onerror=()=>{worker.terminate();worker=null;pending=null;queue()};
    worker.onmessage=({data})=>{
      busy=false;
      if(data.epoch===epoch){
        const v=camera(data.density);
        canvas.width=v.w;canvas.height=v.h;ctx.putImageData(data.image,0,0);
        ids=data.ids;ratio=data.density;preview(v,false);
      }
      requestStill();
    };
  }catch{worker=null}
  function render(fast=false,animatedScene=null){
    if(topSection!==(tilt===Math.PI/2))rebuild();
    const density=fast?Math.min(1,890/width):Math.min(2.4,Math.max(1.45,devicePixelRatio),2160/width,1650/height);
    const v=camera(density);
    if(!fast&&worker){
      const {project,ground,...matrix}=v;
      pending={scene,view:matrix,light,selection:selected<0?-1:selected+3,epoch,density};
      requestStill();return;
    }
    if(canvas.width!==v.w||canvas.height!==v.h){canvas.width=v.w;canvas.height=v.h}
    const drawScene=animatedScene||scene;
    ids=R.draw(ctx,drawScene,v,animatedScene?R.sunshine(drawScene,510):light,selected<0?-1:selected+3,fast);
    view=camera(1);ratio=density;
    preview(v,fast);
  }
  function preview(){guides()}
  // Reuse a shaded sprite as the pointer moves. The final placement is real geometry.
  let ghost;
  function drawGhost(p){
    const k=view.scale, lift=p.type==='paving'?.28:P.fixed(p)?.62:.46;
    const key=[mode,p.type,p.index||0,p.r,k,angle,tilt,p.type==='table'&&P.distance(p,P.goals[18])<.74].join('/');
    if(ghost?.key!==key){
      const mesh=P.mesh(p,100),tile=document.createElement('canvas');
      const margin=['paving','walls'].includes(p.type)?16:p.type==='sidewall'?10:P.categories.陈设.includes(p.type)?3:6;
      const scale=Math.min(1.45,1650/(margin*2*k));
      tile.width=Math.ceil(margin*2*k*scale);tile.height=tile.width;
      const v=R.camera(tile.width,tile.height,angle,tilt,k*scale);
      const [sx,sy]=v.project(p.x,P.height(p),p.z);
      const dy=p.type==='walls'?1.5:['gate','flanks','doors','wings'].includes(p.type)?1.9:p.type==='stele'?1:0;
      v.x+=tile.width/2-sx;v.y+=tile.height/2-sy+dy*v.scale;
      const mask=R.draw(tile.getContext('2d'),[mesh],v,R.sunshine([mesh],440));
      ghost={key,tile,scale,dy,mask};
    }
    const [x,y]=view.project(p.x,P.height(p)+lift,p.z);
    const w=ghost.tile.width/ghost.scale;
    ghost.x=x-w/2;ghost.y=y-w/2-k*ghost.dy;ghost.p=p;
    g.save();g.globalAlpha=.77;g.drawImage(ghost.tile,ghost.x,ghost.y,w,w);g.restore();
  }
  let qualityTimer;
  function queue(fast=false){
    epoch++;pending=null;
    cancelAnimationFrame(frame);clearTimeout(qualityTimer);
    frame=requestAnimationFrame(()=>render(true));
    qualityTimer=setTimeout(()=>render(),fast?160:40);
  }
  function resize(){
    width=innerWidth;height=innerHeight;
    const d=Math.min(devicePixelRatio||1,2);
    overlay.width=width*d;overlay.height=height*d;g.setTransform(d,0,0,d,0,0);
    epoch++;render(true);render();
  }
  // Keep the handle on a separate layer so a still-frame repaint never erases it.
  const carry=document.createElement('div'),sample=document.createElement('canvas'),cue=document.createElement('span');
  carry.id='drag-handle';carry.hidden=true;carry.setAttribute('aria-hidden','true');
  carry.append(sample,cue);document.body.append(carry);
  function hold(e,slot){
    if(carry.hidden){
      const icon=buttons[placing].querySelector('canvas');
      sample.width=icon.width;sample.height=icon.height;
      sample.getContext('2d').drawImage(icon,0,0);
      carry.hidden=false;cue.textContent='';
    }
    const x=e.clientX,y=e.clientY;
    carry.style.transform='translate3d('+x+'px,'+y+'px,0)';
    carry.style.setProperty('--shift',Math.max(84-x,Math.min(0,width-x-84))+'px');
    carry.classList.toggle('below',y<98);
    carry.classList.toggle('locked',!!slot);
    const label=slot&&P.goals.find(t=>t.type===placing&&P.distance(t,slot)<.01)?.label;
    const words=slot?(label||P.names[placing])+' · 松手安放':P.names[placing];
    if(cue.textContent!==words){
      cue.textContent=words;
      $('goal').textContent=label||'安放'+P.names[placing];
    }
  }
  function guides(){
    g.clearRect(0,0,width,height);
    if(!placing||covered){ghost=null;previews.clear();return}
    const at=(x,z,y=0)=>view.project(x,P.height(over||{type:placing})+y,z);
    if(easy()){
      g.save();
      const slots=available(placing).map(p=>({...p,r:turn??p.r}));
      previews.draw(g,P,view,slots,pointer?.dragged&&!pointer.orbit?over:null);
      for(const p of slots){
        const [w,d]=P.size(p);
        const active=pointer?.dragged&&!pointer.orbit&&over&&P.distance(p,over)<.1;
        g.beginPath();
        for(const [i,[a,b]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){
          const xy=at(p.x+a*Math.max(.48,w),p.z+b*Math.max(.48,d),.05);
          if(i)g.lineTo(...xy);else g.moveTo(...xy);
        }
        g.closePath();g.lineWidth=active?1.9:1.15;
        g.strokeStyle=active?'#e2ffe2':'#98d9b3';g.fillStyle=active?'#7ad69b36':'#71cca016';
        g.setLineDash(active?[]:[5,4]);g.fill();g.stroke();
        if(slots.length>1){
          const [x,y]=view.project(p.x,P.height(p),p.z);
          g.beginPath();g.arc(x,y,active?4.5:3,0,Math.PI*2);
          g.fillStyle=active?'#fff6d7':'#c0f3d2';g.strokeStyle='#285b49';g.lineWidth=1;
          g.setLineDash([]);g.fill();g.stroke();
        }
      }
      g.restore();
    }
    if(easy())return;
    if(over)drawGhost(over);
    if(!over)return;
    if(P.free&&P.height(over)){
      const [x,y]=view.project(over.x,0,over.z);
      g.save();g.strokeStyle='#caf4d6';g.setLineDash([3,4]);g.beginPath();
      g.moveTo(x,y);g.lineTo(...at(over.x,over.z));g.stroke();g.restore();
    }
    const [w,d]=P.size(over),lift=.56;
    g.save();g.strokeStyle='#cdffe0';g.shadowColor='#81ffaa';g.shadowBlur=7;
    for(const l of [-1,1])for(const t of [-1,1]){
      const x=over.x+w*l,z=over.z+d*t;
      g.beginPath();g.setLineDash([3,4]);g.lineWidth=1;g.moveTo(...at(x,z));g.lineTo(...at(x,z,lift));g.stroke();
      g.setLineDash([]);g.lineWidth=2.3;g.beginPath();g.moveTo(...at(x-l*Math.min(.45,w*.55),z));
      g.lineTo(...at(x,z));g.lineTo(...at(x,z-t*Math.min(.4,d*.75)));g.stroke();
    }
    g.restore();
  }
  // Animation never mutates placement or save data. A new action preempts the current frame.
  const ease=t=>t*t*(3-2*t);
  function settle(p){
    if(reduced)return;
    if(easy()&&!['doors','lotus'].includes(p.type)){
      // The ghost was already at the correct height. Seat it without a second jump.
      const [x,y]=camera(1).project(p.x,P.height(p),p.z);
      const ring=document.createElement('i');
      ring.className='seat-ring';ring.style.left=x+'px';ring.style.top=y+'px';
      document.body.append(ring);setTimeout(()=>ring.remove(),550);return;
    }
    const index=pieces.indexOf(p);
    if(index<0)return;
    const id=index+3,slot=staticScene.length+index;
    const duration=p.type==='lotus'?720:p.type==='doors'?560:320;
    const start=performance.now(),ticket=++animation,revision=epoch;
    cancelAnimationFrame(frame);clearTimeout(qualityTimer);
    function paint(now){
      if(ticket!==animation||epoch!==revision)return;
      const t=Math.max(0,(now-start)/duration);
      if(t>=1||panel.open||modes.open){queue();return}
      const layers=scene.slice();
      if(p.type==='lotus'){
        const angle=(topSection?Math.PI/2:2.18)*ease(t);
        layers[slot]=P.mesh(p,id,0,angle);
      }else if(p.type==='doors'){
        layers[slot]=P.mesh(p,id,.16*(1-ease(Math.min(1,t*4))),false,ease(Math.max(0,(t-.2)/.8)));
      }else{
        const height=p.type==='paving'?.22:P.categories.陈设.includes(p.type)?.42:.65;
        layers[slot]=P.mesh(p,id,height*(1-ease(t)));
      }
      render(true,layers);
      frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
  }
  function count(type){return P.goals.filter(t=>t.type===type).length}
  function available(type){
    const others=pieces.filter((_,i)=>i!==moving);
    return P.goals.flatMap((t,i)=>t.type===type&&P.valid(P.item(i),others)?[P.item(i)]:[]);
  }
  function target(x,y){
    if(x<$('shelf').getBoundingClientRect().right||y<0||y>=height||x>=width)return null;
    const [X,Z]=view.ground(x,y);
    if(P.free){
      const p={type:placing,index:variant,x:X+(pointer?.offsetX||0),z:Z+(pointer?.offsetZ||0),r:turn??pieces[moving]?.r??0};
      return P.valid(p,[])?p:null;
    }
    const options=available(placing);
    const dist=p=>Math.hypot(...view.project(p.x,P.height(p),p.z).map((n,i)=>n-(i?y:x)));
    const near=options.sort((a,b)=>dist(a)-dist(b))[0];
    if(easy()&&near){
      // A base point must remain reachable even behind another eave at a low angle.
      const snap=p=>({...p,r:turn??p.r});
      const radius=Math.max(10,view.scale*.44);
      const held=pointer?.target;
      const staying=held&&options.some(p=>P.distance(p,held)<.01);
      if(dist(near)<=radius){
        if(staying&&dist(held)-dist(near)<Math.min(3,dist(near)))return snap(held);
        return snap(near);
      }
      if(staying&&dist(held)<Math.max(16,view.scale*.76))return snap(held);
      const visible=previews.hit(x,y);
      if(visible&&visible.type===placing&&options.some(p=>P.distance(p,visible)<.01))return snap(visible);
    }
    const fixed=P.fixed({type:placing});
    if(mode==='medium'){
      const onBase=Math.abs(X)<4.8&&Math.abs(Z)<14.35;
      const mount=placing==='disc'||placing==='lotus';
      const reached=near&&(dist(near)<Math.max(compact()?10:14,view.scale*(fixed?1.3:.72))||
        (onBase&&(['paving','walls'].includes(placing)||
          fixed&&Math.abs(Z-near.z)<(mount?1.9:1.35)&&Math.abs(X)<4.35)));
      if(reached)return {...near,r:turn??near.r};
      if(fixed)return null;
    }else if(near){
      const slot=options.find(p=>{
        const [a,b]=view.ground(x,y,P.height(p)+.05),[w,d]=P.size({...p,r:turn??p.r});
        return Math.abs(a-p.x)<=Math.max(.48,w)+.16&&Math.abs(b-p.z)<=Math.max(.48,d)+.16;
      });
      if(slot)return {...slot,r:turn??slot.r};
      if(dist(near)<Math.max(compact()?16:14,view.scale*.66))return {...near,r:turn??near.r};
    }
    if(fixed||(easy()&&near))return null;
    const p={type:placing,x:X,z:Z,r:turn??pieces[moving]?.r??0};
    return P.valid(p,pieces.filter((_,i)=>i!==moving))?p:null;
  }
  function clear(){
    previews.clear();carry.hidden=true;
    placing=null;over=null;turn=null;variant=0;moving=-1;selected=-1;covered=false;animation++;
  }
  function refresh(){
    const a=easy()?P.assess(pieces):null, current=placing||pieces[selected]?.type;
    if(easy()){
      const slot=easy()&&over&&P.goals.find(t=>t.type===placing&&P.distance(t,over)<.01);
      $('meter').innerHTML=P.groups.map(([, ...indices],i)=>{
        const percent=100*indices.filter(j=>a.ok[j]).length/indices.length;
        return '<i class="'+(a.done[i]?'done':'')+'" style="background-image:linear-gradient(to right,var(--jade) '+percent+'%,transparent '+percent+'%)"></i>';
      }).join('');
      $('goal').textContent=covered?'券顶全览':placing?(slot?.label||'安放'+P.names[placing]):current?'已选 · '+P.names[current]:a.issues.length?P.goals[a.ok.indexOf(false)].label:'地宫已成';
      $('tasks').title='建造进度 '+a.ok.filter(Boolean).length+' / '+a.ok.length+' · 查看任务';
    }else{
      $('goal').textContent=covered?'券顶全览':current?P.names[current]:'已放置 '+pieces.length+' 件';
      $('tasks').title='查看已放置的构件';
    }
    $('meter').hidden=!easy();
    $('easy-percent').hidden=!easy();
    if(easy())$('easy-percent').textContent=Math.round(100*a.ok.filter(Boolean).length/a.ok.length)+'%';
    $('reset').hidden=!pieces.length;
    $('blueprint').hidden=!!pieces.length||!!placing;
    $('cancel').hidden=!current&&!covered;
    $('cancel').textContent=covered?'剖开券顶':'取消';
    $('source').hidden=!current;
    $('source').textContent=evidence[current]?'看实物':'看图纸';
    $('variant').hidden=!(P.free&&placing&&P.variants[placing]);
    $('hint').textContent=covered?'券顶已合上':placing?(easy()?'拖到绿色虚影上，松手安放':'拖动构件，松手安放'):current?P.names[current]:
      !pieces.length?'先从左侧选「石铺地」，铺好地面。':a?.score===100?'地宫已成，可以交差了。':'拖动空地转动沙盘 · 点击上方任务查看进度';
    if(!easy()&&!covered){
      $('hint').textContent=placing?(P.free?'点选位置 · R 旋转':'自行定位，点击放置'):current?P.names[current]:
        P.free?'参照图纸摆放 · 完工后交差':pieces.length?'参照图纸建造 · 拖动空地转动沙盘':'先铺地，再按图纸找到各构件的位置';
    }
    if(easy()&&!current&&!covered&&pieces.length&&a.score!==100){
      const next=P.goals[a.ok.indexOf(false)];
      if(next){
        const full=pieces.filter(p=>p.type===next.type).length>=count(next.type);
        $('hint').textContent='下一步 · '+next.label+(full?'　检查「'+P.names[next.type]+'」的位置和方向':'　从左侧拖出「'+P.names[next.type]+'」');
      }
    }
    if(!current&&!covered&&!pieces.length){
      $('hint').textContent=!readPlan?'先看图纸，也可点右上角「查看实景」。':P.free?'从左侧挑选构件，拖到沙盘上。':'按住左侧「石铺地」，拖到沙盘上。';
    }
    $('blueprint').classList.toggle('unread',!readPlan);
    for(const t in buttons){
      const b=buttons[t],used=pieces.filter(p=>p.type===t).length,total=count(t);
      b.classList.toggle('active',t===current);b.classList.toggle('used',!P.free&&used===total);
      b.setAttribute('aria-pressed',String(t===current));
      b.title=P.names[t]+' · 已放置 '+used+(P.free?'':'/'+total);
      b.children[1].textContent=P.free?(used?'×'+used:''):used===total?'✓':used+'/'+total;
    }
    $('undo').disabled=!undo.length;
    $('roof').disabled=P.free?!pieces.length:!pieces.some(p=>p.type==='walls');
    $('roof').textContent=covered?'剖开券顶':'合上券顶';
    $('rotate').disabled=!current||!P.rotatable({type:current});
    $('move').disabled=selected<0||P.fixed(pieces[selected])&&count(current)===1;
    $('remove').disabled=selected<0&&moving<0;
    $('move').classList.toggle('active',moving>=0);
  }
  function sync(){rebuild();refresh();queue()}
  function commit(next){
    const removed=next.length<pieces.length;
    undo.push(pieces);if(undo.length>50)undo.shift();
    pieces=next;lastResult=null;clear();sync();save();
    if(removed)WorkshopAudio.play('remove');
  }
  function begin(type,index=-1,quiet=false){
    clear();
    const need=P.needs(type,pieces);
    if(need){
      if(buttons[need].hidden)filter('全部');
      buttons[need].scrollIntoView({block:'nearest'});
      toast('请先放置「'+P.names[need]+'」');sync();return;
    }
    if(!P.free&&index<0&&pieces.filter(p=>p.type===type).length>=count(type)){
      selected=pieces.findIndex(p=>p.type===type);
      toast('已全部放置 · 点选场中构件可调整');sync();return;
    }
    moving=index;placing=type;
    variant=pieces[index]?.index??0;
    if(P.free&&P.variants[type]){
      $('variant').innerHTML=P.variants[type].map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');
      $('variant').value=String(variant);
    }
    over=easy()?(index>=0?{...pieces[index]}:available(type)[0]||null):null;
    // New snap points supply the correct orientation unless R was used explicitly.
    if(easy()&&!quiet&&!over)toast('推荐位置已占用，可以另选空位或移开陈设');
    if(index<0&&scene.length===staticScene.length+pieces.length&&!scene.includes(null)){
      refresh();guides();queue();
    }else sync();
  }
  function place(p){
    if(!p||!P.valid(p,pieces.filter((_,i)=>i!==moving))){toast(easy()?'这里放不下，请拖到绿色虚影上':'此处无法放置');return}
    const list=pieces.slice();if(moving<0)list.push(p);else list[moving]=p;
    const before=easy()?P.assess(pieces):null,after=easy()?P.assess(list):null;
    commit(list);
    WorkshopAudio.play('place');
    WorkshopCollect.placed(p.type,pieces.length);
    const j=after?.done.findIndex((b,i)=>b&&!before.done[i]);
    if(p.type==='lotus')toast('莲花藻井已展开',3400);
    else toast(easy()&&j>=0?P.groups[j][0]+' · 已完成':P.names[p.type]+'已落位',1450);
    settle(p);
  }
  function edit(action){
    if(action==='undo'){
      if(!undo.length)return;
      pieces=undo.pop();lastResult=null;clear();sync();save();WorkshopAudio.play('remove');return;
    }
    if(action==='rotate'&&placing&&!over){
      if(!P.rotatable({type:placing}))return;
      turn=((turn??pieces[moving]?.r??0)+(P.fixed({type:placing})?2:1))%4;
      toast('朝向 '+turn*90+'°',850);return;
    }
    if(action==='rotate'&&over&&!P.rotatable(over))return;
    if(action==='rotate'&&over){
      const p={...over,r:(over.r+(P.fixed(over)?2:1))%4};
      if(P.valid(p,pieces.filter((_,i)=>i!==moving))){turn=p.r;over=p;guides()}else toast('旋转空间不足');
      return;
    }
    const i=moving>=0?moving:selected;
    if(i<0){toast('请先点选场中的构件');return}
    if(action==='rotate'&&!P.rotatable(pieces[i]))return;
    if(action==='remove'){
      const rest=pieces.filter((_,j)=>j!==i);
      if(rest.some(p=>P.needs(p.type,rest)))return toast(pieces[i].type==='paving'?'请先拆除地面上的构件，或点左下角的「重回荒地」':'请先拆除依附围墙的耳室、棺床或装饰');
      commit(rest);return;
    }
    if(action==='move'&&(P.rotatable(pieces[i])||count(pieces[i].type)>1))begin(pieces[i].type,i);
    if(action==='rotate'){
      const p={...pieces[i],r:(pieces[i].r+(P.fixed(pieces[i])?2:1))%4};
      if(!P.valid(p,pieces.filter((_,j)=>i!==j)))return toast('旋转空间不足');
      const a=pieces.slice();a[i]=p;commit(a);selected=i;refresh();queue();
    }
  }
  function thumbnail(type,icon){
    const geometry=SiteModel.build(9,{type,open:false,index:0});
    icon.width=300;icon.height=246;
    const long=['paving','walls','flanks','ears','sidewall','chamber'].includes(type);
    const v=R.camera(300,246,long?.93:type==='disc'?.21:.43,type==='lotus'?-1.06:long?.68:type==='disc'?.12:.36,1,0,0);
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(let i=0;i<geometry.data.length;i+=11)for(let j=i;j<i+9;j+=3){
      const [x,y]=v.project(...geometry.data.subarray(j,j+3));
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
    }
    v.scale=Math.min(268/(right-left),218/(bottom-top));
    v.x=150-v.scale*(left+right)/2;v.y=123-v.scale*(top+bottom)/2;
    R.draw(icon.getContext('2d'),[geometry],v,R.sunshine([geometry],480,long?38:10));
  }
  const filterButtons={};
  function filter(name){
    for(const t in buttons)buttons[t].hidden=!P.categories[name].includes(t);
    for(const n in filterButtons)filterButtons[n].classList.toggle('active',n===name);
    $('catalog').scrollTop=0;
  }
  function catalog(){
    for(const name in P.categories){
      const b=document.createElement('button');
      filterButtons[name]=b;b.textContent=name;b.onclick=()=>filter(name);$('filters').append(b);
    }
    $('filter').onclick=()=>{
      $('filters').hidden=!$('filters').hidden;
      $('filter').setAttribute('aria-expanded',String(!$('filters').hidden));
      if($('filters').hidden)filter('全部');
    };
    for(const [type,name] of Object.entries(P.names)){
      const b=document.createElement('button'),icon=document.createElement('canvas');
      thumbnail(type,icon);
      b.className='part';b.append(icon,document.createElement('small'),name);
      b.setAttribute('aria-label',name);$('catalog').append(b);buttons[type]=b;
      b.addEventListener('pointerdown',e=>{
        if(e.button!==0||pointer)return;
        b.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,type};
      });
      b.addEventListener('click',e=>{if(!e.detail)begin(type)});
      b.onpointermove=drag;b.onpointerup=release;b.onpointercancel=e=>{
        if(pointer?.id===e.pointerId){if(pointer.dragged)cancelDrag();else pointer=null}
      };
    }
    filter('全部');
  }
  function hit(x,y){const id=ids[Math.floor(y*ratio)*canvas.width+Math.floor(x*ratio)]-3;return id>=0&&id<pieces.length?id:-1}
  function floating(x,y){
    if(easy())return !!previews.hit(x,y);
    if(!over||ghost?.p!==over)return false;
    const i=Math.floor((x-ghost.x)*ghost.scale),j=Math.floor((y-ghost.y)*ghost.scale);
    return i>=0&&i<ghost.tile.width&&j>=0&&j<ghost.tile.height&&ghost.mask[j*ghost.tile.width+i]===100;
  }
  function choose(x,y){
    if(covered){clear();sync();return}
    if(placing){
      if(easy())return toast('按住左侧构件，拖到绿色虚影上松手');
      const p=target(x,y);
      if(p)return place(p);
      toast(easy()?'这里放不下，请拖到绿色虚影上':P.free?'请把中心放在沙盘范围内':'此处无法放置，请核对图纸');return;
    }
    const id=hit(x,y);
    clear();selected=id>=0?id:-1;sync();
    if(selected>=0&&P.rotatable(pieces[selected]))toast('可旋转、移动或拆除 · 也可直接拖动');
  }
  function drag(e){
    const p=pointer;
    if(!p&&!easy()&&placing&&e.pointerType!=='touch'&&e.target===canvas){
      over=target(e.clientX,e.clientY);guides();return;
    }
    if(!p||p.id!==e.pointerId)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!p.dragged&&Math.hypot(dx,dy)>6){
      p.dragged=true;
      if(p.type){
        if(easy()&&placing===p.type&&moving===-1){over=null}
        else begin(p.type,-1,true);
      }
      else if(!covered&&p.hit>=0&&!placing&&P.rotatable(pieces[p.hit])&&!(P.free&&pieces[p.hit].type==='paving'&&selected!==p.hit)){
        const part=pieces[p.hit];
        if(P.free){
          const [x,z]=view.ground(p.x,p.y);p.offsetX=part.x-x;p.offsetZ=part.z-z;
        }
        begin(part.type,p.hit,true);
      }
      else if(placing&&!easy())p.orbit=false;
      else if(!p.ghost)p.orbit=true;
    }
    if(!p.dragged)return;
    if(p.orbit){
      angle=p.angle+dx*.007;tilt=Math.max(.2,Math.min(1.52,p.tilt+dy*.006));
    }else if(placing){
      const result=target(e.clientX,e.clientY);
      p.target=result;
      const changed=!!over!==!!result||over?.index!==result?.index||over?.r!==result?.r||(easy()&&over?.x!==result?.x)||(!P.fixed({type:placing})&&result?.z!==over?.z&&P.goals.some(t=>t.type===placing&&(t.z===result?.z||t.z===over?.z)));
      over=result;
      if(easy()){
        hold(e,result);
        if(changed||!p.painted){
          p.painted=true;
          $('hint').textContent=result?'已对齐 · 松手安放':'拖到绿色虚影上';
          guides();
        }
        return;
      }
      if(changed)refresh();
      guides();
      return;
    }
    queue(true);
  }
  function release(e){
    const p=pointer;if(!p||p.id!==e.pointerId)return;
    const releaseTarget=p.dragged&&!p.orbit&&placing?target(e.clientX,e.clientY):null;
    pointer=null;carry.hidden=true;
    if(!p.dragged){
      if(p.type)begin(p.type);
      else choose(e.clientX,e.clientY);
    }else if(!p.orbit&&placing){
      const drop=releaseTarget;
      if(drop)place(drop);
      else if(moving>=0){clear();sync();toast('未落位，已放回原处')}
      else{over=easy()?available(placing)[0]||null:null;turn=null;refresh();guides();toast(easy()?'未落位，请拖到绿色虚影上':'未放置，请重新选择位置')}
    }else queue();
  }
  function cancelDrag(){pointer=null;clear();sync()}
  window.addEventListener('blur',()=>{if(pointer)cancelDrag()});
  document.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)cancelDrag()});
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointer)return;
    $('options').hidden=true;
    canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,angle,tilt,hit:hit(e.clientX,e.clientY),ghost:floating(e.clientX,e.clientY)};
  };
  canvas.onpointermove=drag;canvas.onpointerup=release;canvas.onpointercancel=cancelDrag;
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.65,Math.min(2.4,zoom*Math.exp(-e.deltaY*.001)));queue(true)};
  function dialog(title,html,actions=[]){
    $('heading').textContent=title;$('body').innerHTML=html;$('actions').replaceChildren();
    for(const [label,fn,primary] of actions){
      const b=document.createElement('button');b.textContent=label;b.className=primary?'primary':'';
      b.onclick=()=>{panel.close();fn()};$('actions').append(b);
    }
    if(!panel.open)panel.showModal();
  }
  function tasks(){
    if(!easy()){
      const list=pieces.map((p,i)=>'<button data-piece="'+i+'">'+(i+1)+'　'+P.names[p.type]+
        (P.free&&P.variants[p.type]?' · '+P.variants[p.type][p.index]:'')+'</button>').join('');
      dialog('已放置 · '+pieces.length+' 件','<small>点选条目可编辑被遮挡的构件。</small><div class="inventory">'+list+'</div>',
        [['操作说明',help],['继续建造',()=>{},true]]);
      for(const b of $('body').querySelectorAll('[data-piece]'))b.onclick=()=>{
        panel.close();clear();selected=+b.dataset.piece;sync();
      };
      return;
    }
    const a=P.assess(pieces);
    dialog('建造任务',P.groups.map(([name,...list],i)=>'<button data-group="'+i+'">'+(a.done[i]?'✓　':'○　')+name+'　'+list.filter(j=>a.ok[j]).length+' / '+list.length+'</button>').join('')+
      '<p>点选任务，定位下一件构件。空白处拖动可转动沙盘。</p>',[['操作说明',help],['继续建造',()=>{},true]]);
    for(const button of $('body').querySelectorAll('button')){
      button.onclick=()=>{
        const j=P.groups[+button.dataset.group].slice(1).find(i=>!a.ok[i]);
        panel.close();if(j===undefined)return;
        const goal=P.goals[j],type=goal.type;
        const misplaced=pieces.findIndex(p=>p.type===type&&!P.goals.some(t=>P.matches(p,t)));
        if(buttons[type].hidden)filter('全部');
        buttons[type].scrollIntoView({block:'nearest'});
        begin(type,misplaced);if(!placing)return;
        if(P.valid(P.item(j),pieces.filter((_,i)=>i!==misplaced))){turn=null;over=P.item(j);refresh();queue()}
        else toast('目标位置被占用，请先移开其他陈设');
      };
    }
  }
  function help(){
    const how=easy()?'从「石铺地」开始，拖到绿色虚影上松手安放。点上方任务可找到下一件。':
      P.free?'选好构件后，点地面安放。门殿、石门、门侧墙和厢房可在底栏选规格。构件可重复使用，交差时再核对位置、朝向和数量。':
      '从「石铺地」开始。按图找准房间，再把构件拖到合适的位置。';
    dialog('营造指南','<p>先看平面图，沿墓门往里走，依次是甬道、前庭、中庭和棺室。</p><p>'+how+'</p>'+
      '<p>建造进度自动保存。拖动空地转动沙盘，滚轮缩放。点选构件后，可用右侧工具调整。</p><small>R 旋转　M 移动　Delete 拆除<br>Esc 取消　Ctrl + Z 撤销</small>',
      [['返回建造',()=>{}],['查看图纸',plans,true]]);
  }
  const evidence={
    screen:['棺床后方的琉璃影壁上，嵌着一面双龙盘。','5 后殿/后殿 寝宫.jpg','5 后殿/后殿_镂空描金彩釉双龙盘.jpeg'],
    chamber:['穿过最后一道门殿，就到了安放棺椁的棺室。','5 后殿/后殿 寝宫.jpg'],
    wings:['墓门外，两道石墙向两侧斜展，形似「八」字。','1 地下墓入口/入口近处正面图.jpg'],
    gate:['从墓门往里看，三座门殿沿中轴依次排开。','1 地下墓入口/入口近处正面图.jpg','3 正庭 正殿/正庭_大门龙头.jpg','3 正庭 正殿/正庭_两侧门龙头.jpg'],
    doors:['墓门的每扇石门上，门钉排成九行九列。','2 前庭 前殿/前庭 前殿.jpg','4 中庭/中庭纵深图.jpg'],
    flanks:['甬道、前庭和中庭两侧各有一对厢房。','3 正庭 正殿/正庭配殿.png','3 正庭 正殿/2窗花纹样.jpeg'],
    ears:['棺室两侧各有一间耳室。','5 后殿/后殿耳室.png','4 中庭/中庭.jpg'],
    stele:['《大明蜀僖王圹志》立于甬道中央。','2 前庭 前殿/碑额.jpeg','2 前庭 前殿/碑文.jpeg'],
    burner:['圹志碑前立着一座石雕燔炉。','2 前庭 前殿/前庭 前殿.jpg','2 前庭 前殿/前庭_石雕燔炉.jpeg'],
    table:['中庭有三张石供桌，正中的桌下设石凳。棺床前另有一张。','4 中庭/中庭.jpg','5 后殿/后殿_棺床截面.jpeg'],
    throne:['中庭的红砂石宝座上刻有龙纹。','4 中庭/中庭_红砂石龙纹宝座正面图.jpeg','4 中庭/2龙椅纹样.jpeg'],
    bed:['棺室中央是须弥座石棺床，床面留有长方形土槽。','5 后殿/后殿 寝宫.jpg','5 后殿/后殿_棺床截面右侧.png'],
    disc:['棺床后的双龙盘上，两条龙相向戏珠。','5 后殿/后殿_镂空描金彩釉双龙盘.jpeg','5 后殿/后殿 寝宫.jpg'],
    lotus:['棺室顶上，八瓣莲花各饰一宝。','5 后殿/藻井全面图.jpg','5 后殿/壁画轮盘 (1).jpeg','5 后殿/壁画云纹.jpeg']
  };
  function reference(){showEvidence(placing||pieces[selected]?.type)}
  function showEvidence(type){
    if(!evidence[type])return plans();
    const [note,...files]=evidence[type];
    dialog(P.names[type],'<p>'+note+'</p><div class="evidence">'+files.map(f=>{
      const path='../2 僖王陵/'+f;
      return '<a href="'+path+'" target="_blank" rel="noopener"><img src="'+path+'" alt="'+P.names[type]+'实景">查看原图 ↗</a>';
    }).join('')+'</div>');
  }
  function plans(){
    readPlan=true;refresh();
    const sheets=[
      ['地宫平面图','平面图','入口在左','墓门　→　甬道　→　前庭　→　中庭　→　棺室'],
      ['地宫剖面图','纵剖面图','入口在右','棺室　←　中庭　←　前庭　←　甬道　←　墓门'],
      ['地宫剖面图注解','手绘透视图','入口在左','1978 年考古队员手绘']
    ];
    dialog('营造图纸','<div class="sheetTabs">'+sheets.map(([,name],i)=>'<button data-sheet="'+i+'">'+name+'</button>').join('')+
      '</div><figure class="drawing"><a id="original" target="_blank" rel="noopener"><img id="drawing" alt=""></a><figcaption id="route"></figcaption></figure>'+
      '<details><summary>地宫尺寸</summary>长约 28 米，宽 8.96 米，高 6.59 米。甬道、前庭、中庭与棺室的净宽依次为 5.88 米、约 7 米、约 7 米和 3.60 米。</details>',
      [['俯视对图',()=>$('topView').onclick()],['返回沙盘',()=>{},true]]);
    const tabs=$('body').querySelectorAll('[data-sheet]');
    function page(i){
      const [file,name,direction,route]=sheets[i];
      for(const b of tabs)b.setAttribute('aria-pressed',String(+b.dataset.sheet===i));
      $('drawing').alt=name+' · '+direction;
      $('original').href=file+'.jpg';$('drawing').src=displayPhoto(file+'.jpg');
      $('original').title='打开原图';
      $('route').textContent=direction+'　｜　'+route;
    }
    for(const b of tabs)b.onclick=()=>page(+b.dataset.sheet);
    page(0);
  }
  function submit(){
    clear();zoom=1;angle=home.angle;tilt=home.tilt;sync();
    const a=P.assess(pieces);lastResult={score:a.score,ending:a.ending};
    if(!unlocked.includes(a.ending))unlocked.push(a.ending);
    save();
    WorkshopAudio.play('submit');
    WorkshopCollect.submitted(pieces.length);
    const passed=a.score>=a.passMark;
    const copy={'营陵巧匠':'监工收起图纸，笑道：「好手艺！这座地宫，准予交差。」','顺利交差':'监工在工册上落了印。「辛苦了，今日便可交差。」','继续营建':'监工在图上圈出了下一步。再得 '+(a.passMark-a.score)+' 分就能交差。'};
    dialog(a.ending,'<div class="score">'+a.score+' / 100</div><canvas id="built"></canvas>'+copy[a.ending]+
      (a.issues.length?'<details'+(passed?'':' open')+'><summary>'+(passed?'精进建议':'下一步')+' · '+a.issues.length+' 项</summary><div class="review">'+a.issues.join('<br>')+'</div></details>':'')+WorkshopCollect.summary()+'<p class="afterword">选「继续人生」，看看多年后谁会来敲门。</p>',
      [[passed?'继续完善':'继续建造',()=>{}],['前往地图',()=>window.MapTransition.go(document.querySelector('a.back').href)],['查看实景',()=>WorkshopAudio.navigate(document.querySelector('nav a').href)],['继续人生',()=>WorkshopAudio.navigate('../动画/盗墓支线/index.html'),true]]);
    const snap=$('built');snap.width=680;snap.height=345;snap.style.width='100%';
    const shot=snap.getContext('2d'),assembly=scene,lighting=light;
    const draw=t=>{
      const f=ease(t);
      R.draw(shot,assembly,R.camera(680,345,.78+.435*f,.58+.20*f,17.5+1.2*f,340,203),lighting,-1,t<1);
    };
    if(reduced||!pieces.length||!passed){draw(1);return}
    const start=performance.now();let last=-100;
    function present(now){
      if(!panel.open||scene!==assembly||$('built')!==snap)return;
      const t=Math.min(1,Math.max(0,(now-start)/1800));
      if(now-last>=33||t===1){draw(t);last=now}
      if(t<1)requestAnimationFrame(present);
    }
    present(start);
  }
  $('cancel').onclick=cancelDrag;
  $('source').onclick=reference;
  $('blueprint').onclick=plans;
  $('switchMode').onclick=pickMode;
  $('resume').onclick=()=>modes.close();
  modes.oncancel=e=>{if(!mode)e.preventDefault()};
  $('variant').onchange=()=>{variant=Number($('variant').value);over=null;guides()};
  $('close').onclick=()=>panel.close();
  $('more').onclick=()=>{$('options').hidden=!$('options').hidden};
  $('options').onclick=()=>{$('options').hidden=true};
  $('fit').onclick=()=>{angle=home.angle;tilt=home.tilt;zoom=1;queue()};
  $('topView').onclick=()=>{
    // Match the orientation of the supplied archaeological plan, with +Z on the left.
    angle=Math.PI/2;tilt=Math.PI/2;zoom=1;
    if(covered){covered=false;rebuild();refresh()}
    queue();toast('入口在左，与平面图同向');
  };
  $('roof').onclick=()=>{const next=!covered;clear();covered=next;sync()};
  $('help').onclick=help;$('plans').onclick=plans;$('tasks').onclick=tasks;
  $('reset').onclick=()=>dialog('清空全部构件？','仅清空当前模式的构件。刷新前可撤销这次操作。',[['取消',()=>{}],['清空构件',()=>commit([]),true]]);
  $('submit').onclick=submit;
  for(const t of ['move','rotate','undo','remove'])$(t).onclick=()=>edit(t);
  addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||!mode)return;
    if(e.target===$('variant')&&['ArrowDown','ArrowUp','Enter',' '].includes(e.key))return;
    const k=e.key.toLowerCase();
    if(k==='escape'){cancelDrag();$('options').hidden=true}
    else if(k==='delete'||k==='backspace')edit('remove');
    else if(k==='r')edit('rotate');
    else if(k==='m')edit('move');
    else if(k==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();edit('undo')}
  });
  addEventListener('resize',resize);
  rebuild();refresh();resize();pickMode();
  const resumeMode=new URLSearchParams(location.search).get('resume');
  if(Object.hasOwn(labels,resumeMode))$(resumeMode).click();
})();

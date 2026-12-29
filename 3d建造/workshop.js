(() => {
  'use strict';
  const $=id=>document.getElementById(id), P=WorkshopPlan, R=Diorama;
  const icons={
    back:'M15 4l-8 8 8 8',close:'M5 5l14 14M19 5L5 19',
    rotate:'M20 8a9 9 0 0 0-16 0m0-5v5h5M4 16a9 9 0 0 0 16 0m0 5v-5h-5',
    move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
    remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    undo:'M9 4L3 10l6 6M3 10h11a6 6 0 1 1 0 12',
    more:'M4 12h.8m6.8 0h.8m6.8 0h.8',
    plan:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17M16 5v17',
    gate:'M2 9q4 0 6-5h8q2 5 6 5zM5 9v11m14-11v11M2 20h20M9 20v-7h6v7M7 4h10'
  };
  for(const el of document.querySelectorAll('[data-icon]')){
    el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[el.dataset.icon]+'"/></svg>');
  }
  const key='shu-xi.workshop.v1', canvas=$('world'),overlay=$('guide');
  const ctx=canvas.getContext('2d'), g=overlay.getContext('2d');
  const staticScene=P.structure(),roof=SiteModel.build(2,{type:'vault'});
  const undo=[],buttons={},panel=$('panel');
  let pieces=P.start(),selected=-1,placing=null,moving=-1,over=null;
  const home={angle:1.02,tilt:.495};
  let zoom=1,angle=home.angle,tilt=home.tilt,covered=false,width,height,view,ids,ratio,light,scene,frame;
  let pointer=null,noticeTimer,lastResult=null,unlocked=[],fresh=true,animation=0;
  function toast(msg,ms=2400){
    clearTimeout(noticeTimer);$('notice').textContent=msg;
    noticeTimer=setTimeout(()=>$('notice').textContent='',ms);
  }
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved&&Array.isArray(saved.parts)&&saved.parts.length<=P.goals.length&&
      saved.parts.every((p,i)=>P.valid(p,saved.parts.slice(0,i)))&&Object.keys(P.names).every(t=>saved.parts.filter(p=>p.type===t).length<=count(t))){
      pieces=saved.parts;unlocked=Array.isArray(saved.unlocked)?saved.unlocked:[];
      lastResult=saved.result;fresh=false;
    }
  }catch{toast('浏览器暂存不可用，请保持页面打开')}
  function save(){
    try{
      localStorage.setItem(key,JSON.stringify({parts:pieces,node:lastResult?'assessment':'building',result:lastResult,unlocked}));
      return true;
    }catch{toast('暂存失败，请检查浏览器存储权限');return false}
  }
  const mobile=()=>innerWidth<=innerHeight;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function camera(scale){
    const w=Math.round(width*scale),h=Math.round(height*scale);
    const side=Math.abs(Math.cos(angle)),along=Math.abs(Math.sin(angle));
    const spanX=9.6*side+30*along,spanY=(9.6*along+30*side)*Math.sin(tilt)+7.7*Math.cos(tilt);
    const k=Math.min(width*(mobile()?.85:.797)/spanX,height*(mobile()?.53:.74)/spanY)*zoom*scale;
    return R.camera(w,h,angle,tilt,k,w*(mobile()?.468:.49),h*(mobile()?.46:.41)+k*2.12*Math.cos(tilt));
  }
  function rebuild(){
    scene=[...staticScene,...pieces.map((p,i)=>i===moving?null:P.mesh(p,i+3))];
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
  function render(fast=false){
    const density=fast?Math.min(1,890/width):Math.min(2.4,Math.max(1.45,devicePixelRatio),2160/width,1650/height);
    const v=camera(density);
    if(!fast&&worker){
      const {project,ground,...matrix}=v;
      pending={scene,view:matrix,light,selection:selected<0?-1:selected+3,epoch,density};
      requestStill();return;
    }
    if(canvas.width!==v.w||canvas.height!==v.h){canvas.width=v.w;canvas.height=v.h}
    ids=R.draw(ctx,scene,v,light,selected<0?-1:selected+3,fast);
    view=camera(1);ratio=density;
    preview(v,fast);
  }
  function preview(v,fast){
    if(placing&&over&&!covered){
      const lift=P.fixed(over)?1.08:.7;
      const ghost=P.mesh(over,100,lift);
      // Draw the lifted preview on its own transparent crop without recomputing the base image.
      const [x,y]=v.project(over.x,lift,over.z),k=v.scale;
      const temp=document.createElement('canvas');
      temp.width=Math.ceil(k*9);temp.height=Math.ceil(k*9);
      const left=Math.floor(x-k*4.5),top=Math.floor(y-k*6);
      R.draw(temp.getContext('2d'),[ghost],{...v,w:temp.width,h:temp.height,x:v.x-left,y:v.y-top},light,-1,fast);
      ctx.drawImage(temp,left,top);
    }
    guides();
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
  function guides(){
    g.clearRect(0,0,width,height);
    const at=(x,z,y=0)=>view.project(x,y,z);
    g.save();
    g.strokeStyle='#ddd6b68c';g.lineWidth=1;
    const orbitY=mobile()?height*.71:height*.73;
    const radius=Math.min(width*.277,height*.51);
    g.beginPath();g.ellipse(width*.5,orbitY-height*.135,radius,height*.135,0,.15,2.13);g.stroke();
    g.translate(width*.5,orbitY);g.rotate(Math.PI/4);g.fillStyle='#183437';g.fillRect(-4,-4,8,8);g.strokeRect(-4,-4,8,8);g.restore();
    if(!placing||covered)return;
    const candidates=available(placing);
    for(const p of candidates){
      if(over&&P.distance(p,over)<.1)continue;
      const [x,y]=at(p.x,p.z);
      g.fillStyle='#183c3bea';g.strokeStyle='#c4f9dc';g.lineWidth=1.2;
      g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill();g.stroke();
      g.beginPath();g.moveTo(x-4,y);g.lineTo(x+4,y);g.moveTo(x,y-4);g.lineTo(x,y+4);g.stroke();
    }
    if(!over)return;
    const [w,d]=P.size(over),lift=P.fixed(over)?1.08:.7;
    g.save();g.strokeStyle='#cdffe0';g.shadowColor='#81ffaa';g.shadowBlur=7;
    for(const l of [-1,1])for(const t of [-1,1]){
      const x=over.x+w*l,z=over.z+d*t;
      g.beginPath();g.setLineDash([3,4]);g.lineWidth=1;g.moveTo(...at(x,z));g.lineTo(...at(x,z,lift));g.stroke();
      g.setLineDash([]);g.lineWidth=2.3;g.beginPath();g.moveTo(...at(x-l*Math.min(.45,w*.55),z));
      g.lineTo(...at(x,z));g.lineTo(...at(x,z-t*Math.min(.4,d*.75)));g.stroke();
    }
    g.restore();
  }
  function sparkle(p){
    if(reduced)return;
    const start=performance.now(),ticket=++animation;
    function paint(now){
      if(ticket!==animation)return;
      guides();
      const f=(now-start)/580;
      if(f>1)return;
      const [x,y]=view.project(p.x,.34,p.z);
      g.save();g.globalAlpha=1-f;g.strokeStyle='#b4facf';g.fillStyle='#e5ffdf';g.lineWidth=2;
      g.beginPath();g.ellipse(x,y,(1+f)*view.scale,.42*(1+f)*view.scale,0,0,Math.PI*2);g.stroke();
      for(let i=0;i<12;i++)g.fillRect(x+Math.sin(i*13)*view.scale*(1+f),y-f*(25+i*5),3,3);
      g.restore();requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  }
  function count(type){return P.goals.filter(t=>t.type===type).length}
  function available(type){
    const others=pieces.filter((_,i)=>i!==moving);
    return P.goals.flatMap((t,i)=>t.type===type&&P.valid(P.item(i),others)?[P.item(i)]:[]);
  }
  function target(x,y){
    const [X,Z]=view.ground(x,y);
    const options=available(placing);
    const dist=p=>Math.hypot(...view.project(p.x,0,p.z).map((n,i)=>n-(i?y:x)));
    const near=options.sort((a,b)=>dist(a)-dist(b))[0];
    if(near&&dist(near)<Math.max(19,view.scale*(P.fixed(near)?1.85:.63)))return {...near,r:over?.r||0};
    if(P.fixed({type:placing}))return null;
    const p={type:placing,x:X,z:Z,r:over?.r||0};
    return P.valid(p,pieces.filter((_,i)=>i!==moving))?p:null;
  }
  function clear(){
    placing=null;over=null;moving=-1;selected=-1;covered=false;animation++;
  }
  function refresh(){
    const a=P.assess(pieces);
    $('meter').innerHTML=a.done.map(b=>'<i class="'+(b?'done':'')+'"></i>').join('');
    $('goal').textContent=covered?'券顶全览':placing?(P.fixed(over||{type:placing})&&over?P.goals[(placing==='gate'?0:4)+over.index].label:'安放'+P.names[placing]):selected>=0?'已选 · '+P.names[pieces[selected].type]:a.issues.length?P.goals[a.ok.indexOf(false)].label:'地宫已成';
    $('tasks').title='建造进度 '+a.done.filter(Boolean).length+'/5 · 查看任务';
    for(const t in buttons){
      buttons[t].classList.toggle('active',t===placing||pieces[selected]?.type===t);
      buttons[t].setAttribute('aria-pressed',String(t===placing));
      buttons[t].title=P.names[t]+' · 已放置 '+pieces.filter(p=>p.type===t).length+'/'+count(t);
    }
    $('undo').disabled=!undo.length;
    $('roof').textContent=covered?'剖开券顶':'合上券顶';
    $('move').classList.toggle('active',moving>=0);
  }
  function sync(){rebuild();refresh();queue()}
  function commit(next){
    undo.push(pieces);if(undo.length>50)undo.shift();
    pieces=next;lastResult=null;clear();sync();save();
  }
  function begin(type,index=-1,quiet=false){
    clear();moving=index;
    if(index<0&&pieces.filter(p=>p.type===type).length>=count(type)){
      selected=pieces.findIndex(p=>p.type===type);
      toast('已全部放置 · 点选场中构件可调整位置');sync();return;
    }
    placing=type;over=index>=0?{...pieces[index]}:available(type)[0]||null;
    if(!quiet)toast(P.fixed({type})?'点击悬浮构件或亮点落位':'点击亮点吸附，也可在空地自由摆放');
    sync();
  }
  function place(p){
    if(!p||!P.valid(p,pieces.filter((_,i)=>i!==moving))){toast('这里放不下，试试亮点处');return}
    const list=pieces.slice();if(moving<0)list.push(p);else list[moving]=p;
    const before=P.assess(pieces),after=P.assess(list);
    commit(list);
    const j=after.done.findIndex((b,i)=>b&&!before.done[i]);
    toast(j>=0?P.groups[j][0]+' · 已完成':P.names[p.type]+'已落位',1450);sparkle(p);
  }
  function edit(action){
    if(action==='undo'){
      if(!undo.length)return;
      pieces=undo.pop();lastResult=null;clear();sync();save();return;
    }
    if(action==='rotate'&&over){
      const p={...over,r:(over.r+(P.fixed(over)?2:1))%4};
      if(P.valid(p,pieces.filter((_,i)=>i!==moving))){over=p;queue()}else toast('旋转空间不足');
      return;
    }
    const i=moving>=0?moving:selected;
    if(i<0){toast('请先点选场中的构件');return}
    if(action==='remove')commit(pieces.filter((_,j)=>j!==i));
    if(action==='move')begin(pieces[i].type,i);
    if(action==='rotate'){
      const p={...pieces[i],r:(pieces[i].r+(P.fixed(pieces[i])?2:1))%4};
      if(!P.valid(p,pieces.filter((_,j)=>i!==j)))return toast('旋转空间不足');
      const a=pieces.slice();a[i]=p;commit(a);selected=i;refresh();queue();
    }
  }
  function catalog(){
    for(const [type,name] of Object.entries(P.names)){
      const b=document.createElement('button'),icon=document.createElement('canvas');
      icon.width=240;icon.height=180;
      const k={gate:32,doors:60,table:113,bed:42,stele:61,burner:116}[type];
      const chunks=[SiteModel.build(9,{type,open:false})],shadow=R.sunshine(chunks,380,12);
      const v=R.camera(240,180,.42,.34,k,120,{gate:156,doors:161,table:128,stele:163,burner:148,bed:111}[type]);
      R.draw(icon.getContext('2d'),chunks,v,shadow);
      b.className='part';b.append(icon,name);$('catalog').append(b);buttons[type]=b;
      b.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        b.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,type};
      });
      b.addEventListener('click',e=>{if(!e.detail)begin(type)});
      b.onpointermove=drag;b.onpointerup=release;b.onpointercancel=cancelDrag;
    }
  }
  function hit(x,y){return ids[Math.floor(y*ratio)*canvas.width+Math.floor(x*ratio)]-3}
  function floating(x,y){
    if(!over)return false;
    const [u,v]=view.project(over.x,P.fixed(over)?2.7:1.1,over.z);
    return Math.abs(x-u)<view.scale*(P.size(over)[0]+.5)&&Math.abs(y-v)<view.scale*(P.fixed(over)?2.3:1.4);
  }
  function choose(x,y){
    if(covered){clear();sync();return}
    if(placing){
      const p=target(x,y);
      if(p&&P.fixed(p)||floating(x,y))return place(p&&P.fixed(p)?p:over);
      if(p)return place(p);
    }
    const id=hit(x,y);
    clear();selected=id>=0?id:-1;sync();
    if(selected>=0)toast('旋转、移动或拆除 · 也可直接拖动');
  }
  function drag(e){
    const p=pointer;
    if(!p||p.id!==e.pointerId)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!p.dragged&&Math.hypot(dx,dy)>6){
      p.dragged=true;
      if(p.type)begin(p.type,-1,true);
      else if(!covered&&p.hit>=0&&!placing)begin(pieces[p.hit].type,p.hit,true);
      else if(!p.ghost)p.orbit=true;
    }
    if(!p.dragged)return;
    if(p.orbit){
      angle=p.angle+dx*.007;tilt=Math.max(.2,Math.min(1.52,p.tilt+dy*.006));
    }else if(placing){
      const result=target(e.clientX,e.clientY);
      p.target=result;
      if(result){over=result;refresh()}
      else {over=null;guides()}
    }
    queue(true);
  }
  function release(e){
    const p=pointer;if(!p||p.id!==e.pointerId)return;
    pointer=null;
    if(!p.dragged){
      if(p.type)begin(p.type);
      else choose(e.clientX,e.clientY);
    }else if(!p.orbit&&placing){
      if(p.target)place(p.target);
      else{clear();sync();toast('已取消放置')}
    }else queue();
  }
  function cancelDrag(){pointer=null;clear();sync()}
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
    const a=P.assess(pieces);
    dialog('建造任务',P.groups.map(([name,...list],i)=>'<button data-group="'+i+'">'+(a.done[i]?'✓　':'○　')+name+'　'+list.filter(j=>a.ok[j]).length+' / '+list.length+'</button>').join('')+
      '<p>点选任务，定位下一件构件。空白处拖动可转动沙盘。</p>',[['操作说明',help],['继续建造',()=>{},true]]);
    for(const button of $('body').querySelectorAll('button')){
      button.onclick=()=>{
        const j=P.groups[+button.dataset.group].slice(1).find(i=>!a.ok[i]);
        panel.close();if(j===undefined)return;
        const goal=P.goals[j],type=goal.type;
        const misplaced=pieces.findIndex(p=>p.type===type&&!P.goals.some(t=>t.type===type&&P.distance(p,t)<.84&&p.r===0));
        begin(type,misplaced);
        if(P.valid(P.item(j),pieces.filter((_,i)=>i!==misplaced))){over=P.item(j);refresh();queue()}
        else toast('目标位置被占用，请先移开其他陈设');
      };
    }
  }
  function help(){
    dialog('拼装地宫','<p>点击底部构件，再点击悬浮预览或地面亮点放置。也可以从下方直接拖入沙盘。</p><p>门殿和石门沿中轴线吸附，可翻转 180°。陈设可以自由摆放，按 90° 旋转。点选已建构件，可用右侧按钮调整。按 Esc 或点空白取消。</p><p>拖动空地旋转视角，滚轮缩放。点左上角任务可定位未完成的构件。先安好四座门殿、入口石门和棺床，再补齐陈设。</p><small>进度保存在当前浏览器。交差后仍可继续修改或直接查看实景。</small>');
  }
  function plans(){
    dialog('营造图纸',['地宫平面图','地宫剖面图','地宫剖面图注解'].map((n,i)=>'<a target="_blank" rel="noopener" href="'+n+'.jpg">'+['平面图 · 入口在右','纵剖面图','手绘透视图 · 入口在左'][i]+' ↗<img alt="'+n+'" src="'+n+'.jpg"></a>').join('')+
      '<details><summary>史料与演绎</summary><p>参考项目收录的考古图纸、1978 年手绘剖面及蜀僖王陵实景。地宫长约 28 米、宽 8.96 米、高 6.59 米。甬道、前庭、中庭、棺室的内部宽度依次取 5.88、7、7、3.60 米。</p><p>纵向分段、剖切高度、纹饰和色彩经过艺术化简化。任务、评分及匠人结局为游戏演绎。</p></details>');
  }
  function submit(){
    clear();zoom=1;angle=home.angle;tilt=home.tilt;sync();
    const a=P.assess(pieces);lastResult={score:a.score,ending:a.ending};
    if(!unlocked.includes(a.ending))unlocked.push(a.ending);
    save();
    const copy={'营陵巧匠':'监工绕着地宫走了两圈，没挑出毛病。你终于可以回家了。','侥幸过关':'监工看了看图纸，又看了看你的地宫。「罢了，能交差。」','奉命返工':'监工把图样递了回来，指了指还需调整的地方。'};
    dialog(a.ending,'<div class="score">'+a.score+' / 100</div><canvas id="built"></canvas>'+copy[a.ending]+
      (a.issues.length?'<details open><summary>待调整 · '+a.issues.length+' 项</summary>'+a.issues.join('<br>')+'</details>':''),
      [[a.ending==='奉命返工'?'返回返工':'继续完善',()=>{}],['前往地图',()=>window.MapTransition.go(document.querySelector('a.back').href)],['查看实景',()=>location.href=document.querySelector('nav a').href,true]]);
    const snap=$('built');snap.width=680;snap.height=345;snap.style.width='100%';
    R.draw(snap.getContext('2d'),scene,R.camera(680,345,.94,.56,18,340,216),light);
  }
  $('close').onclick=()=>panel.close();
  $('more').onclick=()=>{$('options').hidden=!$('options').hidden};
  $('options').onclick=()=>{$('options').hidden=true};
  $('fit').onclick=()=>{angle=home.angle;tilt=home.tilt;zoom=1;queue()};
  $('roof').onclick=()=>{const next=!covered;clear();covered=next;sync()};
  $('help').onclick=help;$('plans').onclick=plans;$('tasks').onclick=tasks;
  $('reset').onclick=()=>dialog('清空全部构件？','保留基座和侧墙。清空后可以用撤销恢复，刷新页面后无法撤销。',[['取消',()=>{}],['清空构件',()=>commit([]),true]]);
  $('submit').onclick=submit;
  $('save').onclick=()=>{if(save())toast('已暂存到当前浏览器')};
  for(const t of ['move','rotate','undo','remove'])$(t).onclick=()=>edit(t);
  addEventListener('keydown',e=>{
    if(panel.open)return;
    const k=e.key.toLowerCase();
    if(k==='escape'){cancelDrag();$('options').hidden=true}
    else if(k==='delete'||k==='backspace')edit('remove');
    else if(k==='r')edit('rotate');
    else if(k==='m')edit('move');
    else if(k==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();edit('undo')}
    else if(k==='enter'&&over&&e.target===canvas)place(over);
  });
  addEventListener('resize',resize);
  catalog();
  if(fresh){placing='gate';over=P.item(2)}
  rebuild();refresh();resize();
  if(fresh)toast('点按悬浮门殿落位 · 拖动空地旋转',4800);
})();

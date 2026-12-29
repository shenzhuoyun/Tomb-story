(()=>{
  const base=new URL('.',document.currentScript.src);
  const files={
  "2 僖王陵/0 地上墓入口/IMG_3972.jpeg": "web-media/p000.jpg",
  "2 僖王陵/0 地上墓入口/大门正对图.jpg": "web-media/p001.jpg",
  "2 僖王陵/1 地下墓入口/入口纵深.jpeg": "web-media/p002.jpg",
  "2 僖王陵/1 地下墓入口/入口近处正面图.jpg": "web-media/p003.jpg",
  "2 僖王陵/2 前庭 前殿/前庭 前殿.jpg": "web-media/p004.jpg",
  "2 僖王陵/2 前庭 前殿/碑额.jpeg": "web-media/p005.jpg",
  "2 僖王陵/2 前庭 前殿/碑文.jpeg": "web-media/p006.jpg",
  "2 僖王陵/2 前庭 前殿/前庭_石雕燔炉.jpeg": "web-media/p007.jpg",
  "2 僖王陵/2 前庭 前殿/龙纹.png": "web-media/p008.jpg",
  "2 僖王陵/3 正庭 正殿/正庭 正殿.jpg": "web-media/p009.jpg",
  "2 僖王陵/3 正庭 正殿/正庭配殿.png": "web-media/p010.jpg",
  "2 僖王陵/3 正庭 正殿/2窗花纹样.jpeg": "web-media/p011.jpg",
  "2 僖王陵/3 正庭 正殿/正庭_大门龙头.jpg": "web-media/p012.jpg",
  "2 僖王陵/3 正庭 正殿/正庭_两侧门龙头.jpg": "web-media/p013.jpg",
  "2 僖王陵/4 中庭/中庭.jpg": "web-media/p014.jpg",
  "2 僖王陵/5 后殿/后殿耳室.png": "web-media/p015.jpg",
  "2 僖王陵/4 中庭/中庭_红砂石龙纹宝座正面图.jpeg": "web-media/p016.jpg",
  "2 僖王陵/4 中庭/2龙椅纹样.jpeg": "web-media/p017.jpg",
  "2 僖王陵/5 后殿/后殿 寝宫.jpg": "web-media/p018.jpg",
  "2 僖王陵/5 后殿/后殿_棺床截面右侧.png": "web-media/p019.jpg",
  "2 僖王陵/5 后殿/后殿_棺床截面.jpeg": "web-media/p020.jpg",
  "2 僖王陵/5 后殿/后殿_镂空描金彩釉双龙盘.jpeg": "web-media/p021.jpg",
  "2 僖王陵/5 后殿/后殿_镂空描金彩釉双龙盘 未褪色版.jpeg": "web-media/p022.jpg",
  "2 僖王陵/5 后殿/藻井全面图.jpg": "web-media/p023.jpg",
  "2 僖王陵/5 后殿/壁画轮盘 (1).jpeg": "web-media/p024.jpg",
  "2 僖王陵/5 后殿/壁画云纹.jpeg": "web-media/p025.jpg",
  "3 昭王陵/昭王陵外部.jpg": "web-media/p026.jpg",
  "3 昭王陵/1墓道.jpg": "web-media/p027.jpg",
  "3 昭王陵/2前庭.jpg": "web-media/p028.jpg",
  "3 昭王陵/3中庭.jpeg": "web-media/p029.jpg",
  "3 昭王陵/龙纹.jpg": "web-media/p030.jpg",
  "3 昭王陵/王妃碑扫描.jpeg": "web-media/p031.jpg",
  "3 昭王陵/王妃碑.jpg": "web-media/p032.jpg",
  "3 昭王陵/后殿.jpg": "web-media/p033.jpg",
  "3 昭王陵/过仙桥小门细节图.jpeg": "web-media/p034.jpg",
  "3 昭王陵/过仙桥.jpg": "web-media/p035.jpg",
  "3 昭王陵/云龙纹样 左边.jpg": "web-media/p036.jpg",
  "3 昭王陵/丹凤朝阳图案 右边.jpg": "web-media/p037.jpg",
  "3 昭王陵/龙纹整体.jpg": "web-media/p038.jpg",
  "4 其他遗址/怀王陵/地宫八字墙及正门图纸.jpg": "web-media/p039.jpg",
  "4 其他遗址/朱悦燫墓/正视图.jpg": "web-media/p040.jpg",
  "3 昭王陵/过仙桥侧面图.jpeg": "web-media/p041.jpg",
  "3 昭王陵/中庭左右两侧.jpeg": "web-media/p042.jpg"
};
  const originals=new Map(Object.entries(files).map(([key,file])=>[new URL(file,base).href,new URL(key,base).href]));
  window.displayPhoto=src=>{
    const url=new URL(src,location.href);
    if(!url.href.startsWith(base.href))return src;
    let key;
    try{key=decodeURIComponent(url.href.slice(base.href.length))}catch{return src}
    return Object.hasOwn(files,key)?new URL(files[key],base).href:src;
  };
  const warm=new Map();
  window.warmPhoto=src=>{
    if(!src)return;
    const url=displayPhoto(src);
    if(warm.has(url))return;
    const img=new Image();
    img.fetchPriority='low';img.decoding='async';img.src=url;
    warm.set(url,img);
    if(warm.size>3)warm.delete(warm.keys().next().value);
  };
  document.addEventListener('error',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement)||!img.src)return;
    const url=new URL(img.src);
    if(originals.has(url.href)){img.src=originals.get(url.href);return}
    if(url.origin===location.origin&&!url.searchParams.has('retry')){
      const failed=img.src;url.searchParams.set('retry','1');
      setTimeout(()=>{if(img.src===failed)img.src=url.href},450);
    }else if(img.id==='sceneImg'){
      const b=document.getElementById('retryPhoto');if(b)b.hidden=false;
    }
  },true);
})();
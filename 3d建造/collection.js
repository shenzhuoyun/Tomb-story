// Historical cards and rewards do not consult the reconstruction score.
window.WorkshopCollect = (() => {
  const volumes = [
    {id:'wood', volume:'卷壹', title:'以石仿木', types:['gate','flanks'], photo:'3 正庭 正殿/正庭_大门龙头.jpg', caption:'门殿仿木构细部', text:'地宫中的部分建筑采用仿木构形式，将地上建筑的屋檐、梁枋等形态转化为地下建筑的装饰语言。'},
    {id:'palace', volume:'卷贰', title:'地下宫阙', types:['gate'], photo:'3 正庭 正殿/正庭纵深图.jpg', caption:'地宫纵深实景', text:'蜀僖王陵并非只有一间安放棺椁的墓室，而是由多个建筑空间组成，呈现出宫殿般的布局。'},
    {id:'court', volume:'卷叁', title:'地底庭院', types:['flanks'], photo:'3 正庭 正殿/正庭配殿.png', caption:'正庭配殿实景', text:'庭院是中国传统建筑组织空间的重要元素。在王陵中，类似的空间组织方式也体现了地下建筑与地上建筑之间的联系。'},
    {id:'ritual', volume:'卷肆', title:'事死如生', types:['table'], photo:'4 中庭/中庭.jpg', caption:'中庭陈设实景', text:'中国古代墓葬文化中，存在将生前生活秩序延续至身后世界的观念。陵寝的建筑与陈设，是理解这一观念的重要切口。'},
    {id:'ornament', volume:'卷伍', title:'王者之饰', types:['disc','lotus','throne'], photo:'5 后殿/后殿_镂空描金彩釉双龙盘.jpeg', caption:'后殿双龙盘', text:'墓葬中的装饰纹样不仅具有审美价值，也是研究墓主身份、礼制与时代文化的重要材料。', question:'建筑装饰如何体现墓主的身份与地位？'},
    {id:'inscription', volume:'卷陆', title:'一志千年', types:[], photo:'2 前庭 前殿/碑文.jpeg', caption:'《大明蜀僖王圹志》碑文', text:'圹志记录墓主的身份、生平与丧葬等信息，是后世考证墓葬历史的重要文字材料。', question:'如果没有圹志，后世又该如何确认墓主的身份？'}
  ];
  const awards = [
    {id:'first', title:'初试身手', text:'千里之行，始于足下。'},
    {id:'hall', title:'殿宇初现', text:'一砖一石，渐成宫阙。'},
    {id:'scholar', title:'博古通今', text:'营其形，亦知其意。'},
    {id:'duty', title:'不负所托', text:'营造之事，至此告竣。'}
  ];
  const key='shu-xi.workshop.collection.v1', threshold=8;
  const $=id=>document.getElementById(id);
  let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const cards=new Set(volumes.filter(v=>Array.isArray(saved.cards)&&saved.cards.includes(v.id)).map(v=>v.id));
  const medals=new Set(awards.filter(v=>Array.isArray(saved.awards)&&saved.awards.includes(v.id)).map(v=>v.id));
  const session=new Set(), pending=[];
  let timer=0, retry=0;
  const photo=v=>'../2 僖王陵/'+v.photo;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({cards:[...cards],awards:[...medals]}))}catch{}};
  const update=()=>{$('collection-count').textContent=cards.size+'/6';$('collection-open').setAttribute('aria-label','营造拾遗，已收录 '+cards.size+' 卷，共六卷')};
  function grant(set,item,kind,notices,silent){
    if(set.has(item.id))return;
    set.add(item.id);
    if(!silent){notices.push({kind,item});if(kind==='award')session.add(item.id)}
  }
  function collect(types,count,submitted=false,silent=false){
    const notices=[];
    for(const v of volumes){
      if(v.types.some(t=>types.includes(t))||(submitted&&v.id==='inscription'))grant(cards,v,'card',notices,silent);
    }
    const eligible=[count>0,count>=threshold,cards.size===6,submitted];
    awards.forEach((a,i)=>{if(eligible[i])grant(medals,a,'award',notices,silent)});
    save();update();
    if(notices.length){pending.push(notices);queueMicrotask(showNotice)}
  }
  function showNotice(){
    if(timer||retry||!pending.length)return;
    if(document.querySelector('dialog[open]')){retry=setTimeout(()=>{retry=0;showNotice()},240);return}
    const entries=pending.splice(0).flat(), card=entries.find(e=>e.kind==='card');
    const medalsHere=entries.filter(e=>e.kind==='award'), titles=entries.filter(e=>e.kind==='card').map(e=>e.item.title);
    const box=$('collection-toast');
    box.replaceChildren();
    const thumb=document.createElement(card?'img':'span');
    if(card){thumb.src=displayPhoto(photo(card.item));thumb.alt=''}else{thumb.className='award-seal';thumb.textContent='成'}
    const copy=document.createElement('span');
    const label=document.createElement('small');label.textContent=card?'营造拾遗 · 新收录':'成就解锁';
    const title=document.createElement('strong');title.textContent=card?titles.join(' · '):medalsHere.map(e=>e.item.title).join(' · ');
    const detail=document.createElement('small');detail.textContent=card?(medalsHere.length?'成就 · '+medalsHere.map(e=>e.item.title).join('、')+' ｜ 点击查阅':'点击查阅'):medalsHere[0].item.text;
    copy.append(label,title,detail);box.append(thumb,copy);
    box.onclick=()=>{clearTimeout(timer);timer=0;box.hidden=true;openBook(titles.length===1?card?.item.id:undefined);showNotice()};
    box.hidden=false;window.WorkshopAudio?.play(medalsHere.length?'award':'card');
    timer=setTimeout(()=>{timer=0;box.hidden=true;showNotice()},2600);
  }
  const book=$('collection-book'), content=$('collection-content');
  function make(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
  function openBook(id){
    if(document.querySelector('dialog[open]')&&!book.open)return;
    if(!book.open)book.showModal();
    id&&cards.has(id)?detail(id):index();
  }
  function index(){
    $('collection-back').hidden=true;
    $('collection-heading').textContent='营造拾遗';
    content.replaceChildren();
    const info=make('p','collection-caption','已收录 '+cards.size+' / 6 卷 · 建造时慢慢发现');
    const grid=make('div','collection-grid');
    for(const v of volumes){
      const found=cards.has(v.id), b=make('button','volume-card'+(found?'':' sealed'));
      b.disabled=!found;
      if(found){const img=make('img');img.src=displayPhoto(photo(v));img.alt=v.caption;img.loading='lazy';b.append(img)}
      else b.append(make('div','closed-page','封'));
      b.append(make('small','',v.volume),make('strong','',found?v.title:'尚未收录'));
      b.onclick=()=>detail(v.id);grid.append(b);
    }
    content.append(info,grid);
    if(medals.size){
      const list=make('div','collection-awards');
      list.append(make('small','','已获成就'));
      for(const a of awards.filter(a=>medals.has(a.id)))list.append(make('span','medal-tag',a.title));
      content.append(list);
    }
  }
  function detail(id){
    const v=volumes.find(v=>v.id===id&&cards.has(v.id));if(!v)return index();
    $('collection-back').hidden=false;
    $('collection-heading').textContent=v.volume+' · '+v.title;
    content.replaceChildren();
    const link=make('a','collection-photo');link.href=photo(v);link.target='_blank';link.rel='noopener';
    const img=make('img');img.src=displayPhoto(photo(v));img.alt=v.caption;link.append(img,make('span','',v.caption+'　查看原图 ↗'));
    content.append(link,make('p','collection-text',v.text));
    if(v.question)content.append(make('p','collection-question',v.question));
    const citation=make('p','collection-citation','参阅翁善良《成都明代蜀僖王陵发掘简报》。');
    const ref=make('a','','查看发掘简报');ref.href='../成都明代蜀僖王陵发掘简报_翁善良.pdf';ref.target='_blank';ref.rel='noopener';citation.append(ref);content.append(citation);
  }
  $('collection-open').onclick=()=>openBook();
  $('collection-close').onclick=()=>book.close();
  $('collection-back').onclick=index;
  book.addEventListener('close',showNotice);
  update();
  // Existing saves are recognised without replaying historical reward animations.
  function restore(parts,submitted){collect(parts.map(p=>p.type),parts.length,!!submitted,true)}
  function placed(type,count){collect([type],count)}
  function submitted(count){collect([],count,true)}
  function summary(){
    const items=awards.filter(a=>medals.has(a.id));
    return '<div class="result-medals"><small>营造成就 · '+items.length+'/4</small><div>'+items.map(a=>'<span class="medal-tag" title="'+a.text+'">'+a.title+(session.has(a.id)?'<i>新</i>':'')+'</span>').join('')+'</div><small>营造拾遗 '+cards.size+'/6 卷</small></div>';
  }
  return {restore,placed,submitted,summary};
})();

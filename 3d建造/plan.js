// One unit = one metre. Indexed gate/door slots follow the excavation plan from +Z to -Z.
const WorkshopPlan=(()=>{
  const D=SiteModel.dims, names={doors:'石门',stele:'圹志碑',gate:'门殿',table:'供桌',burner:'燔炉',bed:'棺床'};
  const titles=['墓门','前庭门殿','中庭门殿','棺室门殿'];
  const snap=['gate','doors'];
  const goals=[
    ...snap.flatMap(type=>D.gates.map((z,index)=>({type,index,x:0,z,label:type==='gate'?titles[index]:titles[index]+' · 石门'}))),
    {type:'stele',x:0,z:9.95,label:'甬道圹志碑'},
    {type:'burner',x:0,z:4.35,label:'前庭燔炉'},
    ...[-2.14,0,2.14].map((x,i)=>({type:'table',x,z:-3.32,label:['中庭左供桌','中庭正供桌','中庭右供桌'][i]})),
    {type:'table',x:0,z:-8.96,label:'棺床前供桌'},
    {type:'bed',x:0,z:-11.48,label:'棺床'}
  ];
  const fixed=p=>snap.includes(p.type);
  const item=(i)=>{const {type,index,x,z}=goals[i];return {type,index,x,z,r:0}};
  const start=()=>[0,1,3,4,5,7,8,10,12,14].map(item);
  const full=()=>goals.map((_,i)=>item(i));
  const distance=(p,t)=>Math.hypot(p.x-t.x,p.z-t.z);
  const limits={gate:[3,.5],doors:[1.22,.12],stele:[.76,.39],table:[.8,.44],burner:[.53,.53],bed:[1.4,1.88]};
  function size(p){
    const [w,d]=limits[p.type];
    return p.r%2?[d,w]:[w,d];
  }
  function valid(p,all){
    if(!p||!Object.hasOwn(names,p.type)||!Number.isInteger(p.r)||p.r<0||p.r>3||!Number.isFinite(p.x)||!Number.isFinite(p.z))return false;
    if(fixed(p))return Number.isInteger(p.index)&&p.index>=0&&p.index<4&&p.z===D.gates[p.index]&&p.x===0&&p.r%2===0&&!all.some(a=>a.type===p.type&&a.index===p.index);
    const [w,d]=size(p);
    const room=D.gates.findIndex((z,i)=>p.z+d<=z-.49&&p.z-d>=(D.gates[i+1]??-14)+.49);
    if(room<0||Math.abs(p.x)+w>D.clear[room]/2)return false;
    return !all.some(a=>{
      if(fixed(a))return false;
      const [W,L]=size(a);
      return Math.abs(a.x-p.x)<w+W&&Math.abs(a.z-p.z)<d+L;
    });
  }
  function matches(p,t){
    return t.type===p.type&&distance(p,t)<(fixed(t)?.01:t.type==='bed'?.32:.84)&&p.r===0;
  }
  const groups=[['四座门殿',0,1,2,3],['四组石门',4,5,6,7],['甬道与前庭',8,9],['中庭三供桌',10,11,12],['棺室陈设',13,14]];
  const passMark=70;
  function assess(all){
    const ok=goals.map(t=>all.some(p=>matches(p,t)));
    const issues=goals.flatMap((t,i)=>{
      if(ok[i])return [];
      const wrong=all.find(p=>p.type===t.type&&distance(p,t)<.84);
      return [t.label+(wrong&&wrong.r?'朝向需调整':'尚未就位')];
    });
    const done=groups.map(([, ...indices])=>indices.every(i=>ok[i]));
    const score=Math.round(100*ok.filter(Boolean).length/goals.length);
    const core=done[0]&&ok[4]&&ok[14];
    return {score,done,ok,issues,ending:score===100?'营陵巧匠':core&&score>=passMark?'侥幸过关':'奉命返工'};
  }
  function mesh(p,id,lift=0){
    const kind=p.type==='table'&&distance(p,goals[11])<.84?'center':p.type;
    return SiteModel.build(id,{type:kind,index:p.index},[p.x,lift,p.z],p.r*Math.PI/2);
  }
  function structure(){
    const a=[SiteModel.build(2,{type:'base'})];
    for(let j=0;j<4;j++)for(let side of [-1,1]){
      const z=(D.gates[j]+(D.gates[j+1]??-14))/2;
      a.push(SiteModel.build(2,{type:'side'},[side*(D.clear[j]/2+.21),0,z],-side*Math.PI/2));
    }
    return a;
  }
  return {D,names,titles,goals,item,start,full,fixed,valid,size,distance,groups,assess,mesh,structure};
})();

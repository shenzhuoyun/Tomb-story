// Local evidence: 建模规格指令, the three site drawings and the 僖王陵 canvas.
// Positions are illustrative snap points in metres, not excavation coordinates.
function createWorkshopPlan(mode='easy'){
  const free=mode==='hard';
  const D=SiteModel.dims;
  const names={paving:'石铺地',walls:'围墙',wings:'八字墙',gate:'门殿',doors:'石门',flanks:'厢房',ears:'耳室',stele:'圹志碑',burner:'燔炉',table:'供桌',throne:'龙纹宝座',bed:'棺床',disc:'双龙盘',lotus:'莲花藻井'};
  if(free){
    delete names.walls;
    Object.assign(names,{sidewall:'直墙',cross:'门侧墙',chamber:'棺室隔墙',screen:'琉璃影壁',bench:'石凳'});
  }
  const categories={全部:Object.keys(names),营造:['paving','walls','wings','gate','doors','flanks','ears'],陈设:['stele','burner','table','throne','bed'],装饰:['disc','lotus']};
  if(free){
    categories.营造.splice(1,1,'sidewall','cross','chamber','screen');
    categories.陈设.push('bench');
  }
  const titles=['墓门','前庭门殿','中庭门殿','棺室门殿'];
  const slot=(type,label,z=0,x=0,index=0,r=0)=>({type,label,x,z,index,r});
  const goals=[
    slot('paving','铺设石地'),slot('walls','砌筑围墙与后壁'),slot('wings','墓门外八字墙',12.4),
    ...D.gates.map((z,i)=>slot('gate',titles[i],z,0,i)),
    ...D.gates.map((z,i)=>slot('doors',titles[i]+' · 石门',z,0,i)),
    ...['甬道','前庭','中庭'].map((n,i)=>slot('flanks',n+'两侧厢房',(D.gates[i]+D.gates[i+1])/2,0,i)),
    slot('ears','棺室两侧耳室',D.earZ),
    slot('stele','甬道圹志碑',9.02),slot('burner','碑前石雕燔炉',10.4),
    slot('table','中庭左供桌',-1.97,-2.77,0,1),slot('table','中庭正供桌与石凳',-1.97),
    slot('table','中庭右供桌',-1.97,2.77,0,3),slot('throne','中庭龙纹宝座',-3.22),
    slot('bed','棺床',-10.69),slot('table','棺床前供桌',-7.81),
    slot('disc','琉璃影壁双龙盘',D.screen),slot('lotus','棺室八瓣莲花藻井',D.ceilingZ)
  ];
  const groups=[['地面与墙体',0,1,2],['四座门殿',3,4,5,6],['四组石门',7,8,9,10],['厢房与耳室',11,12,13,14],['甬道陈设',15,16],['中庭陈设',17,18,19,20],['棺室与顶部',21,22,23,24]];
  if(free){
    goals[1]=slot('sidewall','左侧直墙',D.sideCenter,-4.255);
    goals[18].label='中庭正供桌';
    goals.push(slot('sidewall','右侧直墙',D.sideCenter,4.255),
      ...D.gates.slice(0,3).map((z,i)=>slot('cross',titles[i]+'侧墙',z,0,i)),
      slot('chamber','棺室隔墙',-10.2),slot('screen','琉璃影壁',D.screen),slot('bench','中庭石凳',-1.97));
    groups[0].push(25,26,27,28);groups[6].push(29,30);groups[5].push(31);
  }
  const variants={gate:titles,doors:titles,flanks:['甬道','前庭','中庭'],cross:titles.slice(0,3)};
  const fixed=p=>!free&&!categories.陈设.includes(p.type);
  const rotatable=p=>!fixed(p)||['gate','doors'].includes(p.type);
  const item=i=>{const {label,...p}=goals[i];return p};
  const start=()=>[],full=()=>goals.map((_,i)=>item(i));
  const distance=(p,t)=>Math.hypot(p.x-t.x,p.z-t.z);
  const limits={paving:[4.48,14],walls:[4.48,14],wings:[3.35,.75],gate:[2.9,.5],doors:[1.22,.12],flanks:[3.89,2.12],ears:[4.48,1.6],disc:[.8,.13],lotus:[1.8,3.12],
    sidewall:[.225,9.4],cross:[4.03,.225],chamber:[4.48,3.8],screen:[1.8,.09],bench:[.47,.22],
    stele:[.76,.39],table:[.8,.44],burner:[.55,.54],bed:[1.4,1.88],throne:[.55,.4]};
  function size(p){
    let [w,d]=limits[p.type];
    if(p.type==='flanks')d=(D.gates[p.index]-D.gates[p.index+1]-.45)/2;
    return p.r%2?[d,w]:[w,d];
  }
  const height=p=>p.type==='disc'?2.27:p.type==='lotus'?3.47:0;
  function needs(type,all){
    if(free)return null;
    if(type!=='paving'&&!all.some(p=>p.type==='paving'))return 'paving';
    if(['lotus','disc','bed','ears'].includes(type)&&!all.some(p=>p.type==='walls'))return 'walls';
    return null;
  }
  function valid(p,all){
    if(!p||!Object.hasOwn(names,p.type)||!Number.isInteger(p.r)||p.r<0||p.r>3||!Number.isFinite(p.x)||!Number.isFinite(p.z)||needs(p.type,all))return false;
    // Free mode only limits the anchor to the work surface. No automatic alignment,
    // hidden room restrictions, inventory cap, or order of assembly.
    if(free)return Math.abs(p.x)<=D.width/2&&Math.abs(p.z)<=D.length/2&&
      (!variants[p.type]||Number.isInteger(p.index)&&p.index>=0&&p.index<variants[p.type].length);
    if(fixed(p))return goals.some(t=>t.type===p.type&&p.index===t.index&&p.z===t.z&&p.x===t.x)&&
      (p.r===0||rotatable(p)&&p.r===2)&&!all.some(a=>a.type===p.type&&a.index===p.index);
    const [w,d]=size(p);
    // Keep clear of both door swings, including when a door is placed last.
    const room=D.gates.findIndex((z,i)=>p.z+d<=z-.5&&p.z-d>=(D.gates[i+1]??-14)+(i===3?.61:.5));
    if(p.type==='bed'&&room!==3||p.type==='throne'&&room!==2)return false;
    if(room===3&&p.z-d<D.screen+.03)return false;
    if(room<0||Math.abs(p.x)+w>D.clear[room]/2-.1)return false;
    if(Math.abs(p.x)<1.36+w&&D.gates.some((z,i)=>Math.abs(p.x)+w>(i===3?.84:.58)&&Math.abs(z-p.z)<(i===3?1.25:1.19)+d))return false;
    return !all.some(a=>{
      if(fixed(a))return false;
      const [W,L]=size(a);
      return Math.abs(a.x-p.x)<w+W&&Math.abs(a.z-p.z)<d+L;
    });
  }
  const [passMark,masterMark]={easy:[85,95],medium:[70,90],hard:[50,80]}[mode];
  const endingFor=score=>score>=masterMark?'营陵巧匠':score>=passMark?'顺利交差':'继续营建';
  const room=z=>D.gates.filter(g=>z<g).length;
  function credit(p,t){
    if(t.type!==p.type)return 0;
    const d=distance(p,t);
    const facing=p.r===t.r||t.type==='burner'||(t.type==='table'&&p.r%2===t.r%2);
    if(!free){
      if(!facing)return 0;
      if(fixed(t))return Number(p.index===t.index&&d===0);
      if(t.type==='throne')return Number(room(p.z)===room(t.z));
      return Number(d<=(t.type==='bed'?.85:1.15));
    }
    // Free placement earns credit for the right part, then for position and details.
    const near=d<=(t.type==='bed'?1.3:1.65);
    const inArea=variants[t.type]?Math.abs(p.z-t.z)<2.6:
      d<3.3||(!['sidewall','paving'].includes(t.type)&&room(p.z)===room(t.z));
    if(!near&&!inArea)return .30;
    const wrongSize=variants[t.type]&&p.index!==t.index;
    return (near?1:.85)-(facing?0:.08)-(wrongSize?.07:0);
  }
  const matches=(p,t)=>credit(p,t)===1;
  function assess(all){
    // Credit the closest high-scoring pairs first, once per piece and per goal.
    const pairs=[];
    goals.forEach((t,i)=>all.forEach((p,j)=>{
      const value=credit(p,t);
      if(value)pairs.push({i,j,value,d:distance(p,t)});
    }));
    pairs.sort((a,b)=>b.value-a.value||a.d-b.d);
    const credited=new Set();
    const assigned=Array(goals.length).fill(null);
    for(const pair of pairs){
      if(assigned[pair.i]||credited.has(pair.j))continue;
      assigned[pair.i]=pair;credited.add(pair.j);
    }
    const ok=assigned.map(pair=>pair?.value===1);
    const issues=goals.flatMap((t,i)=>{
      if(ok[i])return [];
      if(assigned[i]){
        const {j,d}=assigned[i];
        if(d>(t.type==='bed'?1.3:1.65))return [t.label+'可再对照图纸调整位置'];
        return [t.label+(variants[t.type]&&all[j].index!==t.index?'可调整规格':'可调整朝向')];
      }
      const wrong=all.find(p=>p.type===t.type&&distance(p,t)<.74);
      return [t.label+(wrong&&wrong.r!==t.r?'朝向需调整':'尚未就位')];
    });
    const done=groups.map(([, ...indices])=>indices.every(i=>ok[i]));
    const points=assigned.reduce((sum,pair)=>sum+(pair?.value||0),0);
    const score=ok.every(Boolean)?100:Math.min(99,Math.round(100*points/goals.length));
    return {score,done,ok,issues,passMark,ending:endingFor(score)};
  }
  function mesh(p,id,lift=0,unfold=true,swing=1){
    const kind=!free&&p.type==='table'&&distance(p,goals[18])<.74?'center':p.type;
    return SiteModel.build(id,{type:kind,index:p.index,swing,unfold:p.type==='lotus'&&unfold},[p.x,lift+(p.type==='lotus'?height(p):0),p.z],p.r*Math.PI/2);
  }
  function structure(){return [SiteModel.build(2,{type:'earth'})]}
  // Adjust only previous design anchors. Preserve hand placement wherever possible.
  function fromPrevious(parts){
    const oldStations=new Map([[4,8.4],[8,8.4],[11,10.4],[12,5.2],[15,10],[16,11.24],[27,8.4]]);
    const result=[];
    for(const p of parts){
      if(!p||!Object.hasOwn(names,p.type))continue;
      const j=goals.findIndex((g,i)=>g.type===p.type&&oldStations.has(i)&&
        Math.abs(g.x-p.x)<1e-6&&Math.abs(oldStations.get(i)-p.z)<1e-6);
      const q=j>=0?{...p,z:goals[j].z}:p;
      if(valid(q,result))result.push(q);
      else if(valid(p,result))result.push(p);
    }
    return result;
  }
  // Re-map v1 anchors without modifying that save. Retain valid hand-placed objects.
  function migrate(old){
    const oldZ=[12.4,7.6,1.2,-7.6,12.4,7.6,1.2,-7.6,10,4.4,-3.2,-10.8,9.75,11.1,-3.32,-3.32,-3.32,-4.63,-11.49,-8.96,-13.37,-10.71];
    const result=[];
    for(const p of old){
      if(!p||!Object.hasOwn(names,p.type))continue;
      const j=goals.findIndex((g,i)=>g.type===p.type&&
        (fixed(p)?p.index===g.index:g.x===p.x&&oldZ[i-3]===p.z));
      const q=j>=0?{...item(j),r:p.r}:p;
      if(valid(q,result))result.push(q);
    }
    return result;
  }
  return {D,names,free,variants,migrate,fromPrevious,categories,titles,goals,item,start,full,fixed,rotatable,height,needs,valid,size,matches,distance,groups,assess,mesh,structure};
}
const WorkshopPlan=createWorkshopPlan();

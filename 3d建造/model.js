const SiteModel=(()=>{
  const {sin,cos,PI,abs,min,max,hypot}=Math;
  const dims={length:28,width:8.96,height:6.59,clear:[5.88,7,7,3.6],ear:1.3,partition:.45,leaf:1.21,thickness:.16,
    // Height data from the supplied specification; cross-wall stations and cut heights are estimates.
    doors:[2.58,2.62,2.66,2.95],gates:[12.4,7.6,1.2,-7.6],ends:[-14,14],wall:.45};
  const stone=0xc6b9a6,light=0xe5d6bc,slate=0x827d78,brick=0xaea496,red=0xb3523e,deep=0x783d36,jade=0x638c7b,ink=0x2b544d;
  let seed;
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pick=arr=>arr[Math.floor(rng()*arr.length)];
  function tint(col,k){return (min(255,(col>>16)*k)<<16)|(min(255,(col>>8&255)*k)<<8)|min(255,(col&255)*k)|0}
  function build(id,make,offset=[0,0,0],turn=0){
    const result=[];seed=531+id;
    const c=cos(turn),s=sin(turn);
    const pt=([x,y,z])=>[offset[0]+c*x+s*z,offset[1]+y,offset[2]+c*z-s*x];
    function tri(p,q,r,col){
      const [x,y,z]=p,[a,b,d]=q,[e,f,g]=r;
      const nx=(b-y)*(g-z)-(d-z)*(f-y),ny=(d-z)*(e-x)-(a-x)*(g-z),nz=(a-x)*(f-y)-(b-y)*(e-x);
      const power=abs(-.37*nx+.86*ny+.35*nz)/(hypot(nx,ny,nz)||1);
      result.push(x,y,z,a,b,d,e,f,g,tint(col,.745+.405*power),id);
    }
    function face(col,...points){
      const verts=points.map(pt);
      for(let i=2;i<verts.length;i++)tri(verts[0],verts[i-1],verts[i],col);
    }
    function box(x,y,z,w,h,d,col,ang=0){
      const co=cos(ang),si=sin(ang);
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+(co*w*a+si*d*b)/2,y,z+(co*d*b-si*w*a)/2]);
      const top=corners.map(([X,Y,Z])=>[X,Y+h,Z]);
      face(col,...top);
      for(let i=0;i<4;i++){let j=(i+1)%4;face(i%2?tint(col,.88):col,corners[i],corners[j],top[j],top[i])}
      if(y>0)face(tint(col,.64),...corners);
    }
    function rod(p,q,r,col,n=8,end=r){
      const [x,y,z]=p,dx=q[0]-x,dy=q[1]-y,dz=q[2]-z;
      const len=hypot(dx,dy,dz)||1,l=hypot(dx,dz),ux=l?dz/l:1,uz=l?-dx/l:0;
      const vx=dy*uz/len,vy=(dz*ux-dx*uz)/len,vz=-dy*ux/len;
      const ring=(P,R)=>Array.from({length:n},(_,i)=>{
        const a=2*PI*i/n,A=R*cos(a),B=R*sin(a);
        return [P[0]+ux*A+vx*B,P[1]+vy*B,P[2]+uz*A+vz*B];
      });
      let low=ring(p,r),high=ring(q,end);
      for(let i=0;i<n;i++){let j=(i+1)%n;face(tint(col,.93+.09*cos(2*PI*i/n)),low[i],low[j],high[j],high[i])}
      face(col,...high);face(col,...low);
    }
    const cyl=(x,y,z,r,h,col,n,end)=>rod([x,y,z],[x,y+h,z],r,col,n,end);
    const both=fn=>{fn(-1);fn(1)};
    function wall(x,z,len,h,side=true,w=dims.wall){
      const place=(j,y,a,b,d,col)=>box(x+(side?0:j),y,z+(side?j:0),side?d:a,b,side?a:d,col);
      place(0,-.02,len,h+.02,w-.04,0x696664);
      const rows=Math.ceil(h/.58),step=h/rows;
      for(let i=0;i<rows;i++){
        for(let j=0;j<len-.001;){
          const a=min(len-j,!j&&i%2?.8:1.56+rng()*.14);
          place(j+a/2-len/2,i*step,a-.012,step-.014,w,tint(pick([stone,brick,0xa69f96,0xada79e]),.91+rng()*.13));j+=a;
        }
      }
      place(0,h,len,.09,w+.07,stone);
    }
    function roof(y,w,d){
      const ridge=w*.5-d*.42;
      both(sign=>{
        const h=y+.66;
        face(ink,[-w/2,y,sign*d/2],[w/2,y,sign*d/2],[ridge,h,0],[-ridge,h,0]);
        face(0x327963,[sign*ridge,h,0],[sign*w/2,y,d/2],[sign*w/2,y,-d/2]);
        for(let i=-Math.floor(w/.36);i<=Math.floor(w/.36);i++){
          const x=i*.18,amt=min(1,(w/2-abs(x))/(w/2-ridge)),rise=.11*(abs(x)*2/w)**5;
          const col=pick([jade,0x4a846e,0x598270,0x467967,0x588f79]);
          rod([x,y+.025+rise,sign*d/2],[x,y+.66*amt+.035,sign*d/2*(1-amt)],.084,col,6);
          if(sign===1)rod([x,y+.02+rise,d/2],[x,y+.02+rise,d/2+.055],.079,0x8ac7a0,7);
        }
        for(let k=-4;k<=4;k++)rod([sign*w/2,y,k*.18],[sign*ridge,h,0],.079,jade,5);
        both(t=>rod([sign*w/2,y+.16,t*d/2],[sign*ridge,h+.09,0],.09,0x96b49a,6));
        box(sign*ridge,h,0,.22,.32,.28,light);
        rod([sign*ridge,h+.23,0],[sign*(ridge+.26),h+.42,0],.14,light,7,.06);
        rod([sign*w/2,y+.12,d/2],[sign*(w/2+.1),y+.34,d/2],.085,light,6,.045);
        box(0,y-.14,sign*(d/2-.1),w-.08,.13,.15,deep);
      });
      box(0,y+.63,0,2*ridge,.2,.2,0x547b68);
      both(t=>{
        const x=t*ridge;
        box(x,y+.84,0,.29,.12,.35,0xcbb991);
        rod([x,y+.97,0],[x+t*.18,y+1.21,0],.105,light,7,.048);
        rod([x,y+.98,0],[x-t*.21,y+.99,0],.09,stone,7,.06);
      });
      box(0,y+.82,0,2*ridge,.065,.24,0xb1c8a6);
    }
    function gate(index=0){
      const h=dims.doors[index],w=index===0?4.82:index===3?4.95:5.56;
      both(t=>{
        const x=t*1.49;
        box(t*(w/2+1.67)/2,0,0,w/2-1.67,h,.57,0xb6a998);
        for(let l=0;l<6;l++)box(t*(w/2+1.67)/2,l*h/6,.29,w/2-1.72,h/6-.022,.06,tint(stone,.9+rng()*.1));
        box(x,0,0,.49,h,.75,red);
        both(j=>box(x,0,j*.393,.27,h,.045,0xd07b56));
        box(x,0,0,.67,.24,1,light);
        box(x,.24,0,.56,.13,.92,stone);
        box(x,h-.27,0,.63,.21,.98,0x9e4631);
        box(x,h-.09,0,.75,.13,1.03,light);
        box(t*(w/2-.16),0,0,.28,h,.75,deep);
      });
      box(0,h,0,w,.43,1,0x806754);box(0,h+.05,.51,w-.14,.26,.08,0xa94c39);
      box(0,h+.41,0,w+.25,.1,1.14,light);
      for(let x=-w/2+.15;x<=w/2;x+=.45){
        box(x,h+.48,0,.18,.23,1.43,0xad6951);box(x,h+.65,0,.36,.12,1.6,light);
        box(x,h+.56,.75,.26,.1,.12,0xe3b680);
      }
      both(t=>{
        box(0,h+.42,t*.54,w+.32,.06,.3,0xad966e);
        box(0,h+.7,t*.88,w+.4,.1,.2,ink);
        for(let i=-5;i<=5;i++){
          const x=i*.44;
          box(x,h+.48,t*.68,.11,.16,.32,0x386353);
          box(x,h+.6,t*.81,.3,.09,.25,0x789480);
          box(x,h+.7,t*.94,.12,.12,.16,light);
        }
      });
      roof(h+.86,w+.54,2.12);
    }
    function doors(index=0,open=true){
      const h=dims.doors[index]-.09;
      both(t=>{
        const ang=open?1.16*t:0;
        const panel=(u,y,v,w,H,d,col)=>box(t*1.21+cos(ang)*u+sin(ang)*v,y,sin(-ang)*u+cos(ang)*v,w,H,d,col,ang);
        panel(-.605*t,.04,0,dims.leaf,h,dims.thickness,0x73534d);
        for(let i=0;i<9;i++)for(let j=0;j<9;j++)panel(-t*(.09+.128*i),.18+j*(h-.32)/8,.095,.06,.064,.05,0xe2c7a1);
        for(let v of [.07,1.14])panel(-t*v,.04,.087,.08,h,.05,deep);
      });
    }
    function sideRoom(){
      both(t=>{box(t*.85,0,0,.33,1.35,.46,stone);box(t*.85,0,0,.43,.16,.57,light)});
      box(0,1.35,0,2.12,.23,.51,0x978776);
      box(0,1.58,0,2.22,.1,.63,light);
    }
    function furniture(type){
      if(type==='stele'){
        box(0,0,0,1.52,.18,.77,slate);box(0,.18,0,1.34,.18,.63,light);
        box(0,.36,0,1.09,2.01,.29,0x8e8476);box(0,.49,.15,.91,1.35,.02,light);
        for(let i=-5;i<=5;i++)for(let j=0;j<16;j++)if(rng()>.09)box(.075*i,.55+j*.078,.165,.041,.05,.012,slate);
        box(0,1.88,.15,1.02,.39,.055,stone);
        both(t=>rod([t*.29,2.08,.17],[t*.29,2.08,.22],.155,slate,8));
        box(0,2.37,0,.95,.095,.31,stone);
      }else if(type==='burner'){
        cyl(0,0,0,.46,.12,slate);cyl(0,.12,0,.36,.4,stone,10,.22);cyl(0,.52,0,.33,.13,light);
        cyl(0,.65,0,.31,.39,stone,14,.52);cyl(0,1.04,0,.53,.065,light,14);cyl(0,1.105,0,.4,.016,slate,14);
        both(t=>{cyl(t*.46,.93,0,.05,.39,stone);box(t*.4,1.3,0,.16,.06,.09,stone)});
      }else if(type==='bed'){
        box(0,0,0,2.8,.19,3.76,slate);box(0,.19,0,2.72,.2,3.68,light);
        box(0,.39,0,2.5,.43,3.48,0x817263);box(0,.82,0,2.78,.2,3.7,light);
        for(let i=-2;i<=2;i++){box(i*.48,.43,1.75,.42,.32,.06,stone);box(i*.48,.51,1.79,.16,.14,.04,slate)}
        both(t=>{box(t*1.31,1.02,0,.16,.16,3.69,stone);box(0,1.02,t*1.77,2.58,.16,.16,stone)});
        box(0,1.02,0,2.44,.012,3.37,0x857768);
      }else{
        both(t=>both(j=>{box(t*.64,0,j*.29,.14,.7,.14,stone);box(t*.64,0,j*.29,.21,.13,.18,light)}));
        box(0,.49,0,1.35,.21,.66,0xa3927c);box(0,.7,0,1.59,.14,.88,light);
        for(let i=-2;i<=2;i++)rod([i*.24,.59,.34],[i*.24,.59,.36],.075,light,6);
        if(type==='center'){box(0,.24,.1,.94,.1,.44,light);both(t=>box(.36*t,0,.1,.11,.24,.39,stone))}
      }
    }
    function base(){
      box(0,-1.19,0,9.52,.19,28.56,0x334c51);
      box(0,-1,0,9.19,.56,28.22,0x846753);
      box(0,-.7,0,9.21,.08,28.24,0x967861);
      box(0,-.46,0,9.18,.3,28.22,0x9e8269);
      for(let j=0;j<4;j++)box(0,-1.2,14.16+j*.32,3.22,1.19-.27*j,.38,light);
      box(0,-.47,0,dims.width,.44,dims.length,slate);
      for(let j=0;j<28;j++)for(let i=0;i<8;i++)box((i-3.5)*1.12,-.035,j-13.5,1.106,.035,.984,tint(pick([0xc0b9aa,0xb5afa6,0xc3bfb6,0xb4aea1,0xc6c0b5]),.93+.1*rng()));
      both(t=>{
        wall(t*4.25,-1.05,25.9,1.12);
        box(t*3.71,0,12.95,.45,1.5,2.28,brick,-t*.45);
        box(t*3.71,1.5,12.95,.53,.12,2.32,light,-t*.45);
        for(let j=0;j<4;j++){
          const z=dims.gates[j],end=dims.gates[j+1]??-14,mid=(z+end)/2,x=t*(dims.clear[j]/2+dims.partition/2);
          const len=(z-end-2.04)/2;
          both(sign=>wall(x,mid+sign*(len/2+1.02),len,j===3?1.25:.92,true,dims.partition));
          const wing=j===0?2.05:j===3?1.98:1.62;
          wall(t*(4.38-wing/2),z,wing,1.45,false);
        }
      });
      wall(0,-13.77,8.96,3.6,false);
      for(let i=0;i<30;i++){
        const arch=t=>[4.4*cos(t),3.58+2.97*sin(t),-13.54];
        face(stone,[0,3.53,-13.54],arch(i*PI/30),arch((i+1)*PI/30));
        const back=t=>[4.4*cos(t),3.58+2.97*sin(t),-13.99];
        face(stone,[0,3.53,-13.99],back(i*PI/30),back((i+1)*PI/30));
      }
      rod([0,2.27,-13.52],[0,2.27,-13.42],.79,ink,24);
      rod([0,2.27,-13.42],[0,2.27,-13.4],.69,0x508e80,24);
      for(let j=0;j<24;j++){
        const t=j*PI/12;
        rod([.48*cos(t),2.27+.48*sin(t),-13.39],[.58*cos(t+.45),2.27+.58*sin(t+.45),-13.37],.064,0x9fc1a2,5);
      }
      both(t=>{
        const swirl=i=>[t*(.22+.215*cos(i*.38)),2.27+t*(.255*sin(i*.38)+.12),-13.32];
        for(let j=0;j<12;j++)rod(swirl(j),swirl(j+1),.045,0xcab084,5);
      });
      vault(-13.8,-13.12);
    }
    function vault(start,end){
      for(let j=0;j<30;j++){
        const a=j*PI/30,b=(j+1)*PI/30;
        const p=(t,z,r=0)=>[(4.43+r)*cos(t),3.59+(2.99+r)*sin(t),z];
        const col=tint(brick,.9+rng()*.2);
        face(col,p(a,start),p(b,start),p(b,end),p(a,end));
        face(slate,p(a,start,-.26),p(b,start,-.26),p(b,end,-.26),p(a,end,-.26));
        for(let z of [start,end])face(col,p(a,z),p(b,z),p(b,z,-.26),p(a,z,-.26));
      }
      if(end>0)both(t=>wall(4.25*t,(end+start)/2,end-start,3.59));
    }
    const parts={base,vault:()=>vault(-13.12,12.4),gate,doors,side:sideRoom,
      floor:()=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)box(i*.9,0,j*.86,.89,.13,.85,tint(stone,.9+rng()*.2))},
      ...Object.fromEntries(['stele','table','burner','bed','center'].map(t=>[t,()=>furniture(t)]))};
    parts[make.type](make.index,make.open);
    return {data:new Float32Array(result)};
  }
  return {dims,build};
})();

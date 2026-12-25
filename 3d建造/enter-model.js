// Independent variant of model.js. The comparison workshop keeps its original geometry.
const SiteModel=(()=>{
  const {sin,cos,PI,abs,min,max,hypot}=Math;
  const dims={length:28,width:8.96,height:6.59,clear:[5.88,7,7,3.6],ear:1.775,partition:.45,leaf:1.21,thickness:.16,
    // Height data from the supplied specification; cross-wall stations and cut heights are estimates.
    doors:[2.58,2.62,2.66,2.95],gates:[12.4,7.2,2,-6.4],screen:-12.85,ceilingZ:-9.7,sideCenter:3,earZ:-8,ends:[-14,14],wall:.45};
  const stone=0xc6b9a6,light=0xe5d6bc,slate=0x827d78,brick=0xaea496,red=0xb3523e,deep=0x783d36,jade=0x638c7b,ink=0x2b544d;
  let seed;
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pick=arr=>arr[Math.floor(rng()*arr.length)];
  function tint(col,k){return (min(255,(col>>16)*k)<<16)|(min(255,(col>>8&255)*k)<<8)|min(255,(col&255)*k)|0}
  function build(id,make,offset=[0,0,0],turn=0){
    const result=[];seed=531+(make.index||0);
    const c=cos(turn),s=sin(turn);
    // In section view open the actual ceiling around its long edge, showing the underside.
    const pt=([x,y,z])=>{
      if(make.unfold){
        const a=make.unfold==='vertical'?PI/2:typeof make.unfold==='number'?make.unfold:2.18,u=x+1.795;
        x=-1.795+u*cos(a)-y*sin(a);
        y=u*sin(a)+y*cos(a);
      }
      return [offset[0]+c*x+s*z,offset[1]+y,offset[2]+c*z-s*x];
    };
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
      if(y>=0)face(tint(col,.64),...corners);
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
      roof(h+.86,w+(index<2?.42:.54),index<2?2:2.12);
    }
    function doors(index=0,open=true){
      const h=dims.doors[index];
      both(t=>{
        const ang=open?(index===3?1.39:1.16)*t*(make.swing??1):0;
        const panel=(u,y,v,w,H,d,col)=>box(t*1.21+cos(ang)*u+sin(ang)*v,y,sin(-ang)*u+cos(ang)*v,w,H,d,col,ang);
        panel(-.605*t,0,0,dims.leaf,h,dims.thickness,0x85746d);
        if(index===0)for(let i=0;i<9;i++)for(let j=0;j<9;j++)panel(-t*(.09+.128*i),.18+j*(h-.32)/8,.095,.06,.064,.05,0xe2c7a1);
        for(let v of [.07,1.14])panel(-t*v,0,.087,.08,h,.05,0x875b50);
      });
    }
    function furniture(type){
      if(type==='stele'){
        box(0,0,0,1.52,.18,.77,slate);box(0,.18,0,1.34,.18,.63,light);
        box(0,.36,0,1.09,2.01,.29,0x8e8476);box(0,.49,.15,.91,1.35,.02,light);
        // Indicate the vertical register only. The original inscription is available in the photo viewer.
        for(let i=-5;i<=5;i++)box(.075*i,.55,.165,.024,1.21,.012,slate);
        box(0,1.88,.15,1.02,.39,.055,stone);
        both(t=>{
          for(let j=0;j<8;j++){
            const a=j*PI/8;
            rod([t*(.25+.18*cos(a)),2.04+.14*sin(a),.218],[t*(.25+.18*cos(a+.39)),2.04+.14*sin(a+.39),.218],.032,slate,6);
          }
        });
        box(0,2.37,0,.95,.095,.31,stone);
      }else if(type==='burner'){
        cyl(0,0,0,.46,.12,slate,16);cyl(0,.12,0,.36,.12,stone,16,.31);
        cyl(0,.24,0,.24,.26,brick,12);cyl(0,.5,0,.49,.15,stone,16);
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          rod([.23*cos(a),.25,.23*sin(a)],[.28*cos(a+.55),.49,.28*sin(a+.55)],.048,light,5);
          cyl(.444*cos(a),.52,.444*sin(a),.064,.095,brick);
        }
        cyl(0,.65,0,.26,.19,brick,16,.48);cyl(0,.84,0,.48,.23,stone,16,.42);
        cyl(0,1.07,0,.47,.06,light,16);cyl(0,1.13,0,.38,.012,slate,16);
        both(t=>{rod([t*.4,.95,0],[t*.53,1.38,0],.048,stone);rod([t*.53,1.38,0],[t*.39,1.29,0],.042,light)});
      }else if(type==='bed'){
        box(0,0,0,2.8,.19,3.76,slate);box(0,.19,0,2.72,.2,3.68,light);
        box(0,.39,0,2.5,.43,3.48,0x817263);box(0,.82,0,2.78,.2,3.7,light);
        for(let i=-2;i<=2;i++){box(i*.48,.43,1.75,.42,.32,.06,stone);box(i*.48,.51,1.79,.16,.14,.04,slate)}
        both(t=>{box(t*1.31,1.02,0,.16,.16,3.69,stone);box(0,1.02,t*1.77,2.58,.16,.16,stone)});
        box(0,1.02,0,2.44,.012,3.37,0x726359);
        // A stylised openwork register surrounding the central earth trough.
        both(t=>{for(let i=-3;i<=3;i++)box(1.31*t,1.18,i*.48,.16,.16,.29,brick);
          box(t*1.31,1.34,0,.17,.07,3.69,light);
          for(let i=-2;i<=2;i++)box(.5*i,1.18,t*1.77,.32,.16,.16,brick);
          box(0,1.34,t*1.77,2.5,.07,.17,light)});
      }else if(type==='throne'){
        const sand=0xa07865,edge=0xc29c7c;
        box(0,0,0,1.05,.1,.75,sand);box(0,.1,0,.95,.33,.69,0x805748);
        box(0,.43,0,1.08,.09,.78,edge);box(0,.52,-.35,1.02,.42,.09,sand);
        both(t=>{
          box(.49*t,.52,0,.09,.36,.72,sand);box(.49*t,.88,0,.11,.05,.76,edge);
          box(.31*t,.67,-.29,.25,.19,.04,edge);box(.4*t,.13,.35,.1,.3,.04,sand);
        });
        rod([0,.94,-.38],[0,.94,-.23],.27,sand,12);
        for(let i=0;i<14;i++){
          const t=i*PI/7;
          rod([.21*cos(t),.94+.21*sin(t),-.24],[.12*cos(t+.75),.94+.12*sin(t+.75),-.2],.024,edge,5);
        }
      }else{
        both(t=>both(j=>{box(t*.64,0,j*.29,.14,.7,.14,stone);box(t*.64,0,j*.29,.21,.13,.18,light)}));
        box(0,.49,0,1.35,.21,.66,0xa3927c);box(0,.7,0,1.59,.14,.88,light);
        both(t=>{
          box(.76*t,.84,0,.075,.07,.87,stone);
          both(j=>rod([.59*t,.47,.29*j],[.71*t,.19,.29*j],.09,stone,7,.065));
        });
        for(let i=-2;i<=2;i++)rod([i*.24,.59,.34],[i*.24,.59,.36],.075,light,6);
        if(type==='center')bench()
      }
    }
    function bench(){
      box(0,.24,.1,.94,.1,.44,light);both(t=>box(.36*t,0,.1,.11,.24,.39,stone));
    }
    function earth(){
      box(0,-1.19,0,9.52,.19,28.56,0x334c51);
      box(0,-1,0,9.21,.827,28.24,0x876e5e);
      box(0,-.75,0,9.23,.075,28.26,0x9f8977);
      box(0,-.48,0,9.24,.25,28.27,0x9c8170);
      // Uneven bare earth. The entire surface stays below the stone pavement.
      const rows=30,cols=10;
      const grid=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>[
        (j/cols-.5)*9.21+(j&&j<cols?(rng()-.5)*.55:0),
        i&&i<rows&&j&&j<cols?-.147+rng()*.075:-.173,
        (i/rows-.5)*28.24+(i&&i<rows?(rng()-.5)*.55:0)]));
      for(let i=1;i<=rows;i++)for(let j=1;j<=cols;j++){
        const a=grid[i-1],b=grid[i],color=tint(0x9e8872,.96+rng()*.085);
        face(color,a[j-1],a[j],b[j]);face(color,a[j-1],b[j],b[j-1]);
      }
      for(let i=0;i<57;i++){
        const x=(rng()-.5)*8.76,z=(rng()-.5)*27.7;
        for(let j=0;j<3;j++)cyl(x+rng()*.22,-.15,z+rng()*.2,.03+rng()*.09,.08+rng()*.035,pick([0x937962,0xb9a38c,0x897361]),5,.025);
      }
    }
    function paving(){
      // Paving follows the narrower sleeping chamber and its short lateral rooms.
      function strip(z0,z1,width,cols,rows){
        const w=width/cols,d=(z1-z0)/rows;
        box(0,-.18,(z0+z1)/2,width,.15,z1-z0,slate);
        for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
          box((i-(cols-1)/2)*w,-.035,z0+(j+.5)*d,w-.014,.035,d-.016,tint(pick([0xc0b9aa,0xb5afa6,0xc3bfb6,0xb4aea1,0xc6c0b5]),.93+.1*rng()));
      }
      strip(-14,-9.6,4.5,4,4);
      strip(-9.6,12.4,dims.width,8,22);
      strip(12.4,14,6.7,6,2);
    }
    function wings(){
      both(t=>{
        // +Z is the outside of the entrance. The two walls flare out towards it.
        box(t*2.84,0,.73,.39,3.1,1.5,brick,t*.55);
        box(t*2.84,3.1,.73,.46,.12,1.54,light,t*.55);
        for(let j=-3;j<=3;j++){
          const x=t*(2.84+.523*j*.19),z=.73+.853*j*.19;
          rod([x-t*.14,3.24,z+.09],[x+t*.17,3.37,z-.1],.082,jade,6);
        }
      });
    }
    function sidewall(){wall(0,0,18.8,1.1)}
    function cross(j=0,z=0){
      const edge=j===0?2.41:2.78;
      both(t=>wall(t*(4.03+edge)/2,z,4.03-edge,1.45,false));
    }
    function chamber(z=0){
      // Local origin at the middle of the rear enclosure. 3.60 m clear, 0.45 m partitions.
      wall(0,z-3.575,4.5,3.55,false);
      both(t=>{
        const x=t*2.025;
        wall(x,z-.855,4.99,2.18);
        // Leave the far wall high enough to carry the unfolded ceiling in section.
        if(t<0){
          box(x,2.26,z+.5,.45,1.21,6.3,brick);
          box(x,3.38,z+.5,.5,.09,6.3,stone);
        }
        wall(x,z+3.16875,.8175,2.18);
        box(x,1.89,z+2.2,.45,.29,1.12,stone);
        box(x,2.18,z+2.2,.51,.09,1.12,light);
        both(u=>box(x,0,z+2.2+u*.56,.49,1.89,.115,brick));
        // Seal the shoulders of the final gate off from the court.
        wall(t*3.35,z+3.8,2.26,2.06,false);
      });
    }
    function screen(z=0){
      box(0,0,z-.08,3.6,3.5,.11,0x717d71);
      for(let j=0;j<7;j++)box(0,j*.5,z-.015,3.59,.485,.024,tint(0x899789,.93+.1*rng()));
    }
    function walls(){
      both(t=>wall(t*4.255,dims.sideCenter,18.8,1.1));
      for(let j=0;j<3;j++)cross(j,dims.gates[j]);
      chamber(-10.2);screen(dims.screen);
    }
    function flanks(j){
      const len=dims.gates[j]-dims.gates[j+1]-.45;
      both(t=>{
        const x=t*(dims.clear[j]/2+.16),run=(len-1.46)/2;
        both(sign=>{
          const z=sign*(.73+run/2);
          wall(x,z,run,1.56,true,.32);
          if(run>1.65){
            box(x-.18*t,.61,z,.06,.9,run-.52,0x5b5149);
            for(let n=-3;n<=3;n++)box(x-.22*t,.61,z+n*(run-.56)/7,.045,.9,.043,stone);
            for(let y of [.6,1.07,1.51])box(x-.22*t,y,z,.04,.052,run-.49,stone);
          }
          box(x,0,.83*sign,.44,1.67,.22,0x995949);
          box(x,0,.83*sign,.5,.17,.3,light);
        });
        box(x,1.64,0,.46,.24,len,0x866655);
        box(x,1.88,0,.56,.09,len,stone);
        for(let z=-len/2+.09;z<len/2;z+=.185)
          rod([x-.36*t,2,z],[x+.29*t,2.28,z],.086,jade,6);
        box(x+.29*t,2.28,0,.125,.1,len,ink);
      });
    }
    function ears(){
      // Each ear room opens through the sleeping chamber's side wall, not into the court.
      both(t=>{
        wall(t*4.255,-.1,3,1.58);
        wall(t*3.14,-1.375,1.78,1.58,false);
      });
    }
    function disc(){
      rod([0,2.27,0.01],[0,2.27,0.11],.79,0x665848,32);
      rod([0,2.27,0.11],[0,2.27,0.13],.69,0x384a41,32);
      for(let j=0;j<24;j++){
        const t=j*PI/12;
        rod([.49*cos(t),2.27+.49*sin(t),0.14],[.62*cos(t+.45),2.27+.62*sin(t+.45),0.16],.057,0x978563,5);
      }
      both(t=>{
        const swirl=i=>[t*(.29+.145*cos(i*.47)),2.27+.37*sin(i*.47)+.032,0.21];
        for(let j=0;j<12;j++)rod(swirl(j),swirl(j+1),.063-j*.002,0xc0a77a,6);
        rod([t*.34,2.56,.21],[t*.19,2.46,.24],.11,0xb49870,7,.068);
        rod([t*.33,2.57,.21],[t*.24,2.7,.215],.04,light,5,.018);
        rod([t*.21,2.13,.19],[t*.105,2.06,.21],.042,0xb9a17b,5);
      });

      rod([0,2.27,.21],[0,2.27,.25],.073,light,10);
    }
    function lotus(){
      // The decorated face looks down. The catalog camera looks up at it.
      box(0,0,0,3.59,.18,6.24,0x937364);
      cyl(0,-.012,0,1.56,.015,0x593c34,48);
      cyl(0,-.018,0,1.49,.012,0xcdac7d,48);
      cyl(0,-.025,0,1.39,.03,0x5e7976,40);
      cyl(0,-.045,0,1.29,.025,0xcaaa88,40);
      for(let j=0;j<8;j++){
        const at=(a,r,y)=>[sin(a+j*PI/4)*r,y,cos(a+j*PI/4)*r];
        const ring=[[0,.22],[.33,.66],[.28,.96],[0,1.25],[-.28,.96],[-.33,.66]];
        for(let k=0;k<6;k++)face(k<3?0x995e53:0xb17963,at(0,.76,-.082),at(...ring[k],-.05),at(...ring[(k+1)%6],-.05));
      }
      cyl(0,-.089,0,.28,.055,0xddc08d,16);
      cyl(0,-.095,0,.19,.012,ink,24);
      both(t=>both(u=>{
        for(let i=0;i<16;i++){
          const curve=j=>[t*(.82+.024*j*cos(j*.48)),-.035,u*(2.2+.024*j*sin(j*.48))];
          rod(curve(i),curve(i+1),.035,0xc9ac86,5);
        }
      }));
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
      // The barrel vault ends behind the last gate, above the lower chamber.
      for(let j=0;j<30;j++){
        const edge=t=>[4.43*cos(t),3.59+2.99*sin(t),start];
        face(brick,[0,3.59,start],edge(j*PI/30),edge((j+1)*PI/30));
      }
      both(t=>wall(4.255*t,dims.sideCenter,18.8,3.59,true,.454));
    }

    const parts={earth,paving,walls,wings,flanks,ears,disc,lotus,sidewall,cross,bench,chamber:()=>chamber(),screen:()=>screen(),
      vault:()=>{vault(-7.6,12.4);box(0,3.65,-10.8,4.5,.42,6.4,brick);both(t=>{box(t*2.025,2.26,-10.2,.444,1.4,7.6,brick);box(t*3.35,2.16,-8,2.25,.22,3.2,brick)})},
      gate,doors,
      ...Object.fromEntries(['stele','table','burner','bed','center','throne'].map(t=>[t,()=>furniture(t)]))};
    parts[make.type](make.index,make.open);
    return {data:new Float32Array(result)};
  }
  return {dims,build};
})();

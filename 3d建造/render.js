// Orthographic triangle renderer. Each vertex is in metres, Y up, +Z towards the entrance.
// A per-pixel part buffer makes the visible geometry itself the pointer target.
function createDioramaRenderer() {
  const {sin,cos,min,max,floor,ceil,abs,sqrt} = Math;
  function camera(w,h,azimuth,elevation,scale,x=w/2,y=h/2) {
    const c=cos(azimuth),s=sin(azimuth),a=sin(elevation),b=cos(elevation);
    return {w,h,c,s,a,b,scale,x,y,
      project(X,Y,Z){return [x+(c*X-s*Z)*scale,y+((s*X+c*Z)*a-Y*b)*scale]},
      ground(u,v,Y=0) {
        const across=(u-x)/scale, along=((v-y)/scale+Y*b)/a;
        return [across*c+along*s,along*c-across*s];
      }};
  }
  function raster(chunks,view,depth,pixels,ids) {
    const {w,h,c,s,a,b,scale:k,x:u,y:v}=view;
    depth.fill(-1e4);
    for(const mesh of chunks) {
      if(!mesh)continue;
      const data=mesh.data;
      for(let i=0;i<data.length;i+=11){
        const t0=s*data[i]+c*data[i+2], t1=s*data[i+3]+c*data[i+5],t2=s*data[i+6]+c*data[i+8];
        const x0=u+(c*data[i]-s*data[i+2])*k,y0=v+(t0*a-data[i+1]*b)*k;
        const x1=u+(c*data[i+3]-s*data[i+5])*k,y1=v+(t1*a-data[i+4]*b)*k;
        const x2=u+(c*data[i+6]-s*data[i+8])*k,y2=v+(t2*a-data[i+7]*b)*k;
        const left=max(0,ceil(min(x0,x1,x2))),right=min(w-1,floor(max(x0,x1,x2)));
        const top=max(0,ceil(min(y0,y1,y2))),bottom=min(h-1,floor(max(y0,y1,y2)));
        if(left>right||top>bottom)continue;
        const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,det=dx*ey-dy*ex;
        if(abs(det)<.00001)continue;
        const z0=t0*b+data[i+1]*a,dz=t1*b+data[i+4]*a-z0,ez=t2*b+data[i+7]*a-z0;
        const du=ey/det,dv=-dy/det,eu=-ex/det,ev=dx/det;
        const color=data[i+9],id=data[i+10];
        for(let y=top;y<=bottom;y++){
          let l=(left-x0)*du+(y-y0)*eu,r=(left-x0)*dv+(y-y0)*ev;
          for(let x=left,j=y*w+x;x<=right;x++,j++,l+=du,r+=dv){
            if(l<-.00001||r<-.00001||l+r>1.00001)continue;
            const z=z0+l*dz+r*ez;
            if(z>depth[j]){depth[j]=z;if(pixels){pixels[j]=color;ids[j]=id}}
          }
        }
      }
    }
  }
  function sunshine(chunks,size=1200,span=42) {
    // Shadow data also crosses the worker boundary. Do not include projection functions.
    const {project,ground,...light}=camera(size,size,-.82,1.04,size/span);
    light.depth=new Float32Array(size*size);
    raster(chunks,light,light.depth);
    return light;
  }
  function draw(ctx,chunks,view,light,selected=-1,fast=false) {
    const {w,h,c,s,a,b,x:u,y:v,scale:k}=view,n=w*h;
    const image=ctx.createImageData(w,h),out=image.data,colors=new Uint32Array(out.buffer);
    const ids=new Uint16Array(n),depth=new Float32Array(n);
    raster(chunks,view,depth,colors,ids);
    const L=light,sw=L.w,sd=L.depth,samples=[0,-1,1,-sw,sw,-sw-1,sw+1,-sw+1,sw-1];
    const radius=max(2,Math.round(.18*k)),near=[1,-1,w,-w,radius,-radius,w*radius,-w*radius];
    for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
      const z=depth[j];
      if(z< -999)continue;
      const col=colors[j],id=ids[j],i=j*4;
      const dx=(x-u)/k,dy=(y-v)/k,d=dy*a+z*b;
      const X=dx*c+d*s,Y=z*a-dy*b,Z=d*c-dx*s;
      const lt=L.s*X+L.c*Z, lx=Math.round(L.x+L.scale*(L.c*X-L.s*Z)),ly=Math.round(L.y+L.scale*(L.a*lt-L.b*Y));
      const lz=lt*L.b+Y*L.a,si=ly*sw+lx;
      let shade=0,ao=0;
      if(lx>0&&ly>0&&lx<sw-1&&ly<sw-1){
        if(fast)shade=sd[si]>lz+.07?1:0;
        else for(let t=0;t<9;t++)if(sd[si+samples[t]]>lz+.09)shade+=1/9;
      }
      if(!fast)for(let t=0;t<8;t++){
        const diff=depth[j+near[t]]-z;
        if(diff>(t<4?2/k:.27)&&diff<3.5)ao+=.045;
      }
      let noise=0;
      if(!fast){
        const seed=Math.imul(floor(X*38),73856093)^Math.imul(floor(Z*38),19349663)^Math.imul(floor(Y*38),83492791);
        noise=((Math.imul(seed^(seed>>>13),1597334677)>>>24)-128)*.024;
      }
      const f=1-ao,sel=id===selected;
      if(sel&&(ids[j-1]!==id||ids[j+1]!==id||ids[j-w]!==id||ids[j+w]!==id)){
        colors[j]=0xffc1ffad;continue;
      }
      out[i]=(col>>16&255)*f*(1-shade*.32)+noise;
      out[i+1]=(col>>8&255)*f*(1-shade*.26)+noise+(sel?28:0);
      out[i+2]=(col&255)*f*(1-shade*.17)+noise+(sel?15:0);out[i+3]=255;
    }
    ctx.putImageData(image,0,0);
    return ids;
  }
  return {camera,sunshine,draw};
}
const Diorama=createDioramaRenderer();

// Render each available slot once per camera pose. The visible pixels double as drop targets.
function greenPreviews(){
  let signature='',tiles=[];
  function clear(){signature='';tiles=[]}
  function draw(g,plan,view,slots,active){
    const key=JSON.stringify([view.x,view.y,view.scale,view.a,view.c,view.s,slots]);
    if(key!==signature){
      tiles=slots.map(p=>{
        const mesh=plan.mesh(p,100),data=mesh.data;
        let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
        for(let i=0;i<data.length;i+=11)for(let j=i;j<i+9;j+=3){
          const [x,y]=view.project(data[j],data[j+1],data[j+2]);
          l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
        }
        l=Math.floor(l)-2;t=Math.floor(t)-2;
        const scale=Math.min(1.35,1400/Math.max(r-l+2,b-t+2));
        const tile=document.createElement('canvas');
        tile.width=Math.ceil((r-l+2)*scale);tile.height=Math.ceil((b-t+2)*scale);
        const ctx=tile.getContext('2d');
        const crop={...view,w:tile.width,h:tile.height,scale:view.scale*scale,x:(view.x-l)*scale,y:(view.y-t)*scale};
        const mask=Diorama.draw(ctx,[mesh],crop,Diorama.sunshine([mesh],300));
        ctx.globalCompositeOperation='source-atop';
        ctx.fillStyle='rgba(96,218,158,.62)';ctx.fillRect(0,0,tile.width,tile.height);
        return {p,tile,l,t,scale,mask};
      });
      signature=key;
    }
    g.save();
    for(const {p,tile,l,t,scale} of tiles){
      const locked=active&&plan.distance(p,active)<.01;
      g.globalAlpha=locked ? .84 : active ? .20 : .39;
      g.drawImage(tile,l,t,tile.width/scale,tile.height/scale);
    }
    g.restore();
  }
  function hit(x,y){
    for(let n=tiles.length-1;n>=0;n--){
      const {p,tile,l,t,scale,mask}=tiles[n];
      const i=Math.floor((x-l)*scale),j=Math.floor((y-t)*scale);
      if(i>=0&&j>=0&&i<tile.width&&j<tile.height&&mask[j*tile.width+i]===100)return p;
    }
    return null;
  }
  return {draw,hit,clear};
}

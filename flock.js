'use strict';
class Flock {
  constructor(){this.width=900;this.height=390;this.reset();}
  resize(w,h){for(const b of this.birds){b.x*=w/this.width;b.y*=h/this.height;}this.width=w;this.height=h;this.findNeighbors();}
  reset(){
    this.weights=[1,1,1]; this.selected=-1; this.time=0;
    this.birds=Array.from({length:150},(_,i)=>{
      const t=i/150, a=Math.random()*Math.PI*2, r=Math.sqrt(Math.random());
      const heading=-0.3+Math.sin(t*4)*0.45+(Math.random()-0.5)*0.9;
      return {x:(165+565*t+95*r*Math.cos(a))*this.width/900,y:(188-65*Math.sin(t*5)+80*r*Math.sin(a))*this.height/390,
        vx:Math.cos(heading)*55,vy:Math.sin(heading)*55,phase:Math.random()*7};
    });
    this.near=Array.from({length:150},()=>new Int16Array(7));
    this.findNeighbors();
  }
  // Screen edges meet. Distance and steering both use the shorter wrapped offset.
  delta(d,span){return d>span/2?d-span:d< -span/2?d+span:d;}
  findNeighbors(){
    const ds=new Float64Array(7);
    this.birds.forEach((b,i)=>{
      ds.fill(Infinity);const ids=this.near[i];
      for(let j=0;j<this.birds.length;j++){
        if(i===j)continue;
        const p=this.birds[j],dx=this.delta(p.x-b.x,this.width),dy=this.delta(p.y-b.y,this.height),d=dx*dx+dy*dy;
        if(d>=ds[6])continue;
        let k=6;while(k>0&&d<ds[k-1]){ds[k]=ds[k-1];ids[k]=ids[k-1];k--;}
        ds[k]=d;ids[k]=j;
      }
    });
  }
  step(dt){
    this.time+=dt;this.findNeighbors();
    const force=this.birds.map((b,i)=>{
      let sx=0,sy=0,ax=0,ay=0,cx=0,cy=0;
      for(const j of this.near[i]){
        const p=this.birds[j],dx=this.delta(p.x-b.x,this.width),dy=this.delta(p.y-b.y,this.height),dist=Math.max(.1,Math.hypot(dx,dy));
        if(dist<22){const f=(22-dist)*5/dist;sx-=dx*f;sy-=dy*f;}
        ax+=p.vx-b.vx;ay+=p.vy-b.vy;cx+=dx;cy+=dy;
      }
      const [s,a,c]=this.weights;
      return [s*sx+a*ax*.21+c*cx*.27,s*sy+a*ay*.21+c*cy*.27];
    });
    this.birds.forEach((b,i)=>{
      b.vx+=force[i][0]*dt;b.vy+=force[i][1]*dt;
      const v=Math.hypot(b.vx,b.vy)||1,k=Math.max(32,Math.min(85,v))/v;b.vx*=k;b.vy*=k;
      b.x=(b.x+b.vx*dt+this.width)%this.width;b.y=(b.y+b.vy*dt+this.height)%this.height;
    });
  }
  pick(x,y,radius){
    let chosen=-1,min=radius*radius;
    this.birds.forEach((b,i)=>{const d=(b.x-x)**2+(b.y-y)**2;if(d<min){min=d;chosen=i;}});
    this.selected=chosen;this.findNeighbors();
  }
  draw(ctx){
    const focus=this.selected,near=focus>=0?this.near[focus]:[];
    if(focus>=0){
      const b=this.birds[focus];ctx.strokeStyle='#8192d4';ctx.lineWidth=1;
      for(const j of near){
        const q=this.birds[j],dx=this.delta(q.x-b.x,this.width),dy=this.delta(q.y-b.y,this.height);
        for(const ox of [-this.width,0,this.width])for(const oy of [-this.height,0,this.height]){
          ctx.beginPath();ctx.moveTo(b.x+ox,b.y+oy);ctx.lineTo(b.x+dx+ox,b.y+dy+oy);ctx.stroke();
        }
      }
    }
    this.birds.forEach((b,i)=>{
      const selected=i===focus,neighbor=near.includes(i);
      ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
      ctx.fillStyle=selected||neighbor?'#2447E8':focus>=0?'#85857f':'#171717';
      const wing=3.8+1.5*Math.sin(this.time*8+b.phase);
      ctx.beginPath();ctx.moveTo(5.4,0);ctx.lineTo(.1,-1.1);ctx.lineTo(-3.5,-wing);
      ctx.lineTo(-2.1,-.7);ctx.lineTo(-5.2,1.0);ctx.lineTo(-1,1.0);ctx.lineTo(-3.6,wing*.8);ctx.closePath();ctx.fill();
      if(selected){ctx.strokeStyle='#2447E8';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,10,0,2*Math.PI);ctx.stroke();}
      ctx.restore();
    });
  }
}

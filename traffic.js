'use strict';
class Traffic {
  constructor(){this.length=230;this.carLength=4;this.reset();}
  reset(){this.delay=.9;this.populate(22);}
  desired(gap){return Math.max(0,Math.min(10,(gap-1.2)*1.45));}
  populate(n){
    const spacing=this.length/n,v=this.desired(spacing-this.carLength);
    this.cars=Array.from({length:n},(_,i)=>({x:spacing*i,v,a:0}));
    this.history=Array.from({length:96},()=>Array.from({length:n},()=>v));
    this.head=0;this.brakeTime=0;this.brakeCar=0;
  }
  gap(i){const n=this.cars.length;return (this.cars[(i+1)%n].x-this.cars[i].x+this.length)%this.length-this.carLength;}
  disturb(){this.brakeCar=this.cars.reduce((best,c,i)=>c.v>this.cars[best].v?i:best,0);this.brakeTime=1.35;}
  step(dt){
    const cars=this.cars,n=cars.length,gaps=cars.map((_,i)=>this.gap(i));
    // Each driver remembers target speeds based on observed forward headway and the relative speed of the car ahead.
    const now=this.history[this.head];for(let i=0;i<n;i++)now[i]=this.desired(gaps[i])+.8*(cars[(i+1)%n].v-cars[i].v);
    const past=this.history[(this.head-Math.round(this.delay/dt)+this.history.length)%this.history.length];
    const move=cars.map((c,i)=>{
      let a=Math.max(-4,Math.min(2.4,(past[i]-c.v)*1.8));
      if(this.brakeTime>0&&i===this.brakeCar)a=-3.8;
      return Math.max(0,c.v+a*dt)*dt;
    });
    // Simultaneous safe displacements preserve order, including at the ring seam.
    for(let pass=0;pass<n;pass++){
      let changed=false;
      for(let i=n-1;i>=0;i--){const cap=Math.max(0,gaps[i]-.55+move[(i+1)%n]);if(move[i]>cap+1e-10){move[i]=cap;changed=true;}}
      if(!changed)break;
    }
    cars.forEach((c,i)=>{const v=move[i]/dt;c.a=(v-c.v)/dt;c.v=v;c.x=(c.x+move[i])%this.length;});
    this.brakeTime=Math.max(0,this.brakeTime-dt);this.head=(this.head+1)%this.history.length;
  }
  state(c){return c.v<.65?'stopped':c.a<-.45||c.v<this.desired(this.length/this.cars.length-this.carLength)*.58?'slowing':'cruising';}
  draw(ctx,w,h){
    const cx=w*.5,cy=h*.5,r=Math.min(h*.365,w*.34),tau=2*Math.PI;
    const pos=(a,R)=>[cx+R*Math.cos(a),cy+R*Math.sin(a)];
    function arcArrow(radius,start,end,color,label){
      const reverse=end<start,sign=reverse?-1:1;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.65;
      ctx.beginPath();ctx.arc(cx,cy,radius,start,end,reverse);ctx.stroke();
      const [x,y]=pos(end,radius),a=end+sign*Math.PI/2;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-7*Math.cos(a-.5),y-7*Math.sin(a-.5));ctx.lineTo(x-7*Math.cos(a+.5),y-7*Math.sin(a+.5));ctx.fill();
      if(label){const [lx,ly]=pos((start+end)/2,radius+10);ctx.font='bold 10px Helvetica Neue, Arial';ctx.textAlign='center';ctx.fillText(label,lx,ly);}
    }
    ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.strokeStyle='#c4c9d1';ctx.lineWidth=14;ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.strokeStyle='#f3f1e9';ctx.lineWidth=1;ctx.setLineDash([4,6]);ctx.stroke();ctx.setLineDash([]);
    arcArrow(r+16,-2.5,-.65,'#171717','VEHICLES');
    const stops=this.cars.filter(c=>this.state(c)==='stopped').length;
    if(stops)arcArrow(r-17,2.55,.65,'#2447e8','');
    for(const c of this.cars){
      const a=c.x/this.length*tau-Math.PI/2,[x,y]=pos(a,r),s=this.state(c);
      ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);
      const length=tau*r*this.carLength/this.length*.92;
      ctx.fillStyle=s==='stopped'?'#2447e8':s==='slowing'?'#b8c7f5':'#171717';ctx.fillRect(-length/2,-4,length,8);
      if(s==='slowing'){ctx.strokeStyle='#171717';ctx.lineWidth=1;ctx.strokeRect(-length/2,-4,length,8);}
      ctx.fillStyle=s==='slowing'?'#171717':'#f3f1e9';ctx.fillRect(length*.15,-2,1.3,4);ctx.restore();
    }
    ctx.textAlign='center';ctx.fillStyle='#2447e8';ctx.font='bold italic '+Math.min(29,r*.27)+'px Helvetica Neue, Arial';
    ctx.fillText(stops?'Stop-and-go':this.brakeTime?'Braking':'Ring road',cx,cy-2);
    ctx.fillStyle='#171717';ctx.font='11px Helvetica Neue, Arial';ctx.fillText(stops?'Wave travels counterclockwise':'Vehicles travel clockwise',cx,cy+16);
    ctx.textAlign='left';
  }
}

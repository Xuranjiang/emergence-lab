'use strict';
const $=id=>document.getElementById(id);
const canvas=$('canvas'),ctx=canvas.getContext('2d'),flock=new Flock(),traffic=new Traffic();
let mode='flock',w=900,h=390,previous=0,accumulator=0,frame=0;
const running={flock:!matchMedia('(prefers-reduced-motion: reduce)').matches,traffic:!matchMedia('(prefers-reduced-motion: reduce)').matches};
function size(){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
  w=Math.max(460,r.width);h=w*r.height/Math.max(1,r.width);flock.resize(w,h);draw();
}
function draw(){
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
  if(mode==='flock')flock.draw(ctx);else traffic.draw(ctx,w,h);
}
function animate(now){
  frame=0;if(document.hidden||!running[mode])return;
  accumulator+=previous?Math.min(.09,(now-previous)/1000):0;previous=now;
  while(accumulator>=1/40){if(mode==='flock')flock.step(1/40);else traffic.step(1/40);accumulator-=1/40;}
  draw();frame=requestAnimationFrame(animate);
}
function schedule(){cancelAnimationFrame(frame);previous=0;accumulator=0;draw();if(running[mode]&&!document.hidden)frame=requestAnimationFrame(animate);}
function announce(s){$('status').textContent=s;}
function playback(){ $('play').textContent=running[mode]?'Ⅱ  Pause':'▶  Play';$('play').setAttribute('aria-label',(running[mode]?'Pause ':'Play ')+mode+' simulation');}
function slider(id,label,min,max,step,value,format,description,change){
  const div=document.createElement('div');div.className='control';
  div.innerHTML='<div class="row"><label for="'+id+'">'+label+'</label><output for="'+id+'"></output></div><input type="range" id="'+id+'" aria-describedby="'+id+'-hint"><p id="'+id+'-hint"></p>';
  const input=div.querySelector('input'),out=div.querySelector('output');Object.assign(input,{min,max,step,value});
  function show(){out.value=format(+input.value);input.setAttribute('aria-valuetext',out.value);}
  show();input.oninput=()=>{show();change(+input.value);draw();};
  div.querySelector('p').textContent=description;$('sliders').append(div);
}
function legend(items){$('legend').innerHTML=items.map(([c,label])=>'<span><i class="symbol '+c+'"></i>'+label+'</span>').join('');}
function selectBird(id){
  flock.selected=id;flock.findNeighbors();draw();
  const msg=id>=0?'Bird '+(id+1)+' selected · 7 nearest neighbors':'Tap a bird to trace its seven nearest neighbors.';
  $('bird-info').textContent=msg;announce(msg);
}
function renderFlock(){
  $('count').textContent='150 BIRDS';$('fieldname').textContent='FLIGHT FIELD';
  $('intro').textContent='Change how birds respond to their neighbors. Watch the shape of the flock change with them.';
  ['Separation','Alignment','Cohesion'].forEach((name,i)=>slider(name.toLowerCase(),name,0,2,.05,flock.weights[i],v=>v.toFixed(2)+'×',
    ['Keep clear of birds that come too close.','Match the direction of nearby birds.','Steer toward the center of the local group.'][i],v=>flock.weights[i]=v));
  $('interaction').innerHTML='<p class="help" id="bird-info"></p>';selectBird(flock.selected);
  legend([['','Individual'],['sel','Selected bird'],['blue','Seven neighbors']]);
  $('note').textContent='This Boids model uses seven nearest neighbors as an illustrative choice. Field measurements suggest roughly six to seven on average. The simulation does not reconstruct an observed flock.';
  canvas.setAttribute('aria-label','Flock of 150 birds. Tap a bird or use left and right arrow keys to select one. Escape clears selection.');
}
function renderTraffic(){
  $('fieldname').textContent='RING ROAD';
  $('intro').textContent='Start with evenly spaced cars. Briefly slow one driver and follow the brake response around the ring.';
  function count(){ $('count').textContent=traffic.cars.length+' VEHICLES / 230 m';}count();
  slider('density','Traffic density',12,34,1,traffic.cars.length,v=>v+' cars','Add vehicles to the same 230 m loop. Changing density evenly spaces the cars again.',v=>{traffic.populate(v);count();});
  slider('delay','Reaction delay',.1,1.6,.1,traffic.delay,v=>v.toFixed(1)+' s','Choose how long drivers take to respond to the gap ahead.',v=>traffic.delay=v);
  $('interaction').innerHTML='<button class="action" id="disturb">Introduce a slowdown</button><p class="help">Try a short delay, then a long one. Can the same brake tap travel farther?</p>';
  $('disturb').onclick=()=>{traffic.disturb();if(!running.traffic){running.traffic=true;playback();schedule();}announce('One driver briefly brakes.');};
  legend([['','Cruising'],['slow','Slowing'],['stop','Stopped']]);
  $('note').textContent='Conceptual car-following model inspired by Sugiyama’s 2008 ring-road experiment. The black arrow follows vehicles forward. The blue arrow appears when cars stop and indicates the backward wave direction. These are simulated trajectories.';
  canvas.setAttribute('aria-label','Ring road with vehicles traveling clockwise. A blue counterclockwise arrow marks the direction of a stop-and-go wave.');
}
$('traffic-mode').onclick=()=>{mode='traffic';render();};
function render(){
  $('sliders').replaceChildren();$('interaction').replaceChildren();$('flock-mode').setAttribute('aria-pressed',mode==='flock');$('traffic-mode').setAttribute('aria-pressed',mode==='traffic');
  if(mode==='flock')renderFlock();else renderTraffic();
  playback();schedule();
}
$('play').onclick=()=>{running[mode]=!running[mode];playback();schedule();};
$('reset').onclick=()=>{if(mode==='flock')flock.reset();else traffic.reset();render();announce('Simulation and controls reset.');};
$('flock-mode').onclick=()=>{mode='flock';render();};
canvas.onclick=e=>{if(mode!=='flock')return;const r=canvas.getBoundingClientRect();flock.pick((e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height,Math.max(18,24*w/r.width));selectBird(flock.selected);};
canvas.onkeydown=e=>{if(mode!=='flock')return;if(e.key==='Escape'){selectBird(-1);return;}if(['ArrowLeft','ArrowRight','Enter'].includes(e.key)){e.preventDefault();selectBird((flock.selected+(e.key==='ArrowLeft'?-1:1)+150)%150);}};
document.addEventListener('visibilitychange',schedule);
new ResizeObserver(size).observe(canvas);size();render();

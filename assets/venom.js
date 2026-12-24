// Venom Button by Nexus UI (nexus-ui.com, @nexus-labs/venom-button), ported from React to plain JS for this site.
// Changed here: spider-red lacquer with a white web, it hunts across the whole hero, a ghost hand keeps it pulling,
// it sleeps off screen, and it lowers its own resolution on slow GPUs.
"use strict";(()=>{const GLOVE="M9 14V3.6a2.5 2.5 0 0 1 5 0V12.2a2.2 2.2 0 0 1 4.4 0.4a2.2 2.2 0 0 1 4.4 0.8a2.2 2.2 0 0 1 4.2 1.6V22c0 4-2.6 7-6 7H14.6c-3 0-5.4-1.8-6.6-4.4L4.1 18.6a2.3 2.3 0 0 1 3.6-2.8L9 17.4Z",GLOVE_LINES="M18.4 12.6V17.2M22.8 13.4V17.6M14 12.2V16.6",CUFF="M12.6 28.6h12.2a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6H12.6a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z",CUFF_LINES="M15.4 29.2v5.4M18.7 29.2v5.4M22 29.2v5.4";const GRIPS=[[11.5,3.6],[16.2,13.2],[20.6,14],[24.9,15.8],[5.6,18],[11.5,10],[18.5,22],[18.7,31.6]],BANDS=[[0,5.6],[0,4.6],[0,4.6],[0,4.4],[Math.PI/4,4.8],[0,5.6],[.08,11],[0,15]],NATIVE_GRIPS=[[0,0],[5,7],[-4,6],[8,13],[-2,12],[3,3],[6,18],[0,16]],NATIVE_BANDS=[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],MS=7,NP=12,MSPK=8,MDROP=6,VERT="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}",FRAG=`precision highp float;
uniform vec2 uRes;      // canvas px
uniform float uDpr;
uniform vec4 uPill;     // x, y, w, h in css px
uniform vec4 uPts[${MS*NP}]; // x, y, radius, unused
uniform float uCount;   // strands in use
uniform vec4 uBox[${MS}];  // bounds of each strand, padded
uniform vec4 uSpk[${MSPK}];    // base x, y, tip x, y
uniform vec4 uSpkR[${MSPK}];   // base radius, alive
uniform vec4 uDrop[${MDROP}];  // x, y, r, alive
uniform vec4 uMound;    // from x, y to x, y
uniform vec2 uMoundR;   // radius at base, radius at tip
uniform float uLean;

vec2 smin(vec2 a, vec2 b, float k){
  // smooth union of (distance, thickness) pairs
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  return vec2(mix(b.x, a.x, h) - k * h * (1.0 - h), mix(b.y, a.y, h));
}
// exact distance to a tapered capsule (a circle of radius ra at a, rb at b, joined by tangents)
float cone(vec2 p, vec2 a, vec2 b, float ra, float rb, out float r){
  vec2 pb = b - a;
  p -= a;
  float h = dot(pb, pb);
  float t = clamp(dot(p, pb) / (h + 1e-4), 0.0, 1.0);
  r = mix(ra, rb, t);
  float bb = ra - rb;
  if (h <= bb * bb + 1e-3) {
    // too short to taper: the larger circle swallows the smaller one
    return ra > rb ? length(p) - ra : length(p - pb) - rb;
  }
  vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;
  q.x = abs(q.x);
  vec2 c = vec2(sqrt(h - bb * bb), bb);
  float k = c.x * q.y - c.y * q.x;
  float m = dot(c, q);
  float n = dot(q, q);
  if (k < 0.0) return sqrt(h * n) - ra;
  if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;
  return m - ra;
}
vec2 field(vec2 p){
  // the pill itself (a stadium) with a soft bevel thickness
  float rr = uPill.w * 0.5;
  vec2 c = vec2(uPill.x + uPill.z * 0.5, uPill.y + rr);
  float a = max(0.0, uPill.z * 0.5 - rr);
  vec2 q = p - c;
  vec2 body = vec2(length(q - vec2(clamp(q.x, -a, a), 0.0)) - rr, rr);
  float r;
  if (uMoundR.x > 0.01) {
    float dm = cone(p, uMound.xy, uMound.zw, uMoundR.x, uMoundR.y, r);
    body = smin(body, vec2(dm, rr), 14.0);
  }
  // strands, melted into each other a little and into the body a lot
  vec2 st = vec2(1e5, 2.0);
  for (int s = 0; s < ${MS}; s++) {
    if (float(s) >= uCount) break;
    vec4 bx = uBox[s];
    if (p.x < bx.x || p.y < bx.y || p.x > bx.z || p.y > bx.w) continue;
    // one strand is a hard union of its pieces (no beads at the joints)...
    vec2 one = vec2(1e5, 2.0);
    for (int i = 0; i < ${NP-1}; i++) {
      vec4 A = uPts[s * ${NP} + i];
      vec4 B = uPts[s * ${NP} + i + 1];
      float d = cone(p, A.xy, B.xy, A.z, B.z, r);
      if (d < one.x) one = vec2(d, r + 0.3);
    }
    // ...and neighbouring strands melt together where they touch
    st = smin(st, one, 3.5);
  }
  for (int k = 0; k < ${MSPK}; k++) {
    if (uSpkR[k].y < 0.5) continue;
    float d = cone(p, uSpk[k].xy, uSpk[k].zw, uSpkR[k].x, 0.35, r);
    st = smin(st, vec2(d, r + 1.0), 3.0);
  }
  for (int k = 0; k < ${MDROP}; k++) {
    if (uDrop[k].w < 0.5) continue;
    st = smin(st, vec2(length(p - uDrop[k].xy) - uDrop[k].z, uDrop[k].z), 5.0);
  }
  vec2 res = smin(body, st, 11.0);
  // deep inside the body, keep the body's round profile even where a strand root overlaps it
  res.y = max(res.y, body.y * clamp(-body.x / 6.0, 0.0, 1.0));
  return res;
}
float dist(vec2 p){ return field(p).x; }

float env(vec3 R){
  R.x += uLean * 0.18;
  float up = -R.y;
  float e = 0.015;
  e += smoothstep(0.3, 0.5, up) * smoothstep(0.75, 0.55, up) * smoothstep(0.8, 0.5, abs(R.x)) * 2.6; // softbox above
  e += smoothstep(0.8, 0.95, up) * 0.6;                                                                 // ceiling
  e += smoothstep(-0.5, -0.7, R.x) * smoothstep(0.5, 0.25, abs(R.y))
       * 1.1;                                                                                            // window, left
  e += smoothstep(0.6, 0.85, R.x) * smoothstep(0.6, 0.2, abs(R.y)) * 0.5;                              // fill, right
  e += smoothstep(0.25, 0.7, R.y) * 1.25;                                                               // pale floor
  return e;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 f = field(p);
  float d = f.x;
  float aa = clamp(0.5 - d * uDpr, 0.0, 1.0);

  // soft contact shadow, cast down and a little right
  float sh = 0.0;
  if (aa < 1.0) {
    float ds = dist(p - vec2(2.0, 9.0));
    sh = (1.0 - smoothstep(-4.0, 16.0, ds)) * 0.2;
  }

  vec3 col = vec3(0.0);
  if (aa > 0.0) {
    // round profile: a circle of radius = local thickness. The slope comes from the profile
    // analytically, the direction from the distance field, so the surface stays smooth.
    float B = max(f.y, 0.8);
    float s = clamp(-d, 0.0, B);
    float z = sqrt(max(1e-3, s * (2.0 * B - s)));
    float slope = min((B - s) / z, 6.0);
    float e = 0.5;
    vec2 g = vec2(dist(p + vec2(e, 0.0)) - d, dist(p + vec2(0.0, e)) - d);
    g = length(g) > 1e-6 ? normalize(g) : vec2(0.0);
    vec3 n = normalize(vec3(g * slope, 1.0));
    vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
    float fres = 0.05 + 0.95 * pow(1.0 - max(n.z, 0.0), 3.0);
    float dif = clamp(dot(n, normalize(vec3(-0.25, -0.8, 0.55))) * 0.5 + 0.5, 0.0, 1.0);
    col = mix(vec3(0.30, 0.012, 0.02), vec3(0.86, 0.115, 0.045), dif * dif);
    col += min(env(R) * fres, 1.0) * vec3(1.0, 0.80, 0.70) * 0.75;
    col += pow(1.0 - max(n.z, 0.0), 2.5) * smoothstep(0.0, 0.8, n.y * 0.6 + n.x * 0.6) * vec3(0.06, 0.20, 0.85) * 0.9;
    col += pow(max(dot(R, normalize(vec3(-0.35, -0.75, 0.56))), 0.0), 70.0) * 1.2;
    col += pow(max(dot(R, normalize(vec3(0.55, -0.35, 0.76))), 0.0), 140.0) * 0.55;
  }
  float alpha = aa + (1.0 - aa) * sh;
  gl_FragColor = vec4(col * aa, alpha);
}`;async function mount(stage,opts={}){const{strands=7,sense=290,reach=140,release=215,cursor="glove",maxDpr:md=1.5}=opts,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,btn=stage.querySelector(".vn-btn"),[glc,fxc,hc]=["vn-goo","vn-fx","vn-glove"].map(n=>{const c=document.createElement("canvas");return c.className=n,c.setAttribute("aria-hidden","true"),stage.appendChild(c),c}),area=stage.closest("section")||stage;let maxDpr=md,dead=!1;const setFallback=()=>{stage.classList.remove("vn-live"),area.classList.remove("vn-hand"),glc.style.display=fxc.style.display=hc.style.display="none"},fx=fxc.getContext("2d"),hx=hc.getContext("2d"),glove=cursor==="glove"&&!reduced,gl=glc.getContext("webgl",{premultipliedAlpha:!0,antialias:!1,alpha:!0}),shaders=[];let prog=null,quad=null;const U={},disposeGL=()=>{if(gl){quad&&gl.deleteBuffer(quad),prog&&gl.deleteProgram(prog);for(const s of shaders)gl.deleteShader(s);quad=null,prog=null,shaders.length=0}};if(gl){const sh=(t,src)=>{const s=gl.createShader(t);return s?(shaders.push(s),gl.shaderSource(s,src),gl.compileShader(s),s):null},vs=sh(gl.VERTEX_SHADER,VERT),fs=sh(gl.FRAGMENT_SHADER,FRAG),p=gl.createProgram();if(p&&vs&&fs){gl.attachShader(p,vs),gl.attachShader(p,fs),gl.linkProgram(p);const par=gl.getExtension("KHR_parallel_shader_compile");if(par)for(let n=0;n<200&&!gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR);n++)await new Promise(r=>setTimeout(r,40));gl.getProgramParameter(p,gl.LINK_STATUS)?prog=p:gl.deleteProgram(p)}}if(!gl||!prog){disposeGL(),setFallback();return}const onContextLost=e=>{e.preventDefault(),dead=!0,setFallback()};glc.addEventListener("webglcontextlost",onContextLost),gl.useProgram(prog);for(const n of["uRes","uDpr","uPill","uPts","uCount","uBox","uSpk","uSpkR","uDrop","uMound","uMoundR","uLean"])U[n]=gl.getUniformLocation(prog,n);quad=gl.createBuffer(),gl.bindBuffer(gl.ARRAY_BUFFER,quad);const aLoc=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(aLoc),gl.vertexAttribPointer(aLoc,2,gl.FLOAT,!1,0,0);const quadData=new Float32Array(8),pts=new Float32Array(MS*NP*4),box=new Float32Array(MS*4),spk=new Float32Array(MSPK*4),spkR=new Float32Array(MSPK*4),drp=new Float32Array(MDROP*4);let w=0,h=0,dpr=1;const gloveP=new Path2D(GLOVE),gloveL=new Path2D(GLOVE_LINES),cuffP=new Path2D(CUFF),cuffL=new Path2D(CUFF_LINES),handClip=new Path2D;handClip.addPath(gloveP),handClip.addPath(cuffP);const pill={x:0,y:0,w:0,h:0,r:0,ls:0,P:1},measure=()=>{const a=stage.getBoundingClientRect(),b=btn.getBoundingClientRect(),k=stage.offsetWidth?a.width/stage.offsetWidth:1;pill.x=(b.left-a.left)/k,pill.y=(b.top-a.top)/k,pill.w=b.width/k,pill.h=b.height/k,pill.r=pill.h/2,pill.ls=Math.max(0,pill.w-pill.h),pill.P=2*pill.ls+2*Math.PI*pill.r||1},at=s=>{const{x,y,w:W,h:H,r,ls,P}=pill;if(s=(s%P+P)%P,s<ls)return{x:x+r+s,y,nx:0,ny:-1};if(s-=ls,s<Math.PI*r){const a2=-Math.PI/2+s/r;return{x:x+W-r+Math.cos(a2)*r,y:y+r+Math.sin(a2)*r,nx:Math.cos(a2),ny:Math.sin(a2)}}if(s-=Math.PI*r,s<ls)return{x:x+W-r-s,y:y+H,nx:0,ny:1};s-=ls;const a=Math.PI/2+s/r;return{x:x+r+Math.cos(a)*r,y:y+r+Math.sin(a)*r,nx:Math.cos(a),ny:Math.sin(a)}},nearest=(qx,qy)=>{const{x,w:W,r,ls}=pill,cy=pill.y+r,cx=Math.max(x+r,Math.min(x+W-r,qx)),dist=Math.hypot(qx-cx,qy-cy)-r;let s;if(qx>x+W-r)s=ls+(Math.atan2(qy-cy,qx-cx)+Math.PI/2)*r;else if(qx<x+r){let a=Math.atan2(qy-cy,qx-cx);a<-Math.PI/2&&(a+=Math.PI*2),s=2*ls+Math.PI*r+(a-Math.PI/2)*r}else s=qy<cy?qx-(x+r):ls+Math.PI*r+(x+W-r-qx);return{s,dist}},loopDiff=(a,b)=>{const P=pill.P;let d=(b-a)%P;return d>P/2&&(d-=P),d<-P/2&&(d+=P),d},fit=()=>{const r=stage.getBoundingClientRect();dpr=Math.min(maxDpr,window.devicePixelRatio||1),w=stage.offsetWidth||r.width,h=stage.offsetHeight||r.height;for(const c of[glc,fxc,hc])c.width=Math.round(w*dpr),c.height=Math.round(h*dpr);gl.viewport(0,0,glc.width,glc.height),measure()},LINGER=1700,FINGER_LIFT=52,ptr={x:-999,y:-999,on:!1,inside:!1,last:0,touch:!1,down:!1,upAt:0},place=e=>{const r=stage.getBoundingClientRect(),k=stage.offsetWidth?r.width/stage.offsetWidth:1;ptr.x=(e.clientX-r.left)/k,ptr.y=(e.clientY-r.top)/k;const a=area.getBoundingClientRect(),over=e.target instanceof Element?e.target.closest("a,button,input"):null;ptr.on=e.clientX>=a.left&&e.clientX<=a.right&&e.clientY>=a.top&&e.clientY<=a.bottom&&!(over&&over!==btn),ptr.inside=ptr.on&&ptr.x>=20&&ptr.y>=6&&ptr.x<=w-46&&ptr.y<=h-58,ptr.on&&(ptr.last=performance.now())},onMove=e=>{if(e.pointerType==="touch"){if(!ptr.down||!e.isPrimary)return;ptr.touch=!0}else ptr.touch=!1;place(e)},onDown=e=>{e.pointerType!=="touch"||!e.isPrimary||(ptr.touch=!0,ptr.down=!0,place(e))},onUp=e=>{e.pointerType!=="touch"||!e.isPrimary||!ptr.down||(ptr.down=!1,ptr.upAt=performance.now(),e.type==="pointercancel"&&(ptr.inside=ptr.on=!1,ptr.last=ptr.upAt))},onLeaveWindow=()=>{ptr.touch||(ptr.inside=ptr.on=!1)};window.addEventListener("pointermove",onMove,{passive:!0}),area.addEventListener("pointerdown",onDown,{passive:!0}),window.addEventListener("pointerup",onUp,{passive:!0}),window.addEventListener("pointercancel",onUp,{passive:!0}),document.documentElement.addEventListener("mouseleave",onLeaveWindow);const GHOST=[[.5,.86,1.1],[.34,.8,1],[.62,.84,.9],[.76,.7,.55],[.86,.84,1.2],[.8,.62,.9],[.72,.56,.7],[.76,.62,.6],[.87,.72,1.2],[.68,.68,.9],[.36,.78,.9],[.24,.62,.55],[.14,.8,1.2],[.22,.58,.9],[.3,.86,.9]],ghostTotal=GHOST.reduce((a,p)=>a+p[2],0),ghostAt=t=>{let u=t%ghostTotal,i=0;for(;u>GHOST[i][2];)u-=GHOST[i][2],i++;const f=u/GHOST[i][2],p=k=>GHOST[(k+GHOST.length)%GHOST.length],p0=p(i-1),p1=p(i),p2=p(i+1),p3=p(i+2),e=f*f*(3-2*f),cr=(a,b,c,d)=>.5*(2*b+(-a+c)*e+(2*a-5*b+4*c-d)*e*e+(-a+3*b-3*c+d)*e*e*e);return{x:cr(p0[0],p1[0],p2[0],p3[0])*w,y:cr(p0[1],p1[1],p2[1],p3[1])*h*(scale<1?.6:1)}};let mode="idle",violentSnap=!1,grow=0,seekF=0,list=[],webs=[];const spikes=[],drops=[];let curOn="",ghosting=!0,wasGhost=!1,ghostT=0,heldFor=0,near={s:0,dist:999},hand={x:-999,y:-999},anchor={x:0,y:0},stretch=0,mound=0,moundV=0,moundS=0,moundDir={x:0,y:1},lean=0;const scale=stage.offsetWidth<500?.72:1,sc=1.55*scale,grips=glove?GRIPS:NATIVE_GRIPS,bands=glove?BANDS:NATIVE_BANDS,coat=new Float32Array(GRIPS.length),gripAt=g=>glove?{x:hand.x+(g[0]-11.5)*sc,y:hand.y+(g[1]-1)*sc}:{x:hand.x+g[0],y:hand.y+g[1]},spawn=()=>{list=[];const total=Math.max(2,Math.min(MS,Math.round(strands)))*2-1,root=at(near.s),G=grips;for(let k=0;k<total;k++){const hair=k%2===1,mi=Math.floor(k/2),g=hair?[(G[mi%G.length][0]+G[(mi+1)%G.length][0])/2,(G[mi%G.length][1]+G[(mi+1)%G.length][1])/2]:G[mi%G.length];list.push({x:new Float32Array(NP).fill(root.x),y:new Float32Array(NP).fill(root.y),px:new Float32Array(NP).fill(root.x),py:new Float32Array(NP).fill(root.y),spread:k/(total-1)*2-1+(Math.random()-.5)*.15,s:near.s,slack:1.02+Math.random()*(hair?.2:.12),width:hair?.5:.8+Math.random()*.45,grip:g,band:hair?[0,0]:bands[mi%bands.length],gi:hair?-1:mi%G.length,reachK:hair?.35:.55+Math.random()*.4,ex:root.x,ey:root.y,follow:9+Math.random()*8,seg:0,phase:Math.random()*10,hair})}webs=[];for(let k=0;k<list.length-1;k++){const count=1+Math.floor(Math.random()*2);for(let c=0;c<count;c++){const i=3+Math.floor(Math.random()*(NP-5)),j=Math.max(2,Math.min(NP-2,i+Math.round((Math.random()-.5)*3)));webs.push([k,k+1,i,j,(Math.random()-.5)*5])}}grow=0,mode="seek"},snap=violent=>{if(mode==="idle"||mode==="snap"||(mode="snap",violentSnap=violent,!violent))return;moundV-=90;const seen=new Set;for(const st of list){if(st.hair)continue;const key=Math.round(st.s/8);if(!(seen.has(key)||spikes.length>=MSPK)&&(seen.add(key),spikes.push({s:st.s,tilt:(Math.random()-.5)*.8,len:10+Math.random()*16,age:0,life:1.1+Math.random()*.6}),Math.random()<.6&&drops.length<MDROP)){const i=4+Math.floor(Math.random()*4),root=at(st.s);drops.push({x:st.x[i],y:st.y[i],vx:(root.x-st.x[i])*2,vy:(root.y-st.y[i])*2-40,r:2+Math.random()*2.2,age:0})}}};let raf=0,visible=!0,prev=performance.now();const t0=prev,draw=now=>{const dt=Math.max(.004166666666666667,Math.min(.033,(now-prev)/1e3));if(prev=now,!w||!h)return;measure();const time=(now-t0)/1e3;ptr.touch&&!ptr.down&&ptr.inside&&now-ptr.upAt>LINGER&&(ptr.inside=ptr.on=!1,ptr.last=now);let live=ptr.inside;const away=!ptr.on||!ptr.inside&&now-ptr.last>2600,ghost=!reduced&&!ptr.down&&away;ghosting=ghost,ghost!==wasGhost&&(wasGhost=ghost,ghost&&(ghostT=time)),ghost?hand=ghostAt(time-ghostT):hand={x:ptr.x,y:ptr.touch?ptr.y-FINGER_LIFT:ptr.y},live=!reduced&&(ghost||ptr.on);const shown=ghost||ptr.inside,cur=glove&&!ghost&&ptr.inside&&!ptr.touch?"1":"";cur!==curOn&&(curOn=cur,area.classList.toggle("vn-hand",!!cur)),anchor=glove?{x:hand.x+(16-11.5)*sc,y:hand.y+17*sc}:{x:hand.x,y:hand.y},near=nearest(anchor.x,anchor.y);const D=Math.max(0,near.dist-0),dk=ptr.touch?Math.max(.55,Math.min(1,w/560)):1,sn=1e5,near0=sense*dk,rc=reach*scale,rl=release*scale,cx=pill.x+pill.w/2;lean+=((live?Math.max(-1,Math.min(1,(hand.x-cx)/(pill.w*1.5))):0)-lean)*Math.min(1,dt*4),reduced||(mode==="idle"&&live&&D<sn?spawn():mode==="snap"&&!violentSnap&&live&&D<sn?mode="seek":mode==="seek"&&(!live||D>sn+25)?snap(!1):mode==="seek"&&D<rc?(mode="grow",grow=0):(mode==="grow"||mode==="hold")&&(!live||D>rl)&&snap(!0)),heldFor=mode==="hold"&&ghost?heldFor+dt:0,heldFor>2.4&&snap(!0);const holding=mode==="hold"||mode==="grow",seeking=mode==="seek",fT=seeking?.42+.58*Math.max(0,Math.min(1,(near0-D)/Math.max(1,near0-rc))):holding?1:0;seekF+=(fT-seekF)*Math.min(1,dt*5),stretch=holding?Math.min(1,D/rl):0,mode==="grow"&&(grow=Math.min(1,grow+dt/.3),grow>=1&&(mode="hold"));const spreadPx=Math.max(14,Math.min(pill.w*.3,D*.4+14))*(seeking?.65:1);let alive=0;for(const st of list){const target=near.s+st.spread*spreadPx;st.s+=loopDiff(st.s,target)*Math.min(1,dt*(mode==="snap"?1.5:6));const root=at(st.s),rx=root.x-root.nx*3,ry=root.y-root.ny*3;let pinTip=!1;const gp=gripAt(st.grip);if(seeking){const vx=gp.x-rx,vy=gp.y-ry,vl=Math.hypot(vx,vy)||1,ease=seekF*seekF*(3-2*seekF),dart=Math.pow(Math.max(0,Math.sin(time*1.9+st.phase*3.1)),10)*.28,len2=Math.max(3,Math.min(vl,230*scale)*st.reachK*.85*ease*(1+dart)),sway=Math.sin(time*2.7+st.phase)*(3+9*ease)+Math.sin(time*5.3+st.phase*2)*2*ease,tx=rx+vx/vl*len2-vy/vl*sway,ty=ry+vy/vl*len2+vx/vl*sway,k=1-Math.exp(-dt*6);st.ex+=(tx-st.ex)*k,st.ey+=(ty-st.ey)*k,pinTip=!0,st.seg=Math.hypot(st.ex-rx,st.ey-ry)*(st.slack+.06)/(NP-1)}else if(holding){let gx=gp.x,gy=gp.y;if(mode==="grow"){const coil=Math.pow(1-grow,1.6)*(st.hair?7:13),a=st.phase+grow*Math.PI*2.6;gx+=Math.cos(a)*coil,gy+=Math.sin(a)*coil*.8}const k=1-Math.exp(-dt*(mode==="grow"?20+st.follow:st.follow*1.4));st.ex+=(gx-st.ex)*k,st.ey+=(gy-st.ey)*k,pinTip=!0,st.seg=Math.hypot(st.ex-rx,st.ey-ry)*st.slack/(NP-1)}else st.seg*=Math.exp(-dt*5.5),st.seg*(NP-1)>1.5&&alive++;const damp=mode==="snap"?.86:.92;for(let i=1;i<NP;i++){const vx=(st.x[i]-st.px[i])*damp,vy=(st.y[i]-st.py[i])*damp;st.px[i]=st.x[i],st.py[i]=st.y[i];const mid=Math.sin(i/(NP-1)*Math.PI),wx=Math.sin(time*1.6+st.phase+i*.55)*14*mid,wy=Math.cos(time*1.3+st.phase*1.3+i*.45)*14*mid;st.x[i]+=vx+wx*dt*dt,st.y[i]+=vy+(260+wy)*dt*dt}st.x[0]=st.px[0]=rx,st.y[0]=st.py[0]=ry,pinTip&&(st.x[NP-1]=st.ex,st.y[NP-1]=st.ey);const len=Math.max(.01,st.seg);for(let it=0;it<14;it++)for(let i=0;i<NP-1;i++){const dx=st.x[i+1]-st.x[i],dy=st.y[i+1]-st.y[i],d=Math.hypot(dx,dy)||1e-4,diff=(d-len)/d,a=i===0?0:.5,b=pinTip&&i+1===NP-1?0:i===0?1:.5,m=a+b||1;st.x[i]+=dx*diff*(a/m),st.y[i]+=dy*diff*(a/m),st.x[i+1]-=dx*diff*(b/m),st.y[i+1]-=dy*diff*(b/m)}for(let pass=0;pass<2;pass++)for(let i=1;i<NP-1;i++)pinTip&&i===NP-1||(st.x[i]+=((st.x[i-1]+st.x[i+1])/2-st.x[i])*.22,st.y[i]+=((st.y[i-1]+st.y[i+1])/2-st.y[i])*.22);Number.isFinite(st.x[NP-1])||(st.x.fill(rx),st.y.fill(ry),st.px.fill(rx),st.py.fill(ry))}mode==="snap"&&alive===0&&(mode="idle",list=[],webs=[]);const moundTarget=holding?5+16*stretch:seeking?3+9*seekF:0;if(moundV+=((moundTarget-mound)*150-moundV*9)*dt,mound+=moundV*dt,holding||seeking){moundS+=loopDiff(moundS,near.s)*Math.min(1,dt*6);const e=at(moundS),tx=anchor.x-e.x,ty=anchor.y-e.y,tl=Math.hypot(tx,ty)||1;moundDir={x:e.nx*.55+tx/tl*.45,y:e.ny*.55+ty/tl*.45}}for(let k=spikes.length-1;k>=0;k--)spikes[k].age+=dt,spikes[k].age>spikes[k].life&&spikes.splice(k,1);for(let k=drops.length-1;k>=0;k--){const d=drops[k];d.age+=dt,d.vy+=520*dt,d.vx*=Math.exp(-dt*2),d.vy*=Math.exp(-dt*1),d.x+=d.vx*dt,d.y+=d.vy*dt,d.r*=Math.exp(-dt*1.5),(d.age>.9||nearest(d.x,d.y).dist<-d.r)&&drops.splice(k,1)}const thin=1-.5*stretch,mains=list.filter(s=>!s.hair).slice(0,MS);let minX=pill.x,minY=pill.y,maxX=pill.x+pill.w,maxY=pill.y+pill.h;const grow2=seeking?.55+.45*seekF:1;mains.forEach((st,si)=>{let bx0=1e5,by0=1e5,bx1=-1e5,by1=-1e5;for(let i=0;i<NP;i++){const f=i/(NP-1);let r=st.width*(3-1.9*f)*thin*grow2;holding&&(r*=1+.24*Math.sin(f*9-time*6+st.phase)*Math.sin(f*Math.PI)),mode==="snap"&&(r*=1.15);const o=(si*NP+i)*4;pts[o]=st.x[i],pts[o+1]=st.y[i],pts[o+2]=Math.max(.55,r),pts[o+3]=1,bx0=Math.min(bx0,st.x[i]),bx1=Math.max(bx1,st.x[i]),by0=Math.min(by0,st.y[i]),by1=Math.max(by1,st.y[i])}box[si*4]=bx0-26,box[si*4+1]=by0-26,box[si*4+2]=bx1+26,box[si*4+3]=by1+26,minX=Math.min(minX,bx0),maxX=Math.max(maxX,bx1),minY=Math.min(minY,by0),maxY=Math.max(maxY,by1)}),spk.fill(0),spkR.fill(0),spikes.forEach((sp,k)=>{const p=sp.age/sp.life,up=p<.15?1-Math.pow(1-p/.15,3):p>.45?Math.max(0,1-(p-.45)/.55):1,len=sp.len*(p>.45?up*up*(3-2*up):up),b=at(sp.s),sway=Math.sin(sp.age*14)*Math.exp(-sp.age*3)*.35,ang=Math.atan2(b.ny,b.nx)+sp.tilt+sway,tx=b.x+Math.cos(ang)*len,ty=b.y+Math.sin(ang)*len;spk[k*4]=b.x-b.nx*2,spk[k*4+1]=b.y-b.ny*2,spk[k*4+2]=tx,spk[k*4+3]=ty,spkR[k*4]=2.6*Math.min(1,up+.2),spkR[k*4+1]=len>.6?1:0,minX=Math.min(minX,tx),maxX=Math.max(maxX,tx),minY=Math.min(minY,ty),maxY=Math.max(maxY,ty)}),drp.fill(0),drops.forEach((d,k)=>{drp[k*4]=d.x,drp[k*4+1]=d.y,drp[k*4+2]=d.r,drp[k*4+3]=1,minX=Math.min(minX,d.x),maxX=Math.max(maxX,d.x),minY=Math.min(minY,d.y),maxY=Math.max(maxY,d.y)});const me=at(moundS),mlen=Math.max(0,mound),mr=Math.max(0,mound)>.3?(9+spreadPx*.32)*Math.min(1,mound/6):0,mtx=me.x+moundDir.x*mlen,mty=me.y+moundDir.y*mlen;gl.clearColor(0,0,0,0),gl.clear(gl.COLOR_BUFFER_BIT),gl.uniform2f(U.uRes,glc.width,glc.height),gl.uniform1f(U.uDpr,dpr),gl.uniform4f(U.uPill,pill.x,pill.y,pill.w,pill.h),gl.uniform4fv(U.uPts,pts),gl.uniform1f(U.uCount,mains.length),gl.uniform4fv(U.uBox,box),gl.uniform4fv(U.uSpk,spk),gl.uniform4fv(U.uSpkR,spkR),gl.uniform4fv(U.uDrop,drp),gl.uniform4f(U.uMound,me.x-me.nx*6,me.y-me.ny*6,mtx,mty),gl.uniform2f(U.uMoundR,mr,mr*.45),gl.uniform1f(U.uLean,lean);const pad=34,x0=Math.max(0,minX-pad),x1=Math.min(w,maxX+pad),y0=Math.max(0,minY-pad),y1=Math.min(h,maxY+pad+10),X=v=>v/w*2-1,Y=v=>1-v/h*2;if(quadData.set([X(x0),Y(y0),X(x1),Y(y0),X(x0),Y(y1),X(x1),Y(y1)]),gl.bufferData(gl.ARRAY_BUFFER,quadData,gl.DYNAMIC_DRAW),gl.drawArrays(gl.TRIANGLE_STRIP,0,4),fx.setTransform(dpr,0,0,dpr,0,0),fx.clearRect(0,0,w,h),fx.lineCap="round",fx.lineJoin="round",list.length&&(holding||mode==="snap")){fx.strokeStyle="rgba(255,238,226,0.75)";for(const st of list)if(st.hair){fx.lineWidth=.7*thin,fx.beginPath(),fx.moveTo(st.x[0],st.y[0]);for(let i=1;i<NP-1;i++)fx.quadraticCurveTo(st.x[i],st.y[i],(st.x[i]+st.x[i+1])/2,(st.y[i]+st.y[i+1])/2);fx.lineTo(st.x[NP-1],st.y[NP-1]),fx.stroke()}if(mode==="hold"){fx.strokeStyle="rgba(255,244,236,0.8)",fx.lineWidth=.9;for(const[a,b,i,j,kink]of webs){const A=list[a],Bs=list[b];!A||!Bs||(fx.beginPath(),fx.moveTo(A.x[i],A.y[i]),fx.lineTo((A.x[i]+Bs.x[j])/2+kink,(A.y[i]+Bs.y[j])/2-Math.abs(kink)*.4),fx.lineTo(Bs.x[j],Bs.y[j]),fx.stroke())}}}for(let g=0;g<coat.length;g++){const caught=holding&&list.some(st=>st.gi===g&&Math.hypot(st.ex-gripAt(st.grip).x,st.ey-gripAt(st.grip).y)<6);coat[g]=caught?Math.min(1,coat[g]+dt*.5):Math.max(0,coat[g]-dt*1.4)}if(hx.setTransform(dpr,0,0,dpr,0,0),hx.clearRect(0,0,w,h),glove&&live&&shown){if(hx.save(),hx.translate(hand.x-11.5*sc,hand.y-1*sc),hx.scale(sc,sc),hx.save(),hx.translate(2.5,4.5),hx.fillStyle="rgba(0,0,0,0.15)",hx.fill(gloveP),hx.fill(cuffP),hx.restore(),hx.fillStyle="#ffffff",hx.fill(cuffP),hx.fill(gloveP),coat.some(c=>c>.01)){hx.save(),hx.clip(handClip);for(let g=0;g<coat.length;g++){const c=coat[g];if(c<.01)continue;const e=c*c*(3-2*c),[gx0,gy0]=GRIPS[g],cx0=gx0+(17-gx0)*e*.35,cy0=gy0+(20-gy0)*e*.35,R=2.4+e*7.5;hx.beginPath();for(let k=0;k<=28;k++){const a=k/28*Math.PI*2,rr=R*(1+.17*Math.sin(4*a+g*1.7+time*2.2)+.08*Math.sin(7*a-time*3.1+g)),x=cx0+Math.cos(a)*rr,y=cy0+Math.sin(a)*rr;k===0?hx.moveTo(x,y):hx.lineTo(x,y)}hx.closePath();const grad=hx.createRadialGradient(cx0-R*.35,cy0-R*.4,0,cx0,cy0,R*1.15);grad.addColorStop(0,"#ff7a52"),grad.addColorStop(.28,"#d4260f"),grad.addColorStop(1,"#8a0f0a"),hx.fillStyle=grad,hx.fill()}hx.restore()}hx.strokeStyle="#0b0b0b",hx.lineWidth=1.9,hx.stroke(cuffP),hx.lineWidth=1.1,hx.stroke(cuffL),hx.lineWidth=1.9,hx.stroke(gloveP),hx.lineWidth=1.1,hx.stroke(gloveL),hx.restore()}if(holding&&list.length){hx.lineCap="round",hx.lineJoin="round";for(const st of list){const gp=gripAt(st.grip),gap=Math.hypot(st.ex-gp.x,st.ey-gp.y),on=Math.max(0,Math.min(1,1-gap/14));if(on<=0)continue;const from=NP-4;hx.globalAlpha=on,hx.strokeStyle=st.hair?"rgba(255,238,226,0.8)":"#b01a10";for(let i=from;i<NP-1;i++){const f=i/(NP-1);hx.lineWidth=Math.max(.6,st.width*(3-1.9*f)*thin*2)*(st.hair?.45:1);const x02=i===from?st.x[i]:(st.x[i-1]+st.x[i])/2,y02=i===from?st.y[i]:(st.y[i-1]+st.y[i])/2,last=i===NP-2;hx.beginPath(),hx.moveTo(x02,y02),hx.quadraticCurveTo(st.x[i],st.y[i],last?st.x[NP-1]:(st.x[i]+st.x[i+1])/2,last?st.y[NP-1]:(st.y[i]+st.y[i+1])/2),hx.stroke()}hx.globalAlpha=1}}};let slow=0,seenFrames=0,lastT=0,stillFor=0;const frame=now=>{if(raf=0,!visible||dead||document.hidden){lastT=0;return}lastT&&mode!=="idle"&&(slow+=(Math.min(80,now-lastT)-slow)*.06,++seenFrames>45&&slow>27&&maxDpr>.9&&(maxDpr=Math.max(.9,Math.min(maxDpr,window.devicePixelRatio||1)*.8),seenFrames=0,slow=16,fit())),lastT=now,draw(now),stillFor=mode==="idle"&&!ptr.inside&&!ghosting&&Math.abs(mound)+Math.abs(moundV)<.05&&Math.abs(lean)<.004&&!spikes.length&&!drops.length&&!coat.some(c=>c>0)?stillFor+1:0,stillFor<20?raf=requestAnimationFrame(frame):lastT=0},wake=()=>{!raf&&visible&&!reduced&&(stillFor=0,prev=performance.now(),raf=requestAnimationFrame(frame))};window.addEventListener("pointermove",wake,{passive:!0}),area.addEventListener("pointerdown",wake,{passive:!0}),window.addEventListener("scroll",wake,{passive:!0}),btn.addEventListener("pointerdown",()=>{wake(),moundV+=120,spikes.length=0;for(let k=0;k<MSPK;k++)spikes.push({s:(k+Math.random()*.6)/MSPK*pill.P,tilt:(Math.random()-.5)*.7,len:(16+Math.random()*22)*scale,age:0,life:.8+Math.random()*.5})}),document.addEventListener("visibilitychange",wake);const ro=new ResizeObserver(()=>{fit(),reduced&&draw(performance.now())});ro.observe(stage),reduced&&ro.observe(btn),fit();let io=null;reduced?draw(performance.now()):(raf=requestAnimationFrame(frame),io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting,visible&&wake()}),io.observe(stage)),stage.classList.add("vn-live")}window.mountVenom=mount;})();

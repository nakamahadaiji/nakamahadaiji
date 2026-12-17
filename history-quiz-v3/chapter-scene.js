"use strict";
/* Hand-drawn pixel landscapes. A fixed composition grows with the highest
   earned review card; difficulty only changes the sky. No new save field. */
window.WorldScene=(()=>{
 const W=240;
 const themes={
  ancient:{sky:"#3e4556",day:"#637779",sun:"#d7bf86",far:"#46554f",near:"#354840",ground:"#465746",grass:"#6e8658",path:"#95927b",ink:"#253137"},
  prime:{sky:"#32465d",day:"#657d8c",sun:"#d7bd89",far:"#42586b",near:"#35495a",ground:"#43535b",grass:"#6f806c",path:"#929b91",ink:"#253343"},
  forest:{sky:"#557b78",day:"#9eb8a3",sun:"#e4dca6",far:"#698e74",near:"#42684f",ground:"#466c4c",grass:"#8fa359",path:"#b6a57c",ink:"#304b3d"},
  "forest-time":{sky:"#626f61",day:"#b3b88a",sun:"#e9d39a",far:"#7f916c",near:"#5d7856",ground:"#646f4b",grass:"#a2a46c",path:"#b0a078",ink:"#3c4e3d"}
 };
 const clamp=n=>Math.max(0,Math.min(5,Math.floor(Number(n)||0)));
 const themeFor=e=>themes[e?.theme]?e.theme:"ancient";
 function level(profile,edition){
  // Cards stay earned even after a later mistake. The secret is not a sixth stage.
  const d=window.Review?.current(profile||{},edition);
  return d?clamp(d.tier+1):0;
 }
 const mix=(a,b,t)=>{
  const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
  const x=rgb(a),y=rgb(b);return "#"+x.map((c,i)=>Math.round(c+(y[i]-c)*t).toString(16).padStart(2,"0")).join("");
 };
 function draw(canvas,theme,n=0,difficulty="normal"){
  theme=themes[theme]?theme:"ancient";
  const p=themes[theme],L=clamp(n),c=canvas.getContext("2d"),h=canvas.height,w=canvas.width;
  c.imageSmoothingEnabled=false;c.clearRect(0,0,w,h);
  const r=(x,y,a,b,col)=>{const l=Math.round(x),t=Math.round(y),rr=Math.round(x+a),bb=Math.round(y+b);if(rr>l&&bb>t){c.fillStyle=col;c.fillRect(l,t,rr-l,bb-t)}};
  // Integer scanlines: clean pixel silhouettes, no texture or procedural noise.
  const poly=(col,points)=>{
   const min=Math.max(0,Math.floor(Math.min(...points.map(q=>q[1])))),max=Math.min(h,Math.ceil(Math.max(...points.map(q=>q[1]))));
   for(let y=min;y<max;y++){const xs=[];for(let i=0;i<points.length;i++){const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];if((y1<=y+.5&&y2>y+.5)||(y2<=y+.5&&y1>y+.5))xs.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1))}
    xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)r(xs[i],y,xs[i+1]-xs[i],1,col)}
  };
  const circle=(x,y,rad,col)=>{for(let j=-Math.round(rad);j<=Math.round(rad);j++){const dx=Math.sqrt(Math.max(0,rad*rad-j*j));r(x-dx,y+j,2*dx+1,1,col)}};
  const scale=Math.max(.35,Math.min(1.45,h/126,w/210)),ground=Math.round(h*.66);
  // Place each object at a fixed horizontal location and scale uniformly on narrow screens.
  const object=(x,y,s,fn)=>{
   const R=(a,b,d,e,col)=>r(x+a*s,y+b*s,d*s,e*s,col);
   const P=(col,pts)=>poly(col,pts.map(([a,b])=>[x+a*s,y+b*s]));
   const C=(a,b,rad,col)=>circle(x+a*s,y+b*s,rad*s,col);
   fn(R,P,C);
  };
  const tone={easy:"#6b9083",normal:p.day,hard:"#9e796e",challenge:"#786178",review:"#9f978a",quest:"#789687"}[difficulty]||p.day;
  const sky=mix(p.sky,mix(p.day,tone,.22),.24+L*.09);
  r(0,0,w,h,sky);r(0,0,w,Math.round(h*.23),mix(sky,p.ink,.12));
  r(0,Math.round(h*.25),w,Math.round(h*.41),mix(sky,p.sun,.10+L*.025));
  circle(w*.76,h*.24,Math.round(Math.min(w*.07,h*.12)),mix(p.sun,sky,.50-L*.07));
  // Distant stepped ridgelines; the composition is identical at every tier.
  poly(p.far,[[0,ground-h*.22],[w*.10,ground-h*.19],[w*.22,ground-h*.34],[w*.35,ground-h*.20],[w*.48,ground-h*.29],[w*.61,ground-h*.18],[w*.79,ground-h*.30],[w,ground-h*.20],[w,h],[0,h]]);
  poly(p.near,[[0,ground-h*.12],[w*.13,ground-h*.18],[w*.28,ground-h*.09],[w*.44,ground-h*.14],[w*.60,ground-h*.07],[w*.77,ground-h*.17],[w,ground-h*.08],[w,h],[0,h]]);
  r(0,ground,w,h-ground,p.ground);
  const lawn=mix(p.grass,p.sun,.06*L),stone=mix(p.path,p.sun,.04*L);
  // The foreground always remains calm and empty enough for the sprite and battle labels.
  for(const [x,dy,len] of [[7,4,14],[39,9,17],[61,4,8],[180,5,11],[210,11,22],[13,20,16],[185,23,10],[226,32,10]]){
   const y=ground+dy*scale;r(w*x/240,y,len*scale,Math.max(1,scale),mix(p.ground,lawn,.5));
  }
  const path=(endx=120,half=15,paved=0)=>{
   const a=w*endx/240,top=ground+Math.round(scale*4),bottom=h;
   poly(mix(p.path,p.ground,.46-paved*.05),[[a-half*scale,top],[a+half*scale,top],[w*.75,bottom],[w*.25,bottom]]);
   if(paved>=2){
    for(let i=1;i<=5;i++){const u=i/6,y=top+(bottom-top)*u,left=a-half*scale+(w*.25-a+half*scale)*u,right=a+half*scale+(w*.75-a-half*scale)*u;r(left,y,right-left,Math.max(1,scale),mix(stone,p.ink,.28))}
   }
   if(paved>=4){poly(mix(stone,p.sun,.15),[[a-half*scale,top],[a-half*scale+2*scale,top],[w*.25+4,bottom],[w*.25,bottom]]);poly(mix(stone,p.sun,.15),[[a+half*scale-2*scale,top],[a+half*scale,top],[w*.75,bottom],[w*.75-4,bottom]])}
  };
  const lantern=(x,y,on=true)=>object(w*x/240,y,scale,(R,P)=>{
   R(-5,-2,10,2,p.ink);R(-2,-15,4,13,"#737d73");R(-5,-22,10,8,p.ink);R(-3,-20,6,5,on?"#e5c17b":"#495955");P("#626f69",[[-7,-22],[0,-26],[7,-22]]);R(-7,-22,14,2,"#66766f");if(on)R(-1,-19,2,3,"#f4ddb0");
  });
  const tuft=(x,y,color)=>object(w*x/240,y,scale,(R)=>{R(-1,-3,2,3,color);R(-4,-3,3,1,color);R(-4,-5,1,2,color);R(2,-4,3,1,color)});
  const pine=(x,y,size,green=true)=>object(w*x/240,y,scale*size,(R,P)=>{
   R(-2,-29,4,29,"#675a46");R(-1,-26,1,24,"#8c7456");
   const col=green?mix(p.near,lawn,.25+L*.07):p.near;
   for(let i=0;i<4;i++){const yy=-53+i*10;P(i%2?col:mix(col,p.ink,.13),[[0,yy],[-9-i*3,yy+19],[9+i*3,yy+19]]);R(-8-i*3,yy+18,16+i*6,2,col)}
  });
  if(theme==="ancient"){
   // A fixed burial mound and temple precinct. A fictional restoration, not a real reconstruction.
   path(120,12,L);
   object(w*.26,ground,scale,(R,P)=>{
    P("#34483c",[[-39,0],[-39,-7],[-27,-10],[-25,-22],[-13,-31],[6,-31],[17,-24],[21,-10],[39,-7],[39,0]]);
    P(mix("#5f7754",lawn,L*.12),[[-36,-7],[-23,-13],[-20,-24],[-12,-29],[5,-29],[15,-22],[19,-13],[35,-7]]);
    R(-34,-6,68,5,"#788075");if(L>=2)R(-31,-6,62,2,"#9a9a86");
    if(L>=4){R(-26,-9,8,2,"#aeb18e");R(18,-9,8,2,"#aeb18e")}
   });
   pine(4,ground+1,.72);pine(95,ground+2,.75);
   object(w*.72,ground,scale,(R,P)=>{
    // Temple rests on the same stone base. Upper floors are restored gradually.
    R(-31,-4,62,4,"#7b8078");R(-26,-7,52,3,mix("#797c72",stone,L*.13));
    const floors=L<3?3:L<5?4:5;
    for(let j=0;j<floors;j++){
     const y=-9-j*12,b=28-j*4;
     R(-b+5,y-8,(b-5)*2,9,L>=2?"#9a794e":"#6e6655");
     R(-b+8,y-8,2,9,"#554a42");R(b-10,y-8,2,9,"#554a42");if(L>=3){R(-b+8,y-8,2,1,"#b6a07d");R(b-10,y-8,2,1,"#b6a07d")}
     R(-3,y-6,6,6,L>=1&&j===0||L>=4?"#d7ae69":"#3d4b46");
     P("#263b39",[[-b-4,y-8],[-b,y-11],[-7,y-13],[0,y-16],[7,y-13],[b,y-11],[b+4,y-8]]);
     R(-b-4,y-8,b*2+8,2,L>=2?"#658679":"#4a625b");R(-b-1,y-10,b*2+2,1,"#a29a72");
    }
    const top=-9-(floors-1)*12-16;
    R(-1,top-8,2,9,L===5?"#e4c27d":"#67746a");
    if(L===5){for(let i=0;i<3;i++)R(-3,top-7+i*2,6,1,"#e4c27d")}
   });
   if(L>=2)object(w*.49,ground,scale*.78,(R,P)=>{R(-15,-23,4,23,"#8b654d");R(12,-23,4,23,"#8b654d");R(-19,-20,38,3,"#8b654d");P("#394641",[[-23,-25],[-18,-28],[18,-28],[23,-25],[23,-23],[-23,-23]]);R(-20,-25,40,1,"#b6a77b")});
   if(L>=1)lantern(48,ground+5*scale);if(L>=4)lantern(86,ground+5*scale);
   if(L>=5){tuft(14,ground+11*scale,"#d9c49a");tuft(34,ground+13*scale,"#d9c49a");tuft(93,ground+13*scale,"#d9c49a")}
  }else if(theme==="prime"){
   // Same parliament plaza: stonework, illuminated windows and completed avenues.
   path(120,22,L);
   for(const [x,start,ht,b] of [[8,1,24,15],[17,3,32,16],[91,2,27,19],[98,4,35,15]])if(L>=start)object(w*x/240,ground-scale*3,scale*.85,(R)=>{
    R(-b/2,-ht,b,ht,"#394d59");R(-b/2,-ht,b,2,"#697e84");
    if(L>=4)for(let y=-ht+5;y<-5;y+=7){R(-b/2+3,y,3,3,"#b5a579");R(b/2-6,y,3,3,"#b5a579")}
   });
   object(w*.5,ground,scale,(R,P)=>{
    const wall=mix("#59656d","#aaa69a",L*.10);
    const low="#314454",mid="#5e707b",bright="#d3bb83",frame="#82918e";
    R(-78,-35,156,35,low);R(-75,-38,150,4,mid);R(-76,-3,152,3,frame);
    R(-72,-33,144,30,wall);R(-74,-32,148,2,frame);
    for(const x of [-65,-53,-41,-29,26,38,50,62]){
     R(x,-27,7,18,"#293b48");R(x+1,-25,5,12,L>=1+Math.floor((Math.abs(x)-26)/13)?"#dec48a":"#546871");R(x-1,-8,9,2,frame);
    }
    R(-23,-51,46,51,low);R(-21,-50,42,48,wall);R(-20,-50,40,3,frame);
    P("#344756",[[-26,-50],[0,-67],[26,-50]]);R(-26,-50,52,3,frame);
    R(-13,-63,26,10,mid);R(-9,-72,18,9,"#425765");R(-5,-78,10,6,mid);R(-1,-82,2,4,L===5?bright:frame);
    R(-16,-44,32,25,low);
    for(let i=0;i<4;i++){R(-16+i*10,-44,4,27,L>=2?frame:"#67757c");if(L>=4)R(-16+i*10,-44,1,27,"#c2bdab")}
    R(-6,-17,12,17,L>=3?bright:"#33454a");R(-8,-18,16,3,frame);
    for(let j=0;j<4;j++)R(-24-j*3,j*2,48+j*6,2,mix(frame,stone,L*.12));
    if(L>=4){R(-72,-45,1,9,frame);R(-71,-45,10,6,"#a76b55");R(70,-45,1,9,frame);R(60,-45,10,6,"#a76b55")}
   });
   if(L>=1)lantern(15,ground+9*scale);if(L>=3)lantern(85,ground+9*scale);
   if(L>=4){pine(4,ground+2,.48);pine(96,ground+2,.48)}
   if(L>=5){
    tuft(8,ground+18*scale,"#cabd90");tuft(91,ground+18*scale,"#cabd90");
    lantern(35,ground+5*scale);lantern(65,ground+5*scale);
   }
  }else if(theme==="forest"){
   // The trail crosses the same river at every stage. Stepping stones become a bridge.
   path(120,9,L);
   for(const [x,size,dy] of [[5,1.05,2],[17,.81,0],[32,.6,-2],[67,.65,-2],[82,.86,0],[96,1.05,2]])pine(x,ground+dy*scale,size);
   const yy=ground+Math.round(8*scale);
   poly("#466f70",[[0,yy-2],[w*.29,yy+scale*3],[w*.52,yy],[w*.77,yy+scale*7],[w,yy+scale*4],[w,yy+scale*18],[w*.77,yy+scale*21],[w*.49,yy+scale*15],[w*.26,yy+scale*19],[0,yy+scale*13]]);
   for(const [x,y,len] of [[17,5,13],[57,10,16],[162,13,11],[212,12,14]])r(w*x/240,yy+y*scale,len*scale,Math.max(1,scale),"#789695");
   object(w*.5,yy+scale*4,scale,(R,P)=>{
    if(L<3){for(let i=0;i<3;i++)R(-8+i%2*3,i*5,15,3,L>=2?"#b8b4a0":"#7f9286")}
    else{
     P("#604c3c",[[-25,-5],[25,-5],[36,16],[-36,16]]);
     P("#ad9164",[[-23,-4],[23,-4],[32,13],[-32,13]]);
     for(let i=0;i<4;i++)R(-24-i*2,i*4-2,48+i*4,1,"#775f47");
     if(L>=4){for(const x of [-25,25]){R(x,-12,3,20,"#594937");R(x-4,7,3,9,"#594937");R(x-2,-10,5,2,"#d7b77c")}P("#8e704b",[[-31,0],[-27,-12],[-23,-11],[-27,2]]);P("#8e704b",[[27,-12],[31,0],[27,2],[23,-11]])}
    }
   });
   if(L>=1)object(w*.36,ground,scale,(R,P)=>{R(-2,-23,4,23,"#67533e");P("#b19a69",[[-13,-23],[10,-23],[15,-19],[10,-15],[-13,-15]]);R(-9,-20,10,1,"#66583f")});
   if(L>=4)object(w*.76,ground,scale*.72,(R,P)=>{R(-18,-21,36,21,"#866a49");P("#354f42",[[-24,-21],[0,-39],[24,-21]]);R(-24,-21,48,3,"#718768");R(-5,-12,10,12,"#423f32");R(-14,-16,6,6,L===5?"#dfc78a":"#4b6052")});
   if(L>=5){
    for(const x of [10,22,70,89])tuft(x,ground+22*scale,"#e0d49c");
    object(w*.17,ground,scale*.58,(R,P)=>{R(-11,-17,22,17,"#8f7956");P("#3e5945",[[-16,-17],[0,-30],[16,-17]]);R(-16,-17,32,2,"#8b9f76");R(-4,-9,8,9,"#d7bb7c")});
   }
  }else{
   // Time's tree grows in place: no changes to the time-period question data.
   path(120,12,L);
   pine(3,ground+1,.75);pine(97,ground+1,.8);pine(22,ground-2,.5);pine(88,ground-2,.5);
   object(w*.67,ground,scale*.79,(R,P,C)=>{
    const sizes=[19,30,43,53,63,73],ht=sizes[L],rad=[10,14,20,25,30,34][L],tr=[2,3,4,6,8,9][L],y=-ht;
    // Rooted sapling to full tree, with a warm autumn-green canopy and trunk highlights.
    P("#554b39",[[-tr,0],[-tr,-ht+9],[-tr/2,y],[tr/2,y],[tr,-ht+9],[tr,0]]);
    R(-tr+1,y+7,Math.max(1,tr*.65),ht-7,"#8e7651");if(L>=3)R(-1,-ht+14,2,ht-17,"#715f45");
    if(L>=2){P("#6c5a43",[[0,-ht*.48],[-rad*.75,-ht*.80],[-rad*.68,-ht*.88],[2,-ht*.62]]);P("#6c5a43",[[0,-ht*.48],[rad*.80,-ht*.79],[rad*.70,-ht*.88],[-2,-ht*.62]])}
    const leaves=mix("#667e57","#b5a766",L*.12);
    C(0,y+rad*.25,rad,leaves);C(-rad*.64,y+rad*.52,rad*.64,mix(leaves,p.near,.28));C(rad*.65,y+rad*.70,rad*.67,mix(leaves,p.near,.22));C(-rad*.32,y-rad*.26,rad*.58,mix(leaves,p.sun,.15));C(rad*.32,y-rad*.08,rad*.52,leaves);
    if(L>=4){R(-tr-5,-2,8,2,"#7f7150");R(tr-2,-2,9,2,"#7f7150")}
    if(L>=5){for(const [a,b] of [[-20,-ht+4],[12,-ht-8],[28,-ht+16],[-10,-ht-15],[8,-ht+25]])R(a,b,3,2,"#d3ba7d")}
   });
   // Stone time marker; progressively clearer dial and surrounding stones.
   object(w*.27,ground,scale,(R,P,C)=>{
    R(-17,-3,34,3,"#626c60");P("#70786a",[[-12,-3],[-10,-22],[0,-27],[10,-22],[12,-3]]);
    C(0,-15,8,L>=2?"#a39d7d":"#505f51");
    if(L>=2){R(-1,-22,2,2,"#575b49");R(-1,-16,2,7,"#414b42");R(0,-16,5,2,"#414b42")}
    if(L>=4){R(-13,-3,26,1,"#bab49a");R(-5,-27,10,1,"#c6b58b")}
   });
   if(L>=1)lantern(43,ground+5*scale);
   if(L>=3)lantern(90,ground+6*scale);
   if(L>=5){for(const x of [15,28,55,89])tuft(x,ground+13*scale,"#d7be82")}
  }
 }
 function paint(canvas){
  const rect=canvas.getBoundingClientRect?.();
  const wide=canvas.className==="world-tile-scene";
  const h=rect?.width>0&&rect?.height>0?Math.round(W*rect.height/rect.width):wide?100:260;
  canvas.width=W;canvas.height=Math.max(36,Math.min(520,h));
  draw(canvas,canvas.dataset.worldTheme,Number(canvas.dataset.worldLevel),canvas.dataset.worldDifficulty);
 }
 function make(host,className,edition,profile,difficulty){
  const cv=document.createElement("canvas");cv.className=className;cv.setAttribute("aria-hidden","true");
  cv.dataset.worldTheme=themeFor(edition);cv.dataset.worldLevel=String(level(profile,edition));cv.dataset.worldDifficulty=difficulty;
  host.prepend(cv);host.dataset.worldLevel=cv.dataset.worldLevel;paint(cv);return cv;
 }
 function arena(difficulty,stage=0,profile,edition=window.ANKI_EDITION){
  const el=document.getElementById("arena");if(!el)return;
  const old=el.querySelector(".chapter-scene");
  if(old){
   const next=String(level(profile,edition));
   if(old.dataset.worldLevel!==next||old.dataset.worldDifficulty!==difficulty){old.dataset.worldLevel=next;old.dataset.worldDifficulty=difficulty;el.dataset.worldLevel=next;paint(old)}
  }else make(el,"chapter-scene",edition,profile,difficulty);
  el.dataset.scene=difficulty;el.dataset.sceneTheme=themeFor(edition);
 }
 function paintTiles(groups){
  const profiles=new Map(groups.map(g=>[g.edition.id,g]));
  for(const tile of document.querySelectorAll(".edition-tile[data-world-edition]")){
   const g=profiles.get(tile.dataset.worldEdition);if(!g)continue;
   tile.classList.add("has-world");
   const old=tile.querySelector(".world-tile-scene");
   if(old){old.dataset.worldLevel=String(level(g.profile,g.edition));tile.dataset.worldLevel=old.dataset.worldLevel;paint(old)}
   else make(tile,"world-tile-scene",g.edition,g.profile,"normal");
  }
 }
 // Redraw only currently visible canvases after a screen rotation/resize; no animation, timers or save changes.
 let pending=false;
 window.addEventListener?.("resize",()=>{
  if(pending)return;pending=true;
  const redo=()=>{pending=false;for(const cv of document.querySelectorAll("canvas[data-world-theme]"))paint(cv)};
  if(window.requestAnimationFrame)window.requestAnimationFrame(redo);else redo();
 });
 return {draw,level,themeFor,arena,paintTiles};
})();
window.paintChapterScene=window.WorldScene.arena;

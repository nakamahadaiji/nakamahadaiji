"use strict";
/* Original 240x260 pixel scenery. Palette and structures change with the difficulty.
   Chapters can choose their own scene style without changing quiz logic. */
window.paintChapterScene=(difficulty,stage=0)=>{
 const arena=document.getElementById("arena");if(!arena)return;
 const theme=document.body.dataset.theme||"ancient";
 if(arena.querySelector(".chapter-scene"))return;
 const palette={
  easy:{sky:["#192b37","#24414a","#33585a","#597e6d","#92a88a"],sun:"#e9dfac",far:"#4d7167",near:"#2c4d4e",ink:"#20363d",stone:"#6b8873",light:"#adc398",glow:"#c4e6a0"},
  normal:{sky:["#171f3a","#354263","#69536d","#9d6e75","#e0a36d"],sun:"#ffd99b",far:"#6e5265",near:"#3c3b51",ink:"#262b40",stone:"#797276",light:"#c7b9a0",glow:"#ffcc8b"},
  hard:{sky:["#26192d","#483049","#713d4e","#a15451","#d98758"],sun:"#ffc279",far:"#713f54",near:"#493045",ink:"#2e2639",stone:"#7d5e69",light:"#cda28b",glow:"#ffb76a"},
  challenge:{sky:["#161426","#302044","#4e2b61","#743963","#b45a70"],sun:"#ffba73",far:"#533454",near:"#352a49",ink:"#261d36",stone:"#786084",light:"#c5a3ba",glow:"#ffcb76"},
  review:{sky:["#181b35","#333352","#654f74","#b77a9a","#e2b0a5"],sun:"#f5d9ce",far:"#68536f",near:"#3c3a58",ink:"#28263f",stone:"#85809d",light:"#c9b9d2",glow:"#f6bdcf"},
  quest:{sky:["#142b36","#27475b","#3e6b75","#598b80","#a5a36a"],sun:"#f9dc83",far:"#527978",near:"#304e5d",ink:"#253344",stone:"#718f87",light:"#d6d8ac",glow:"#ffe6a4"}
 }[difficulty]||null;
 if(!palette)return;
 const canvas=document.createElement("canvas");canvas.className="chapter-scene";canvas.width=240;canvas.height=260;canvas.setAttribute("aria-hidden","true");arena.prepend(canvas);arena.dataset.scene=difficulty;arena.dataset.sceneTheme=theme;
 const c=canvas.getContext("2d"),w=240,h=260,P=palette;
 const r=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
 const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 if(theme==="forest"||theme==="forest-time"){
  const amber=theme==="forest-time";
  const palettes=amber?{easy:["#b5d8be","#e8e5a7","#789e76","#577c56","#3f6249","#d8c18a"],normal:["#8aafaa","#d9c28e","#878f63","#626b53","#48554a","#c4a17d"],hard:["#71919a","#d3aa74","#8e8458","#69684a","#3d5045","#ae926b"],review:["#a5c4b6","#eed4a2","#92a483","#607d64","#49624e","#d9bb90"]}:{easy:["#a9d9ca","#e8ebae","#81b896","#4d9b6e","#35634f","#e0c995"],normal:["#79b5af","#c3d494","#72a783","#3e8464","#2e5c4f","#c9b383"],hard:["#6b9d9b","#c5c58d","#619679","#367359","#274d40","#b9a17c"],review:["#a9d6cb","#efe5b7","#94b590","#619f78","#3b7059","#ddd0a0"]};
  const [sky,sun,far,near,deep,path]=palettes[difficulty]||palettes.normal;
  r(0,0,240,260,sky);const cx=amber?170:90,cy=48;
  for(let y=-24;y<=24;y++){const x=Math.floor(Math.sqrt(576-y*y));r(cx-x,cy+y,2*x+1,1,sun)}
  for(let i=0;i<12;i++){let x=(i*47+24)%240,y=20+(i*19)%64;r(x,y,15,4,"#fff8d84d");r(x+5,y-3,15,4,"#fff8d84d")}
  const crown=(x,y,rad,color)=>{for(let yy=-rad;yy<=rad;yy+=3){const xx=Math.floor(Math.sqrt(rad*rad-yy*yy)/3)*3;r(x-xx,y+yy,xx*2+3,3,color)}};
  for(let i=0;i<13;i++){const x=i*22-12,y=76+(i*37)%35;r(x-4,y,8,83,far);crown(x,y,29,far);crown(x-9,y-9,16,far)}
  r(0,150,240,110,near); 
  for(let i=0;i<8;i++){const x=i*35-6,y=93+(i*29)%27;r(x-5,y,10,79,deep);crown(x,y-16,24,near);crown(x-12,y-32,17,near);crown(x+8,y-14,14,far)}
  poly(path,[[103,146],[137,146],[144,168],[170,199],[211,260],[29,260],[77,202],[96,170]]);
  poly("#fff3c74d",[[111,146],[124,146],[117,175],[97,211],[77,260],[49,260],[88,199]]);
  for(let i=0;i<90;i++){let x=(i*73+15)%240,y=153+(i*29)%106;if(x<90-(y-153)*.55||x>149+(y-153)*.55){r(x,y,3,1,far);r(x+1,y-3,1,3,far);if(i%8===0){r(x-1,y-5,5,2,amber?"#f1a974":"#f5e3a5");r(x+1,y-6,1,4,"#fff0c7")}}}
  for(const [x,y] of [[16,132],[222,126]]){r(x-8,31,16,169,"#594c3b");r(x-6,36,5,142,"#897050");crown(x-8,y-80,37,deep);crown(x+15,y-105,31,near);crown(x-8,y-100,34,near);crown(x+5,y-108,17,far);r(x-15,193,30,8,deep)}
  for(let i=0;i<25;i++){const x=(i*67+21)%240,y=43+(i*29+stage*7)%145;r(x,y,2,2,amber?"#ffe7a2":"#e8ffc3");if(i%5===0)r(x+2,y-1,1,4,"#fff8dd88")}
  return;
 }
 if(theme==="prime"){
  // Original fantasy parliament plaza. Decorative architecture, not a historical reconstruction.
  const colors={easy:["#263d59","#3d6378","#829ba4"],normal:["#14293f","#34526d","#a8775f"],hard:["#252030","#71434c","#d09257"],challenge:["#101a35","#35325e","#ad5f65"],review:["#1b3446","#42736c","#e4b785"],quest:["#1b343a","#36776c","#b0a764"]}[difficulty];
  colors.forEach((color,i)=>r(0,i*60,240,61,color));r(0,180,240,80,"#172537");
  const sun=colors[2],cx=182,cy=62;for(let dy=-24;dy<=24;dy++){const dx=Math.floor(Math.sqrt(576-dy*dy));r(cx-dx,cy+dy,dx*2+1,1,"#f1cb8b")}
  for(let i=0;i<60;i++)r((i*73+19)%240,(i*31+11)%108,i%6===0?2:1,1,"#d9eddd90");
  // Layered stone parliament, central stepped tower, lit windows, brick arcade.
  r(7,124,226,55,"#203044");r(16,110,208,10,"#243549");r(16,120,208,5,"#9a8278");
  for(let x=20;x<221;x+=16){r(x,132,8,27,"#172434");r(x+2,135,4,10,"#bf9b65");r(x-2,162,12,3,"#a17d71")}
  r(92,83,56,92,"#3b4a5b");r(99,69,42,14,"#26384d");r(104,58,32,11,"#35495e");r(116,48,8,10,"#26374d");
  poly("#293a51",[[88,90],[120,74],[152,90]]);r(89,90,62,4,"#c0a78a");r(96,95,48,54,"#4b5c6b");
  for(let x=100;x<145;x+=12){r(x,100,5,32,"#d3b18a");r(x+1,100,2,32,"#f2d29c")}
  r(115,143,10,22,"#182537");for(let i=0;i<6;i++)r(91-i*4,166+i*3,58+i*8,3,i%2?"#a59080":"#6a7986");
  poly("#293c4c",[[0,184],[240,184],[240,260],[0,260]]);for(let y=192;y<260;y+=12)r(0,y,240,1,"#67767d");
  for(const x of [23,217]){r(x-1,125,3,64,"#172732");r(x-7,124,15,4,"#172732");r(x-5,113,11,11,"#d0a76b");r(x-3,115,7,7,"#ffe7a2");r(x-5,110,11,3,"#172732");r(x-6,187,14,3,"#172732")}
  for(let i=0;i<22;i++){let x=(49*i+13)%240,y=125+(i*23+stage*13)%94;r(x,y,1+(i%4===0),1,"#eac88a")}
  return;
 }
 // Stepped sky, far-off sun/moon and layered hills.
 P.sky.forEach((col,i)=>r(0,i*35,w,36,col));r(0,175,w,85,P.near);
 const cx=difficulty==="easy"?49:162,cy=66,radius=difficulty==="challenge"?35:29;
 for(let dy=-radius;dy<=radius;dy++){const dx=Math.floor(Math.sqrt(radius*radius-dy*dy));r(cx-dx,cy+dy,2*dx+1,1,P.sun)}
 for(let i=0;i<46;i++){const x=(37*i+13)%w,y=(53*i+17)%132;if(i%3===0)r(x,y,2,1,P.glow);else r(x,y,1,1,"#fff4d988")}
 poly(P.far,[[0,132],[0,115],[22,104],[43,117],[70,83],[83,98],[102,118],[128,90],[147,111],[167,98],[191,125],[218,93],[240,112],[240,184],[0,184]]);
 poly(P.near,[[0,150],[0,134],[24,120],[51,141],[71,123],[103,146],[125,128],[145,147],[173,124],[199,144],[224,130],[240,137],[240,213],[0,213]]);
 // Ancient architectural silhouette. Scene is decorative, not a historical diagram.
 const roof=(x,y,half)=>poly(P.ink,[[x-half-5,y+5],[x-half,y+2],[x-4,y],[x-2,y-4],[x+2,y-4],[x+4,y],[x+half,y+2],[x+half+5,y+5],[x+half+5,y+7],[x-half-5,y+7]]);
 const pagoda=(x,y,scale)=>{
  const height=scale*8;
  for(let j=0;j<5;j++){let half=scale*(3+j*.72),yy=y+j*height;r(x-half+2,yy+7,half*2-4,height+6,P.ink);roof(x,yy,half);r(x-1,yy+10,2,3,P.glow);r(x-half+3,yy+7,Math.max(2,half*2-6),1,P.stone)}
  r(x-1,y-12,2,11,P.ink);r(x-3,y-7,6,1,P.ink);
 };
 if(difficulty==="easy"){
  // Ruins, cedar trees and a stone gate.
  for(const x of [14,32,208,228]){const base=150+(x%3)*4;r(x-2,88,4,69,P.ink);for(let j=0;j<5;j++)poly(P.ink,[[x,74+j*11],[x-12-j*2,97+j*10],[x+12+j*2,97+j*10]]);r(x-5,base,11,5,P.ink)}
  r(23,127,16,29,P.ink);r(20,126,22,4,P.stone);r(201,119,16,38,P.ink);r(198,117,22,5,P.stone);
  r(20,159,24,6,P.stone);r(196,159,24,6,P.stone);
 }else{
  pagoda(difficulty==="challenge"?40:31,82,2);pagoda(212,104,1.25);
  // Torii-style fantasy gateway (different colors from the original title artwork).
  const left=72,right=164,y=107;
  r(left,y+6,5,57,P.ink);r(right,y+6,5,57,P.ink);
  r(left-5,y+14,right-left+15,5,P.ink);roof(120,y,54);
  r(left+1,y+8,1,38,P.stone);r(right+1,y+8,1,38,P.stone);
 }
 // Plum blossom trees for the scholar's arena, drawn as pixel clusters.
 if(difficulty==="review"){
  for(const x of [20,220]){
   r(x-2,97,5,60,P.ink);poly(P.ink,[[x,124],[x-13,100],[x-10,98],[x+3,120],[x+11,91],[x+14,92],[x+4,125]]);
   for(const [dx,dy] of [[-11,97],[-4,87],[7,92],[11,103],[-16,109]]){
    r(x+dx-5,dy-4,11,8,"#a55f83");r(x+dx-3,dy-6,6,12,"#d98dac");r(x+dx-1,dy-1,3,3,"#f8d8d0");
   }
  }
 }
 // Platform and stylized cobblestone approach. The visible enemy stands above it.
 poly(P.ink,[[0,178],[42,166],[198,166],[240,178],[240,260],[0,260]]);
 for(let y=180;y<260;y+=11){r(0,y,w,1,P.stone+"70");const span=23,offset=(y%2)?0:11;for(let x=offset;x<240;x+=span)r(x,y+1,1,10,P.stone+"55")}
 poly(P.stone,[[26,172],[46,161],[194,161],[214,172],[194,184],[46,184]]);poly(P.light,[[46,161],[194,161],[214,172],[194,174],[46,174],[26,172]]);
 r(46,184,148,3,P.ink);
 // Stone lanterns and warm fire, quiet particles around the arena.
 for(const x of [16,224]){r(x-3,151,6,27,P.stone);r(x-6,176,12,5,P.ink);r(x-7,143,14,13,P.ink);r(x-4,146,8,7,P.glow);r(x-1,147,2,4,P.sun);roof(x,138,7)}
 for(let i=0;i<25;i++){const x=(i*67+11)%w,y=104+(i*29+stage*11)%95;if(i%4===0)r(x,y,2,2,P.glow);else r(x,y,1,1,P.glow+"88")}
};

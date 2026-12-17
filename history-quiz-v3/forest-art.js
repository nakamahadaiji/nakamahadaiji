"use strict";
// Hand-authored original sprites on the same pixel grid as the other chapters.
window.ForestArt=(()=>{
 function mob(canvas,key){
  const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
  const O="#203028",cream="#fff0bb",white="#fff9e6",trunk="#775238",wood="#af8757",leaf="#6fa95a",dark="#386d4f",gold="#e7b35b",brown="#a7693a",purple="#7166a0";
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const body=(x,y,w,h,col,hi)=>{r(x-1,y,w+2,h,O);r(x,y-1,w,h+2,O);r(x,y,w,h,col);r(x+1,y+1,Math.max(w-2,1),2,hi);r(x,y+h-2,w,2,col===leaf?dark:brown)};
  const eyes=(x,y,d=8)=>{r(x,y,2,3,O);r(x+d,y,2,3,O);r(x,y,1,1,white);r(x+d,y,1,1,white)};
  const feet=(x,y,d=8,col=trunk)=>{r(x,y,4,3,O);r(x+1,y,3,2,col);r(x+d,y,4,3,O);r(x+d+1,y,3,2,col)};
  if(key==="forest-slime"||key==="time-slime"){
   const time=key==="time-slime",fill=time?"#bfa878":"#79bd80";r(5,17,22,10,O);r(8,13,16,15,O);r(12,10,8,18,O);r(6,18,20,8,fill);r(9,14,14,12,fill);r(13,11,6,16,fill);r(9,15,6,2,white);eyes(12,20,7);r(15,24,2,1,O);
   if(time){r(13,6,6,5,O);r(14,7,4,3,gold);r(15,8,2,1,cream)}else{r(15,6,2,6,dark);r(16,5,6,3,leaf);r(10,7,5,3,leaf)}return;
  }
  if(key==="forest-acorn"||key==="time-acorn"){
   const time=key==="time-acorn";body(9,11,14,15,time?"#e8c27c":"#b9814a",cream);body(7,8,18,6,time?gold:trunk,wood);r(14,5,4,3,dark);eyes(12,17,7);feet(10,26,8);if(time){r(13,20,6,5,O);r(14,21,4,3,white);r(15,21,1,2,O)}else r(14,22,4,1,O);return;
  }
  if(key==="forest-mushroom"){body(11,16,10,11,cream,white);feet(10,26,8);r(3,9,26,9,O);r(7,5,18,14,O);r(11,3,10,5,O);r(4,10,24,7,"#d27363");r(8,6,16,11,"#d27363");r(12,4,8,4,"#e68f77");r(8,10,4,3,white);r(20,8,4,4,white);eyes(13,20,5);return;}
  if(key==="forest-owl"){body(7,9,18,18,trunk,wood);r(7,5,5,6,O);r(20,5,5,6,O);r(9,6,2,4,wood);r(21,6,2,4,wood);body(9,13,6,7,cream,white);body(17,13,6,7,cream,white);eyes(11,15,8);r(15,20,3,2,gold);r(11,22,10,5,cream);feet(10,27,8);return;}
  if(key==="forest-raccoon"||key==="time-fox"){
   const fox=key==="time-fox",col=fox?"#c98043":"#77766c";body(9,14,14,12,col,cream);r(5,9,7,8,O);r(20,9,7,8,O);r(6,10,5,6,col);r(21,10,5,6,col);body(7,12,18,10,col,cream);r(9,16,6,4,fox?cream:O);r(17,16,6,4,fox?cream:O);eyes(12,16,6);r(13,20,6,3,cream);r(15,20,2,1,O);feet(10,26,8);r(23,20,7,6,O);r(24,21,5,4,col);r(27,21,2,4,cream);return;
  }
  if(key==="forest-rock"||key==="time-clock"){const clock=key==="time-clock";body(8,4,16,24,clock?wood:"#788a79",clock?gold:"#c3cdb3");r(3,13,5,11,O);r(4,14,3,9,clock?gold:leaf);r(24,13,5,11,O);r(25,14,3,9,clock?gold:leaf);feet(9,27,10);if(clock){body(10,9,12,12,cream,white);r(15,11,2,6,O);r(16,15,4,2,O);r(13,6,6,2,gold);}else {r(8,5,6,4,leaf);r(18,6,6,3,leaf);eyes(11,15,8);r(14,21,5,2,O);}return;}
  if(key==="forest-turtle"){body(6,11,19,15,dark,leaf);body(9,9,13,13,leaf,"#c6dc87");r(11,13,4,4,dark);r(17,17,4,4,dark);body(22,17,7,7,leaf,cream);r(26,19,2,2,O);feet(8,26,12,leaf);return;}
  if(key==="forest-tree"||key==="time-tree"){let time=key==="time-tree";body(10,9,12,19,trunk,wood);r(3,14,8,5,O);r(4,15,6,3,wood);r(21,12,8,5,O);r(22,13,6,3,wood);r(4,5,24,9,O);r(7,2,18,14,O);r(5,6,22,7,time?"#d8a64b":leaf);r(8,3,16,11,time?gold:leaf);r(10,4,7,2,cream);eyes(12,18,6);r(15,23,3,1,O);feet(9,27,10);if(time){r(22,7,5,5,cream);r(24,8,1,3,O)}return;}
  if(key==="forest-stag"){body(8,16,16,11,brown,wood);body(11,8,11,13,brown,cream);r(10,3,2,9,O);r(20,3,2,9,O);r(6,1,6,3,O);r(20,1,6,3,O);r(6,5,6,2,wood);r(20,5,6,2,wood);r(7,10,5,5,O);r(21,10,5,5,O);r(8,11,3,3,cream);r(22,11,3,3,cream);eyes(13,13,5);r(15,17,5,2,cream);feet(9,27,10,brown);return;}
  if(key==="time-butterfly"){body(13,9,6,19,purple,cream);r(3,5,11,13,O);r(18,5,11,13,O);r(1,17,13,8,O);r(18,17,13,8,O);r(4,6,9,11,"#d8aa5e");r(19,6,9,11,"#d8aa5e");r(2,18,11,6,purple);r(19,18,11,6,purple);r(7,9,3,5,cream);r(22,9,3,5,cream);r(13,5,2,5,O);r(17,5,2,5,O);eyes(14,13,3);return;}
  if(key==="time-scroll"){body(7,6,18,20,cream,white);body(5,4,22,4,gold,cream);body(5,25,22,4,gold,cream);r(10,11,12,2,wood);eyes(11,15,8);r(13,21,6,1,brown);feet(9,29,10);return;}
  if(key==="time-bee"){body(7,11,18,14,gold,cream);r(9,16,14,3,O);r(9,22,14,2,O);body(3,7,10,8,"#b2d9cf",white);body(19,7,10,8,"#b2d9cf",white);body(11,9,10,11,gold,cream);eyes(13,13,5);r(11,5,2,4,O);r(19,5,2,4,O);r(14,25,4,4,O);return;}
  if(key==="time-dragon"){body(9,13,15,14,"#ca9447",cream);r(3,9,7,15,O);r(4,10,5,12,wood);r(24,9,5,13,O);r(25,10,3,11,wood);body(11,6,13,13,gold,cream);r(11,2,3,5,O);r(21,2,3,5,O);eyes(14,11,6);r(19,15,7,3,cream);r(23,16,2,1,O);feet(10,27,10,gold);r(24,23,7,3,O);r(25,23,5,2,gold);return;}
 }
 function scholar(canvas,tier,character,colors){
  const [metal,light,dark,robe,magic]=colors,c=canvas.getContext("2d"),ino=character.art==="ino";
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const O="#222b26",skin="#deb181",skinL="#f6d5a5",hair="#35352e",white="#fff5dd";
  if(tier>=1)for(const [x,y] of [[7,13],[54,8],[4,37],[56,39],[16,3],[47,3]]){r(x,y,3,3,magic);if(tier>=3){r(x+1,y-2,1,7,light);r(x-2,y+1,7,1,light)}}
  if(tier>=3){r(6,29,5,23,metal);r(53,29,5,23,metal);r(10,9,44,2,metal);r(9,52,46,3,magic)}
  if(tier>=4){r(10,4,44,2,light);r(5,8,2,49,light);r(57,8,2,49,light);r(13,58,38,3,magic);}
  // Edo-period kimono, distinctive topknot; tools identify each original scholar.
  r(14,31,36,28,O);r(10,39,44,18,O);r(16,33,32,24,robe);r(12,40,40,15,robe);
  r(22,33,20,5,white);r(24,38,16,4,white);r(28,42,8,5,metal);r(17,49,30,4,dark);r(13,55,38,3,metal);r(19,59,11,3,O);r(35,59,11,3,O);
  r(20,13,24,20,O);r(22,16,20,16,skin);r(24,17,14,9,skinL);r(18,19,4,10,skin);r(42,19,4,10,skin);
  r(20,11,24,6,hair);r(27,6,11,7,hair);r(30,4,6,3,O);r(22,16,4,7,hair);r(38,16,4,7,hair);r(26,23,3,2,O);r(35,23,3,2,O);r(30,27,6,2,ino?hair:dark);r(30,30,5,1,skinL);
  if(ino){r(3,38,21,15,O);r(5,40,17,11,white);r(6,43,14,2,metal);r(9,44,3,5,dark);r(14,42,5,3,magic);r(47,21,3,36,O);r(48,18,2,37,metal);r(46,19,6,3,light);}
  else{r(12,42,19,12,O);r(33,42,19,12,O);r(14,43,16,9,white);r(34,43,16,9,white);for(let i=0;i<3;i++){r(17,45+i*2,10,1,dark);r(37,45+i*2,10,1,dark)}r(30,43,4,9,metal);r(42,31,10,3,light);}
  r(18,49,5,4,skin);r(42,49,5,4,skin);
  if(tier>=2){r(13,36,5,3,metal);r(46,36,5,3,metal);r(29,10,7,3,light)}
 }
 return {mob,scholar};
})();

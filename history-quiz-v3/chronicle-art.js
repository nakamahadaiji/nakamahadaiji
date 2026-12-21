"use strict";
/* Original, symbolic pixel scenery for the chronicle chapter.
   Decorative only; not illustrations of specific monuments or historical evidence. */
window.ChronicleArt=(()=>{
 const palette={
  prehistoric:["#617a65","#c6ad70","#71875c","#3b5a41","#304c38"],
  "asuka-nara":["#647e84","#eed39a","#659188","#375d60","#274f52"],
  heian:["#86728b","#edc8ad","#927d91","#594660","#45384d"],
  kamakura:["#59777c","#c4d8c0","#668b7d","#335a58","#254c4d"],
  muromachi:["#7b8056","#efd18a","#7b8d57","#526342","#3a5137"],
  momoyama:["#7f6765","#f0bf82","#836a60","#584747","#43383d"],
  edo:["#566b8b","#e5b784","#678092","#3b526e","#2d4359"],
  meiji:["#6b7c8f","#e8b68e","#828e93","#485b72","#364755"],
  "taisho-showa":["#8b7470","#eed1a5","#9c8d77","#66575a","#52474c"],
  postwar:["#537b8c","#ebd8a4","#6d9a9a","#365e75","#23465a"],
  review:["#687d68","#ecd08a","#83936c","#445d49","#344f42"],
  total:["#796579","#efbda1","#8b6e7a","#5d405e","#47354b"]
 };
 function draw(canvas,id){
  const c=canvas.getContext("2d");if(!c)return;const w=canvas.width,h=canvas.height;
  c.imageSmoothingEnabled=false;c.clearRect(0,0,w,h);
  const [sky,light,far,near,ground]=palette[id]||palette.prehistoric;
  const R=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))};
  const P=(col,pts)=>{ // every edge drawn as integer scanlines
   for(let y=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1]))));y<Math.min(h,Math.ceil(Math.max(...pts.map(p=>p[1]))));y++){
    const xs=[];for(let i=0;i<pts.length;i++){const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];if((y1<=y+.5&&y2>y+.5)||(y2<=y+.5&&y1>y+.5))xs.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1))}
    xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)R(xs[i],y,xs[i+1]-xs[i],1,col);
   }
  };
  const C=(x,y,rad,col)=>{for(let j=-rad;j<=rad;j++){const dx=Math.floor(Math.sqrt(rad*rad-j*j));R(x-dx,y+j,2*dx+1,1,col)}};
  const dark="#26313b",cream="#e5d3a6",gold="#e3b971",red="#a96358",wood="#725c49",roof="#35555b";
  R(0,0,w,h,sky);R(0,12,w,20,far);C(92,12,9,light);
  P(far,[[0,30],[15,23],[29,15],[47,27],[62,19],[80,26],[102,16],[112,27],[112,48],[0,48]]);
  P(near,[[0,34],[20,28],[38,35],[54,27],[69,33],[91,27],[112,34],[112,48],[0,48]]);
  R(0,38,w,10,ground);R(4,41,18,1,near);R(42,45,19,1,near);R(97,42,13,1,near);
  const gable=(x,y,b,hh,col)=>P(col,[[x-b,y],[x-3,y-hh],[x+3,y-hh],[x+b,y]]);
  const pine=(x,y,s=1)=>{R(x-1,y-15*s,3,15*s,wood);for(let j=0;j<3;j++)gable(x,y-(2-j)*5*s,5*s+j*2*s,9*s,near)};
  const pagoda=(x,base)=>{R(x-15,base,30,2,"#8b9991");for(let j=0;j<3;j++){let y=base-4-j*10,b=14-j*3;R(x-b+3,y-6,(b-3)*2,9,red);R(x-2,y-5,4,7,dark);P(roof,[[x-b-3,y-5],[x-b,y-8],[x-4,y-10],[x,y-12],[x+4,y-10],[x+b,y-8],[x+b+3,y-5]]);R(x-b-2,y-5,b*2+4,1,gold)}R(x-1,base-39,2,8,gold)};
  const house=(x,y,width,col)=>{R(x,y-10,width,10,col);R(x+3,y-8,3,8,dark);R(x+width-6,y-8,3,5,dark);gable(x+width/2,y-10,width/2+3,9,roof);R(x-2,y-10,width+4,1,cream)};
  const castle=(x,y)=>{P("#a6a7a1",[[x-21,y],[x-17,y-9],[x+17,y-9],[x+21,y]]);for(let j=0;j<3;j++){let yy=y-9-j*10,b=17-j*4;R(x-b+4,yy-8,b*2-8,8,cream);R(x-3,yy-6,6,4,dark);P(dark,[[x-b-3,yy-7],[x-b,yy-11],[x-5,yy-13],[x,yy-15],[x+5,yy-13],[x+b,yy-11],[x+b+3,yy-7]]);R(x-b-1,yy-7,b*2+2,1,gold)}R(x-1,y-45,2,4,gold)};
  switch(id){
   case "prehistoric":P("#6a7250",[[54,39],[66,30],[71,19],[84,19],[90,31],[103,39]]);P("#b59b68",[[62,38],[70,28],[76,18],[83,18],[88,27],[95,38]]);R(75,30,8,8,dark);R(74,29,10,1,wood);pine(101,39,.75);break;
   case "asuka-nara":pagoda(84,40);pine(58,39,.75);pine(107,39,.45);break;
   case "heian":R(65,31,38,7,wood);R(68,21,32,11,cream);for(let j=0;j<4;j++){R(70+j*8,22,2,13,red)}R(77,25,15,6,dark);P("#69535b",[[62,22],[67,16],[76,13],[84,10],[92,13],[101,16],[106,22]]);R(62,22,44,2,gold);R(72,38,24,2,cream);R(78,41,13,1,light);break;
   case "kamakura":R(74,20,4,19,red);R(96,20,4,19,red);R(69,17,36,4,red);R(66,15,42,2,roof);R(71,24,32,3,red);R(86,20,3,6,gold);pine(62,39,.8);pine(106,39,.7);break;
   case "muromachi":R(65,40,40,2,"#75918b");R(70,26,30,10,gold);R(76,15,18,11,gold);for(let j=0;j<3;j++)R(74+j*10,28,3,7,dark);R(80,17,3,7,dark);R(88,17,3,7,dark);gable(85,26,21,6,roof);gable(85,15,13,7,roof);R(84,5,2,4,gold);R(68,43,30,1,light);break;
   case "momoyama":castle(87,43);pine(61,38,.55);break;
   case "edo":house(57,37,20,"#b6a28b");house(82,36,23,"#b19073");R(56,39,52,9,"#496d81");P(wood,[[54,42],[61,39],[72,34],[92,34],[103,39],[109,42],[109,44],[95,41],[90,39],[75,39],[69,41],[54,44]]);R(70,34,24,1,gold);break;
   case "meiji":R(61,19,40,22,"#a76e5b");R(58,17,46,3,cream);R(64,13,34,4,dark);for(let j=0;j<4;j++){R(65+j*9,23,4,7,cream);R(65+j*9,33,4,6,dark)}R(76,11,11,7,red);C(81,14,2,cream);R(55,40,52,2,"#b7a998");break;
   case "taisho-showa":R(61,26,14,15,"#b1a78b");R(76,12,20,29,"#c9b08b");R(79,9,14,4,roof);C(86,17,4,cream);R(85,14,1,4,dark);R(86,17,3,1,dark);R(98,23,11,18,"#b69780");for(let j=0;j<4;j++){R(79,24+j*4,4,2,dark);R(89,24+j*4,4,2,dark)}R(63,30,4,3,dark);R(101,28,4,3,dark);break;
   case "postwar":R(59,24,14,17,"#9bb3b1");R(75,13,14,28,"#c2cdc2");R(91,20,17,21,"#a7b6b6");for(let j=0;j<6;j++){R(78,16+j*4,8,2,"#4a7180");if(j<4){R(62,27+j*3,7,1,"#557d86");R(94,23+j*4,11,2,"#507380")}}R(102,15,2,5,cream);R(56,38,52,3,"#c0b79a");break;
   case "review":R(64,20,35,20,dark);R(66,18,15,20,cream);R(83,18,15,20,cream);for(let j=0;j<4;j++){R(69,22+j*4,9,1,wood);R(86,22+j*4,9,1,wood)}R(81,18,2,21,gold);R(92,17,3,12,red);break;
   case "total":castle(86,43);P(gold,[[101,7],[103,11],[107,13],[103,15],[101,19],[99,15],[95,13],[99,11]]);break;
  }
 }
 // Small inventory-style icons share the same pixel scale and warm highlights.
 function icon(canvas,id){
  const c=canvas.getContext("2d");if(!c)return;
  c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);
  const ink="#182329",gold="#dcb674",light="#fff0c2",paper="#e5d5ad",shade="#a99a76",red="#ac5148";
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  if(id==="review"){
   // Open book: two paper leaves, dark leather binding and a gold-edged bookmark.
   R(2,7,24,15,ink);R(3,5,10,16,gold);R(15,5,10,16,gold);
   R(12,7,4,15,gold);R(4,6,8,13,paper);R(16,6,8,13,paper);
   R(4,6,8,2,light);R(16,6,8,2,light);R(12,8,2,13,shade);R(14,8,2,13,light);
   R(5,10,5,1,shade);R(5,13,6,1,shade);R(5,16,5,1,shade);
   R(17,10,5,1,shade);R(17,13,5,1,shade);R(17,16,5,1,shade);
   R(20,5,3,10,red);R(20,14,1,2,red);R(22,14,1,2,red);R(4,21,20,1,"#785938");
  }else if(id==="total"){
   // An original shield and diagonal sword; both are simple game emblems.
   R(5,4,14,2,ink);R(3,6,18,11,ink);R(4,17,16,3,ink);R(6,20,12,2,ink);R(9,22,6,2,ink);
   R(5,6,14,11,gold);R(6,17,12,2,gold);R(8,19,8,2,gold);R(11,21,2,2,gold);
   R(7,7,10,10,"#6c596f");R(8,17,8,2,"#6c596f");R(10,19,4,2,"#6c596f");R(7,7,10,1,light);
   R(11,9,2,10,"#b6a28a");R(9,12,6,2,"#b6a28a");
   for(let i=0;i<11;i++)R(13+i,15-i,4,4,ink);
   for(let i=0;i<10;i++)R(14+i,15-i,2,2,"#dce2d8");R(24,4,2,3,light);
   R(12,15,5,2,gold);R(14,14,2,5,gold);R(11,19,3,3,"#a37b52");R(10,21,2,2,ink);
  }
 }
 function paint(root=document){
  for(const c of root.querySelectorAll("canvas[data-chronicle-art]"))draw(c,c.dataset.chronicleArt);
  for(const c of root.querySelectorAll("canvas[data-chronicle-icon]"))icon(c,c.dataset.chronicleIcon);
 }
 return {draw,icon,paint};
})();

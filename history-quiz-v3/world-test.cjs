const vm=require("vm"),fs=require("fs"),assert=require("assert");
const makeCanvas=(width=240,height=145)=>{
 const marks=[];const c={fillStyle:"",clearRect(){},fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite));assert.ok(w>0&&h>0);assert.match(this.fillStyle,/^#[0-9a-f]{6}$/i);marks.push([x,y,w,h,this.fillStyle])}};
 return {width,height,marks,dataset:{},className:"",setAttribute(){},getContext:()=>c,getBoundingClientRect:()=>({width:300,height:150})};
};
const host=id=>({dataset:id?{worldEdition:id}:{},children:[],classList:{add(){}},prepend(cv){this.children.unshift(cv)},querySelector(s){return this.children.find(c=>"."+c.className===s)||null}});
const arena=host(),tiles=[];
const ctx={window:null,console,document:{body:{dataset:{edition:"sites-temples"}},getElementById:id=>id==="arena"?arena:null,querySelectorAll:s=>s.startsWith(".edition-tile")?tiles:[],createElement:()=>makeCanvas()}};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ["editions.js","review.js","chapter-scene.js"])vm.runInContext(fs.readFileSync(__dirname+"/"+f,"utf8"),ctx,{filename:f});
const {WorldScene,Review,ANKI_EDITIONS}=ctx;
const groups=[];
const profiles=[];
const signature=new Set();
for(const [index,edition] of ANKI_EDITIONS.entries()){
 const defs=Review.defs(edition),profile={cards:{},reviewMemory:{}};
 assert.equal(WorldScene.level(profile,edition),0);
 for(let stage=0;stage<=5;stage++){
  if(stage)profile.cards[defs[stage-1].id]={record:{edition:edition.title,mode:"memory",full:true,correct:Math.ceil(edition.total*defs[stage-1].threshold),total:edition.total}};
  assert.equal(WorldScene.level(profile,edition),stage);
  const cv=makeCanvas();WorldScene.draw(cv,WorldScene.themeFor(edition),stage,"normal");
  assert.ok(cv.marks.length>100);const s=JSON.stringify(cv.marks);assert.ok(!signature.has(s));signature.add(s);
  for(const h of [36,75,260,520])for(const diff of ["easy","normal","hard","challenge","review","quest"]){const b=makeCanvas(240,h);WorldScene.draw(b,WorldScene.themeFor(edition),stage,diff);assert.ok(b.marks.length>20)}
 }
 assert.equal(Review.count(profile,edition),0); // Later errors do not erase an earned landscape.
 assert.equal(WorldScene.level(profile,edition),5);
 if(edition.reviewCharacter.secretTitle){profile.cards["review:secret"]={record:{}};assert.equal(WorldScene.level(profile,edition),5)}
 const partial={cards:Object.fromEntries(defs.slice(0,index+1).map(d=>[d.id,{record:{edition:edition.title}}]))};
 groups.push({edition,profile:partial});tiles.push(host(edition.id));
 profiles.push(profile);
}
assert.equal(signature.size,24);
WorldScene.paintTiles(groups);assert.deepEqual(tiles.map(t=>t.dataset.worldLevel),["1","2","3","4"]);
WorldScene.paintTiles(groups);assert.ok(tiles.every(t=>t.children.length===1));
WorldScene.paintTiles(groups.map(g=>({...g,profile:{cards:{}}})));assert.deepEqual(tiles.map(t=>t.dataset.worldLevel),["0","0","0","0"]);
WorldScene.arena("review",0,profiles[0],ANKI_EDITIONS[0]);assert.equal(arena.dataset.worldLevel,"5");
WorldScene.arena("hard",2,{cards:{}},ANKI_EDITIONS[0]);assert.equal(arena.children.length,1);assert.equal(arena.dataset.worldLevel,"0");assert.equal(arena.dataset.scene,"hard");
for(const name of ["index.html","sites-temples.html","prime-ministers.html","prefectures.html","eras.html"]){
 const html=fs.readFileSync(__dirname+"/"+name,"utf8");assert.ok(html.includes("chapter-scene.js?v=4.17"));
}
console.log("PASS: four distinct worlds, six persistent levels each, 24 unique landscapes, all mobile/desktop sizes and difficulties, account/edition isolation, no duplicate canvases, secret capped.");

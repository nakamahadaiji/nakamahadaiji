const assert=require('assert'),vm=require('vm'),fs=require('fs');
const ctx={window:null,document:{addEventListener(){}},setTimeout,clearTimeout};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['japan-map-data.js','map-quiz.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx);
const m=ctx.JAPAN_MAP_META,project=(lon,lat)=>[(lon+180)/360*m.scale-m.origin[0],(.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI))*m.scale-m.origin[1]];
assert.equal(ctx.JAPAN_MAP.length,47);assert.ok(m.points>100000&&m.rings>2000);
for(const [c,n,p,b] of ctx.JAPAN_MAP){assert.ok(p.startsWith('M')&&b[2]>b[0]&&b[3]>b[1],n);assert.ok(ctx.JAPAN_MAP_DETAIL(c).startsWith('M'),n)}
function contains(path,x,y){let inside=false;for(const r of path.split('M').slice(1)){const points=r.replace('Z','').split('L').map(p=>p.split(' ').map(Number));for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside}}return inside}
for(const [code,lon,lat] of [[1,141.35,43.06],[2,140.74,40.82],[4,140.87,38.26],[8,140.47,36.37],[13,139.69,35.69],[14,139.64,35.45],[15,139.04,37.90],[17,136.65,36.56],[23,136.90,35.18],[27,135.50,34.69],[28,135.20,34.69],[34,132.45,34.39],[37,134.04,34.34],[40,130.40,33.59],[42,129.87,32.75],[43,130.71,32.80],[46,130.55,31.59],[47,127.68,26.21],[13,142.19,27.09]]){
 const [x,y]=project(lon,lat);assert.ok(contains(ctx.JAPAN_MAP_DETAIL(code),x,y),code+' '+lon+' '+lat);
 const matching=ctx.JAPAN_MAP.filter(([c])=>c!==code&&contains(ctx.JAPAN_MAP_DETAIL(c),x,y));assert.equal(matching.length,0);
}
for(const [w,h] of [[390,600],[900,600],[320,450]]){const b=ctx.JapanTouch.fit(m.overview,w,h);const tiles=ctx.JapanTouch.tilePlan(b,w);assert.ok(tiles.length>0&&tiles.length<=28);for(const t of tiles){assert.ok(t.x>=0&&t.y>=0&&t.x<2**t.z&&t.y<2**t.z);assert.equal(t.left+t.size,((t.x+1)*t.size-m.origin[0]));assert.equal(t.top+t.size,((t.y+1)*t.size-m.origin[1]))}}
console.log('PASS: 47 geographic regions, 19 reference city/island points, detailed geometry, and aligned bounded photo tiles.');

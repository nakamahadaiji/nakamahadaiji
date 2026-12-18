// Dependency-free regression test for preview, print button, PDF fallback and PDF object offsets.
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const elements=[];
function element(tag){
 const attrs=new Map();return {tag,innerHTML:"",textContent:"",hidden:false,disabled:false,children:[],classList:{add(k){attrs.set(k,true)},remove(k){attrs.delete(k)},contains(k){return attrs.has(k)}},appendChild(x){this.children.push(x);x.parent=this},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)},setAttribute(){},focus(){},events:{},addEventListener(k,f){this.events[k]=f},querySelector(k){if(!attrs.has(k))attrs.set(k,element(k));return attrs.get(k)},click(){this.clicked=true;elements.push(this)},get isConnected(){return true}};
}
const body=element("body"),opener=element("opener"),doc={body,activeElement:opener,createElement:element,addEventListener(){}};
let prints=0,revoked=0;
const data=[{id:1,name:"岩宿遺跡",note:"打製石器",section:"旧石器時代",prefecture:"群馬県",reading:"いわじゅく"}];
const ctx={window:null,document:doc,console,Blob,TextEncoder,URL:{createObjectURL:()=> "blob:test",revokeObjectURL(){revoked++}},DATA:data,esc:String,questionSpec:(d,t)=>({label:"名称は？",prompt:d.note,answer:d.name}),periodText:d=>d.section,stats:{records:{1:{lastMiss:{t:"name",diff:"hard"}}}},missed:()=>data,ANKI_EDITION:{title:"遺跡・古墳・寺院編"},print(){prints++},scrollTo(){},scrollY:0};
ctx.window=ctx;ctx.document.body.dataset={edition:"sites-temples"};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+"/editions.js","utf8"),ctx);
for(const name of ["worksheet.js","worksheet-pdf.js"])vm.runInContext(fs.readFileSync(__dirname+"/"+name,"utf8"),ctx);
(async()=>{
 const pdf=ctx.WorksheetPDF.pack([{bytes:new Uint8Array([255,216,255,217]),width:1,height:1},{bytes:new Uint8Array([255,216,255,217]),width:1,height:1}]);
 const bytes=Buffer.from(await pdf.arrayBuffer());
 assert.equal(pdf.type,"application/pdf");assert.ok(bytes.toString().startsWith("%PDF-1.4"));
 const xref=bytes.indexOf(Buffer.from("xref\n"));assert.ok(xref>0);
 const lines=bytes.subarray(xref).toString().split("\n");assert.equal(lines[1],"0 9");
 for(let i=1;i<=8;i++){const offset=Number(lines[2+i].slice(0,10));assert.equal(bytes.subarray(offset,offset+7).toString(),i+" 0 obj")}
 const start=Number(bytes.toString().match(/startxref\n(\d+)/)[1]);assert.equal(start,xref);
 ctx.WorksheetPDF.generate=async()=>pdf;
 assert.ok(ctx.Worksheet.click({dataset:{worksheet:"missed"}}));
 const page=body.children[0];assert.equal(page.tag,"section");assert.ok(page.innerHTML.includes("PDF保存")&&page.innerHTML.includes("解答・確認"));assert.ok(body.classList.contains("worksheet-open"));
 const click=selector=>page.events.click({target:{closest:k=>k===selector}});
 click("[data-ws-print]");assert.equal(prints,1);assert.ok(page.querySelector(".ws-status").textContent.includes("PDF保存"));
 click("[data-ws-download]");await new Promise(resolve=>setImmediate(resolve));
 assert.equal(elements[0].download.endsWith(".pdf"),true);assert.equal(elements[0].href,"blob:test");assert.equal(page.querySelector(".ws-ready").hidden,false);assert.equal(page.querySelector("[data-ws-download]").disabled,false);
 click("[data-ws-download]");assert.equal(elements.length,2);
 click("[data-ws-close]");assert.equal(revoked,1);assert.equal(body.children.length,0);assert.equal(body.classList.contains("worksheet-open"),false);
 console.log("PASS: normal-page preview, print, independent PDF download, direct-open link, repeated save, close, A4 PDF xref.");
})().catch(e=>{console.error(e);process.exitCode=1});

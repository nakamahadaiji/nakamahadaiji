"use strict";
// Browser-only, self-contained A4 PDF writer. No external service, no student data sent.
// Draw each page at 180 dpi (Japanese glyphs render using the same local font as the app).
window.WorksheetPDF=(()=>{
 const W=595.28,H=841.89,scale=2.5,M=40,WIDTH=W-2*M;
 const encoder=new TextEncoder();
 function pack(images){
  const parts=[],offsets=[0];let length=0;
  const push=value=>{const bytes=typeof value==="string"?encoder.encode(value):value;parts.push(bytes);length+=bytes.byteLength};
  const object=(n,body)=>{offsets[n]=length;push(n+" 0 obj\n");body();push("\nendobj\n")};
  const stream=(dict,bytes)=>{push("<< "+dict+" /Length "+bytes.byteLength+" >>\nstream\n");push(bytes);push("\nendstream")};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1,()=>push("<< /Type /Catalog /Pages 2 0 R >>"));
  object(2,()=>push("<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>"));
  images.forEach(({bytes,width,height},i)=>{
   const p=3+i*3,img=p+1,content=p+2;
   object(p,()=>push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im0 "+img+" 0 R >> >> /Contents "+content+" 0 R >>"));
   object(img,()=>stream("/Type /XObject /Subtype /Image /Width "+width+" /Height "+height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",bytes));
   object(content,()=>stream("",encoder.encode("q\n"+W+" 0 0 "+H+" 0 0 cm\n/Im0 Do\nQ\n")));
  });
  const start=length;
  push("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  push("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");
  return new Blob(parts,{type:"application/pdf"});
 }
 async function generate({rows,questions,solutions,edition,source,stamp,periodText}){
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas unavailable");
  const images=[],total=questions.length+solutions.length;
  const setFont=(size,weight=700)=>{ctx.font=weight+" "+size+'px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';ctx.fillStyle="#151515";ctx.textAlign="left";ctx.textBaseline="top"};
  function text(value,x,y,size=11,weight=700){setFont(size,weight);ctx.fillText(String(value),x,y)}
  function wrap(value,x,y,max,size=11,weight=700,lineHeight=16){
   setFont(size,weight);let line="";
   for(const ch of String(value)){if(line&&ctx.measureText(line+ch).width>max){ctx.fillText(line,x,y);y+=lineHeight;line=""}line+=ch}
   if(line){ctx.fillText(line,x,y);y+=lineHeight}return y;
  }
  function line(x,y,x2,y2,weight=.5,color="#444"){ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  function header(n,answer){
   ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);
   text("日本史　"+edition,M,M,10);text(answer?"解答・確認":"個人別復習プリント",M,M+16,21,900);
   text(n+" / "+total,W-M-45,M+25,10);line(M,M+47,W-M,M+47,1);
   if(answer){text("プリントに掲載されている内容をもとに確認しましょう。特徴の問題は解答例です。",M,M+56,10);return M+78}
   text(source+"　全"+rows.length+"問",M,M+56,10);
   text("氏名：",M,M+73,10);line(M+32,M+85,M+177,M+85);
   text("日付："+stamp,M+202,M+73,10);
   if(n===1)text("次の問いに、選択肢なしで答えなさい。",M,M+94,11);
   return M+116;
  }
  async function snapshot(){
   const jpg=canvas.toDataURL("image/jpeg",.92).split(",")[1];
   if(!jpg)throw Error("canvas export failed");
   const binary=atob(jpg),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
   images.push({bytes,width:canvas.width,height:canvas.height});
   // Yield between pages so large challenge worksheets do not freeze the screen.
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  for(let i=0;i<questions.length;i++){
   let y=header(i+1,false);
   for(const q of questions[i]){
    text(q.n,M,y,12,900);
    const x=M+26,w=WIDTH-26;
    y=wrap(q.label,x,y,w,11,700,15);
    y=wrap(q.prompt,x,y+2,w,12,900,17);
    y+=22;line(x,y,W-M,y);if(q.t==="feature"){y+=23;line(x,y,W-M,y)}
    y+=13;
    if(y>H-M+4)throw Error("question page overflow");
   }
   await snapshot();
  }
  for(let i=0;i<solutions.length;i++){
   let y=header(questions.length+i+1,true);
   for(const q of solutions[i]){
    text(q.n,M,y,11,900);
    const x=M+26,w=WIDTH-26;
    y=wrap(q.answer+(q.t==="name"?"（"+q.d.reading+"）":""),x,y,w,11.5,900,16);
    y=wrap(q.context||(edition==="歴代内閣総理大臣編"?q.d.name+" ／ "+q.d.note:q.t==="name"?q.d.prefecture+" ／ "+periodText(q.d):q.d.name),x,y+1,w,9.5,700,14);
    line(x,y+3,W-M,y+3,.4,"#bbb");y+=11;
    if(y>H-M+4)throw Error("answer page overflow");
   }
   await snapshot();
  }
  canvas.width=canvas.height=1;
  return pack(images);
 }
 return {generate,pack};
})();

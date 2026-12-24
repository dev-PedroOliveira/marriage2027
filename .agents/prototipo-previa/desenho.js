window.montar=async(qual,foto)=>{
 document.querySelector("#og")?.remove();
 const el=document.createElement("div");el.id="og";document.body.append(el);
 const W=1200,H=630,c=document.createElement("canvas");c.width=W*2;c.height=H*2;c.style.cssText="position:absolute;inset:0;width:1200px;height:630px";el.append(c);
 const x=c.getContext("2d");x.scale(2,2);x.imageSmoothingQuality="high";
 const img=async s=>{const i=new Image();i.src=s;await i.decode();return i};
 const A=await img("/convite/flores.webp");
 const P={bebe:[0,0,192,200],clara:[196,0,199,200],media:[399,0,198,200],branca:[601,0,195,200],margarida:[800,0,200,198],botao:[1004,0,150,200],folha:[1158,0,164,200],folha2:[1326,0,187,200]};
 let s=7;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};
 const peca=(n,px,py,t,g=0,a=1)=>{const p=P[n];x.save();x.globalAlpha=a;x.translate(px,py);x.rotate(g);x.drawImage(A,...p,-t*p[2]/400*1,-t*p[3]/400*1,t*p[2]/200,t*p[3]/200);x.restore()};
 const tom=l=>l<-.25?"bebe":l<.3?(R()<.6?"clara":"bebe"):"media";
 const petala=(px,py,t,g,a)=>{x.save();x.globalAlpha=a;x.translate(px,py);x.rotate(g);x.scale(1,.75);x.beginPath();x.roundRect(-t/2,-t/2,t,t,[t*.6,t*.48,t*.12,t*.48]);x.clip();x.drawImage(A,399,0,100,100,-t/2,-t/2,t,t);x.restore()};
 const cacho=(cx,cy,r)=>{for(let i=39;i>=0;i--){const q=Math.sqrt((i+.35)/40),a=i*2.39996+cx;const l=(Math.cos(a)*.45+Math.sin(a)*.8)*q+(R()-.5)*.7;peca(tom(l),cx+Math.cos(a)*q*r,cy+Math.sin(a)*q*r,r*(.7-.1*q),R()*6.3)}};
 const coroa=async(cx,cy,d,f)=>{const i=await img(f.src);
  for(const [a,t] of [[2.5,.34],[.62,.34],[3.6,.26],[-.4,.26]]){x.save();x.translate(cx+Math.cos(a)*d*.47,cy+Math.sin(a)*d*.47);x.rotate(a+2.3);const p=P.folha;x.drawImage(A,...p,-d*t/2,-d*t/2,d*t*.82,d*t);x.restore()}
  x.save();x.shadowColor="rgba(40,70,120,.35)";x.shadowBlur=50;x.shadowOffsetY=20;x.fillStyle="#8aaade";x.beginPath();x.arc(cx,cy,d*.43,0,7);x.fill();x.restore();
  x.save();x.beginPath();x.arc(cx,cy,d*.43,0,7);x.clip();const w=d*.385/f.r,h=w*i.naturalHeight/i.naturalWidth;x.drawImage(i,cx-f.x*w,cy-f.y*h,w,h);x.restore();
  for(const [n,r,t] of [[24,.462,.135],[24,.435,.118]])for(let k=0;k<n;k++){const a=(k+(r<.45?.5:0))/n*6.2832+(R()-.5)*.06;peca(tom(Math.cos(a)*.45+Math.sin(a)*.8+(R()-.5)*.8),cx+Math.cos(a)*d*(r+(R()-.5)*.014),cy+Math.sin(a)*d*(r+(R()-.5)*.014),d*t*(.94+R()*.14),R()*6.3)}};
 const texto=(t,css)=>{const p=document.createElement("p");p.textContent=t;p.style.cssText="position:absolute;margin:0;left:0;width:1200px;text-align:center;white-space:nowrap;color:var(--text-primary);"+css;el.append(p)};
 const fam=getComputedStyle(document.body);const pin="font-family:var(--font-pinyon),cursive;",cor="font-family:var(--font-cormorant),serif;font-style:italic;";
 if(qual==="foto"){await coroa(600,412,392,foto);texto("Para Luiza",pin+"font-size:146px;line-height:1;top:26px");for(const [a,b,t,g,o] of [[330,300,30,1,.9],[846,250,24,2.4,.85],[905,330,34,.4,.9],[285,215,22,4,.75],[1010,205,26,5,.7],[180,290,26,3,.7]])petala(a,b,t,g,o)}
 if(qual==="campo"){texto("Um presente do Pedro",cor+"font-size:34px;top:46px;color:var(--accent-strong)");texto("Para Luiza",pin+"font-size:214px;line-height:1;top:72px")}
 if(qual==="carta"){el.style.background="linear-gradient(#bfd8ec,#dfebf5)";const e=await img("/convite/envelope.webp");const w=640,h=w*e.naturalHeight/e.naturalWidth,ex=600-w/2,ey=96;x.save();x.shadowColor="rgba(40,75,120,.35)";x.shadowBlur=70;x.shadowOffsetY=36;x.drawImage(e,ex,ey,w,h);x.restore();
  texto("Para Luiza",pin+"font-size:88px;line-height:1;top:140px");
  for(const [a,b,r] of [[96,560,92],[240,618,66],[1110,558,96],[966,622,64]])cacho(a,b,r);
  for(const [n,a,b,t] of [["margarida",176,500,64],["branca",330,592,52],["margarida",1024,508,60],["branca",880,596,50],["branca",30,450,48],["margarida",1176,440,52]])peca(n,a,b,t,a);
  for(const [a,b,t,g,o] of [[150,130,34,1,.85],[232,300,26,2.6,.7],[1015,120,30,.5,.85],[1100,280,24,4,.7],[70,250,24,5,.6],[985,330,28,3,.75],[460,46,22,2,.6],[760,50,24,4.4,.6]])petala(a,b,t,g,o)}
 await document.fonts.ready;await new Promise(r=>setTimeout(r,400));return "ok"};
